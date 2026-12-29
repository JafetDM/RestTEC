namespace RestTEC.Api.Errores;

/// <summary>Errores que no son de una restricción en particular.</summary>
public static class ErroresGenerales
{
    /// <summary>La BD (SQL Server o MongoDB) no responde → 503.</summary>
    public static readonly ErrorTraducido BdNoDisponible = new(
        StatusCodes.Status503ServiceUnavailable,
        "La base de datos no está disponible en este momento. Intenta de nuevo en unos minutos.",
        "BD_NO_DISPONIBLE");

    /// <summary>Dos personas cambiaron el mismo dato a la vez → 409.</summary>
    public static readonly ErrorTraducido Concurrencia = new(
        StatusCodes.Status409Conflict,
        "Otra persona cambió estos datos mientras los editabas. Recarga la página e intenta de nuevo.",
        "CONCURRENCIA");

    /// <summary>Cualquier error no previsto → 500, sin detalles internos.</summary>
    public static readonly ErrorTraducido Inesperado = new(
        StatusCodes.Status500InternalServerError,
        "El servidor tuvo un problema. Intenta de nuevo; si continúa, avisa al administrador.",
        "ERROR_INTERNO");

    /// <summary>
    /// Mensaje en español para las respuestas sin mensaje propio (p. ej. un 404 de una ruta que no
    /// existe, o un 401 sin token), que ASP.NET Core escribe en inglés ("Not Found").
    /// </summary>
    public static string? TituloPorEstado(int estado) => estado switch
    {
        StatusCodes.Status400BadRequest => "La solicitud no es válida.",
        StatusCodes.Status401Unauthorized => "Debes iniciar sesión.",
        StatusCodes.Status403Forbidden => "No tienes permiso para hacer esto.",
        StatusCodes.Status404NotFound => "No se encontró lo que buscas.",
        StatusCodes.Status405MethodNotAllowed => "Esta operación no está permitida aquí.",
        StatusCodes.Status409Conflict => "La operación entra en conflicto con los datos actuales.",
        StatusCodes.Status415UnsupportedMediaType => "El formato de la solicitud no es válido: envía JSON.",
        StatusCodes.Status429TooManyRequests => "Hiciste demasiados intentos. Espera un minuto y vuelve a intentarlo.",
        StatusCodes.Status500InternalServerError => Inesperado.Mensaje,
        StatusCodes.Status503ServiceUnavailable => BdNoDisponible.Mensaje,
        _ => null,
    };
}
