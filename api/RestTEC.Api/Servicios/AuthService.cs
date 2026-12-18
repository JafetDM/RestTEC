using RestTEC.Api.Contratos;
using RestTEC.Api.Datos;
using RestTEC.Api.Dominio;
using RestTEC.Api.Seguridad;

namespace RestTEC.Api.Servicios;

/// <inheritdoc />
public sealed class AuthService(IEmpleadoRepository empleados, IPasswordHasher hasher, ITokenService tokens) : IAuthService
{
    /// <summary>
    /// Hash de una contraseña aleatoria. Si el correo no existe se verifica contra este hash
    /// para que la respuesta tarde lo mismo y no revele qué correos están registrados.
    /// </summary>
    private static readonly string HashFicticio = new Pbkdf2PasswordHasher().Hash(Guid.NewGuid().ToString());

    public async Task<LoginResponse?> IniciarSesionAsync(LoginRequest request, CancellationToken cancelacion = default)
    {
        var correo = NormalizadorCorreo.Normalizar(request.Correo);
        var empleado = await empleados.BuscarPorCorreoAsync(correo, cancelacion);

        var valida = hasher.Verificar(request.Contrasena, empleado?.ContrasenaHash ?? HashFicticio);
        if (empleado is null || !valida)
        {
            return null;
        }

        var (token, expira) = tokens.Emitir(empleado);
        var usuario = new UsuarioSesionDto(empleado.IdEmpleado, empleado.Nombre, empleado.Correo, empleado.Rol, empleado.IdRestaurante);
        return new LoginResponse(token, expira, usuario);
    }
}
