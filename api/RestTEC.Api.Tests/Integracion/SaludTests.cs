using System.Net;
using System.Text.Json;

namespace RestTEC.Api.Tests.Integracion;

/// <summary>
/// Ruta <c>/api/salud</c> sin bases de datos (ApiFactory apunta a un puerto vacío): debe responder
/// 503 con el estado de cada BD, en JSON y sin detalles internos, nunca una excepción.
/// </summary>
public sealed class SaludTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    [Fact]
    public async Task Sin_bases_de_datos_responde_503_con_el_estado_de_cada_una()
    {
        using var cliente = factory.CreateClient();

        var respuesta = await cliente.GetAsync("/api/salud");
        var cuerpo = await respuesta.Content.ReadAsStringAsync();

        Assert.Equal(HttpStatusCode.ServiceUnavailable, respuesta.StatusCode);
        Assert.Equal("application/json", respuesta.Content.Headers.ContentType?.MediaType);
        using var json = JsonDocument.Parse(cuerpo);
        Assert.Equal("Unhealthy", json.RootElement.GetProperty("estado").GetString());
        var componentes = json.RootElement.GetProperty("componentes");
        Assert.Equal("Unhealthy", componentes.GetProperty("principal").GetString());
        Assert.Equal("Unhealthy", componentes.GetProperty("mongodb").GetString());
        // Sin mensajes de excepción ni datos de conexión.
        Assert.DoesNotContain("Exception", cuerpo);
        Assert.DoesNotContain("127.0.0.1", cuerpo);
    }

    [Fact]
    public async Task No_pide_iniciar_sesion()
    {
        using var cliente = factory.CreateClient();

        var respuesta = await cliente.GetAsync("/api/salud");

        Assert.NotEqual(HttpStatusCode.Unauthorized, respuesta.StatusCode);
    }
}
