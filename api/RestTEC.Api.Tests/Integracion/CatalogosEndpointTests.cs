using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using RestTEC.Api.Contratos;
using RestTEC.Api.Servicios;

namespace RestTEC.Api.Tests.Integracion;

/// <summary>Rutas de /api/catalogos sin BD (servicio falso). Los datos reales se prueban en CatalogoServiceBdTests.</summary>
public sealed class CatalogosEndpointTests : IClassFixture<ApiFactory>
{
    private readonly HttpClient _cliente;

    public CatalogosEndpointTests(ApiFactory factory) =>
        _cliente = factory.WithWebHostBuilder(b => b.ConfigureTestServices(s => s.AddScoped<ICatalogoService, CatalogoFalso>()))
            .CreateClient();

    [Fact]
    public async Task Provincias_sin_iniciar_sesion_y_con_los_campos_de_la_web()
    {
        var respuesta = await _cliente.GetAsync("/api/catalogos/provincias");

        Assert.Equal(HttpStatusCode.OK, respuesta.StatusCode);
        Assert.Equal("""[{"idProvincia":3,"nombre":"Cartago"}]""", await respuesta.Content.ReadAsStringAsync());
        Assert.Equal(TimeSpan.FromHours(1), respuesta.Headers.CacheControl?.MaxAge);
    }

    [Fact]
    public async Task Cantones_y_distritos_con_los_campos_de_la_web()
    {
        var cantones = await _cliente.GetStringAsync("/api/catalogos/provincias/3/cantones");
        var distritos = await _cliente.GetStringAsync("/api/catalogos/cantones/301/distritos");
        var ubicacion = await _cliente.GetStringAsync("/api/catalogos/distritos/30101");

        Assert.Equal("""[{"idCanton":301,"idProvincia":3,"nombre":"Cartago"}]""", cantones);
        Assert.Equal("""[{"idDistrito":30101,"idCanton":301,"nombre":"Oriental"}]""", distritos);
        Assert.Equal("""{"idProvincia":3,"provincia":"Cartago","idCanton":301,"canton":"Cartago","idDistrito":30101,"distrito":"Oriental"}""", ubicacion);
    }

    [Theory]
    [InlineData("/api/catalogos/provincias/99/cantones", "No existe la provincia indicada.")]
    [InlineData("/api/catalogos/cantones/999/distritos", "No existe el cantón indicado.")]
    [InlineData("/api/catalogos/distritos/99999", "No existe el distrito indicado.")]
    public async Task Lo_que_no_existe_da_404_en_español_y_sin_cache(string ruta, string mensaje)
    {
        var respuesta = await _cliente.GetAsync(ruta);

        Assert.Equal(HttpStatusCode.NotFound, respuesta.StatusCode);
        Assert.True(respuesta.Headers.CacheControl?.NoStore);
        using var json = JsonDocument.Parse(await respuesta.Content.ReadAsStringAsync());
        Assert.Equal(mensaje, json.RootElement.GetProperty("title").GetString());
    }

    [Fact]
    public async Task Id_que_no_es_numero_da_404()
    {
        var respuesta = await _cliente.GetAsync("/api/catalogos/provincias/abc/cantones");
        Assert.Equal(HttpStatusCode.NotFound, respuesta.StatusCode);
    }

    /// <summary>Catálogo mínimo: solo Cartago → Cartago → Oriental.</summary>
    private sealed class CatalogoFalso : ICatalogoService
    {
        public Task<IReadOnlyList<ProvinciaDto>> ProvinciasAsync(CancellationToken c = default) =>
            Task.FromResult<IReadOnlyList<ProvinciaDto>>([new(3, "Cartago")]);

        public Task<IReadOnlyList<CantonDto>?> CantonesAsync(int idProvincia, CancellationToken c = default) =>
            Task.FromResult<IReadOnlyList<CantonDto>?>(idProvincia == 3 ? [new(301, 3, "Cartago")] : null);

        public Task<IReadOnlyList<DistritoDto>?> DistritosAsync(int idCanton, CancellationToken c = default) =>
            Task.FromResult<IReadOnlyList<DistritoDto>?>(idCanton == 301 ? [new(30101, 301, "Oriental")] : null);

        public Task<UbicacionDto?> UbicacionDeDistritoAsync(int idDistrito, CancellationToken c = default) =>
            Task.FromResult(idDistrito == 30101 ? new UbicacionDto(3, "Cartago", 301, "Cartago", 30101, "Oriental") : null);
    }
}
