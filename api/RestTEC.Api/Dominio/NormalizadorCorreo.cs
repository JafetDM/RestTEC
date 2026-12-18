namespace RestTEC.Api.Dominio;

/// <summary>Normaliza correos para compararlos y guardarlos de forma única.</summary>
public static class NormalizadorCorreo
{
    public static string Normalizar(string correo) => correo.Trim().ToLowerInvariant();
}
