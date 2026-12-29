/*
  RestTEC: triggers de SQL Server (US01, AB#116).

  Refuerzan en la BD las reglas que un CHECK, UNIQUE o FK no pueden expresar
  porque involucran varias filas o varias tablas (docu/DOCU.md §9 y §11).
  La web y la API también las validan; el trigger es la última barrera.

  Cómo funcionan:
  - Todos son AFTER: se ejecutan después del INSERT/UPDATE/DELETE, todavía
    dentro de la misma transacción. Si encuentran un problema, lanzan THROW y
    SQL Server revierte la instrucción completa (también lo que hizo un CASCADE).
  - Dentro del trigger existen dos tablas temporales:
      inserted = filas nuevas (INSERT) o con sus valores nuevos (UPDATE)
      deleted  = filas borradas (DELETE) o con sus valores viejos (UPDATE)
    Una instrucción puede afectar muchas filas a la vez, así que los triggers
    revisan conjuntos (EXISTS / JOIN), nunca "la fila" suponiendo que es una.
  - UPDATE(columna) indica si la instrucción tocó esa columna; se usa para no
    revisar de más (p. ej. cambiar el Estado de un pedido no revisa traslapes).

  Códigos de error propios (la API los traduce a 409 Conflict con un mensaje amigable):
    50001  Plato predeterminado: no se puede eliminar del catálogo.
    50002  Plato predeterminado: no se puede cambiar su nombre ni la marca.
    50003  Ya existe un restaurante en ese distrito.
    50004  El gerente debe tener rol ADMIN y trabajar en ese restaurante.
    50005  El chef debe tener rol CHEF y trabajar en el restaurante del pedido.
    50006  Los comensales superan la capacidad de la mesa.
    50007  La mesa ya está ocupada en ese periodo (incluye el margen de limpieza).
    50008  La capacidad de las mesas supera la del restaurante.
    50009  Facturación: el plato no está en el pedido o se factura más de lo pedido.
    50010  Consecutivo de factura repetido en el restaurante.
    50011  Precio y costo de un plato en un pedido no se pueden modificar.

  NOTA para la API (EF Core): las tablas con triggers deben declararse con
  .HasTrigger("nombre") en el modelo; si no, EF Core usa OUTPUT en el INSERT
  y SQL Server lo rechaza en tablas con triggers.
*/
USE RestTEC;
GO

/* ------------------------------------------------------------------
   PLATO: los predeterminados (D-29, D-31)
   ------------------------------------------------------------------ */

-- 50001: no se borran del catálogo. Quitarlos del menú (DELETE en OFRECE) sí se permite.
CREATE OR ALTER TRIGGER TR_PLATO_NoBorrarPredeterminados
ON PLATO AFTER DELETE
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM deleted WHERE Es_predeterminado = 1)
        THROW 50001, N'Los platos predeterminados no se pueden eliminar del catálogo.', 1;
END;
GO

-- 50002: la marca Es_predeterminado no cambia nunca (solo el script 02 crea
-- predeterminados), y un predeterminado no cambia de nombre. Sin esto, la regla
-- anterior se saltaría en dos pasos: quitar la marca y luego borrar.
CREATE OR ALTER TRIGGER TR_PLATO_ProtegerPredeterminados
ON PLATO AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    -- INSERT: deleted está vacía. Un plato nuevo no puede nacer predeterminado.
    IF NOT EXISTS (SELECT 1 FROM deleted)
    BEGIN
        IF EXISTS (SELECT 1 FROM inserted WHERE Es_predeterminado = 1)
            THROW 50002, N'No se pueden crear platos predeterminados nuevos.', 1;
        RETURN;
    END;

    -- UPDATE: se comparan valores viejos (deleted) con nuevos (inserted).
    IF EXISTS (
        SELECT 1
        FROM deleted d
        JOIN inserted i ON i.Id_plato = d.Id_plato
        WHERE i.Es_predeterminado <> d.Es_predeterminado
           OR (d.Es_predeterminado = 1 AND i.Nombre <> d.Nombre)
    )
        THROW 50002, N'No se puede cambiar el nombre de un plato predeterminado ni su marca de predeterminado.', 1;
END;
GO

/* ------------------------------------------------------------------
   RESTAURANTE, UBICACION y EMPLEADO
   ------------------------------------------------------------------ */

CREATE OR ALTER TRIGGER TR_RESTAURANTE_Validar
ON RESTAURANTE AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    -- 50003: un solo restaurante por distrito. El distrito está en UBICACION,
    -- así que se cuentan los restaurantes por distrito (solo en los distritos tocados).
    IF UPDATE(Id_ubicacion) AND EXISTS (
        SELECT u.Id_distrito
        FROM RESTAURANTE r
        JOIN UBICACION u ON u.Id_ubicacion = r.Id_ubicacion
        WHERE u.Id_distrito IN (SELECT u2.Id_distrito
                                FROM inserted i
                                JOIN UBICACION u2 ON u2.Id_ubicacion = i.Id_ubicacion)
        GROUP BY u.Id_distrito
        HAVING COUNT(*) > 1
    )
        THROW 50003, N'Ya existe un restaurante en ese distrito.', 1;

    -- 50004: el gerente es ADMIN y trabaja en este restaurante. Se acepta que
    -- su Id_restaurante esté vacío por un momento: al crear un restaurante, el
    -- admin se inserta sin restaurante, luego el restaurante y al final se le
    -- asigna (la FK circular, ver 01-esquema.sql). La API hace los tres pasos
    -- en una transacción.
    IF UPDATE(Id_gerente) AND EXISTS (
        SELECT 1
        FROM inserted i
        JOIN EMPLEADO e ON e.Id_empleado = i.Id_gerente
        WHERE e.Rol <> 'ADMIN'
           OR (e.Id_restaurante IS NOT NULL AND e.Id_restaurante <> i.Id_restaurante)
    )
        THROW 50004, N'El gerente debe tener rol ADMIN y trabajar en ese restaurante.', 1;

    -- 50008: no se puede bajar la capacidad por debajo de la suma de sus mesas.
    IF UPDATE(Capacidad) AND EXISTS (
        SELECT 1
        FROM inserted i
        WHERE i.Capacidad < (SELECT COALESCE(SUM(m.Capacidad), 0)
                             FROM MESA m
                             WHERE m.Id_restaurante = i.Id_restaurante)
    )
        THROW 50008, N'La capacidad del restaurante no puede ser menor que la suma de la capacidad de sus mesas.', 1;
END;
GO

-- 50003 desde el otro lado: si cambia el distrito de una ubicación que usa un
-- restaurante, también se podría romper la regla.
CREATE OR ALTER TRIGGER TR_UBICACION_UnRestaurantePorDistrito
ON UBICACION AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    IF UPDATE(Id_distrito) AND EXISTS (
        SELECT u.Id_distrito
        FROM RESTAURANTE r
        JOIN UBICACION u ON u.Id_ubicacion = r.Id_ubicacion
        WHERE u.Id_distrito IN (SELECT Id_distrito FROM inserted)
        GROUP BY u.Id_distrito
        HAVING COUNT(*) > 1
    )
        THROW 50003, N'Ya existe un restaurante en ese distrito.', 1;
END;
GO

-- Las reglas de gerente y chef también se pueden romper cambiando al EMPLEADO.
CREATE OR ALTER TRIGGER TR_EMPLEADO_Validar
ON EMPLEADO AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    -- 50004: un gerente no puede dejar de ser ADMIN ni pasar a otro restaurante.
    IF (UPDATE(Rol) OR UPDATE(Id_restaurante)) AND EXISTS (
        SELECT 1
        FROM inserted i
        JOIN RESTAURANTE r ON r.Id_gerente = i.Id_empleado
        WHERE i.Rol <> 'ADMIN'
           OR (i.Id_restaurante IS NOT NULL AND i.Id_restaurante <> r.Id_restaurante)
    )
        THROW 50004, N'El gerente debe tener rol ADMIN y trabajar en ese restaurante.', 1;

    -- 50005: un chef con pedidos sin entregar no puede cambiar de rol ni de restaurante.
    IF (UPDATE(Rol) OR UPDATE(Id_restaurante)) AND EXISTS (
        SELECT 1
        FROM inserted i
        JOIN PEDIDO p ON p.Id_chef = i.Id_empleado
        WHERE p.Estado <> 'ENTREGADO'
          AND (i.Rol <> 'CHEF' OR i.Id_restaurante IS NULL OR i.Id_restaurante <> p.Id_restaurante)
    )
        THROW 50005, N'El chef tiene pedidos sin entregar en su restaurante: no puede cambiar de rol ni de restaurante.', 1;
END;
GO

/* ------------------------------------------------------------------
   MESA
   ------------------------------------------------------------------ */

-- 50008: la suma de la capacidad de las mesas no supera la del restaurante.
CREATE OR ALTER TRIGGER TR_MESA_Capacidad
ON MESA AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (
        SELECT 1
        FROM RESTAURANTE r
        WHERE r.Id_restaurante IN (SELECT Id_restaurante FROM inserted)
          AND r.Capacidad < (SELECT SUM(m.Capacidad) FROM MESA m WHERE m.Id_restaurante = r.Id_restaurante)
    )
        THROW 50008, N'La suma de la capacidad de las mesas supera la capacidad del restaurante.', 1;
END;
GO

/* ------------------------------------------------------------------
   PEDIDO
   ------------------------------------------------------------------ */

CREATE OR ALTER TRIGGER TR_PEDIDO_Validar
ON PEDIDO AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    -- 50006: los comensales caben en la mesa.
    IF (UPDATE(Comensales) OR UPDATE(Numero_mesa) OR UPDATE(Id_restaurante)) AND EXISTS (
        SELECT 1
        FROM inserted i
        JOIN MESA m ON m.Id_restaurante = i.Id_restaurante AND m.Numero = i.Numero_mesa
        WHERE i.Comensales > m.Capacidad
    )
        THROW 50006, N'La cantidad de comensales supera la capacidad de la mesa.', 1;

    -- 50005: el chef tiene rol CHEF y trabaja en el restaurante del pedido.
    IF (UPDATE(Id_chef) OR UPDATE(Id_restaurante)) AND EXISTS (
        SELECT 1
        FROM inserted i
        JOIN EMPLEADO e ON e.Id_empleado = i.Id_chef
        WHERE e.Rol <> 'CHEF' OR e.Id_restaurante IS NULL OR e.Id_restaurante <> i.Id_restaurante
    )
        THROW 50005, N'El chef debe tener rol CHEF y trabajar en el restaurante del pedido.', 1;

    -- 50007: dos pedidos de la misma mesa no se traslapan, contando el margen
    -- de limpieza de 15 min (D-70). Dos intervalos [a1, b1) y [a2, b2) se
    -- traslapan si a1 < b2 y a2 < b1; aquí cada fin se alarga 15 min.
    -- Como el trigger es AFTER, las filas nuevas ya están en PEDIDO: también se
    -- detecta si un mismo INSERT trae dos pedidos que chocan entre sí.
    -- El margen está fijo en 15: si cambia en la configuración de la API,
    -- hay que cambiarlo también aquí.
    IF (UPDATE(Inicio_ocupacion) OR UPDATE(Fin_ocupacion) OR UPDATE(Numero_mesa) OR UPDATE(Id_restaurante)) AND EXISTS (
        SELECT 1
        FROM inserted i
        JOIN PEDIDO p
          ON  p.Id_restaurante = i.Id_restaurante
          AND p.Numero_mesa    = i.Numero_mesa
          AND p.Id_pedido     <> i.Id_pedido
        WHERE p.Inicio_ocupacion < DATEADD(MINUTE, 15, i.Fin_ocupacion)
          AND i.Inicio_ocupacion < DATEADD(MINUTE, 15, p.Fin_ocupacion)
    )
        THROW 50007, N'La mesa ya está ocupada en ese periodo (incluye 15 minutos de limpieza entre pedidos).', 1;
END;
GO

/* ------------------------------------------------------------------
   INCLUYE
   ------------------------------------------------------------------ */

CREATE OR ALTER TRIGGER TR_INCLUYE_Validar
ON INCLUYE AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    -- 50011: precio y costo se copiaron de OFRECE al crear el pedido y quedan congelados.
    IF (UPDATE(Precio_unitario) OR UPDATE(Costo_unitario)) AND EXISTS (
        SELECT 1
        FROM inserted i
        JOIN deleted d ON d.Id_pedido = i.Id_pedido AND d.Id_plato = i.Id_plato
        WHERE i.Precio_unitario <> d.Precio_unitario OR i.Costo_unitario <> d.Costo_unitario
    )
        THROW 50011, N'El precio y el costo de un plato en un pedido no se pueden modificar.', 1;

    -- 50009: no se puede bajar la cantidad pedida por debajo de lo ya facturado.
    IF UPDATE(Cantidad) AND EXISTS (
        SELECT 1
        FROM inserted i
        WHERE i.Cantidad < (SELECT COALESCE(SUM(dt.Cantidad), 0)
                            FROM DETALLA dt
                            JOIN FACTURA f ON f.Id_factura = dt.Id_factura
                            WHERE f.Id_pedido = i.Id_pedido AND dt.Id_plato = i.Id_plato)
    )
        THROW 50009, N'La cantidad pedida no puede ser menor que la cantidad ya facturada.', 1;
END;
GO

/* ------------------------------------------------------------------
   FACTURA y DETALLA
   ------------------------------------------------------------------ */

-- 50010: Consecutivo único por restaurante (FACTURA -> PEDIDO -> restaurante).
-- La API calcula el siguiente (MAX + 1 del restaurante) dentro de una
-- transacción; el trigger garantiza que nunca quede repetido.
CREATE OR ALTER TRIGGER TR_FACTURA_Consecutivo
ON FACTURA AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    IF (UPDATE(Consecutivo) OR UPDATE(Id_pedido)) AND EXISTS (
        SELECT p.Id_restaurante, f.Consecutivo
        FROM FACTURA f
        JOIN PEDIDO p ON p.Id_pedido = f.Id_pedido
        WHERE p.Id_restaurante IN (SELECT p2.Id_restaurante
                                   FROM inserted i
                                   JOIN PEDIDO p2 ON p2.Id_pedido = i.Id_pedido)
        GROUP BY p.Id_restaurante, f.Consecutivo
        HAVING COUNT(*) > 1
    )
        THROW 50010, N'Ese consecutivo de factura ya existe en el restaurante.', 1;
END;
GO

-- 50009: solo se facturan platos del pedido, y la suma facturada de un plato
-- en todas las facturas del pedido no supera lo pedido en INCLUYE.
CREATE OR ALTER TRIGGER TR_DETALLA_Validar
ON DETALLA AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (
        SELECT 1
        FROM inserted i
        JOIN FACTURA f ON f.Id_factura = i.Id_factura
        WHERE NOT EXISTS (SELECT 1 FROM INCLUYE inc
                          WHERE inc.Id_pedido = f.Id_pedido AND inc.Id_plato = i.Id_plato)
    )
        THROW 50009, N'El plato no forma parte del pedido de esta factura.', 1;

    IF EXISTS (
        SELECT 1
        FROM (SELECT DISTINCT f.Id_pedido, i.Id_plato
              FROM inserted i
              JOIN FACTURA f ON f.Id_factura = i.Id_factura) x
        JOIN INCLUYE inc ON inc.Id_pedido = x.Id_pedido AND inc.Id_plato = x.Id_plato
        WHERE inc.Cantidad < (SELECT SUM(dt.Cantidad)
                              FROM DETALLA dt
                              JOIN FACTURA f2 ON f2.Id_factura = dt.Id_factura
                              WHERE f2.Id_pedido = x.Id_pedido AND dt.Id_plato = x.Id_plato)
    )
        THROW 50009, N'La cantidad facturada del plato supera la cantidad pedida.', 1;
END;
GO
