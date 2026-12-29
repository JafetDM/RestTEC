using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using RestTEC.Api.Datos;
using RestTEC.Api.Dominio;
using RestTEC.Api.Seguridad;

namespace RestTEC.Api.Tests.Integracion;

/// <summary>
/// Levanta la API en memoria con tres empleados de prueba (uno por rol), un cliente y una clave JWT de pruebas.
/// Los repositorios se reemplazan por versiones en memoria (<see cref="EmpleadosEnMemoria"/>).
/// No depende del appsettings.Development.json local de cada integrante.
/// Las cadenas de conexión apuntan al puerto 1, donde no hay nada: estas pruebas no necesitan Docker,
/// y si algo intenta usar la BD falla rápido en lugar de tocar la BD de desarrollo.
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

    /// <summary>Cliente de la app móvil, con la misma contraseña.</summary>
    public const string CorreoCliente = "cliente@resttec.test";
    public const string CedulaCliente = "123456789";

    /// <summary>Intentos de login por minuto. Alto por defecto para que las pruebas no choquen con el límite.</summary>
    protected virtual int LoginPorMinuto => 1000;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.ConfigureAppConfiguration((_, config) =>
        {
            config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Jwt:Emisor"] = "RestTEC.Api",
                ["Jwt:Audiencia"] = "RestTEC.Web",
                ["Jwt:Clave"] = "clave-de-pruebas-de-integracion-con-mas-de-32-caracteres",
                ["RateLimit:LoginPorMinuto"] = LoginPorMinuto.ToString(),
                ["ConnectionStrings:RestTEC"] = "Server=127.0.0.1,1;Database=RestTEC;User Id=x;Password=x;TrustServerCertificate=True;Connect Timeout=1",
                ["ConnectionStrings:MongoDB"] = "mongodb://127.0.0.1:1",
                ["BaseDatos:SegundosEsperaMongo"] = "1",
            });
        });
        builder.ConfigureTestServices(servicios =>
        {
            var hash = new Pbkdf2PasswordHasher().Hash(Contrasena);
            var empleados = Usuarios.Select((u, i) => new Empleado
            {
                IdEmpleado = i + 1,
                Nombre = $"Empleado {u.Rol}",
                Correo = u.Correo,
                ContrasenaHash = hash,
                Rol = Enum.Parse<Rol>(u.Rol),
                IdRestaurante = u.IdRestaurante,
            });
            var cliente = new Cliente { Cedula = CedulaCliente, Nombre = "Ana María Mora Solís", Correo = CorreoCliente, ContrasenaHash = hash };
            servicios.AddSingleton<IEmpleadoRepository>(new EmpleadosEnMemoria(empleados));
            servicios.AddSingleton<IClienteRepository>(new ClientesEnMemoria([cliente]));
        });
    }
}

/// <summary>Variante con un límite bajo para probar la respuesta 429.</summary>
public sealed class ApiFactoryLimiteBajo : ApiFactory
{
    protected override int LoginPorMinuto => 2;
}
