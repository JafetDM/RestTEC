using System.Text.Json;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using MongoDB.Driver;
using RestTEC.Api.Errores;

namespace RestTEC.Api.Datos;

/// <summary>
/// Registra en la API el acceso a las bases de datos: EF Core para la BD principal, el cliente de
/// MongoDB para el feedback y la ruta <c>/api/salud</c> que comprueba las dos (US02, AB#122).
/// </summary>
public static class RegistroBaseDatos
{
    /// <summary>Ruta que responde si la API llega a las bases de datos.</summary>
    public const string RutaSalud = "/api/salud";

    /// <summary>
    /// Agrega las opciones, el <see cref="RestTecDbContext"/>, MongoDB y los health checks.
    /// La configuración se lee al crear cada servicio (no aquí), así las pruebas pueden cambiarla.
    /// </summary>
    public static IServiceCollection AddBaseDatos(this IServiceCollection servicios, IConfiguration configuracion)
    {
        servicios.AddOptions<BaseDatosOptions>()
            .Bind(configuracion.GetSection(BaseDatosOptions.Seccion))
            .ValidateDataAnnotations()
            .Validate(o => o.Proveedor == ProveedorBd.SqlServer,
                "BaseDatos:Proveedor = PostgreSql todavía no está implementado (Sprint 3). Usa SqlServer.")
            .ValidateOnStart();
        servicios.AddOptions<CadenasConexionOptions>()
            .Bind(configuracion.GetSection(CadenasConexionOptions.Seccion))
            .ValidateDataAnnotations()
            .ValidateOnStart();

        // BD principal. Único lugar que conoce el motor: en el Sprint 3 se agrega aquí UseNpgsql.
        servicios.AddDbContext<RestTecDbContext>((proveedor, o) =>
        {
            var cadena = proveedor.GetRequiredService<IOptions<CadenasConexionOptions>>().Value.RestTEC;
            o.UseSqlServer(cadena);
        });
        // Traduce los errores del motor (dato repetido, trigger, FK...) a respuestas HTTP. También
        // depende del motor: en el Sprint 3 se registra aquí el de PostgreSQL.
        servicios.AddSingleton<ITraductorErroresBd, TraductorErroresSqlServer>();

        // MongoDB: el cliente es seguro para usarlo desde varios hilos y mantiene sus conexiones,
        // por eso se crea uno solo para toda la API (recomendación del driver).
        servicios.AddSingleton<IMongoClient>(proveedor =>
        {
            var cadena = proveedor.GetRequiredService<IOptions<CadenasConexionOptions>>().Value.MongoDB;
            var opciones = proveedor.GetRequiredService<IOptions<BaseDatosOptions>>().Value;
            var ajustes = MongoClientSettings.FromConnectionString(cadena);
            ajustes.ServerSelectionTimeout = TimeSpan.FromSeconds(opciones.SegundosEsperaMongo);
            return new MongoClient(ajustes);
        });
        servicios.AddSingleton(proveedor =>
        {
            var opciones = proveedor.GetRequiredService<IOptions<BaseDatosOptions>>().Value;
            return proveedor.GetRequiredService<IMongoClient>().GetDatabase(opciones.BaseMongo);
        });

        servicios.AddHealthChecks()
            .AddDbContextCheck<RestTecDbContext>("principal")
            .AddCheck<MongoHealthCheck>("mongodb");

        return servicios;
    }

    /// <summary>
    /// Publica <see cref="RutaSalud"/>, sin iniciar sesión. Responde 200 si las dos bases responden
    /// y 503 si alguna no, con el estado de cada una y sin detalles internos:
    /// <c>{"estado":"Unhealthy","componentes":{"principal":"Healthy","mongodb":"Unhealthy"}}</c>.
    /// Sirve para revisar la instalación en IIS (US12) y en Azure (Sprint 3).
    /// </summary>
    public static IEndpointConventionBuilder MapSaludBaseDatos(this IEndpointRouteBuilder rutas) =>
        rutas.MapHealthChecks(RutaSalud, new HealthCheckOptions
        {
            ResponseWriter = (contexto, reporte) =>
            {
                contexto.Response.ContentType = "application/json; charset=utf-8";
                return contexto.Response.WriteAsync(JsonSerializer.Serialize(new
                {
                    estado = reporte.Status.ToString(),
                    componentes = reporte.Entries.ToDictionary(e => e.Key, e => e.Value.Status.ToString()),
                }));
            },
        }).AllowAnonymous();
}
