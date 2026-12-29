namespace RestTEC.Api.Contratos;

// DTOs de los catálogos de ubicación. Tienen los mismos nombres y campos que
// web/src/app/core/ubicaciones/ubicaciones.models.ts (Provincia, Canton, Distrito, Ubicacion).

/// <summary>Una provincia (catálogo PROVINCIA).</summary>
public sealed record ProvinciaDto(int IdProvincia, string Nombre);

/// <summary>Un cantón y la provincia a la que pertenece (COMPRENDE).</summary>
public sealed record CantonDto(int IdCanton, int IdProvincia, string Nombre);

/// <summary>Un distrito y el cantón al que pertenece (SE_DIVIDE_EN).</summary>
public sealed record DistritoDto(int IdDistrito, int IdCanton, string Nombre);

/// <summary>
/// Un distrito con su cantón y su provincia. La BD solo guarda el distrito de cada ubicación; con
/// esto la web y el móvil precargan las tres listas al editar una dirección.
/// </summary>
public sealed record UbicacionDto(int IdProvincia, string Provincia, int IdCanton, string Canton, int IdDistrito, string Distrito);
