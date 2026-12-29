using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using RestTEC.Api.Datos;
using RestTEC.Api.Dominio;

namespace RestTEC.Api.Tests.BaseDatos;

/// <summary>Los repositorios del login leen la BD real (datos de 02 y 05) y arman el dominio bien.</summary>
public sealed class RepositoriosBdTests
{
    [FactBd]
    public async Task EmpleadoRepository_arma_el_nombre_completo_y_el_rol()
    {
        await using var bd = BdDesarrollo.CrearContexto();

        var admin = await new EmpleadoRepository(bd).BuscarPorCorreoAsync("admin@resttec.test");

        Assert.NotNull(admin);
        Assert.Equal("Ricardo Solís Mora", admin.Nombre); // sin Nombre2
        Assert.Equal(Rol.ADMIN, admin.Rol);
        Assert.Equal(1, admin.IdRestaurante);
        Assert.StartsWith("PBKDF2-SHA256$", admin.ContrasenaHash);
    }

    [FactBd]
    public async Task ClienteRepository_arma_el_nombre_completo()
    {
        await using var bd = BdDesarrollo.CrearContexto();

        var ana = await new ClienteRepository(bd).BuscarPorCorreoAsync("cliente@resttec.test");

        Assert.NotNull(ana);
        Assert.Equal("123456789", ana.Cedula);
        Assert.Equal("Ana María Mora Solís", ana.Nombre);
    }

    /// <summary>Formato completo de Pbkdf2PasswordHasher: sal de 16 bytes y hash de 32 bytes en base64.</summary>
    private static readonly Regex HashCompleto = new(@"^PBKDF2-SHA256\$\d+\$[A-Za-z0-9+/]{22}==\$[A-Za-z0-9+/]{43}=$");

    [FactBd]
    public async Task Todo_usuario_tiene_el_hash_completo()
    {
        // bd.mjs pasaba el hash con "sqlcmd -v", que lo cortaba en el primer '=' (43 caracteres):
        // nadie podía iniciar sesión. Esta prueba lo detecta si vuelve a pasar.
        await using var bd = BdDesarrollo.CrearContexto();

        var hashes = await bd.Empleados.Select(e => e.Correo + " " + e.Contrasena)
            .Concat(bd.Clientes.Select(c => c.Correo + " " + c.Contrasena))
            .ToListAsync();

        var malos = hashes.Where(h => !HashCompleto.IsMatch(h.Split(' ')[1])).Select(h => h.Split(' ')[0]).ToList();
        Assert.True(malos.Count == 0, "Hash incompleto: " + string.Join(", ", malos));
    }

    [FactBd]
    public async Task Correo_que_no_existe_devuelve_null()
    {
        await using var bd = BdDesarrollo.CrearContexto();

        Assert.Null(await new EmpleadoRepository(bd).BuscarPorCorreoAsync("nadie@resttec.test"));
        Assert.Null(await new ClienteRepository(bd).BuscarPorCorreoAsync("nadie@resttec.test"));
    }
}
