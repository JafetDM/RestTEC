using System.ComponentModel.DataAnnotations;
using RestTEC.Api.Dominio;

namespace RestTEC.Api.Contratos;

/// <summary>Cuerpo de <c>POST /api/auth/login</c> (contrato D-15).</summary>
public sealed record LoginRequest(
    [Required, EmailAddress, MaxLength(254)] string Correo,
    [Required, MaxLength(128)] string Contrasena);

/// <summary>Datos públicos del empleado autenticado. Nunca incluye la contraseña ni su hash.</summary>
public sealed record UsuarioSesionDto(int IdEmpleado, string Nombre, string Correo, Rol Rol, int? IdRestaurante);

/// <summary>Respuesta exitosa de <c>POST /api/auth/login</c>.</summary>
public sealed record LoginResponse(string Token, DateTimeOffset Expira, UsuarioSesionDto Usuario);
