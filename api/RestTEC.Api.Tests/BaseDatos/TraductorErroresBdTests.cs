using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using RestTEC.Api.Errores;

namespace RestTEC.Api.Tests.BaseDatos;

/// <summary>
/// Provoca cada tipo de error en SQL Server real y revisa la traducción. Cada caso corre dentro de una
/// transacción que se deshace al terminar: la BD queda igual.
/// </summary>
public sealed class TraductorErroresBdTests
{
    private static readonly TraductorErroresSqlServer Traductor = new();

    /// <summary>Ejecuta el SQL en una transacción que se deshace y devuelve la traducción del error.</summary>
    private static async Task<ErrorTraducido> ErrorDe(string sql)
    {
        await using var bd = BdDesarrollo.CrearContexto();
        await using var transaccion = await bd.Database.BeginTransactionAsync();
        var e = await Assert.ThrowsAsync<SqlException>(() => bd.Database.ExecuteSqlRawAsync(sql));
        return Assert.IsType<ErrorTraducido>(Traductor.Traducir(e));
    }

    [FactBd]
    public async Task Trigger_da_409_con_el_mensaje_del_trigger()
    {
        var error = await ErrorDe("UPDATE PLATO SET Nombre = N'Gallo pinto especial' WHERE Nombre = N'Gallo pinto'");
        Assert.Equal((409, "50002", "No se puede cambiar el nombre de un plato predeterminado ni su marca de predeterminado."),
            (error.Estado, error.Codigo, error.Mensaje));
    }

    [FactBd]
    public async Task Borrar_un_predeterminado_con_pedidos_lo_frena_la_llave_foranea_antes_que_el_trigger()
    {
        // Los triggers AFTER corren después de revisar las FK: como Gallo pinto está en pedidos, la FK
        // de INCLUYE responde primero. Igual es un 409 con un mensaje claro.
        var error = await ErrorDe("DELETE FROM PLATO WHERE Nombre = N'Gallo pinto'");
        Assert.Equal((409, "No se puede eliminar el plato: está en pedidos."), (error.Estado, error.Mensaje));
    }

    [FactBd]
    public async Task Correo_repetido_da_409()
    {
        var error = await ErrorDe("UPDATE CLIENTE SET Correo = 'cliente@resttec.test' WHERE Cedula <> '123456789'");
        Assert.Equal((409, "UQ_CLIENTE_Correo", "Ese correo ya está registrado."), (error.Estado, error.Codigo, error.Mensaje));
    }

    [FactBd]
    public async Task Cedula_repetida_da_409()
    {
        var error = await ErrorDe(
            "INSERT INTO CLIENTE (Cedula, Nombre1, Apellido1, Fecha_nacimiento, Correo, Contrasena) " +
            "VALUES ('123456789', N'X', N'Y', '2000-01-01', 'otro@resttec.test', 'x')");
        Assert.Equal((409, "PK_CLIENTE", "Esa cédula ya está registrada."), (error.Estado, error.Codigo, error.Mensaje));
    }

    [FactBd]
    public async Task Check_da_400()
    {
        var error = await ErrorDe(
            "INSERT INTO CLIENTE (Cedula, Nombre1, Apellido1, Fecha_nacimiento, Correo, Contrasena) " +
            "VALUES ('12AB', N'X', N'Y', '2000-01-01', 'otro@resttec.test', 'x')");
        Assert.Equal((400, "CK_CLIENTE_Cedula"), (error.Estado, error.Codigo));
    }

    [FactBd]
    public async Task Llave_foranea_a_algo_que_no_existe_da_400()
    {
        var error = await ErrorDe("INSERT INTO UBICACION (Senas, Id_distrito) VALUES (N'Prueba', 99999)");
        Assert.Equal((400, "FK_UBICACION_DISTRITO", "No existe el distrito indicado."), (error.Estado, error.Codigo, error.Mensaje));
    }

    [FactBd]
    public async Task Borrar_algo_que_otros_usan_da_409()
    {
        var error = await ErrorDe("DELETE FROM DISTRITO WHERE Id_distrito = 30101");
        Assert.Equal((409, "FK_UBICACION_DISTRITO", "No se puede eliminar el distrito: hay direcciones registradas en él."),
            (error.Estado, error.Codigo, error.Mensaje));
    }

    [FactBd]
    public async Task Error_dentro_de_SaveChanges_de_EF_Core_tambien_se_traduce()
    {
        // EF Core envuelve la SqlException en una DbUpdateException.
        await using var bd = BdDesarrollo.CrearContexto();
        await using var transaccion = await bd.Database.BeginTransactionAsync();
        var otro = await bd.Clientes.FirstAsync(c => c.Cedula != "123456789");
        otro.Correo = "cliente@resttec.test";

        var e = await Assert.ThrowsAsync<DbUpdateException>(() => bd.SaveChangesAsync());

        Assert.Equal("UQ_CLIENTE_Correo", Traductor.Traducir(e)?.Codigo);
    }

    [Fact]
    public async Task BD_apagada_da_503()
    {
        // No necesita Docker: el puerto 1 no tiene nada escuchando.
        await using var conexion = new SqlConnection("Server=127.0.0.1,1;Database=x;User Id=x;Password=x;Connect Timeout=1;TrustServerCertificate=True");
        var e = await Assert.ThrowsAsync<SqlException>(() => conexion.OpenAsync());

        var error = Traductor.Traducir(e);

        Assert.True(error is { Estado: 503, Codigo: "BD_NO_DISPONIBLE" }, $"SqlException.Number = {e.Number}");
    }
}
