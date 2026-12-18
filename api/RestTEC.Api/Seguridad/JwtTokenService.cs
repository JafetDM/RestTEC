using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using RestTEC.Api.Dominio;

namespace RestTEC.Api.Seguridad;

/// <summary>Emite JWT firmados con HMAC-SHA256 que incluyen id, correo, nombre, rol y restaurante del empleado.</summary>
public sealed class JwtTokenService(IOptions<JwtOptions> opciones, TimeProvider reloj) : ITokenService
{
    private readonly JwtOptions _opciones = opciones.Value;

    public (string Token, DateTimeOffset Expira) Emitir(Empleado empleado)
    {
        var ahora = reloj.GetUtcNow();
        var expira = ahora.AddMinutes(_opciones.MinutosExpiracion);

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, empleado.IdEmpleado.ToString()),
            new(JwtRegisteredClaimNames.Email, empleado.Correo),
            new(JwtRegisteredClaimNames.Name, empleado.Nombre),
            new(ClaimTypes.Role, empleado.Rol.ToString()),
        };
        if (empleado.IdRestaurante is { } idRestaurante)
        {
            claims.Add(new Claim("id_restaurante", idRestaurante.ToString()));
        }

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
