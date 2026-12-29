using Microsoft.EntityFrameworkCore;
using RestTEC.Api.Dominio;

namespace RestTEC.Api.Datos;

/// <summary>Clientes desde la tabla CLIENTE con EF Core.</summary>
public sealed class ClienteRepository(RestTecDbContext bd) : IClienteRepository
{
    /// <inheritdoc />
    public async Task<Cliente?> BuscarPorCorreoAsync(string correo, CancellationToken cancelacion = default)
    {
        var fila = await bd.Clientes.AsNoTracking()
            .Where(c => c.Correo == correo)
            .Select(c => new { c.Cedula, c.Nombre1, c.Nombre2, c.Apellido1, c.Apellido2, c.Correo, c.Contrasena })
            .SingleOrDefaultAsync(cancelacion);

        return fila is null
            ? null
            : new Cliente
            {
                Cedula = fila.Cedula,
                Nombre = NombreCompleto.Unir(fila.Nombre1, fila.Nombre2, fila.Apellido1, fila.Apellido2),
                Correo = fila.Correo,
                ContrasenaHash = fila.Contrasena,
            };
    }
}
