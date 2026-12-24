using System.Net;
using Microsoft.AspNetCore.Hosting;

namespace RestTEC.Api.Tests.Integracion;

/// <summary>
/// Rutas cuando la API también sirve la web (D-68), como en IIS: se usa una carpeta web temporal con su index.html.
/// </summary>
public sealed class RutasTests : IClassFixture<ApiFactory>, IDisposable
{
    private const string PaginaWeb = "<!doctype html><title>RestTEC</title>";
    private readonly string _wwwroot = Directory.CreateTempSubdirectory("resttec-wwwroot-").FullName;
    private readonly HttpClient _cliente;

    public RutasTests(ApiFactory factory)
    {
        File.WriteAllText(Path.Combine(_wwwroot, "index.html"), PaginaWeb);
        _cliente = factory.WithWebHostBuilder(b => b.UseWebRoot(_wwwroot)).CreateClient();
    }

    [Theory]
    [InlineData("/")]
    [InlineData("/restaurante/menu")]
    public async Task Rutas_de_la_web_devuelven_index_html(string ruta)
    {
        var respuesta = await _cliente.GetAsync(ruta);

        Assert.Equal(HttpStatusCode.OK, respuesta.StatusCode);
        Assert.Equal("text/html", respuesta.Content.Headers.ContentType?.MediaType);
        Assert.Equal(PaginaWeb, await respuesta.Content.ReadAsStringAsync());
    }

    [Theory]
    [InlineData("/api/noexiste")]
    [InlineData("/api/auth/otra/ruta")]
    public async Task Ruta_api_desconocida_devuelve_404_y_no_la_web(string ruta)
    {
        var respuesta = await _cliente.GetAsync(ruta);

        Assert.Equal(HttpStatusCode.NotFound, respuesta.StatusCode);
        Assert.NotEqual(PaginaWeb, await respuesta.Content.ReadAsStringAsync());
    }

    public void Dispose()
    {
        _cliente.Dispose();
        Directory.Delete(_wwwroot, recursive: true);
    }
}
