using System.Security.Cryptography;

namespace RestTEC.Api.Seguridad;

/// <summary>
/// Hash de contraseñas con PBKDF2-HMAC-SHA256 (recomendación OWASP: 600 000 iteraciones).
/// <para>
/// Formato guardado: <c>PBKDF2-SHA256$&lt;iteraciones&gt;$&lt;sal base64&gt;$&lt;hash base64&gt;</c>.
/// El formato incluye algoritmo e iteraciones, así que un hash generado hoy sigue siendo válido
/// si mañana se suben las iteraciones o se migra a la columna <c>ContrasenaHash</c> de SQL Server.
/// </para>
/// </summary>
public sealed class Pbkdf2PasswordHasher : IPasswordHasher
{
    private const string Algoritmo = "PBKDF2-SHA256";
    private const int Iteraciones = 600_000;
    private const int BytesSal = 16;
    private const int BytesHash = 32;

    public string Hash(string contrasena)
    {
        ArgumentException.ThrowIfNullOrEmpty(contrasena);
        var sal = RandomNumberGenerator.GetBytes(BytesSal);
        var hash = Rfc2898DeriveBytes.Pbkdf2(contrasena, sal, Iteraciones, HashAlgorithmName.SHA256, BytesHash);
        return $"{Algoritmo}${Iteraciones}${Convert.ToBase64String(sal)}${Convert.ToBase64String(hash)}";
    }

    public bool Verificar(string contrasena, string hashGuardado)
    {
        if (string.IsNullOrEmpty(contrasena) || string.IsNullOrEmpty(hashGuardado))
        {
            return false;
        }

        var partes = hashGuardado.Split('$');
        if (partes.Length != 4 || partes[0] != Algoritmo || !int.TryParse(partes[1], out var iteraciones) || iteraciones <= 0)
        {
            return false;
        }

        try
        {
            var sal = Convert.FromBase64String(partes[2]);
            var esperado = Convert.FromBase64String(partes[3]);
            var calculado = Rfc2898DeriveBytes.Pbkdf2(contrasena, sal, iteraciones, HashAlgorithmName.SHA256, esperado.Length);
            // Comparación en tiempo constante para no filtrar información por tiempos de respuesta.
            return CryptographicOperations.FixedTimeEquals(calculado, esperado);
        }
        catch (FormatException)
        {
            return false;
        }
    }
}
