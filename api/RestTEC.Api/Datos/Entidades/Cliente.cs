using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RestTEC.Api.Datos.Entidades;

/// <summary>
/// Fila de CLIENTE (db/sqlserver/01-esquema.sql). La llave es la cédula (solo dígitos, mínimo 9).
/// Igual que EmpleadoEntidad, nunca se devuelve tal cual por la API.
/// </summary>
[Table("CLIENTE")]
public sealed class ClienteEntidad
{
    /// <summary>La escribe el cliente al registrarse; no la genera la BD.</summary>
    [Key, Column("Cedula", TypeName = "varchar(20)"), DatabaseGenerated(DatabaseGeneratedOption.None)]
    public string Cedula { get; set; } = string.Empty;

    [Column("Nombre1"), MaxLength(40)]
    public string Nombre1 { get; set; } = string.Empty;

    [Column("Nombre2"), MaxLength(40)]
    public string? Nombre2 { get; set; }

    [Column("Apellido1"), MaxLength(40)]
    public string Apellido1 { get; set; } = string.Empty;

    [Column("Apellido2"), MaxLength(40)]
    public string? Apellido2 { get; set; }

    [Column("Fecha_nacimiento")]
    public DateOnly FechaNacimiento { get; set; }

    /// <summary>Único (UQ_CLIENTE_Correo); se guarda normalizado en minúsculas.</summary>
    [Column("Correo", TypeName = "varchar(254)")]
    public string Correo { get; set; } = string.Empty;

    /// <summary>Hash PBKDF2 de la contraseña, nunca texto plano.</summary>
    [Column("Contrasena", TypeName = "varchar(255)")]
    public string Contrasena { get; set; } = string.Empty;

    /// <summary>Atributo multivaluado Teléfonos (tabla TELEFONO_CLIENTE).</summary>
    public List<TelefonoCliente> Telefonos { get; set; } = [];
}

/// <summary>Fila de TELEFONO_CLIENTE. Llave: (Cedula, Telefono).</summary>
[Table("TELEFONO_CLIENTE")]
public sealed class TelefonoCliente
{
    [Column("Cedula", TypeName = "varchar(20)")]
    public string Cedula { get; set; } = string.Empty;

    [Column("Telefono", TypeName = "varchar(20)")]
    public string Telefono { get; set; } = string.Empty;
}
