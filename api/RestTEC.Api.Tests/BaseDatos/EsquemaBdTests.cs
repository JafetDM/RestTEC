using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata;

namespace RestTEC.Api.Tests.BaseDatos;

/// <summary>
/// Las entidades se escriben a mano (D-71): estas pruebas comparan el modelo de EF Core con el esquema
/// real de la BD, para que un nombre mal escrito falle aquí y no con una excepción en la defensa.
/// </summary>
public sealed class EsquemaBdTests
{
    private sealed record ColumnaBd(string Tabla, string Columna, bool AceptaNulos);

    [FactBd]
    public async Task Cada_tabla_y_columna_mapeada_existe_con_la_misma_nulabilidad()
    {
        await using var bd = BdDesarrollo.CrearContexto();
        var columnas = (await bd.Database
                .SqlQueryRaw<ColumnaBd>(
                    "SELECT TABLE_NAME AS Tabla, COLUMN_NAME AS Columna, " +
                    "CAST(CASE WHEN IS_NULLABLE = 'YES' THEN 1 ELSE 0 END AS BIT) AS AceptaNulos " +
                    "FROM INFORMATION_SCHEMA.COLUMNS")
                .ToListAsync())
            .ToDictionary(c => (c.Tabla.ToUpperInvariant(), c.Columna.ToUpperInvariant()));

        var errores = new List<string>();
        foreach (var entidad in bd.Model.GetEntityTypes())
        {
            var tabla = entidad.GetTableName()!;
            var objeto = StoreObjectIdentifier.Table(tabla);
            foreach (var propiedad in entidad.GetProperties())
            {
                var columna = propiedad.GetColumnName(objeto)!;
                if (!columnas.TryGetValue((tabla.ToUpperInvariant(), columna.ToUpperInvariant()), out var enBd))
                {
                    errores.Add($"{entidad.ClrType.Name}.{propiedad.Name}: no existe {tabla}.{columna}");
                }
                else if (enBd.AceptaNulos != propiedad.IsNullable)
                {
                    errores.Add($"{entidad.ClrType.Name}.{propiedad.Name}: en la BD {(enBd.AceptaNulos ? "acepta" : "no acepta")} NULL");
                }
            }
        }

        Assert.True(errores.Count == 0, string.Join(Environment.NewLine, errores));
    }

    private sealed record TriggerBd(string Tabla, string Trigger);

    [FactBd]
    public async Task Toda_tabla_mapeada_con_triggers_los_declara_con_HasTrigger()
    {
        await using var bd = BdDesarrollo.CrearContexto();
        var triggers = await bd.Database
            .SqlQueryRaw<TriggerBd>(
                "SELECT t.name AS Tabla, tr.name AS [Trigger] FROM sys.triggers tr JOIN sys.tables t ON t.object_id = tr.parent_id")
            .ToListAsync();

        var faltan = new List<string>();
        foreach (var entidad in bd.Model.GetEntityTypes())
        {
            var tabla = entidad.GetTableName()!;
            var declarados = entidad.GetDeclaredTriggers().Select(t => t.GetDatabaseName()).ToHashSet(StringComparer.OrdinalIgnoreCase);
            faltan.AddRange(triggers
                .Where(t => t.Tabla.Equals(tabla, StringComparison.OrdinalIgnoreCase) && !declarados.Contains(t.Trigger))
                .Select(t => $"{entidad.ClrType.Name}: falta HasTrigger(\"{t.Trigger}\")"));
        }

        Assert.True(faltan.Count == 0, string.Join(Environment.NewLine, faltan));
    }
}
