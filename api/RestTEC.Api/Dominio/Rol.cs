namespace RestTEC.Api.Dominio;

/// <summary>Roles de empleado (D-08 en docu/DOCU.md). Se serializan como texto: "DUENO", "ADMIN", "CHEF".</summary>
public enum Rol
{
    DUENO,
    ADMIN,
    CHEF,
}
