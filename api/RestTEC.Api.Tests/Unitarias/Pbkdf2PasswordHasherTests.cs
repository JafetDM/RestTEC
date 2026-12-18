using RestTEC.Api.Seguridad;

namespace RestTEC.Api.Tests.Unitarias;

public sealed class Pbkdf2PasswordHasherTests
{
    private readonly Pbkdf2PasswordHasher _hasher = new();

    [Fact]
    public void Hash_tiene_formato_autodescriptivo_y_no_contiene_la_contrasena()
    {
        var hash = _hasher.Hash("RestTEC-2026");

        var partes = hash.Split('$');
        Assert.Equal(4, partes.Length);
        Assert.Equal("PBKDF2-SHA256", partes[0]);
        Assert.Equal("600000", partes[1]);
        Assert.Equal(16, Convert.FromBase64String(partes[2]).Length);
        Assert.Equal(32, Convert.FromBase64String(partes[3]).Length);
        Assert.DoesNotContain("RestTEC-2026", hash);
    }

    [Fact]
    public void Misma_contrasena_genera_hashes_distintos_por_la_sal()
    {
        Assert.NotEqual(_hasher.Hash("RestTEC-2026"), _hasher.Hash("RestTEC-2026"));
    }

    [Fact]
    public void Verificar_acepta_la_contrasena_correcta_y_rechaza_otra()
    {
        var hash = _hasher.Hash("RestTEC-2026");

        Assert.True(_hasher.Verificar("RestTEC-2026", hash));
        Assert.False(_hasher.Verificar("restTEC-2026", hash));
        Assert.False(_hasher.Verificar("", hash));
    }

    [Theory]
    [InlineData("")]
    [InlineData("texto-plano")]
    [InlineData("MD5$1$c2Fs$aGFzaA==")]
    [InlineData("PBKDF2-SHA256$no-numero$c2Fs$aGFzaA==")]
    [InlineData("PBKDF2-SHA256$0$c2Fs$aGFzaA==")]
    [InlineData("PBKDF2-SHA256$1000$%%%$aGFzaA==")]
    public void Verificar_con_hash_mal_formado_devuelve_false_sin_lanzar(string hashGuardado)
    {
        Assert.False(_hasher.Verificar("RestTEC-2026", hashGuardado));
    }

    [Fact]
    public void Hash_de_contrasena_vacia_lanza_ArgumentException()
    {
        Assert.Throws<ArgumentException>(() => _hasher.Hash(""));
    }
}
