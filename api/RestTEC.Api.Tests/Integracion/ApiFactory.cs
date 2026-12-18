using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using RestTEC.Api.Seguridad;

namespace RestTEC.Api.Tests.Integracion;

/// <summary>
/// Levanta la API en memoria con tres empleados de prueba (uno por rol) y una clave JWT de pruebas.
/// No depende del appsettings.Development.json local de cada integrante.
/// </summary>
public class ApiFactory : WebApplicationFactory<Program>
{
    public const string Contrasena = "Prueba-123";

    public static readonly (string Correo, string Rol, int? IdRestaurante)[] Usuarios =
    [
        ("dueno@resttec.test", "DUENO", null),
        ("admin@resttec.test", "ADMIN", 1),
        ("chef@resttec.test", "CHEF", 1),
    ];

    /// <summary>Intentos de login por minuto. Alto por defecto para que las pruebas no choquen con el límite.</summary>
    protected virtual int LoginPorMinuto => 1000;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.ConfigureAppConfiguration((_, config) =>
        {
            var hasher = new Pbkdf2PasswordHasher();
            var valores = new Dictionary<string, string?>
            {
                ["Jwt:Emisor"] = "RestTEC.Api",
                ["Jwt:Audiencia"] = "RestTEC.Web",
                ["Jwt:Clave"] = "clave-de-pruebas-de-integracion-con-mas-de-32-caracteres",
                ["RateLimit:LoginPorMinuto"] = LoginPorMinuto.ToString(),
            };
            for (var i = 0; i < Usuarios.Length; i++)
            {
                var (correo, rol, idRestaurante) = Usuarios[i];
                valores[$"UsuariosPrueba:{i}:IdEmpleado"] = (i + 1).ToString();
                valores[$"UsuariosPrueba:{i}:Nombre"] = $"Empleado {rol}";
                valores[$"UsuariosPrueba:{i}:Correo"] = correo;
                valores[$"UsuariosPrueba:{i}:ContrasenaHash"] = hasher.Hash(Contrasena);
                valores[$"UsuariosPrueba:{i}:Rol"] = rol;
                valores[$"UsuariosPrueba:{i}:IdRestaurante"] = idRestaurante?.ToString();
            }
            config.AddInMemoryCollection(valores);
        });
    }
}

/// <summary>Variante con un límite bajo para probar la respuesta 429.</summary>
public sealed class ApiFactoryLimiteBajo : ApiFactory
{
    protected override int LoginPorMinuto => 2;
}
