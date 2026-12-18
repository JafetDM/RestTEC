using RestTEC.Api.Contratos;

namespace RestTEC.Api.Servicios;

/// <summary>Caso de uso de inicio de sesión de empleados.</summary>
public interface IAuthService
{
    /// <summary>Devuelve la sesión si las credenciales son válidas; <c>null</c> si no lo son.</summary>
    Task<LoginResponse?> IniciarSesionAsync(LoginRequest request, CancellationToken cancelacion = default);
}
