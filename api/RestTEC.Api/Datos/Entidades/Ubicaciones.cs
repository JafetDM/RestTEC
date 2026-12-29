using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RestTEC.Api.Datos.Entidades;

// Catálogos de ubicación (tablas PROVINCIA, CANTON y DISTRITO de db/sqlserver/01-esquema.sql).
// Jerarquía: provincia → cantones (COMPRENDE) → distritos (SE_DIVIDE_EN). Los ids son los códigos
// oficiales (p. ej. distrito 30101 = Oriental, cantón 301 = Cartago, provincia 3 = Cartago), por eso
// no son IDENTITY: los carga 02-datos-iniciales.sql y la API solo los lee.

/// <summary>Fila de PROVINCIA.</summary>
[Table("PROVINCIA")]
public sealed class Provincia
{
    [Key, Column("Id_provincia"), DatabaseGenerated(DatabaseGeneratedOption.None)]
    public int IdProvincia { get; set; }

    [Column("Nombre"), MaxLength(50)]
    public string Nombre { get; set; } = string.Empty;

    /// <summary>COMPRENDE: cantones de la provincia.</summary>
    public List<Canton> Cantones { get; set; } = [];
}

/// <summary>Fila de CANTON.</summary>
[Table("CANTON")]
public sealed class Canton
{
    [Key, Column("Id_canton"), DatabaseGenerated(DatabaseGeneratedOption.None)]
    public int IdCanton { get; set; }

    [Column("Nombre"), MaxLength(60)]
    public string Nombre { get; set; } = string.Empty;

    /// <summary>FK a PROVINCIA (COMPRENDE).</summary>
    [Column("Id_provincia")]
    public int IdProvincia { get; set; }

    public Provincia? Provincia { get; set; }

    /// <summary>SE_DIVIDE_EN: distritos del cantón.</summary>
    public List<Distrito> Distritos { get; set; } = [];
}

/// <summary>Fila de DISTRITO.</summary>
[Table("DISTRITO")]
public sealed class Distrito
{
    [Key, Column("Id_distrito"), DatabaseGenerated(DatabaseGeneratedOption.None)]
    public int IdDistrito { get; set; }

    [Column("Nombre"), MaxLength(60)]
    public string Nombre { get; set; } = string.Empty;

    /// <summary>FK a CANTON (SE_DIVIDE_EN).</summary>
    [Column("Id_canton")]
    public int IdCanton { get; set; }

    public Canton? Canton { get; set; }
}
