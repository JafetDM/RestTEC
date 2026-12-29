using Microsoft.EntityFrameworkCore;
using RestTEC.Api.Datos;
using RestTEC.Api.Datos.Entidades;

namespace RestTEC.Api.Tests.Unitarias;

/// <summary>
/// El modelo de EF Core se arma sin errores y con lo que exige DOCU §11, sin necesitar la BD
/// (EF Core arma el modelo sin conectarse).
/// </summary>
public sealed class ModeloEfTests
{
    private static RestTecDbContext Contexto() =>
        new(new DbContextOptionsBuilder<RestTecDbContext>().UseSqlServer("Server=127.0.0.1,1;Database=x").Options);

    [Fact]
    public void Empleado_declara_su_trigger_y_guarda_el_rol_como_texto()
    {
        using var bd = Contexto();
        var empleado = bd.Model.FindEntityType(typeof(EmpleadoEntidad))!;

        Assert.Equal("EMPLEADO", empleado.GetTableName());
        Assert.Contains(empleado.GetDeclaredTriggers(), t => t.GetDatabaseName() == "TR_EMPLEADO_Validar");
        Assert.Equal(typeof(string), empleado.FindProperty(nameof(EmpleadoEntidad.Rol))!.GetProviderClrType());
    }

    [Fact]
    public void Telefonos_tienen_llave_compuesta()
    {
        using var bd = Contexto();

        var llaveEmpleado = bd.Model.FindEntityType(typeof(TelefonoEmpleado))!.FindPrimaryKey()!;
        var llaveCliente = bd.Model.FindEntityType(typeof(TelefonoCliente))!.FindPrimaryKey()!;

        Assert.Equal(["IdEmpleado", "Telefono"], llaveEmpleado.Properties.Select(p => p.Name));
        Assert.Equal(["Cedula", "Telefono"], llaveCliente.Properties.Select(p => p.Name));
    }
}
