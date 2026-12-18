using System.ComponentModel.DataAnnotations;
using RestTEC.Api.Dominio;

namespace RestTEC.Api.Datos;

/// <summary>
/// Empleado de prueba definido en configuración (sección "UsuariosPrueba") mientras no hay BD.
/// La contraseña se guarda solo como hash; se genera con <c>dotnet run --no-launch-profile -- hash "&lt;contraseña&gt;"</c>.
/// </summary>
public sealed class UsuarioPruebaOptions
{
    public const string Seccion = "UsuariosPrueba";

    [Range(1, int.MaxValue)] public int IdEmpleado { get; init; }
    [Required] public string Nombre { get; init; } = string.Empty;
    [Required, EmailAddress] public string Correo { get; init; } = string.Empty;
    [Required] public string ContrasenaHash { get; init; } = string.Empty;
    public Rol Rol { get; init; }
    public int? IdRestaurante { get; init; }
}
