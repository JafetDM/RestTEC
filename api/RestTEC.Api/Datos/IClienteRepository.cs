using RestTEC.Api.Dominio;

namespace RestTEC.Api.Datos;

/// <summary>Acceso a clientes para la autenticación (implementación: <see cref="ClienteRepository"/>).</summary>
public interface IClienteRepository
{
    /// <summary>Busca un cliente por correo (ya normalizado). Devuelve <c>null</c> si no existe.</summary>
    Task<Cliente?> BuscarPorCorreoAsync(string correo, CancellationToken cancelacion = default);
}
