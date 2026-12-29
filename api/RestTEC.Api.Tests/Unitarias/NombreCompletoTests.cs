using RestTEC.Api.Dominio;

namespace RestTEC.Api.Tests.Unitarias;

public sealed class NombreCompletoTests
{
    [Theory]
    [InlineData("Ana", "María", "Mora", "Solís", "Ana María Mora Solís")]
    [InlineData("Ricardo", null, "Solís", "Mora", "Ricardo Solís Mora")]
    [InlineData("Luis", "  ", "Soto", null, "Luis Soto")]
    public void Une_las_partes_saltando_las_vacias(string n1, string? n2, string a1, string? a2, string esperado) =>
        Assert.Equal(esperado, NombreCompleto.Unir(n1, n2, a1, a2));
}
