using System.ComponentModel.DataAnnotations;

namespace RestTEC.Api.Seguridad;

/// <summary>Configuración de los tokens JWT (sección "Jwt" de appsettings).</summary>
public sealed class JwtOptions
{
    public const string Seccion = "Jwt";

    [Required] public string Emisor { get; init; } = string.Empty;
    [Required] public string Audiencia { get; init; } = string.Empty;

    /// <summary>Clave de firma HMAC-SHA256 (mínimo 32 caracteres). En producción va en una variable de entorno, nunca en el repo.</summary>
    [Required, MinLength(32)] public string Clave { get; init; } = string.Empty;

    [Range(5, 1440)] public int MinutosExpiracion { get; init; } = 480;
}
