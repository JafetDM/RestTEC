using System.Text.RegularExpressions;
using RestTEC.Api.Errores;

namespace RestTEC.Api.Tests.Unitarias;

public sealed class MensajesRestriccionesTests
{
    [Theory]
    [InlineData("Violation of UNIQUE KEY constraint 'UQ_EMPLEADO_Correo'. Cannot insert duplicate key in object 'dbo.EMPLEADO'.", "UQ_EMPLEADO_Correo")]
    [InlineData("The INSERT statement conflicted with the FOREIGN KEY constraint \"FK_UBICACION_DISTRITO\". The conflict occurred in database \"RestTEC\".", "FK_UBICACION_DISTRITO")]
    [InlineData("duplicate key value violates unique constraint \"uq_cliente_correo\"", "uq_cliente_correo")] // PostgreSQL (minúsculas)
    [InlineData("Un error sin restricción", null)]
    public void Extrae_el_nombre_de_la_restriccion_del_mensaje_del_motor(string mensaje, string? esperado)
    {
        var nombre = MensajesRestricciones.ExtraerNombre(mensaje);
        Assert.Equal(esperado, nombre is null ? null : nombre);
    }

    [Fact]
    public void Dato_repetido_es_409_con_mensaje_propio_o_general()
    {
        var conocido = MensajesRestricciones.Repetido("UQ_EMPLEADO_Correo");
        var desconocido = MensajesRestricciones.Repetido("UQ_NUEVA");

        Assert.Equal((409, "Ese correo ya está registrado para otro empleado.", "UQ_EMPLEADO_Correo"),
            (conocido.Estado, conocido.Mensaje, conocido.Codigo));
        Assert.Equal((409, "Ya existe un registro con esos datos."), (desconocido.Estado, desconocido.Mensaje));
    }

    [Fact]
    public void Llave_foranea_da_400_si_no_existe_y_409_si_esta_en_uso()
    {
        var noExiste = MensajesRestricciones.NoExiste("FK_UBICACION_DISTRITO");
        var noExisteFemenino = MensajesRestricciones.NoExiste("FK_PEDIDO_MESA");
        var enUso = MensajesRestricciones.EnUso("FK_MESA_RESTAURANTE");

        Assert.Equal((400, "No existe el distrito indicado."), (noExiste.Estado, noExiste.Mensaje));
        Assert.Equal("No existe la mesa indicada.", noExisteFemenino.Mensaje);
        Assert.Equal((409, "No se puede eliminar el restaurante: tiene mesas."), (enUso.Estado, enUso.Mensaje));
    }

    [Fact]
    public void Check_es_400()
    {
        var error = MensajesRestricciones.Invalido("CK_CLIENTE_Cedula");
        Assert.Equal((400, "La cédula debe tener solo dígitos, al menos 9."), (error.Estado, error.Mensaje));
    }

    /// <summary>
    /// Toda restricción UNIQUE, CHECK y FOREIGN KEY del esquema tiene un mensaje en español. Si alguien
    /// agrega una al script y olvida su mensaje, esta prueba lo dice.
    /// </summary>
    [Fact]
    public void Toda_restriccion_del_esquema_tiene_mensaje()
    {
        var esquema = File.ReadAllText(BuscarArchivo("db", "sqlserver", "01-esquema.sql"));
        var nombres = Regex.Matches(esquema, @"CONSTRAINT\s+((UQ|CK|FK)_\w+)").Select(m => m.Groups[1].Value).Distinct().ToList();

        Assert.NotEmpty(nombres);
        var sinMensaje = nombres.Where(n => !MensajesRestricciones.TieneMensaje(n)).ToList();
        Assert.True(sinMensaje.Count == 0, "Sin mensaje en MensajesRestricciones: " + string.Join(", ", sinMensaje));
    }

    private static string BuscarArchivo(params string[] partes)
    {
        for (var carpeta = new DirectoryInfo(AppContext.BaseDirectory); carpeta is not null; carpeta = carpeta.Parent)
        {
            var ruta = Path.Combine([carpeta.FullName, .. partes]);
            if (File.Exists(ruta))
            {
                return ruta;
            }
        }
        throw new FileNotFoundException(Path.Combine(partes));
    }
}
