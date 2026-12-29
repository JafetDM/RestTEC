using RestTEC.Api.Servicios;

namespace RestTEC.Api.Tests.Unitarias;

public sealed class RelojCostaRicaTests
{
    /// <summary>TimeProvider con una hora UTC fija.</summary>
    private sealed class RelojFijo(DateTimeOffset utc) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => utc;
    }

    [Fact]
    public void Ahora_es_la_hora_UTC_menos_6_horas_sin_zona()
    {
        var reloj = new RelojCostaRica(new RelojFijo(new DateTimeOffset(2027, 1, 16, 18, 30, 0, TimeSpan.Zero)));

        var ahora = reloj.Ahora();

        Assert.Equal(new DateTime(2027, 1, 16, 12, 30, 0), ahora);
        Assert.Equal(DateTimeKind.Unspecified, ahora.Kind);
    }

    [Fact]
    public void Antes_de_las_6_UTC_todavia_es_el_dia_anterior_en_Costa_Rica()
    {
        var reloj = new RelojCostaRica(new RelojFijo(new DateTimeOffset(2027, 1, 1, 3, 0, 0, TimeSpan.Zero)));

        Assert.Equal(new DateOnly(2026, 12, 31), reloj.Hoy());
        Assert.Equal(new DateTime(2026, 12, 31, 21, 0, 0), reloj.Ahora());
    }

    [Fact]
    public void Ahora_no_tiene_fracciones_de_segundo_como_DATETIME2_0()
    {
        var reloj = new RelojCostaRica(new RelojFijo(new DateTimeOffset(2027, 1, 16, 18, 30, 15, 987, TimeSpan.Zero)));

        Assert.Equal(new DateTime(2027, 1, 16, 12, 30, 15), reloj.Ahora());
    }
}
