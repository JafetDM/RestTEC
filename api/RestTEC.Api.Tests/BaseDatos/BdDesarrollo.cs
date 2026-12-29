using System.Text.Json;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using RestTEC.Api.Datos;

namespace RestTEC.Api.Tests.BaseDatos;

/// <summary>
/// Acceso a la BD de desarrollo (Docker) para las pruebas que la necesitan.
/// La cadena se toma de la variable de entorno <c>ConnectionStrings__RestTEC</c> o, si no existe, del
/// <c>appsettings.Development.json</c> local de la API (DOCU §7). Si no hay cadena o la BD no responde,
/// esas pruebas se saltan (ver <see cref="FactBdAttribute"/>): <c>dotnet test</c> nunca falla por no
/// tener Docker encendido.
/// Las pruebas solo leen; no cambian datos.
/// </summary>
public static class BdDesarrollo
{
    private static readonly Lazy<(string? Cadena, string? Motivo)> Estado = new(Revisar);

    /// <summary>Cadena de conexión, o <c>null</c> si la BD no está disponible.</summary>
    public static string? Cadena => Estado.Value.Cadena;

    /// <summary>Por qué se saltan las pruebas; <c>null</c> si la BD está disponible.</summary>
    public static string? MotivoParaSaltar => Estado.Value.Motivo;

    /// <summary>Crea un contexto conectado a la BD de desarrollo.</summary>
    public static RestTecDbContext CrearContexto() =>
        new(new DbContextOptionsBuilder<RestTecDbContext>().UseSqlServer(Cadena).Options);

    private static (string?, string?) Revisar()
    {
        var cadena = Environment.GetEnvironmentVariable("ConnectionStrings__RestTEC") ?? LeerDeAppsettings();
        if (string.IsNullOrWhiteSpace(cadena))
        {
            return (null, "No hay cadena de conexión (DOCU §7).");
        }
        try
        {
            var corta = new SqlConnectionStringBuilder(cadena) { ConnectTimeout = 3 }.ConnectionString;
            using var conexion = new SqlConnection(corta);
            conexion.Open();
            return (cadena, null);
        }
        catch (Exception e) when (e is SqlException or InvalidOperationException or ArgumentException)
        {
            return (null, "La BD de desarrollo no responde: docker compose up -d y node scripts/bd.mjs reiniciar.");
        }
    }

    /// <summary>Busca api/RestTEC.Api/appsettings.Development.json subiendo desde la carpeta de las pruebas.</summary>
    private static string? LeerDeAppsettings()
    {
        for (var carpeta = new DirectoryInfo(AppContext.BaseDirectory); carpeta is not null; carpeta = carpeta.Parent)
        {
            var archivo = Path.Combine(carpeta.FullName, "RestTEC.Api", "appsettings.Development.json");
            if (File.Exists(archivo))
            {
                using var json = JsonDocument.Parse(File.ReadAllText(archivo));
                return json.RootElement.TryGetProperty("ConnectionStrings", out var cadenas)
                       && cadenas.TryGetProperty("RestTEC", out var cadena)
                    ? cadena.GetString()
                    : null;
            }
        }
        return null;
    }
}

/// <summary>Como <c>[Fact]</c>, pero se salta si la BD de desarrollo no está disponible.</summary>
public sealed class FactBdAttribute : FactAttribute
{
    public FactBdAttribute()
    {
        if (BdDesarrollo.MotivoParaSaltar is { } motivo)
        {
            Skip = motivo;
        }
    }
}
