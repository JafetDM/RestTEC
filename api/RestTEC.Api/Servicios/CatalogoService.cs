using Microsoft.EntityFrameworkCore;
using RestTEC.Api.Contratos;
using RestTEC.Api.Datos;

namespace RestTEC.Api.Servicios;

/// <summary>
/// Catálogos de ubicación (US02, criterio 8). La provincia, el cantón y el distrito siempre se eligen
/// de una lista, nunca se escriben (AGENTS.md §5): el cantón se filtra por provincia y el distrito
/// por cantón.
/// </summary>
public interface ICatalogoService
{
    /// <summary>Las 7 provincias.</summary>
    Task<IReadOnlyList<ProvinciaDto>> ProvinciasAsync(CancellationToken cancelacion = default);

    /// <summary>Cantones de la provincia; <c>null</c> si la provincia no existe.</summary>
    Task<IReadOnlyList<CantonDto>?> CantonesAsync(int idProvincia, CancellationToken cancelacion = default);

    /// <summary>Distritos del cantón; <c>null</c> si el cantón no existe.</summary>
    Task<IReadOnlyList<DistritoDto>?> DistritosAsync(int idCanton, CancellationToken cancelacion = default);

    /// <summary>El distrito con su cantón y su provincia; <c>null</c> si no existe.</summary>
    Task<UbicacionDto?> UbicacionDeDistritoAsync(int idDistrito, CancellationToken cancelacion = default);
}

/// <inheritdoc />
/// <remarks>
/// Lee con EF Core sin seguimiento de cambios (solo lectura). Las listas van en el orden oficial de
/// los códigos (provincia 1 San José, cantón 101 San José, 102 Escazú...), el mismo de los
/// formularios del Estado. Un padre sin hijos no existe en el catálogo oficial, pero igual se
/// distingue "no existe" (null → 404) de "lista vacía" con una consulta aparte.
/// </remarks>
public sealed class CatalogoService(RestTecDbContext bd) : ICatalogoService
{
    /// <inheritdoc />
    public async Task<IReadOnlyList<ProvinciaDto>> ProvinciasAsync(CancellationToken cancelacion = default) =>
        await bd.Provincias.AsNoTracking()
            .OrderBy(p => p.IdProvincia)
            .Select(p => new ProvinciaDto(p.IdProvincia, p.Nombre))
            .ToListAsync(cancelacion);

    /// <inheritdoc />
    public async Task<IReadOnlyList<CantonDto>?> CantonesAsync(int idProvincia, CancellationToken cancelacion = default)
    {
        if (!await bd.Provincias.AnyAsync(p => p.IdProvincia == idProvincia, cancelacion))
        {
            return null;
        }
        return await bd.Cantones.AsNoTracking()
            .Where(c => c.IdProvincia == idProvincia)
            .OrderBy(c => c.IdCanton)
            .Select(c => new CantonDto(c.IdCanton, c.IdProvincia, c.Nombre))
            .ToListAsync(cancelacion);
    }

    /// <inheritdoc />
    public async Task<IReadOnlyList<DistritoDto>?> DistritosAsync(int idCanton, CancellationToken cancelacion = default)
    {
        if (!await bd.Cantones.AnyAsync(c => c.IdCanton == idCanton, cancelacion))
        {
            return null;
        }
        return await bd.Distritos.AsNoTracking()
            .Where(d => d.IdCanton == idCanton)
            .OrderBy(d => d.IdDistrito)
            .Select(d => new DistritoDto(d.IdDistrito, d.IdCanton, d.Nombre))
            .ToListAsync(cancelacion);
    }

    /// <inheritdoc />
    public async Task<UbicacionDto?> UbicacionDeDistritoAsync(int idDistrito, CancellationToken cancelacion = default) =>
        await bd.Distritos.AsNoTracking()
            .Where(d => d.IdDistrito == idDistrito)
            .Select(d => new UbicacionDto(
                d.Canton!.Provincia!.IdProvincia, d.Canton.Provincia.Nombre,
                d.Canton.IdCanton, d.Canton.Nombre,
                d.IdDistrito, d.Nombre))
            .SingleOrDefaultAsync(cancelacion);
}
