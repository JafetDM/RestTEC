using RestTEC.Api.Dominio;

namespace RestTEC.Api.Seguridad;

/// <summary>Emite tokens de acceso para empleados autenticados.</summary>
public interface ITokenService
{
    (string Token, DateTimeOffset Expira) Emitir(Empleado empleado);
}
