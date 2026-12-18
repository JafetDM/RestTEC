using RestTEC.Api.Contratos;
using RestTEC.Api.Datos;
using RestTEC.Api.Dominio;
using RestTEC.Api.Seguridad;
using RestTEC.Api.Servicios;

namespace RestTEC.Api.Tests.Unitarias;

public sealed class AuthServiceTests
{
    private const string Contrasena = "RestTEC-2026";
    private static readonly Pbkdf2PasswordHasher Hasher = new();

    private static readonly Empleado Chef = new()
    {
        IdEmpleado = 3,
        Nombre = "Chef de prueba",
        Correo = "chef@resttec.test",
        ContrasenaHash = Hasher.Hash(Contrasena),
        Rol = Rol.CHEF,
        IdRestaurante = 1,
    };

    private readonly AuthService _servicio = new(new RepositorioFalso(Chef), Hasher, new TokenFalso());

    [Fact]
    public async Task Credenciales_validas_devuelven_sesion_con_datos_publicos()
    {
        var sesion = await _servicio.IniciarSesionAsync(new LoginRequest("chef@resttec.test", Contrasena));

        Assert.NotNull(sesion);
        Assert.Equal("token-3", sesion.Token);
        Assert.Equal(new UsuarioSesionDto(3, "Chef de prueba", "chef@resttec.test", Rol.CHEF, 1), sesion.Usuario);
    }

    [Fact]
    public async Task Correo_se_normaliza_antes_de_buscar()
    {
        var sesion = await _servicio.IniciarSesionAsync(new LoginRequest("  Chef@RESTTEC.test ", Contrasena));
        Assert.NotNull(sesion);
    }

    [Fact]
    public async Task Contrasena_incorrecta_devuelve_null()
    {
        Assert.Null(await _servicio.IniciarSesionAsync(new LoginRequest("chef@resttec.test", "otra")));
    }

    [Fact]
    public async Task Correo_inexistente_devuelve_null()
    {
        Assert.Null(await _servicio.IniciarSesionAsync(new LoginRequest("nadie@resttec.test", Contrasena)));
    }

    private sealed class RepositorioFalso(params Empleado[] empleados) : IEmpleadoRepository
    {
        public Task<Empleado?> BuscarPorCorreoAsync(string correo, CancellationToken cancelacion = default) =>
            Task.FromResult(empleados.FirstOrDefault(e => e.Correo == correo));
    }

    private sealed class TokenFalso : ITokenService
    {
        public (string Token, DateTimeOffset Expira) Emitir(Empleado empleado) =>
            ($"token-{empleado.IdEmpleado}", DateTimeOffset.UtcNow.AddHours(8));
    }
}
