using System.Text.RegularExpressions;

namespace RestTEC.Api.Errores;

/// <summary>
/// Mensajes en español para cada restricción con nombre de <c>db/sqlserver/01-esquema.sql</c> (D-72).
/// No dependen del motor: PostgreSQL usará los mismos nombres. Si se agrega una restricción al
/// esquema, agregar aquí su mensaje (si no, se usa uno general).
/// </summary>
public static partial class MensajesRestricciones
{
    /// <summary>Valor repetido en una llave primaria o UNIQUE.</summary>
    private static readonly Dictionary<string, string> Repetidos = new(StringComparer.OrdinalIgnoreCase)
    {
        ["UQ_PROVINCIA_Nombre"] = "Ya existe una provincia con ese nombre.",
        ["UQ_CANTON_Nombre"] = "Ya existe un cantón con ese nombre en la provincia.",
        ["UQ_DISTRITO_Nombre"] = "Ya existe un distrito con ese nombre en el cantón.",
        ["UQ_CATEGORIA_Nombre"] = "Ya existe una categoría con ese nombre.",
        ["UQ_INGREDIENTE_Nombre"] = "Ya existe un ingrediente con ese nombre.",
        ["UQ_PLATO_Nombre"] = "Ya existe un plato con ese nombre.",
        ["UQ_EMPLEADO_Correo"] = "Ese correo ya está registrado para otro empleado.",
        ["UQ_RESTAURANTE_Id_ubicacion"] = "Esa ubicación ya pertenece a otro restaurante.",
        ["UQ_RESTAURANTE_Id_gerente"] = "Ese empleado ya es gerente de otro restaurante.",
        ["UQ_CLIENTE_Correo"] = "Ese correo ya está registrado.",
        ["PK_CLIENTE"] = "Esa cédula ya está registrada.",
        ["PK_TELEFONO_EMPLEADO"] = "Ese teléfono ya está registrado para el empleado.",
        ["PK_TELEFONO_CLIENTE"] = "Ese teléfono ya está registrado para el cliente.",
        ["PK_TELEFONO_RESTAURANTE"] = "Ese teléfono ya está registrado para el restaurante.",
        ["PK_MESA"] = "Ya existe una mesa con ese número en el restaurante.",
        ["PK_OFRECE"] = "Ese plato ya está en el menú del restaurante.",
        ["PK_PERTENECE"] = "El plato ya tiene esa categoría.",
        ["PK_CONTIENE"] = "El plato ya tiene ese ingrediente.",
        ["PK_INCLUYE"] = "Ese plato ya está en el pedido.",
        ["PK_DETALLA"] = "Ese plato ya está en la factura.",
        ["PK_RESIDE"] = "Esa dirección ya está registrada para el empleado.",
        ["PK_REGISTRA"] = "Esa dirección ya está registrada para el cliente.",
    };

    /// <summary>Valor que no cumple un CHECK.</summary>
    private static readonly Dictionary<string, string> Invalidos = new(StringComparer.OrdinalIgnoreCase)
    {
        ["CK_PLATO_Calorias"] = "Las calorías no pueden ser negativas.",
        ["CK_PLATO_Tiempo_preparacion"] = "El tiempo de preparación debe ser mayor que cero.",
        ["CK_EMPLEADO_Rol"] = "El rol debe ser DUENO, ADMIN o CHEF.",
        ["CK_EMPLEADO_Salario"] = "El salario no puede ser negativo.",
        ["CK_EMPLEADO_Correo"] = "El correo no tiene un formato válido.",
        ["CK_EMPLEADO_Dueno_sin_restaurante"] = "El Dueño no se asigna a un restaurante.",
        ["CK_TELEFONO_EMPLEADO_Formato"] = MensajeTelefono,
        ["CK_RESTAURANTE_Capacidad"] = "La capacidad del restaurante debe ser mayor que cero.",
        ["CK_TELEFONO_RESTAURANTE_Formato"] = MensajeTelefono,
        ["CK_MESA_Numero"] = "El número de mesa debe ser mayor que cero.",
        ["CK_MESA_Capacidad"] = "La capacidad de la mesa debe ser mayor que cero.",
        ["CK_OFRECE_Costo"] = "El costo no puede ser negativo.",
        ["CK_OFRECE_Precio"] = "El precio no puede ser negativo.",
        ["CK_CLIENTE_Cedula"] = "La cédula debe tener solo dígitos, al menos 9.",
        ["CK_CLIENTE_Correo"] = "El correo no tiene un formato válido.",
        ["CK_TELEFONO_CLIENTE_Formato"] = MensajeTelefono,
        ["CK_PEDIDO_Comensales"] = "Debe haber al menos un comensal.",
        ["CK_PEDIDO_Estado"] = "El estado del pedido no es válido.",
        ["CK_PEDIDO_Modalidad"] = "La modalidad debe ser AHORA o RESERVA.",
        ["CK_PEDIDO_Periodo"] = "El fin de la ocupación debe ser posterior al inicio.",
        ["CK_PEDIDO_Ahora"] = "En la modalidad Ahora, la ocupación empieza a la hora del pedido.",
        ["CK_INCLUYE_Cantidad"] = "La cantidad del plato debe ser mayor que cero.",
        ["CK_INCLUYE_Precio_unitario"] = "El precio no puede ser negativo.",
        ["CK_INCLUYE_Costo_unitario"] = "El costo no puede ser negativo.",
        ["CK_INCLUYE_Tiempo_estimado"] = "El tiempo estimado debe ser mayor que cero.",
        ["CK_FACTURA_Consecutivo"] = "El consecutivo de la factura debe ser mayor que cero.",
        ["CK_DETALLA_Cantidad"] = "La cantidad facturada debe ser mayor que cero.",
    };

    private const string MensajeTelefono = "El teléfono solo puede tener dígitos, espacios, guiones y '+', con al menos 8 caracteres.";

    /// <summary>
    /// Llaves foráneas: a qué fila apuntan (con artículo) y qué impide borrarla. El nombre de la FK no
    /// siempre dice la tabla padre (FK_PEDIDO_CHEF apunta a EMPLEADO), por eso se escribe cada una.
    /// </summary>
    private static readonly Dictionary<string, (string Padre, string Motivo)> Foraneas = new(StringComparer.OrdinalIgnoreCase)
    {
        ["FK_CANTON_PROVINCIA"] = ("la provincia", "tiene cantones"),
        ["FK_DISTRITO_CANTON"] = ("el cantón", "tiene distritos"),
        ["FK_UBICACION_DISTRITO"] = ("el distrito", "hay direcciones registradas en él"),
        ["FK_PERTENECE_PLATO"] = ("el plato", "tiene categorías"),
        ["FK_PERTENECE_CATEGORIA"] = ("la categoría", "hay platos en esa categoría"),
        ["FK_CONTIENE_PLATO"] = ("el plato", "tiene ingredientes"),
        ["FK_CONTIENE_INGREDIENTE"] = ("el ingrediente", "hay platos que lo usan"),
        ["FK_TELEFONO_EMPLEADO_EMPLEADO"] = ("el empleado", "tiene teléfonos"),
        ["FK_RESIDE_EMPLEADO"] = ("el empleado", "tiene direcciones"),
        ["FK_RESIDE_UBICACION"] = ("la ubicación", "hay empleados con esa dirección"),
        ["FK_RESTAURANTE_UBICACION"] = ("la ubicación", "pertenece a un restaurante"),
        ["FK_RESTAURANTE_GERENTE"] = ("el gerente", "es gerente de un restaurante"),
        ["FK_EMPLEADO_RESTAURANTE"] = ("el restaurante", "tiene empleados asignados"),
        ["FK_TELEFONO_RESTAURANTE_RESTAURANTE"] = ("el restaurante", "tiene teléfonos"),
        ["FK_MESA_RESTAURANTE"] = ("el restaurante", "tiene mesas"),
        ["FK_OFRECE_RESTAURANTE"] = ("el restaurante", "tiene platos en su menú"),
        ["FK_OFRECE_PLATO"] = ("el plato", "está en el menú de algún restaurante"),
        ["FK_TELEFONO_CLIENTE_CLIENTE"] = ("el cliente", "tiene teléfonos"),
        ["FK_REGISTRA_CLIENTE"] = ("el cliente", "tiene direcciones"),
        ["FK_REGISTRA_UBICACION"] = ("la ubicación", "hay clientes con esa dirección"),
        ["FK_PEDIDO_CLIENTE"] = ("el cliente", "tiene pedidos"),
        ["FK_PEDIDO_MESA"] = ("la mesa", "tiene pedidos"),
        ["FK_PEDIDO_CHEF"] = ("el chef", "tiene pedidos asignados"),
        ["FK_INCLUYE_PEDIDO"] = ("el pedido", "tiene platos"),
        ["FK_INCLUYE_PLATO"] = ("el plato", "está en pedidos"),
        ["FK_FACTURA_PEDIDO"] = ("el pedido", "tiene facturas"),
        ["FK_DETALLA_FACTURA"] = ("la factura", "tiene platos"),
        ["FK_DETALLA_PLATO"] = ("el plato", "está en facturas"),
    };

    /// <summary>Indica si la restricción tiene un mensaje propio (lo usa la prueba que recorre el esquema).</summary>
    public static bool TieneMensaje(string restriccion) =>
        Repetidos.ContainsKey(restriccion) || Invalidos.ContainsKey(restriccion) || Foraneas.ContainsKey(restriccion);

    /// <summary>Primer nombre de restricción (PK_, FK_, UQ_, CK_) que aparece en un mensaje del motor.</summary>
    public static string? ExtraerNombre(string mensajeMotor) =>
        NombreRestriccion().Match(mensajeMotor) is { Success: true } m ? m.Value : null;

    /// <summary>Valor repetido en PK o UNIQUE → 409.</summary>
    public static ErrorTraducido Repetido(string? restriccion) => new(
        StatusCodes.Status409Conflict,
        restriccion is not null && Repetidos.TryGetValue(restriccion, out var mensaje) ? mensaje : "Ya existe un registro con esos datos.",
        restriccion ?? "REPETIDO");

    /// <summary>Valor que no cumple un CHECK → 400.</summary>
    public static ErrorTraducido Invalido(string? restriccion) => new(
        StatusCodes.Status400BadRequest,
        restriccion is not null && Invalidos.TryGetValue(restriccion, out var mensaje) ? mensaje : "Algún dato no tiene un valor válido.",
        restriccion ?? "INVALIDO");

    /// <summary>Se apunta a una fila que no existe (INSERT o UPDATE de la tabla hija) → 400.</summary>
    public static ErrorTraducido NoExiste(string? restriccion)
    {
        var mensaje = restriccion is not null && Foraneas.TryGetValue(restriccion, out var fk)
            ? $"No existe {fk.Padre} {(fk.Padre.StartsWith("la ") ? "indicada" : "indicado")}."
            : "Algún dato relacionado no existe.";
        return new(StatusCodes.Status400BadRequest, mensaje, restriccion ?? "NO_EXISTE");
    }

    /// <summary>Se intenta borrar una fila que otras usan (DELETE de la tabla padre) → 409.</summary>
    public static ErrorTraducido EnUso(string? restriccion)
    {
        var mensaje = restriccion is not null && Foraneas.TryGetValue(restriccion, out var fk)
            ? $"No se puede eliminar {fk.Padre}: {fk.Motivo}."
            : "No se puede eliminar porque otros datos dependen de él.";
        return new(StatusCodes.Status409Conflict, mensaje, restriccion ?? "EN_USO");
    }

    [GeneratedRegex(@"\b(PK|FK|UQ|CK)_[A-Za-z0-9_]+", RegexOptions.IgnoreCase)]
    private static partial Regex NombreRestriccion();
}
