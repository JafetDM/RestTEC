using System.ComponentModel.DataAnnotations;
using RestTEC.Api.Dominio;

namespace RestTEC.Api.Contratos;

/// <summary>Cuerpo de <c>POST /api/auth/login</c> (web) y <c>POST /api/auth/login-cliente</c> (móvil).</summary>
public sealed record LoginRequest(
    [Required(ErrorMessage = "Escribe tu correo.")]
    [EmailAddress(ErrorMessage = "Escribe un correo válido.")]
    [MaxLength(254, ErrorMessage = "El correo es demasiado largo.")]
    string Correo,
    [Required(ErrorMessage = "Escribe tu contraseña.")]
    [MaxLength(128, ErrorMessage = "La contraseña es demasiado larga.")]
    string Contrasena);

/// <summary>Datos públicos del empleado autenticado. Nunca incluye la contraseña ni su hash.</summary>
public sealed record UsuarioSesionDto(int IdEmpleado, string Nombre, string Correo, Rol Rol, int? IdRestaurante);

/// <summary>Respuesta exitosa de <c>POST /api/auth/login</c> (contrato D-15).</summary>
public sealed record LoginResponse(string Token, DateTimeOffset Expira, UsuarioSesionDto Usuario);

/// <summary>Datos públicos del cliente autenticado. Nunca incluye la contraseña ni su hash.</summary>
public sealed record ClienteSesionDto(string Cedula, string Nombre, string Correo);

/// <summary>Respuesta exitosa de <c>POST /api/auth/login-cliente</c>.</summary>
public sealed record LoginClienteResponse(string Token, DateTimeOffset Expira, ClienteSesionDto Cliente);
