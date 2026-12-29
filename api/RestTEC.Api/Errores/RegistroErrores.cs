using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.WebUtilities;

namespace RestTEC.Api.Errores;

/// <summary>Registra el formato único de errores de la API (ProblemDetails en español).</summary>
public static class RegistroErrores
{
    /// <summary>
    /// ProblemDetails para toda respuesta de error: excepciones (<see cref="ManejadorExcepciones"/>),
    /// validación de modelos (400) y respuestas sin cuerpo como 404, 401 o 429. Los títulos en inglés
    /// que pone ASP.NET Core ("Not Found") se cambian por mensajes en español.
    /// El traductor de la BD (<see cref="ITraductorErroresBd"/>) se registra en
    /// <c>RegistroBaseDatos</c>, porque depende del motor.
    /// </summary>
    public static IServiceCollection AddManejoErrores(this IServiceCollection servicios)
    {
        servicios.AddProblemDetails(o => o.CustomizeProblemDetails = c =>
        {
            var detalles = c.ProblemDetails;
            var estado = detalles.Status ?? c.HttpContext.Response.StatusCode;
            if (detalles is ValidationProblemDetails)
            {
                detalles.Title = "Hay datos que no son válidos. Revisa los campos marcados.";
            }
            else if (string.IsNullOrEmpty(detalles.Title) || detalles.Title == ReasonPhrases.GetReasonPhrase(estado))
            {
                detalles.Title = ErroresGenerales.TituloPorEstado(estado) ?? detalles.Title;
            }
            // Nunca mandar el texto de una excepción al cliente, ni en desarrollo.
            detalles.Detail = detalles is ValidationProblemDetails ? detalles.Detail : null;
        });
        servicios.AddExceptionHandler<ManejadorExcepciones>();
        return servicios;
    }
}
