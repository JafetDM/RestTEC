namespace RestTEC.Api.Dominio;

/// <summary>
/// El nombre completo es un atributo compuesto (Nombre1, Nombre2, Apellido1, Apellido2) que la BD
/// guarda en sus partes. Aquí se une para mostrarlo: "Ana María Mora Solís".
/// </summary>
public static class NombreCompleto
{
    /// <summary>Une las partes en orden, saltando las vacías (Nombre2 y Apellido2 son opcionales).</summary>
    public static string Unir(string nombre1, string? nombre2, string apellido1, string? apellido2) =>
        string.Join(' ', new[] { nombre1, nombre2, apellido1, apellido2 }
            .Where(parte => !string.IsNullOrWhiteSpace(parte))
            .Select(parte => parte!.Trim()));
}
