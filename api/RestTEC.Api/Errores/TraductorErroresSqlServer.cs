using Microsoft.Data.SqlClient;

namespace RestTEC.Api.Errores;

/// <summary>
/// Traduce los errores de SQL Server (<see cref="SqlException.Number"/>). EF Core los envuelve en
/// <c>DbUpdateException</c>; con SQL directo llegan solos: por eso se busca en toda la cadena de
/// excepciones internas.
/// </summary>
public sealed class TraductorErroresSqlServer : ITraductorErroresBd
{
    /// <summary>Primer y último código de los THROW de los triggers (03-triggers.sql, DOCU §11).</summary>
    private const int PrimerCodigoTrigger = 50001, UltimoCodigoTrigger = 50099;

    /// <summary>
    /// Errores de conexión: la BD está apagada, no responde o rechaza el usuario.
    /// -2 tiempo de espera, 2/53/40/1225/11001 sin red o servidor, 233/10053/10054/10060/10061
    /// conexión cortada o rechazada, 4060 no se puede abrir la BD, 18456 usuario o contraseña.
    /// </summary>
    private static readonly HashSet<int> SinConexion = [-2, 2, 40, 53, 233, 1225, 4060, 10053, 10054, 10060, 10061, 11001, 18456];

    /// <inheritdoc />
    public ErrorTraducido? Traducir(Exception excepcion)
    {
        var sql = Buscar(excepcion);
        if (sql is null)
        {
            return null;
        }

        var restriccion = MensajesRestricciones.ExtraerNombre(sql.Message);
        return sql.Number switch
        {
            // THROW de un trigger: su mensaje ya está escrito para la persona.
            >= PrimerCodigoTrigger and <= UltimoCodigoTrigger =>
                new ErrorTraducido(StatusCodes.Status409Conflict, sql.Message, sql.Number.ToString()),
            // 2627: PK o UNIQUE repetido; 2601: índice único repetido.
            2627 or 2601 => MensajesRestricciones.Repetido(restriccion),
            // 547: CHECK o FOREIGN KEY. No se compara el texto completo porque cambia según el idioma
            // del servidor; se usa el prefijo del nombre (D-72) y la palabra REFERENCE, que SQL Server
            // usa en inglés y en español cuando se borra una fila que otras usan.
            547 when restriccion?.StartsWith("CK_", StringComparison.OrdinalIgnoreCase) == true =>
                MensajesRestricciones.Invalido(restriccion),
            547 when sql.Message.Contains("REFERENCE", StringComparison.Ordinal) =>
                MensajesRestricciones.EnUso(restriccion),
            547 => MensajesRestricciones.NoExiste(restriccion),
            var n when SinConexion.Contains(n) => ErroresGenerales.BdNoDisponible,
            _ => null,
        };
    }

    private static SqlException? Buscar(Exception? e)
    {
        for (; e is not null; e = e.InnerException)
        {
            if (e is SqlException sql)
            {
                return sql;
            }
        }
        return null;
    }
}
