using RestTEC.Api.Contratos;
using RestTEC.Api.Servicios;

namespace RestTEC.Api.Tests.BaseDatos;

/// <summary>Catálogos sobre los datos oficiales de 02-datos-iniciales.sql.</summary>
public sealed class CatalogoServiceBdTests
{
    [FactBd]
    public async Task Provincias_en_orden_oficial()
    {
        await using var bd = BdDesarrollo.CrearContexto();

        var provincias = await new CatalogoService(bd).ProvinciasAsync();

        Assert.Equal(["San José", "Alajuela", "Cartago", "Heredia", "Guanacaste", "Puntarenas", "Limón"],
            provincias.Select(p => p.Nombre));
    }

    [FactBd]
    public async Task Cantones_y_distritos_se_filtran_por_su_padre()
    {
        await using var bd = BdDesarrollo.CrearContexto();
        var servicio = new CatalogoService(bd);

        var cantones = (await servicio.CantonesAsync(3))!;
        var distritos = (await servicio.DistritosAsync(301))!;

        Assert.Equal(new CantonDto(301, 3, "Cartago"), cantones[0]);
        Assert.All(cantones, c => Assert.Equal(3, c.IdProvincia));
        Assert.Equal(new DistritoDto(30101, 301, "Oriental"), distritos[0]);
        Assert.All(distritos, d => Assert.Equal(301, d.IdCanton));
    }

    [FactBd]
    public async Task Recorrer_la_cascada_llega_a_todos_los_cantones_y_distritos()
    {
        await using var bd = BdDesarrollo.CrearContexto();
        var servicio = new CatalogoService(bd);

        var cantones = 0;
        var distritos = 0;
        foreach (var provincia in await servicio.ProvinciasAsync())
        {
            foreach (var canton in (await servicio.CantonesAsync(provincia.IdProvincia))!)
            {
                cantones++;
                distritos += (await servicio.DistritosAsync(canton.IdCanton))!.Count;
            }
        }

        // Los mismos totales que cargó 02-datos-iniciales.sql: ningún cantón ni distrito queda fuera.
        Assert.Equal(bd.Cantones.Count(), cantones);
        Assert.Equal(bd.Distritos.Count(), distritos);
        Assert.Equal(84, cantones);
    }

    [FactBd]
    public async Task Distrito_trae_su_canton_y_su_provincia()
    {
        await using var bd = BdDesarrollo.CrearContexto();

        var ubicacion = await new CatalogoService(bd).UbicacionDeDistritoAsync(11501);

        Assert.Equal(new UbicacionDto(1, "San José", 115, "Montes de Oca", 11501, "San Pedro"), ubicacion);
    }

    [FactBd]
    public async Task Lo_que_no_existe_devuelve_null()
    {
        await using var bd = BdDesarrollo.CrearContexto();
        var servicio = new CatalogoService(bd);

        Assert.Null(await servicio.CantonesAsync(99));
        Assert.Null(await servicio.DistritosAsync(999));
        Assert.Null(await servicio.UbicacionDeDistritoAsync(99999));
    }
}
