namespace RestTEC.Api.Dominio;

/// <summary>
/// Nombres de rol que van en el token y en <c>[Authorize(Roles = ...)]</c>.
/// Los de empleado son los valores de <see cref="Rol"/>; el cliente no es un empleado, así que no está
/// en ese enum (que refleja la columna EMPLEADO.Rol) y tiene su propia constante.
/// </summary>
public static class Roles
{
    public const string Dueno = nameof(Rol.DUENO);
    public const string Admin = nameof(Rol.ADMIN);
    public const string Chef = nameof(Rol.CHEF);
    /// <summary>Cliente de la app móvil.</summary>
    public const string Cliente = "CLIENTE";
}
