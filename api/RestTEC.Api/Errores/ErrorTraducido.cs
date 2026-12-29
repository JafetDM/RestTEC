namespace RestTEC.Api.Errores;

/// <summary>
/// Error de la BD traducido a una respuesta HTTP: código de estado, mensaje para la persona y un
/// código estable que la web o el móvil pueden usar (p. ej. "UQ_EMPLEADO_Correo" o "50001").
/// </summary>
public sealed record ErrorTraducido(int Estado, string Mensaje, string Codigo);

/// <summary>
/// Traduce las excepciones del motor de la BD principal. Es la única parte del manejo de errores que
/// depende del motor: SQL Server hoy (<see cref="TraductorErroresSqlServer"/>), PostgreSQL en el
/// Sprint 3 (otra implementación que lea los códigos SQLSTATE de Npgsql). Los mensajes vienen de
/// <see cref="MensajesRestricciones"/>, que sirve para los dos porque las restricciones se llaman igual.
/// </summary>
public interface ITraductorErroresBd
{
    /// <summary>Devuelve la traducción, o <c>null</c> si la excepción no es un error conocido de la BD.</summary>
    ErrorTraducido? Traducir(Exception excepcion);
}
