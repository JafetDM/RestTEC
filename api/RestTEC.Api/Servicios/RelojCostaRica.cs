namespace RestTEC.Api.Servicios;

/// <summary>
/// Hora oficial de Costa Rica para todo lo que se guarda en la BD (D-72): la BD no pone la hora por
/// su cuenta porque el contenedor de SQL Server está en UTC, así que la API la envía.
/// Usar siempre este servicio, nunca <c>DateTime.Now</c> (depende de la zona del servidor: en IIS
/// puede ser la de la computadora y en Azure es UTC).
/// </summary>
public interface IReloj
{
    /// <summary>Fecha y hora actual de Costa Rica, sin zona (como se guarda en DATETIME2), al segundo.</summary>
    DateTime Ahora();

    /// <summary>Fecha de hoy en Costa Rica.</summary>
    DateOnly Hoy();
}

/// <inheritdoc />
/// <remarks>
/// Costa Rica está en UTC−6 todo el año (no tiene horario de verano), así que basta restar 6 horas a
/// la hora UTC. Es el mismo cálculo que hacen <c>05-datos-prueba.sql</c> y <c>02-datos-prueba.js</c>.
/// Se calcula a partir de <see cref="TimeProvider"/> para poder fijar la hora en las pruebas.
/// </remarks>
public sealed class RelojCostaRica(TimeProvider reloj) : IReloj
{
    /// <summary>Diferencia de Costa Rica con UTC.</summary>
    public static readonly TimeSpan DiferenciaUtc = TimeSpan.FromHours(-6);

    /// <inheritdoc />
    public DateTime Ahora()
    {
        var local = reloj.GetUtcNow().ToOffset(DiferenciaUtc).DateTime;
        // DATETIME2(0) guarda segundos enteros: se quitan las fracciones para que lo que se compara
        // en memoria sea igual a lo que queda en la BD.
        return new DateTime(local.Ticks - local.Ticks % TimeSpan.TicksPerSecond, DateTimeKind.Unspecified);
    }

    /// <inheritdoc />
    public DateOnly Hoy() => DateOnly.FromDateTime(Ahora());
}
