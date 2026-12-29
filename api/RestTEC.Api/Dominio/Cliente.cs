namespace RestTEC.Api.Dominio;

/// <summary>
/// Cliente de la app móvil. Corresponde a la entidad CLIENTE del modelo conceptual
/// (solo los atributos necesarios para autenticación por ahora).
/// </summary>
public sealed record Cliente
{
    /// <summary>Llave de CLIENTE: solo dígitos, mínimo 9.</summary>
    public required string Cedula { get; init; }
    /// <summary>Nombre completo (ver <see cref="NombreCompleto"/>).</summary>
    public required string Nombre { get; init; }
    /// <summary>Correo único; se guarda normalizado (sin espacios y en minúsculas).</summary>
    public required string Correo { get; init; }
    /// <summary>Hash de la contraseña en formato <c>PBKDF2-SHA256$iteraciones$sal$hash</c>. Nunca texto plano.</summary>
    public required string ContrasenaHash { get; init; }
}
