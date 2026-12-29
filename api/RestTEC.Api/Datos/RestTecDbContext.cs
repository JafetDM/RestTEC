using Microsoft.EntityFrameworkCore;
using RestTEC.Api.Datos.Entidades;

namespace RestTEC.Api.Datos;

/// <summary>
/// Contexto de EF Core para la BD principal (D-71: base de datos primero).
/// El esquema lo crean los scripts de <c>db/sqlserver/</c>; EF Core solo mapea las tablas que ya
/// existen y nunca crea ni cambia tablas (no hay migraciones).
/// Las entidades (carpeta <c>Entidades</c>) se escriben a mano y se agregan aquí a medida que cada
/// User Story las necesita. La prueba <c>EsquemaBdTests</c> revisa que cada tabla y columna mapeada
/// exista de verdad en la BD, para detectar errores de escritura.
/// </summary>
public sealed class RestTecDbContext(DbContextOptions<RestTecDbContext> opciones) : DbContext(opciones)
{
    /// <summary>Catálogo PROVINCIA.</summary>
    public DbSet<Provincia> Provincias => Set<Provincia>();

    /// <summary>Catálogo CANTON.</summary>
    public DbSet<Canton> Cantones => Set<Canton>();

    /// <summary>Catálogo DISTRITO.</summary>
    public DbSet<Distrito> Distritos => Set<Distrito>();

    /// <summary>Tabla EMPLEADO.</summary>
    public DbSet<EmpleadoEntidad> Empleados => Set<EmpleadoEntidad>();

    /// <summary>Tabla CLIENTE.</summary>
    public DbSet<ClienteEntidad> Clientes => Set<ClienteEntidad>();

    /// <summary>
    /// Lo que los atributos de las entidades no pueden expresar: llaves compuestas, relaciones,
    /// conversión de enums y triggers.
    /// </summary>
    protected override void OnModelCreating(ModelBuilder modelo)
    {
        // Jerarquía de ubicación: provincia → cantones → distritos.
        modelo.Entity<Canton>()
            .HasOne(c => c.Provincia).WithMany(p => p.Cantones).HasForeignKey(c => c.IdProvincia);
        modelo.Entity<Distrito>()
            .HasOne(d => d.Canton).WithMany(c => c.Distritos).HasForeignKey(d => d.IdCanton);

        modelo.Entity<EmpleadoEntidad>(e =>
        {
            // El enum Rol se guarda como texto ('DUENO', 'ADMIN', 'CHEF'), no como número.
            e.Property(x => x.Rol).HasConversion<string>();
            // La tabla tiene un trigger: sin esta línea EF Core usa OUTPUT en el INSERT/UPDATE y
            // SQL Server lo rechaza (DOCU §11).
            e.ToTable(t => t.HasTrigger("TR_EMPLEADO_Validar"));
            e.HasMany(x => x.Telefonos).WithOne().HasForeignKey(t => t.IdEmpleado);
        });
        modelo.Entity<TelefonoEmpleado>().HasKey(t => new { t.IdEmpleado, t.Telefono });

        modelo.Entity<ClienteEntidad>()
            .HasMany(x => x.Telefonos).WithOne().HasForeignKey(t => t.Cedula);
        modelo.Entity<TelefonoCliente>().HasKey(t => new { t.Cedula, t.Telefono });
    }
}
