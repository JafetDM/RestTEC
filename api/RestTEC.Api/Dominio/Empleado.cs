namespace RestTEC.Api.Dominio;

/// <summary>
/// Empleado con acceso a la web. Corresponde a la entidad EMPLEADO del modelo conceptual
/// (solo los atributos necesarios para autenticación por ahora).
/// </summary>
public sealed record Empleado
{
    public required int IdEmpleado { get; init; }
    public required string Nombre { get; init; }
    /// <summary>Correo único; se guarda normalizado (sin espacios y en minúsculas).</summary>
    public required string Correo { get; init; }
    /// <summary>Hash de la contraseña en formato <c>PBKDF2-SHA256$iteraciones$sal$hash</c>. Nunca texto plano.</summary>
    public required string ContrasenaHash { get; init; }
    public required Rol Rol { get; init; }
    /// <summary>Restaurante donde trabaja; <c>null</c> para el rol DUENO.</summary>
    public int? IdRestaurante { get; init; }
}
