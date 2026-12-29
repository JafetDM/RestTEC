using Microsoft.EntityFrameworkCore;
using RestTEC.Api.Dominio;

namespace RestTEC.Api.Datos;

/// <summary>Empleados desde la tabla EMPLEADO con EF Core.</summary>
public sealed class EmpleadoRepository(RestTecDbContext bd) : IEmpleadoRepository
{
    /// <inheritdoc />
    /// <remarks>
    /// La comparación del correo no distingue mayúsculas porque la BD usa una intercalación CI
    /// (00-crear-bd.sql); igual se recibe normalizado. AsNoTracking: es solo lectura.
    /// </remarks>
    public async Task<Empleado?> BuscarPorCorreoAsync(string correo, CancellationToken cancelacion = default)
    {
        var fila = await bd.Empleados.AsNoTracking()
            .Where(e => e.Correo == correo)
            .Select(e => new { e.IdEmpleado, e.Nombre1, e.Nombre2, e.Apellido1, e.Apellido2, e.Correo, e.Contrasena, e.Rol, e.IdRestaurante })
            .SingleOrDefaultAsync(cancelacion);

        return fila is null
            ? null
            : new Empleado
            {
                IdEmpleado = fila.IdEmpleado,
                Nombre = NombreCompleto.Unir(fila.Nombre1, fila.Nombre2, fila.Apellido1, fila.Apellido2),
                Correo = fila.Correo,
                ContrasenaHash = fila.Contrasena,
                Rol = fila.Rol,
                IdRestaurante = fila.IdRestaurante,
            };
    }
}
