using RestTEC.Api.Dominio;

namespace RestTEC.Api.Seguridad;

/// <summary>Emite tokens de acceso para empleados (web) y clientes (móvil) autenticados.</summary>
public interface ITokenService
{
    /// <summary>Token de empleado: <c>sub</c> = Id_empleado, rol DUENO, ADMIN o CHEF y su restaurante.</summary>
    (string Token, DateTimeOffset Expira) Emitir(Empleado empleado);

    /// <summary>Token de cliente: <c>sub</c> = cédula y rol CLIENTE.</summary>
    (string Token, DateTimeOffset Expira) Emitir(Cliente cliente);
}
