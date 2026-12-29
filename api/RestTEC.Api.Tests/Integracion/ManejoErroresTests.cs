using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace RestTEC.Api.Tests.Integracion;

/// <summary>Controlador solo de pruebas: lanza excepciones a propósito para probar el manejador global.</summary>
[ApiController]
[Route("api/pruebas-errores")]
public sealed class ErroresPruebaController : ControllerBase
{
    [HttpGet("inesperado")]
    public IActionResult Inesperado() => throw new InvalidOperationException("detalle-interno-secreto en C:\\ruta\\Archivo.cs");

    [HttpGet("concurrencia")]
    public IActionResult Concurrencia() => throw new DbUpdateConcurrencyException("detalle-interno-secreto");

    [HttpGet("sin-bd")]
    public IActionResult SinBd() => throw new TimeoutException("detalle-interno-secreto");
}

/// <summary>ApiFactory con el controlador de pruebas de errores.</summary>
public sealed class ApiFactoryConErrores : ApiFactory
{
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.ConfigureTestServices(s => s.AddControllers().AddApplicationPart(typeof(ErroresPruebaController).Assembly));
    }
}

/// <summary>
/// Todo error responde ProblemDetails en español, con el código HTTP correcto y sin detalles internos
/// (AB#125). Los errores de la BD real se prueban en BaseDatos/TraductorErroresBdTests.
/// </summary>
public sealed class ManejoErroresTests(ApiFactoryConErrores factory) : IClassFixture<ApiFactoryConErrores>
{
    private readonly HttpClient _cliente = factory.CreateClient();

    [Theory]
    [InlineData("inesperado", 500, "ERROR_INTERNO", "El servidor tuvo un problema. Intenta de nuevo; si continúa, avisa al administrador.")]
    [InlineData("concurrencia", 409, "CONCURRENCIA", "Otra persona cambió estos datos mientras los editabas. Recarga la página e intenta de nuevo.")]
    [InlineData("sin-bd", 503, "BD_NO_DISPONIBLE", "La base de datos no está disponible en este momento. Intenta de nuevo en unos minutos.")]
    public async Task Excepcion_se_convierte_en_ProblemDetails_sin_detalles_internos(string caso, int estado, string codigo, string mensaje)
    {
        var respuesta = await _cliente.GetAsync($"/api/pruebas-errores/{caso}");
        var cuerpo = await respuesta.Content.ReadAsStringAsync();

        Assert.Equal(estado, (int)respuesta.StatusCode);
        Assert.Equal("application/problem+json", respuesta.Content.Headers.ContentType?.MediaType);
        using var json = JsonDocument.Parse(cuerpo);
        Assert.Equal(mensaje, json.RootElement.GetProperty("title").GetString());
        Assert.Equal(codigo, json.RootElement.GetProperty("codigo").GetString());
        Assert.DoesNotContain("secreto", cuerpo);
        Assert.DoesNotContain("Exception", cuerpo);
        Assert.False(json.RootElement.TryGetProperty("detail", out _));
    }

    [Fact]
    public async Task Ruta_que_no_existe_da_404_en_español()
    {
        var respuesta = await _cliente.GetAsync("/api/no-existe");

        Assert.Equal(HttpStatusCode.NotFound, respuesta.StatusCode);
        using var json = JsonDocument.Parse(await respuesta.Content.ReadAsStringAsync());
        Assert.Equal("No se encontró lo que buscas.", json.RootElement.GetProperty("title").GetString());
    }

    [Fact]
    public async Task Validacion_da_400_en_español_con_el_mensaje_de_cada_campo()
    {
        var respuesta = await _cliente.PostAsJsonAsync("/api/auth/login", new { correo = "no-es-correo", contrasena = "" });

        Assert.Equal(HttpStatusCode.BadRequest, respuesta.StatusCode);
        using var json = JsonDocument.Parse(await respuesta.Content.ReadAsStringAsync());
        Assert.Equal("Hay datos que no son válidos. Revisa los campos marcados.", json.RootElement.GetProperty("title").GetString());
        var errores = json.RootElement.GetProperty("errors");
        Assert.Equal("Escribe un correo válido.", errores.GetProperty("Correo")[0].GetString());
        Assert.Equal("Escribe tu contraseña.", errores.GetProperty("Contrasena")[0].GetString());
    }
}
