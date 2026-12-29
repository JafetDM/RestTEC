using RestTEC.Api.Contratos;
using RestTEC.Api.Datos;
using RestTEC.Api.Dominio;
using RestTEC.Api.Seguridad;

namespace RestTEC.Api.Servicios;

/// <inheritdoc />
/// <remarks>
/// Empleados (EMPLEADO) y clientes (CLIENTE) están en tablas distintas. Cada canal busca primero en su
/// tabla y, si el correo no está, en la otra: así puede responder "sin acceso" (403) a quien se
/// equivocó de canal. Para no revelar qué correos existen:
/// - "sin acceso" solo se responde si la contraseña es correcta; si no, siempre "credenciales inválidas";
/// - la contraseña se verifica exactamente una vez por intento (contra un hash ficticio si el correo
///   no existe), así todas las respuestas tardan lo mismo.
/// </remarks>
public sealed class AuthService(
    IEmpleadoRepository empleados,
    IClienteRepository clientes,
    IPasswordHasher hasher,
    ITokenService tokens) : IAuthService
{
    /// <summary>Hash de una contraseña aleatoria, para verificar cuando el correo no existe.</summary>
    private static readonly string HashFicticio = new Pbkdf2PasswordHasher().Hash(Guid.NewGuid().ToString());

    /// <inheritdoc />
    public async Task<ResultadoLogin<LoginResponse>> IniciarSesionEmpleadoAsync(LoginRequest request, CancellationToken cancelacion = default)
    {
        var correo = NormalizadorCorreo.Normalizar(request.Correo);

        var empleado = await empleados.BuscarPorCorreoAsync(correo, cancelacion);
        if (empleado is not null)
        {
            if (!hasher.Verificar(request.Contrasena, empleado.ContrasenaHash))
            {
                return new(EstadoLogin.CredencialesInvalidas);
            }
            var (token, expira) = tokens.Emitir(empleado);
            var usuario = new UsuarioSesionDto(empleado.IdEmpleado, empleado.Nombre, empleado.Correo, empleado.Rol, empleado.IdRestaurante);
            return new(EstadoLogin.Exito, new LoginResponse(token, expira, usuario));
        }

        var cliente = await clientes.BuscarPorCorreoAsync(correo, cancelacion);
        return OtroCanal<LoginResponse>(request.Contrasena, cliente?.ContrasenaHash);
    }

    /// <inheritdoc />
    public async Task<ResultadoLogin<LoginClienteResponse>> IniciarSesionClienteAsync(LoginRequest request, CancellationToken cancelacion = default)
    {
        var correo = NormalizadorCorreo.Normalizar(request.Correo);

        var cliente = await clientes.BuscarPorCorreoAsync(correo, cancelacion);
        if (cliente is not null)
        {
            if (!hasher.Verificar(request.Contrasena, cliente.ContrasenaHash))
            {
                return new(EstadoLogin.CredencialesInvalidas);
            }
            var (token, expira) = tokens.Emitir(cliente);
            return new(EstadoLogin.Exito, new LoginClienteResponse(token, expira, new ClienteSesionDto(cliente.Cedula, cliente.Nombre, cliente.Correo)));
        }

        var empleado = await empleados.BuscarPorCorreoAsync(correo, cancelacion);
        return OtroCanal<LoginClienteResponse>(request.Contrasena, empleado?.ContrasenaHash);
    }

    /// <summary>
    /// El correo no está en la tabla del canal. Si está en la otra y la contraseña es correcta:
    /// sin acceso; en cualquier otro caso: credenciales inválidas.
    /// </summary>
    private ResultadoLogin<T> OtroCanal<T>(string contrasena, string? hashDelOtroCanal) where T : class
    {
        var valida = hasher.Verificar(contrasena, hashDelOtroCanal ?? HashFicticio);
        return new(hashDelOtroCanal is not null && valida ? EstadoLogin.SinAcceso : EstadoLogin.CredencialesInvalidas);
    }
}
