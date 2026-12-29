using RestTEC.Api.Contratos;

namespace RestTEC.Api.Servicios;

/// <summary>Resultado de un intento de inicio de sesión.</summary>
public enum EstadoLogin
{
    /// <summary>Credenciales válidas y la cuenta puede entrar por ese canal.</summary>
    Exito,

    /// <summary>El correo no existe o la contraseña no coincide (el usuario no sabe cuál de las dos).</summary>
    CredencialesInvalidas,

    /// <summary>Credenciales válidas, pero la cuenta es del otro canal: un cliente en la web o un empleado en el móvil.</summary>
    SinAcceso,
}

/// <summary>Estado del intento y, si fue exitoso, la sesión.</summary>
public sealed record ResultadoLogin<T>(EstadoLogin Estado, T? Sesion = null) where T : class;

/// <summary>Casos de uso de inicio de sesión: empleados en la web y clientes en el móvil.</summary>
public interface IAuthService
{
    /// <summary>Inicio de sesión de la web (DUENO, ADMIN, CHEF).</summary>
    Task<ResultadoLogin<LoginResponse>> IniciarSesionEmpleadoAsync(LoginRequest request, CancellationToken cancelacion = default);

    /// <summary>Inicio de sesión de la app móvil (clientes).</summary>
    Task<ResultadoLogin<LoginClienteResponse>> IniciarSesionClienteAsync(LoginRequest request, CancellationToken cancelacion = default);
}
