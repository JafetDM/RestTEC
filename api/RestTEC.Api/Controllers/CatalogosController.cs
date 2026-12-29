using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RestTEC.Api.Contratos;
using RestTEC.Api.Servicios;

namespace RestTEC.Api.Controllers;

/// <summary>
/// Catálogos de provincia, cantón y distrito para las listas en cascada de la web y el móvil.
/// Son públicos: el registro de clientes en el móvil los usa antes de iniciar sesión.
/// Cambian muy poco, así que el navegador puede guardarlos una hora (Cache-Control).
/// </summary>
[ApiController]
[Route("api/catalogos")]
[AllowAnonymous]
[ResponseCache(Duration = 3600, Location = ResponseCacheLocation.Any)]
public sealed class CatalogosController(ICatalogoService catalogos) : ControllerBase
{
    /// <summary>Las 7 provincias, en orden oficial.</summary>
    [HttpGet("provincias")]
    [ProducesResponseType<IReadOnlyList<ProvinciaDto>>(StatusCodes.Status200OK)]
    public async Task<IReadOnlyList<ProvinciaDto>> Provincias(CancellationToken cancelacion) =>
        await catalogos.ProvinciasAsync(cancelacion);

    /// <summary>Cantones de una provincia.</summary>
    /// <response code="404">La provincia no existe.</response>
    [HttpGet("provincias/{idProvincia:int}/cantones")]
    [ProducesResponseType<IReadOnlyList<CantonDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<IReadOnlyList<CantonDto>>> Cantones(int idProvincia, CancellationToken cancelacion) =>
        await catalogos.CantonesAsync(idProvincia, cancelacion) is { } cantones
            ? Ok(cantones)
            : NoEncontrado("No existe la provincia indicada.");

    /// <summary>Distritos de un cantón.</summary>
    /// <response code="404">El cantón no existe.</response>
    [HttpGet("cantones/{idCanton:int}/distritos")]
    [ProducesResponseType<IReadOnlyList<DistritoDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<IReadOnlyList<DistritoDto>>> Distritos(int idCanton, CancellationToken cancelacion) =>
        await catalogos.DistritosAsync(idCanton, cancelacion) is { } distritos
            ? Ok(distritos)
            : NoEncontrado("No existe el cantón indicado.");

    /// <summary>Un distrito con su cantón y su provincia (para precargar las listas al editar).</summary>
    /// <response code="404">El distrito no existe.</response>
    [HttpGet("distritos/{idDistrito:int}")]
    [ProducesResponseType<UbicacionDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<UbicacionDto>> Distrito(int idDistrito, CancellationToken cancelacion) =>
        await catalogos.UbicacionDeDistritoAsync(idDistrito, cancelacion) is { } ubicacion
            ? Ok(ubicacion)
            : NoEncontrado("No existe el distrito indicado.");

    /// <summary>404 con mensaje propio y sin caché (un id equivocado no debe quedar guardado una hora).</summary>
    private ObjectResult NoEncontrado(string mensaje)
    {
        Response.Headers.CacheControl = "no-store";
        return Problem(statusCode: StatusCodes.Status404NotFound, title: mensaje);
    }
}
