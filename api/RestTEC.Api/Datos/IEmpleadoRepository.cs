using RestTEC.Api.Dominio;

namespace RestTEC.Api.Datos;

/// <summary>Acceso a empleados para la autenticación (implementación: <see cref="EmpleadoRepository"/>).</summary>
public interface IEmpleadoRepository
{
    /// <summary>Busca un empleado por correo (ya normalizado). Devuelve <c>null</c> si no existe.</summary>
    Task<Empleado?> BuscarPorCorreoAsync(string correo, CancellationToken cancelacion = default);
}
