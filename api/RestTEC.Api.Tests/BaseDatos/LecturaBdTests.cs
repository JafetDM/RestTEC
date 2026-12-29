using Microsoft.EntityFrameworkCore;
using RestTEC.Api.Dominio;

namespace RestTEC.Api.Tests.BaseDatos;

/// <summary>
/// Lecturas reales con las entidades, sobre los datos de 02-datos-iniciales.sql y 05-datos-prueba.sql.
/// Comprueban las relaciones y conversiones que la prueba de esquema no ve (enum como texto, DateOnly,
/// teléfonos multivaluados, jerarquía de ubicación).
/// </summary>
public sealed class LecturaBdTests
{
    [FactBd]
    public async Task Catalogo_de_ubicacion_tiene_la_jerarquia_oficial()
    {
        await using var bd = BdDesarrollo.CrearContexto();

        var provincias = await bd.Provincias.AsNoTracking().CountAsync();
        var cartago = await bd.Cantones.AsNoTracking()
            .Include(c => c.Provincia)
            .Include(c => c.Distritos)
            .SingleAsync(c => c.IdCanton == 301);

        Assert.Equal(7, provincias);
        Assert.Equal("Cartago", cartago.Nombre);
        Assert.Equal("Cartago", cartago.Provincia!.Nombre);
        Assert.Contains(cartago.Distritos, d => d.IdDistrito == 30101 && d.Nombre == "Oriental");
    }

    [FactBd]
    public async Task Empleado_se_lee_con_su_rol_y_sus_telefonos()
    {
        await using var bd = BdDesarrollo.CrearContexto();

        var dueno = await bd.Empleados.AsNoTracking().Include(e => e.Telefonos)
            .SingleAsync(e => e.Correo == "dueno@resttec.test");
        var chef = await bd.Empleados.AsNoTracking()
            .SingleAsync(e => e.Correo == "chef@resttec.test");

        Assert.Equal(Rol.DUENO, dueno.Rol);
        Assert.Null(dueno.IdRestaurante);
        Assert.NotEmpty(dueno.Telefonos);
        Assert.StartsWith("PBKDF2-SHA256$", dueno.Contrasena);
        Assert.Equal(Rol.CHEF, chef.Rol);
        Assert.Equal(1, chef.IdRestaurante);
    }

    [FactBd]
    public async Task Cliente_se_lee_con_su_fecha_y_sus_telefonos()
    {
        await using var bd = BdDesarrollo.CrearContexto();

        var clientes = await bd.Clientes.AsNoTracking().Include(c => c.Telefonos).ToListAsync();

        Assert.NotEmpty(clientes);
        Assert.All(clientes, c =>
        {
            Assert.NotEmpty(c.Telefonos);
            Assert.True(c.FechaNacimiento < new DateOnly(2015, 1, 1));
        });
    }
}
