using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using RestTEC.Api.Contratos;
using RestTEC.Api.Servicios;

namespace RestTEC.Api.Controllers;

/// <summary>Inicio de sesión: empleados en la web (DUENO, ADMIN, CHEF) y clientes en el móvil.</summary>
[ApiController]
[Route("api/auth")]
public sealed class AuthController(IAuthService auth) : ControllerBase
{
    private const string MensajeCredenciales = "El correo o la contraseña no coinciden.";

    /// <summary>Inicia sesión en la web con correo y contraseña de un empleado.</summary>
    /// <response code="200">Credenciales válidas: token y datos del empleado.</response>
    /// <response code="400">Faltan campos o el correo no tiene formato válido.</response>
    /// <response code="401">El correo o la contraseña no coinciden.</response>
    /// <response code="403">La cuenta es de un cliente: entra por la app móvil.</response>
    /// <response code="429">Demasiados intentos desde la misma IP.</response>
    [HttpPost("login")]
    [EnableRateLimiting(PoliticasRateLimit.Login)]
    [ProducesResponseType<LoginResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> Login(LoginRequest request, CancellationToken cancelacion) =>
        Responder(await auth.IniciarSesionEmpleadoAsync(request, cancelacion),
            "Tu cuenta no tiene acceso a la web. Usa la app móvil de RestTEC.");

    /// <summary>Inicia sesión en la app móvil con correo y contraseña de un cliente.</summary>
    /// <response code="200">Credenciales válidas: token y datos del cliente.</response>
    /// <response code="400">Faltan campos o el correo no tiene formato válido.</response>
    /// <response code="401">El correo o la contraseña no coinciden.</response>
    /// <response code="403">La cuenta es de un empleado: entra por la web.</response>
    /// <response code="429">Demasiados intentos desde la misma IP.</response>
    [HttpPost("login-cliente")]
    [EnableRateLimiting(PoliticasRateLimit.Login)]
    [ProducesResponseType<LoginClienteResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> LoginCliente(LoginRequest request, CancellationToken cancelacion) =>
        Responder(await auth.IniciarSesionClienteAsync(request, cancelacion),
            "La app es para clientes. Los empleados entran por la web de RestTEC.");

    /// <summary>Traduce el resultado del servicio a 200, 401 o 403 (ProblemDetails).</summary>
    private IActionResult Responder<T>(ResultadoLogin<T> resultado, string mensajeSinAcceso) where T : class =>
        resultado.Estado switch
        {
            EstadoLogin.Exito => Ok(resultado.Sesion),
            EstadoLogin.SinAcceso => Problem(statusCode: StatusCodes.Status403Forbidden, title: mensajeSinAcceso),
            _ => Problem(statusCode: StatusCodes.Status401Unauthorized, title: MensajeCredenciales),
        };
}

/// <summary>Nombres de las políticas de límite de peticiones.</summary>
public static class PoliticasRateLimit
{
    /// <summary>Intentos de inicio de sesión por minuto y por IP (las dos rutas comparten el límite).</summary>
    public const string Login = "login";
}
