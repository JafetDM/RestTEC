using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MongoDB.Driver;

namespace RestTEC.Api.Errores;

/// <summary>
/// Manejo global de errores (US02, AB#125). Toda excepción que llegue aquí se convierte en una
/// respuesta ProblemDetails con un mensaje en español, el código HTTP que corresponde y un campo
/// <c>codigo</c>; nunca con el texto de la excepción ni la pila (AGENTS.md §7: cada excepción no
/// controlada en la defensa resta 2 puntos). El detalle completo queda solo en el log del servidor.
/// </summary>
/// <remarks>
/// Orden: (1) errores conocidos de la BD principal (<see cref="ITraductorErroresBd"/>); (2) conflicto
/// de concurrencia de EF Core; (3) MongoDB o la BD sin responder; (4) petición mal formada;
/// (5) cualquier otro → 500 genérico. Los servicios no necesitan try/catch para estos casos.
/// </remarks>
public sealed class ManejadorExcepciones(
    ITraductorErroresBd traductor,
    IProblemDetailsService problemas,
    ILogger<ManejadorExcepciones> log) : IExceptionHandler
{
    /// <inheritdoc />
    public async ValueTask<bool> TryHandleAsync(HttpContext contexto, Exception excepcion, CancellationToken cancelacion)
    {
        // La persona cerró la página o canceló la petición: no hay a quién responder ni es un error.
        if (excepcion is OperationCanceledException && contexto.RequestAborted.IsCancellationRequested)
        {
            return true;
        }

        var error = Traducir(excepcion);
        if (error.Estado >= StatusCodes.Status500InternalServerError)
        {
            log.LogError(excepcion, "Error {Codigo} en {Metodo} {Ruta}", error.Codigo, contexto.Request.Method, contexto.Request.Path);
        }
        else
        {
            // Errores esperados (dato repetido, regla de un trigger...): sin la pila, para no llenar el log.
            log.LogInformation("{Estado} {Codigo} en {Metodo} {Ruta}: {Mensaje}",
                error.Estado, error.Codigo, contexto.Request.Method, contexto.Request.Path, error.Mensaje);
        }

        contexto.Response.StatusCode = error.Estado;
        return await problemas.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = contexto,
            Exception = excepcion,
            ProblemDetails = new ProblemDetails
            {
                Status = error.Estado,
                Title = error.Mensaje,
                Extensions = { ["codigo"] = error.Codigo },
            },
        });
    }

    private ErrorTraducido Traducir(Exception excepcion) =>
        traductor.Traducir(excepcion) ?? excepcion switch
        {
            DbUpdateConcurrencyException => ErroresGenerales.Concurrencia,
            MongoConnectionException or TimeoutException => ErroresGenerales.BdNoDisponible,
            BadHttpRequestException e => new ErrorTraducido(e.StatusCode,
                ErroresGenerales.TituloPorEstado(e.StatusCode) ?? "La solicitud no es válida.", "SOLICITUD_INVALIDA"),
            _ => ErroresGenerales.Inesperado,
        };
}
