using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using RestTEC.Api.Contratos;
using RestTEC.Api.Servicios;

namespace RestTEC.Api.Controllers;

/// <summary>Autenticación de empleados para la web (DUENO, ADMIN, CHEF).</summary>
[ApiController]
[Route("api/auth")]
public sealed class AuthController(IAuthService auth) : ControllerBase
{
    /// <summary>Inicia sesión con correo y contraseña.</summary>
    /// <response code="200">Credenciales válidas: token y datos del empleado.</response>
    /// <response code="400">Faltan campos o el correo no tiene formato válido.</response>
    /// <response code="401">El correo o la contraseña no coinciden.</response>
    /// <response code="429">Demasiados intentos desde la misma IP.</response>
    [HttpPost("login")]
    [EnableRateLimiting(PoliticasRateLimit.Login)]
    [ProducesResponseType<LoginResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> Login(LoginRequest request, CancellationToken cancelacion)
    {
        var sesion = await auth.IniciarSesionAsync(request, cancelacion);
        return sesion is null
            ? Problem(statusCode: StatusCodes.Status401Unauthorized, title: "El correo o la contraseña no coinciden.")
            : Ok(sesion);
    }
}

/// <summary>Nombres de las políticas de límite de peticiones.</summary>
public static class PoliticasRateLimit
{
    public const string Login = "login";
}
