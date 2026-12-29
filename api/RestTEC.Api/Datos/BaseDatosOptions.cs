using System.ComponentModel.DataAnnotations;

namespace RestTEC.Api.Datos;

/// <summary>Motor de la base de datos principal (D-05).</summary>
public enum ProveedorBd
{
    /// <summary>SQL Server: Sprint 1 y 2.</summary>
    SqlServer,

    /// <summary>PostgreSQL: Sprint 3 (todavía no implementado).</summary>
    PostgreSql,
}

/// <summary>
/// Configuración de las bases de datos (sección "BaseDatos" de appsettings).
/// Las cadenas de conexión van aparte, en <see cref="CadenasConexionOptions"/>.
/// </summary>
public sealed class BaseDatosOptions
{
    /// <summary>Nombre de la sección en appsettings.</summary>
    public const string Seccion = "BaseDatos";

    /// <summary>
    /// Motor de la BD principal. Es el único lugar donde se elige: el resto de la API usa
    /// <see cref="RestTecDbContext"/> sin saber cuál es (D-71).
    /// </summary>
    public ProveedorBd Proveedor { get; init; } = ProveedorBd.SqlServer;

    /// <summary>Nombre de la base de datos de MongoDB donde está la colección FEEDBACK.</summary>
    [Required]
    public string BaseMongo { get; init; } = "RestTEC";

    /// <summary>
    /// Segundos que se espera a MongoDB antes de dar error si no responde. MongoDB espera 30 s por
    /// defecto; con menos, una BD apagada da un error claro sin dejar la petición colgada.
    /// </summary>
    [Range(1, 60)]
    public int SegundosEsperaMongo { get; init; } = 5;
}

/// <summary>
/// Cadenas de conexión (sección estándar "ConnectionStrings" de .NET, la misma que usan IIS y Azure).
/// Llevan contraseña: se ponen en <c>appsettings.Development.json</c> (ignorado por git), en
/// user-secrets o en variables de entorno (<c>ConnectionStrings__RestTEC</c>), nunca en el repo.
/// Si falta alguna, la API no arranca y dice cuál (docu/DOCU.md §7).
/// </summary>
public sealed class CadenasConexionOptions
{
    /// <summary>Nombre de la sección en appsettings.</summary>
    public const string Seccion = "ConnectionStrings";

    /// <summary>BD principal (SQL Server o PostgreSQL, según <see cref="BaseDatosOptions.Proveedor"/>).</summary>
    [Required(ErrorMessage = "Falta ConnectionStrings:RestTEC (BD principal). Ver docu/DOCU.md §7.")]
    public string RestTEC { get; init; } = string.Empty;

    /// <summary>MongoDB, donde se guarda el feedback.</summary>
    [Required(ErrorMessage = "Falta ConnectionStrings:MongoDB. Ver docu/DOCU.md §7.")]
    public string MongoDB { get; init; } = string.Empty;
}
