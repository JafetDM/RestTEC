using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.IdentityModel.JsonWebTokens;

namespace RestTEC.Api.Tests.Integracion;

/// <summary>Pruebas de punta a punta de POST /api/auth/login.</summary>
public sealed class LoginEndpointTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private const string Ruta = "/api/auth/login";
    private readonly HttpClient _cliente = factory.CreateClient();

    public static TheoryData<string, string> UsuariosPorRol() =>
        new() { { "dueno@resttec.test", "DUENO" }, { "admin@resttec.test", "ADMIN" }, { "chef@resttec.test", "CHEF" } };

    [Theory]
    [MemberData(nameof(UsuariosPorRol))]
    public async Task Login_valido_por_rol_devuelve_token_y_rol(string correo, string rol)
    {
        var respuesta = await _cliente.PostAsJsonAsync(Ruta, new { correo, contrasena = ApiFactory.Contrasena });

        Assert.Equal(HttpStatusCode.OK, respuesta.StatusCode);
        using var json = JsonDocument.Parse(await respuesta.Content.ReadAsStringAsync());
        var raiz = json.RootElement;
        var usuario = raiz.GetProperty("usuario");
        Assert.Equal(correo, usuario.GetProperty("correo").GetString());
        Assert.Equal(rol, usuario.GetProperty("rol").GetString());

        var token = new JsonWebToken(raiz.GetProperty("token").GetString());
        Assert.Equal(rol, token.GetClaim("http://schemas.microsoft.com/ws/2008/06/identity/claims/role").Value);
        Assert.True(raiz.GetProperty("expira").GetDateTimeOffset() > DateTimeOffset.UtcNow);
    }

    [Fact]
    public async Task Login_normaliza_el_correo()
    {
        var respuesta = await _cliente.PostAsJsonAsync(Ruta, new { correo = "  CHEF@RestTEC.test ", contrasena = ApiFactory.Contrasena });
        Assert.Equal(HttpStatusCode.OK, respuesta.StatusCode);
    }

    [Fact]
    public async Task Respuesta_nunca_incluye_contrasena_ni_hash()
    {
        var respuesta = await _cliente.PostAsJsonAsync(Ruta, new { correo = "dueno@resttec.test", contrasena = ApiFactory.Contrasena });
        var cuerpo = await respuesta.Content.ReadAsStringAsync();

        Assert.DoesNotContain("contrasena", cuerpo, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("PBKDF2", cuerpo);
        Assert.DoesNotContain(ApiFactory.Contrasena, cuerpo);
    }

    [Theory]
    [InlineData("dueno@resttec.test", "incorrecta")]
    [InlineData("nadie@resttec.test", "Prueba-123")]
    public async Task Credenciales_invalidas_devuelven_401_con_el_mismo_mensaje(string correo, string contrasena)
    {
        var respuesta = await _cliente.PostAsJsonAsync(Ruta, new { correo, contrasena });

        Assert.Equal(HttpStatusCode.Unauthorized, respuesta.StatusCode);
        using var json = JsonDocument.Parse(await respuesta.Content.ReadAsStringAsync());
        Assert.Equal("El correo o la contraseña no coinciden.", json.RootElement.GetProperty("title").GetString());
    }

    [Theory]
    [InlineData("", "")]
    [InlineData("dueno@resttec.test", "")]
    [InlineData("", "Prueba-123")]
    [InlineData("no-es-un-correo", "Prueba-123")]
    public async Task Campos_vacios_o_correo_invalido_devuelven_400(string correo, string contrasena)
    {
        var respuesta = await _cliente.PostAsJsonAsync(Ruta, new { correo, contrasena });
        Assert.Equal(HttpStatusCode.BadRequest, respuesta.StatusCode);
    }

    [Fact]
    public async Task Cuerpo_ausente_devuelve_400_y_no_500()
    {
        var respuesta = await _cliente.PostAsync(Ruta, new StringContent("", System.Text.Encoding.UTF8, "application/json"));
        Assert.Equal(HttpStatusCode.BadRequest, respuesta.StatusCode);
    }
}

/// <summary>El login se bloquea con 429 al superar el límite de intentos por minuto.</summary>
public sealed class LoginRateLimitTests(ApiFactoryLimiteBajo factory) : IClassFixture<ApiFactoryLimiteBajo>
{
    [Fact]
    public async Task Superar_el_limite_devuelve_429()
    {
        var cliente = factory.CreateClient();
        var cuerpo = new { correo = "dueno@resttec.test", contrasena = "incorrecta" };

        await cliente.PostAsJsonAsync("/api/auth/login", cuerpo);
        await cliente.PostAsJsonAsync("/api/auth/login", cuerpo);
        var tercera = await cliente.PostAsJsonAsync("/api/auth/login", cuerpo);

        Assert.Equal(HttpStatusCode.TooManyRequests, tercera.StatusCode);
    }
}
