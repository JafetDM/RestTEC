using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using RestTEC.Api.Dominio;

namespace RestTEC.Api.Seguridad;

/// <summary>
/// Emite JWT firmados con HMAC-SHA256. El servidor identifica al usuario solo con estos datos firmados
/// (<c>sub</c>, rol y restaurante), nunca con ids que envíe la web o el móvil (AGENTS.md §6).
/// </summary>
public sealed class JwtTokenService(IOptions<JwtOptions> opciones, TimeProvider reloj) : ITokenService
{
    /// <summary>Nombre del claim con el restaurante del empleado (ADMIN y CHEF).</summary>
    public const string ClaimRestaurante = "id_restaurante";

    private readonly JwtOptions _opciones = opciones.Value;

    /// <inheritdoc />
    public (string Token, DateTimeOffset Expira) Emitir(Empleado empleado)
    {
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, empleado.IdEmpleado.ToString()),
            new(JwtRegisteredClaimNames.Email, empleado.Correo),
            new(JwtRegisteredClaimNames.Name, empleado.Nombre),
            new(ClaimTypes.Role, empleado.Rol.ToString()),
        };
        if (empleado.IdRestaurante is { } idRestaurante)
        {
            claims.Add(new Claim(ClaimRestaurante, idRestaurante.ToString()));
        }
        return Crear(claims);
    }

    /// <inheritdoc />
    public (string Token, DateTimeOffset Expira) Emitir(Cliente cliente) => Crear(
    [
        new(JwtRegisteredClaimNames.Sub, cliente.Cedula),
        new(JwtRegisteredClaimNames.Email, cliente.Correo),
        new(JwtRegisteredClaimNames.Name, cliente.Nombre),
        new(ClaimTypes.Role, Roles.Cliente),
    ]);

    /// <summary>Firma el token con los claims dados y la expiración configurada.</summary>
    private (string Token, DateTimeOffset Expira) Crear(List<Claim> claims)
    {
        var ahora = reloj.GetUtcNow();
        var expira = ahora.AddMinutes(_opciones.MinutosExpiracion);

        var descriptor = new SecurityTokenDescriptor
        {
            Issuer = _opciones.Emisor,
            Audience = _opciones.Audiencia,
            Subject = new ClaimsIdentity(claims),
            IssuedAt = ahora.UtcDateTime,
            NotBefore = ahora.UtcDateTime,
            Expires = expira.UtcDateTime,
            SigningCredentials = new SigningCredentials(
                new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_opciones.Clave)),
                SecurityAlgorithms.HmacSha256),
        };

        return (new JsonWebTokenHandler().CreateToken(descriptor), expira);
    }
}
