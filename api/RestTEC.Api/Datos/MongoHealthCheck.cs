using Microsoft.Extensions.Diagnostics.HealthChecks;
using MongoDB.Bson;
using MongoDB.Driver;

namespace RestTEC.Api.Datos;

/// <summary>Comprueba que MongoDB responda, con el comando <c>ping</c>.</summary>
public sealed class MongoHealthCheck(IMongoDatabase baseMongo) : IHealthCheck
{
    /// <inheritdoc />
    public async Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext context, CancellationToken cancellationToken = default)
    {
        try
        {
            await baseMongo.RunCommandAsync<BsonDocument>(new BsonDocument("ping", 1), cancellationToken: cancellationToken);
            return HealthCheckResult.Healthy();
        }
        catch (Exception e) when (e is MongoException or TimeoutException)
        {
            // El detalle queda en el log del servidor; al cliente solo le llega "Unhealthy".
            return HealthCheckResult.Unhealthy("MongoDB no responde.", e);
        }
    }
}
