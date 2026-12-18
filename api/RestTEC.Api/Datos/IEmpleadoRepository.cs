using RestTEC.Api.Dominio;

namespace RestTEC.Api.Datos;

/// <summary>
/// Acceso a empleados. Hoy lo implementa <see cref="EmpleadoRepositoryEnMemoria"/>;
/// al conectar SQL Server se agrega otra implementación y solo cambia el registro en Program.cs.
/// </summary>
public interface IEmpleadoRepository
{
    /// <summary>Busca un empleado por correo (ya normalizado). Devuelve <c>null</c> si no existe.</summary>
    Task<Empleado?> BuscarPorCorreoAsync(string correo, CancellationToken cancelacion = default);
}
