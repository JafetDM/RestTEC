using RestTEC.Api.Contratos;
using RestTEC.Api.Datos;
using RestTEC.Api.Dominio;
using RestTEC.Api.Seguridad;
using RestTEC.Api.Servicios;

namespace RestTEC.Api.Tests.Unitarias;

public sealed class AuthServiceTests
{
    private const string Contrasena = "RestTEC-2026";
    private static readonly string Hash = new Pbkdf2PasswordHasher().Hash(Contrasena);

    private static readonly Empleado Chef = new()
    {
        IdEmpleado = 3,
        Nombre = "Chef de prueba",
        Correo = "chef@resttec.test",
        ContrasenaHash = Hash,
        Rol = Rol.CHEF,
        IdRestaurante = 1,
    };

    private static readonly Cliente Ana = new()
    {
        Cedula = "123456789",
        Nombre = "Ana Mora",
        Correo = "cliente@resttec.test",
        ContrasenaHash = Hash,
    };

    private readonly HasherContador _hasher = new();
    private readonly AuthService _servicio;

    public AuthServiceTests() =>
        _servicio = new AuthService(new EmpleadosFalsos(Chef), new ClientesFalsos(Ana), _hasher, new TokenFalso());

    [Fact]
    public async Task Empleado_valido_en_la_web_recibe_sesion_con_datos_publicos()
    {
        var r = await _servicio.IniciarSesionEmpleadoAsync(new LoginRequest("chef@resttec.test", Contrasena));

        Assert.Equal(EstadoLogin.Exito, r.Estado);
        Assert.Equal("token-empleado-3", r.Sesion!.Token);
        Assert.Equal(new UsuarioSesionDto(3, "Chef de prueba", "chef@resttec.test", Rol.CHEF, 1), r.Sesion.Usuario);
    }

    [Fact]
    public async Task Cliente_valido_en_el_movil_recibe_sesion_con_datos_publicos()
    {
        var r = await _servicio.IniciarSesionClienteAsync(new LoginRequest("cliente@resttec.test", Contrasena));

        Assert.Equal(EstadoLogin.Exito, r.Estado);
        Assert.Equal("token-cliente-123456789", r.Sesion!.Token);
        Assert.Equal(new ClienteSesionDto("123456789", "Ana Mora", "cliente@resttec.test"), r.Sesion.Cliente);
    }

    [Fact]
    public async Task Correo_se_normaliza_antes_de_buscar()
    {
        var r = await _servicio.IniciarSesionEmpleadoAsync(new LoginRequest("  Chef@RESTTEC.test ", Contrasena));
        Assert.Equal(EstadoLogin.Exito, r.Estado);
    }

    [Fact]
    public async Task Cuenta_del_otro_canal_con_contrasena_correcta_queda_sin_acceso()
    {
        var clienteEnWeb = await _servicio.IniciarSesionEmpleadoAsync(new LoginRequest("cliente@resttec.test", Contrasena));
        var chefEnMovil = await _servicio.IniciarSesionClienteAsync(new LoginRequest("chef@resttec.test", Contrasena));

        Assert.Equal(EstadoLogin.SinAcceso, clienteEnWeb.Estado);
        Assert.Null(clienteEnWeb.Sesion);
        Assert.Equal(EstadoLogin.SinAcceso, chefEnMovil.Estado);
        Assert.Null(chefEnMovil.Sesion);
    }

    [Theory]
    [InlineData("chef@resttec.test", "otra")]      // empleado, contraseña incorrecta
    [InlineData("cliente@resttec.test", "otra")]   // cliente en la web, contraseña incorrecta: no revela que existe
    [InlineData("nadie@resttec.test", Contrasena)] // no existe
    public async Task Credenciales_invalidas_en_la_web(string correo, string contrasena)
    {
        var r = await _servicio.IniciarSesionEmpleadoAsync(new LoginRequest(correo, contrasena));

        Assert.Equal(EstadoLogin.CredencialesInvalidas, r.Estado);
        Assert.Null(r.Sesion);
    }

    [Theory]
    [InlineData("chef@resttec.test", Contrasena)]
    [InlineData("cliente@resttec.test", Contrasena)]
    [InlineData("cliente@resttec.test", "otra")]
    [InlineData("nadie@resttec.test", Contrasena)]
    public async Task La_contrasena_se_verifica_una_sola_vez_por_intento(string correo, string contrasena)
    {
        // Mismo trabajo en todos los casos: el tiempo de respuesta no revela si el correo existe.
        await _servicio.IniciarSesionEmpleadoAsync(new LoginRequest(correo, contrasena));
        await _servicio.IniciarSesionClienteAsync(new LoginRequest(correo, contrasena));

        Assert.Equal(2, _hasher.Verificaciones);
    }

    private sealed class EmpleadosFalsos(params Empleado[] empleados) : IEmpleadoRepository
    {
        public Task<Empleado?> BuscarPorCorreoAsync(string correo, CancellationToken cancelacion = default) =>
            Task.FromResult(empleados.FirstOrDefault(e => e.Correo == correo));
    }

    private sealed class ClientesFalsos(params Cliente[] clientes) : IClienteRepository
    {
        public Task<Cliente?> BuscarPorCorreoAsync(string correo, CancellationToken cancelacion = default) =>
            Task.FromResult(clientes.FirstOrDefault(c => c.Correo == correo));
    }

    /// <summary>Hasher real que cuenta cuántas veces se verificó una contraseña.</summary>
    private sealed class HasherContador : IPasswordHasher
    {
        private readonly Pbkdf2PasswordHasher _real = new();
        public int Verificaciones { get; private set; }

        public string Hash(string contrasena) => _real.Hash(contrasena);

        public bool Verificar(string contrasena, string hashGuardado)
        {
            Verificaciones++;
            return _real.Verificar(contrasena, hashGuardado);
        }
    }

    private sealed class TokenFalso : ITokenService
    {
        public (string Token, DateTimeOffset Expira) Emitir(Empleado empleado) =>
            ($"token-empleado-{empleado.IdEmpleado}", DateTimeOffset.UtcNow.AddHours(8));

        public (string Token, DateTimeOffset Expira) Emitir(Cliente cliente) =>
            ($"token-cliente-{cliente.Cedula}", DateTimeOffset.UtcNow.AddHours(8));
    }
}
