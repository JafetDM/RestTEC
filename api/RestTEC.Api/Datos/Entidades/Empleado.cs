using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using RestTEC.Api.Dominio;

namespace RestTEC.Api.Datos.Entidades;

/// <summary>
/// Fila de EMPLEADO (db/sqlserver/01-esquema.sql). Es la forma de la tabla, no la de la API:
/// los controladores nunca la devuelven tal cual (trae el hash de la contraseña), sino un DTO.
/// La tabla tiene el trigger TR_EMPLEADO_Validar (ver RestTecDbContext).
/// </summary>
[Table("EMPLEADO")]
public sealed class EmpleadoEntidad
{
    /// <summary>IDENTITY: lo genera SQL Server al insertar.</summary>
    [Key, Column("Id_empleado")]
    public int IdEmpleado { get; set; }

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

    [Column("Salario", TypeName = "decimal(12,2)")]
    public decimal Salario { get; set; }

    /// <summary>Se guarda como texto ('DUENO', 'ADMIN', 'CHEF'), igual que en la web (D-72).</summary>
    [Column("Rol", TypeName = "varchar(10)")]
    public Rol Rol { get; set; }

    /// <summary>Único (UQ_EMPLEADO_Correo); se guarda normalizado en minúsculas.</summary>
    [Column("Correo", TypeName = "varchar(254)")]
    public string Correo { get; set; } = string.Empty;

    /// <summary>Hash PBKDF2 de la contraseña, nunca texto plano.</summary>
    [Column("Contrasena", TypeName = "varchar(255)")]
    public string Contrasena { get; set; } = string.Empty;

    /// <summary>TRABAJA_EN: restaurante donde trabaja; vacío para el Dueño o si no está asignado.</summary>
    [Column("Id_restaurante")]
    public int? IdRestaurante { get; set; }

    /// <summary>Atributo multivaluado Teléfonos (tabla TELEFONO_EMPLEADO).</summary>
    public List<TelefonoEmpleado> Telefonos { get; set; } = [];
}

/// <summary>Fila de TELEFONO_EMPLEADO. Llave: (Id_empleado, Telefono).</summary>
[Table("TELEFONO_EMPLEADO")]
public sealed class TelefonoEmpleado
{
    [Column("Id_empleado")]
    public int IdEmpleado { get; set; }

    [Column("Telefono", TypeName = "varchar(20)")]
    public string Telefono { get; set; } = string.Empty;
}
