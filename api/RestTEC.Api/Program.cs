using System.Security.Cryptography;
using System.Text;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using RestTEC.Api.Controllers;
using RestTEC.Api.Datos;
using RestTEC.Api.Errores;
using RestTEC.Api.Seguridad;
using RestTEC.Api.Servicios;

// Utilidad para generar el hash de una contraseña sin levantar la API:
//   dotnet run --no-launch-profile -- hash "MiContraseña"
if (args is ["hash", var contrasena])
{
    Console.WriteLine(new Pbkdf2PasswordHasher().Hash(contrasena));
    return;
}

var builder = WebApplication.CreateBuilder(args);

// Controladores y JSON (enums como texto: "DUENO", "ADMIN", "CHEF")
builder.Services
    .AddControllers()
    .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddOpenApi();
// Errores: siempre ProblemDetails en español, sin detalles internos (Errores/RegistroErrores.cs).
builder.Services.AddManejoErrores();

// Seguridad
// En desarrollo, si no se configuró una clave (user-secrets o variable Jwt__Clave), se genera una aleatoria
// al arrancar: no hay secretos en el repo y los tokens dejan de valer al reiniciar la API.
// En producción la clave es obligatoria (variable de entorno Jwt__Clave) o la API no arranca.
if (builder.Environment.IsDevelopment() && string.IsNullOrEmpty(builder.Configuration["Jwt:Clave"]))
{
    builder.Configuration["Jwt:Clave"] = Convert.ToBase64String(RandomNumberGenerator.GetBytes(48));
}

builder.Services.AddOptions<JwtOptions>()
    .Bind(builder.Configuration.GetSection(JwtOptions.Seccion))
    .ValidateDataAnnotations()
    .ValidateOnStart();
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer();
// Los parámetros del JWT se toman de JwtOptions ya validadas (no se lee la configuración antes de Build).
builder.Services
    .AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
    .Configure<IOptions<JwtOptions>>((o, opciones) =>
    {
        var jwt = opciones.Value;
        o.MapInboundClaims = false;
        o.TokenValidationParameters = new TokenValidationParameters
        {
            ValidIssuer = jwt.Emisor,
            ValidAudience = jwt.Audiencia,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Clave)),
            RoleClaimType = System.Security.Claims.ClaimTypes.Role,
            NameClaimType = "name",
            ClockSkew = TimeSpan.FromSeconds(30),
        };
    });
builder.Services.AddAuthorization();

// Intentos de login por minuto y por IP. Configurable ("RateLimit:LoginPorMinuto") para las pruebas.
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.AddPolicy(PoliticasRateLimit.Login, contexto =>
    {
        var limite = contexto.RequestServices.GetRequiredService<IConfiguration>().GetValue("RateLimit:LoginPorMinuto", 10);
        return RateLimitPartition.GetFixedWindowLimiter(
            contexto.Connection.RemoteIpAddress?.ToString() ?? "desconocida",
            _ => new FixedWindowRateLimiterOptions { PermitLimit = limite, Window = TimeSpan.FromMinutes(1) });
    });
});

builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton<IReloj, RelojCostaRica>();
builder.Services.AddSingleton<IPasswordHasher, Pbkdf2PasswordHasher>();
builder.Services.AddSingleton<ITokenService, JwtTokenService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<ICatalogoService, CatalogoService>();

// Bases de datos: EF Core (BD principal), MongoDB (feedback) y health checks. Ver Datos/RegistroBaseDatos.cs.
builder.Services.AddBaseDatos(builder.Configuration);

// Repositorios (EF Core). Scoped: uno por petición, igual que el RestTecDbContext que usan.
builder.Services.AddScoped<IEmpleadoRepository, EmpleadoRepository>();
builder.Services.AddScoped<IClienteRepository, ClienteRepository>();

var app = builder.Build();

// Primero en la cadena: atrapa las excepciones de todo lo que sigue (ManejadorExcepciones) y da
// cuerpo ProblemDetails a las respuestas de error que no lo traen (404, 401, 429...).
app.UseExceptionHandler();
app.UseStatusCodePages();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}
else
{
    app.UseHttpsRedirection();
}

// Web Angular compilada (carpeta wwwroot, la llena scripts/publicar.mjs). Así web y API se publican
// juntas en un solo sitio de IIS: la web en "/" y la API en "/api" (D-14, D-68).
// En desarrollo no hay wwwroot y la web la sirve `ng serve`; estas líneas no hacen nada.
app.UseDefaultFiles();
app.UseStaticFiles();

app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapSaludBaseDatos();

// Una ruta /api desconocida responde 404 (no la página de la web).
app.MapFallback("/api/{**resto}", () => Results.NotFound());
// Cualquier otra ruta sin archivo (p. ej. /restaurante/menu al recargar) carga la web, que tiene su propio router.
app.MapFallbackToFile("index.html");

app.Run();

/// <summary>Punto de entrada; parcial para poder usarlo en pruebas de integración.</summary>
public partial class Program;
