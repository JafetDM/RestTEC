/*
  RestTEC: datos de prueba (US01, AB#116).

  Datos inventados para probar el sistema y para la defensa. NO van a producción.
  Se ejecuta después de 00 a 04: los triggers revisan cada fila, así que estos
  datos cumplen todas las reglas del modelo.

  Coinciden con los datos de prueba del Sprint 1 de la web y el móvil:
  mismos restaurantes, empleados (ids 2 a 16), mesas, clientes y pedidos activos
  (ids 1038 a 1045). Diferencias con la maqueta:
  - Las cédulas van sin guiones (1-1234-0567 -> 112340567), como valida el móvil.
  - Los distritos usan los códigos oficiales (ver 02-datos-iniciales.sql).
  - Los platos no predeterminados usan los ids 7 a 12 en todos los módulos.

  FECHAS RELATIVAS: todo se calcula a partir de la hora actual de Costa Rica al
  ejecutar el script (@ahora). Así, el día de la defensa los pedidos activos
  aparecen "de hace unos minutos" y el historial cubre los últimos 34 días.

  Contenido:
  - 4 restaurantes con sus mesas, teléfonos y menús (OFRECE).
  - 10 empleados más (gerentes ADMIN y chefs), con residencia y teléfonos.
  - 13 clientes (12 de los reportes de la web y el cliente de prueba del móvil).
  - 6 platos propios (ids 7 a 12), con categorías e ingredientes.
  - Historial: 34 pedidos entregados y facturados en Cartago Centro (uno por día,
    a la hora de almuerzo) y 4 en San Pedro. Dos se pagaron en dos facturas.
  - 8 pedidos activos en Cartago Centro (los de la web) y una reserva para mañana.
  Así los 4 reportes Top 10 tienen más de 10 filas para recortar.

  CONTRASEÑAS: todos los empleados y clientes usan el hash de la variable
  HASH_PRUEBA (el mismo que el Dueño en 02-datos-iniciales.sql).
*/
USE RestTEC;
GO
SET NOCOUNT ON;
SET XACT_ABORT ON;
BEGIN TRANSACTION;

-- Hora actual en Costa Rica (el contenedor está en UTC) y fecha de hoy.
DECLARE @ahora DATETIME2(0) = CAST(SYSDATETIMEOFFSET() AT TIME ZONE 'Central America Standard Time' AS DATETIME2(0));
DECLARE @hoy   DATETIME2(0) = CAST(CAST(@ahora AS DATE) AS DATETIME2(0));

/* ------------------------------------------------------------------
   Ubicaciones (la 1 es la del Dueño, creada en 02)
   2-5: restaurantes, 6-15: residencia de empleados, 16-28: clientes
   ------------------------------------------------------------------ */
SET IDENTITY_INSERT UBICACION ON;
INSERT INTO UBICACION (Id_ubicacion, Senas, Id_distrito) VALUES
    (2, N'Costado sur de las Ruinas de Santiago Apóstol', 30101),
    (3, N'100 m este de la Fuente de la Hispanidad', 11501),
    (4, N'Frente al Parque Central de Heredia', 40101),
    (5, N'Costado oeste del Parque Juan Santamaría', 20101),
    (6, N'Barrio Los Ángeles, casa 12', 30102),
    (7, N'Residencial Llanos de Santa Lucía, casa 4B', 30201),
    (8, N'Condominio Altos de Tres Ríos, apto 7', 30301),
    (9, N'Los Yoses, 200 m sur del Automercado', 11501),
    (10, N'Barrio El Carmen, casa esquinera', 40101),
    (11, N'Barrio La Agonía, casa 30', 20101),
    (12, N'Urbanización José María Zeledón, casa 15', 11801),
    (13, N'San Diego, 300 m norte de la iglesia', 30302),
    (14, N'Escazú centro, apto 3', 10201),
    (15, N'Belén, 150 m oeste de la Municipalidad', 40701),
    (16, N'Barrio Asís, casa 8', 30101),
    (17, N'Barrio El Molino, casa 21', 30102),
    (18, N'Taras, 100 m sur de la plaza', 30104),
    (19, N'Arenilla, casa 5', 30106),
    (20, N'Paraíso centro, apto 2', 30201),
    (21, N'Tres Ríos, condominio Las Flores', 30301),
    (22, N'San Diego, casa 44', 30302),
    (23, N'Barrio Los Ángeles, apto 9', 30101),
    (24, N'Residencial El Guarco, casa 3', 30102),
    (25, N'San Pedro, 50 m norte de la UCR', 11501),
    (26, N'Sabanilla, casa 17', 11502),
    (27, N'Heredia centro, apto 11', 40101),
    (28, N'Tres Ríos, 200 m este del Servicentro', 30301);
SET IDENTITY_INSERT UBICACION OFF;

/* ------------------------------------------------------------------
   Empleados y restaurantes: la secuencia de la FK circular
   1. Empleados sin restaurante (Id_restaurante NULL).
   2. Restaurantes, cada uno con su gerente.
   3. Asignar cada empleado a su restaurante.
   ------------------------------------------------------------------ */
SET IDENTITY_INSERT EMPLEADO ON;
INSERT INTO EMPLEADO (Id_empleado, Nombre1, Nombre2, Apellido1, Apellido2, Fecha_nacimiento,
                      Salario, Rol, Correo, Contrasena, Id_restaurante) VALUES
    (2, N'Ricardo', NULL, N'Solís', N'Mora', '1989-08-22', 980000, 'ADMIN', 'admin@resttec.test', '$(HASH_PRUEBA)', NULL),
    (3, N'María', N'Elena', N'Fernández', N'Vargas', '1993-02-14', 720000, 'CHEF', 'chef@resttec.test', '$(HASH_PRUEBA)', NULL),
    (4, N'Carlos', NULL, N'Solano', N'Quesada', '1991-11-03', 740000, 'CHEF', 'csolano@resttec.test', '$(HASH_PRUEBA)', NULL),
    (10, N'Patricia', NULL, N'Vega', N'Brenes', '1988-07-19', 950000, 'ADMIN', 'pvega@resttec.test', '$(HASH_PRUEBA)', NULL),
    (11, N'Luis', N'Diego', N'Araya', N'Castro', '1990-04-08', 920000, 'ADMIN', 'laraya@resttec.test', '$(HASH_PRUEBA)', NULL),
    (12, N'Fernanda', NULL, N'Cordero', N'Salas', '1992-09-27', 930000, 'ADMIN', 'fcordero@resttec.test', '$(HASH_PRUEBA)', NULL),
    (13, N'Mauricio', NULL, N'Chacón', N'Quirós', '1987-01-30', 910000, 'ADMIN', 'mchacon@resttec.test', '$(HASH_PRUEBA)', NULL),
    (14, N'Andrea', NULL, N'Villalobos', N'Méndez', '1994-03-11', 900000, 'ADMIN', 'avillalobos@resttec.test', '$(HASH_PRUEBA)', NULL),
    (15, N'Sofía', NULL, N'Méndez', N'Alpízar', '1995-06-15', 710000, 'CHEF', 'smendez@resttec.test', '$(HASH_PRUEBA)', NULL),
    (16, N'Diego', N'Andrés', N'Rojas', N'Umaña', '1996-10-05', 690000, 'CHEF', 'drojas@resttec.test', '$(HASH_PRUEBA)', NULL);
SET IDENTITY_INSERT EMPLEADO OFF;

INSERT INTO TELEFONO_EMPLEADO (Id_empleado, Telefono) VALUES
    (2, '8821-1002'),
    (2, '2551-1002'),
    (3, '8833-2003'),
    (4, '8844-2004'),
    (10, '8810-3010'),
    (11, '8811-3011'),
    (12, '8812-3012'),
    (13, '8813-3013'),
    (14, '8814-3014'),
    (15, '8815-4015'),
    (16, '8816-4016');
INSERT INTO RESIDE (Id_empleado, Id_ubicacion) VALUES
    (2, 6),
    (3, 7),
    (4, 8),
    (10, 9),
    (11, 10),
    (12, 11),
    (13, 12),
    (14, 13),
    (15, 14),
    (16, 15);

SET IDENTITY_INSERT RESTAURANTE ON;
INSERT INTO RESTAURANTE (Id_restaurante, Nombre, Capacidad, Id_ubicacion, Id_gerente) VALUES
    (1, N'RestTEC Cartago Centro', 60, 2, 2),
    (2, N'RestTEC San Pedro', 48, 3, 10),
    (3, N'RestTEC Heredia Centro', 36, 4, 11),
    (4, N'RestTEC Alajuela Plaza', 40, 5, 12);
SET IDENTITY_INSERT RESTAURANTE OFF;

-- Paso 3: asignar (los empleados 13, 14 y 16 quedan sin restaurante, para probar la asignación).
UPDATE EMPLEADO SET Id_restaurante = 1 WHERE Id_empleado IN (2, 3, 4);
UPDATE EMPLEADO SET Id_restaurante = 2 WHERE Id_empleado IN (10, 15);
UPDATE EMPLEADO SET Id_restaurante = 3 WHERE Id_empleado IN (11);
UPDATE EMPLEADO SET Id_restaurante = 4 WHERE Id_empleado IN (12);

INSERT INTO TELEFONO_RESTAURANTE (Id_restaurante, Telefono) VALUES
    (1, '2551-0000'),
    (1, '2551-0001'),
    (2, '2253-1400'),
    (3, '2237-4500'),
    (4, '2441-8800'),
    (4, '8812-3456');
INSERT INTO MESA (Id_restaurante, Numero, Capacidad) VALUES
    (1, 1, 2), (1, 2, 4), (1, 3, 4), (1, 4, 4), (1, 5, 4), (1, 6, 4), (1, 7, 6), (1, 8, 6), (1, 9, 6),
    (2, 1, 4), (2, 2, 4), (2, 3, 6), (2, 4, 6), (2, 5, 8),
    (3, 1, 2), (3, 2, 4), (3, 3, 4), (3, 4, 6),
    (4, 1, 4), (4, 2, 4), (4, 3, 6);

/* ------------------------------------------------------------------
   Platos propios (no predeterminados) y menús
   ------------------------------------------------------------------ */
SET IDENTITY_INSERT INGREDIENTE ON;
INSERT INTO INGREDIENTE (Id_ingrediente, Nombre) VALUES
    (40, N'Fruta de temporada'),
    (41, N'Agua'),
    (42, N'Azúcar'),
    (43, N'Cerveza');
SET IDENTITY_INSERT INGREDIENTE OFF;

SET IDENTITY_INSERT PLATO ON;
INSERT INTO PLATO (Id_plato, Nombre, Descripcion, Calorias, Tiempo_preparacion, Es_predeterminado) VALUES
    (7, N'Ensalada de palmito', N'Palmito, lechuga y tomate con aderezo de la casa.', 210, 10, 0),
    (8, N'Chifrijo', N'Arroz, frijoles, chicharrón y pico de gallo, con tortilla tostada.', 720, 15, 0),
    (9, N'Tres leches', N'Bizcocho húmedo bañado en tres leches.', 430, 5, 0),
    (10, N'Café chorreado', N'Café costarricense preparado en chorreador.', 5, 5, 0),
    (11, N'Refresco natural', N'Refresco de frutas de temporada.', 120, 5, 0),
    (12, N'Cerveza nacional', N'Cerveza nacional bien fría.', 150, 2, 0);
SET IDENTITY_INSERT PLATO OFF;
INSERT INTO PERTENECE (Id_plato, Id_categoria) VALUES
    (7, 4),
    (8, 11),
    (9, 5), (9, 10),
    (10, 6),
    (11, 1), (11, 2),
    (12, 7);
INSERT INTO CONTIENE (Id_plato, Id_ingrediente) VALUES
    (7, 32), (7, 33), (7, 34),
    (8, 1), (8, 9), (8, 37), (8, 38), (8, 39),
    (9, 35), (9, 36), (9, 14),
    (10, 18),
    (11, 40), (11, 41), (11, 42),
    (12, 43);

-- Menús. El Casado de Cartago Centro empieza en 4300: más abajo sube a 4500
-- para mostrar que el historial conserva el precio congelado de cada pedido.
INSERT INTO OFRECE (Id_restaurante, Id_plato, Costo, Precio) VALUES
    (1, 1, 2300, 4200), (1, 2, 2500, 4600), (1, 3, 1400, 3000), (1, 4, 2400, 4300), (1, 5, 3000, 5200), (1, 6, 2700, 4800), (1, 7, 1200, 2800), (1, 8, 1800, 3800), (1, 9, 900, 2200), (1, 10, 350, 1000), (1, 11, 400, 1200), (1, 12, 900, 1800),
    (2, 1, 2400, 4400), (2, 3, 1500, 3200), (2, 4, 2500, 4700), (2, 5, 3100, 5500), (2, 6, 2800, 5000), (2, 8, 1900, 4000), (2, 10, 400, 1100), (2, 12, 950, 1900),
    (3, 1, 2300, 4300), (3, 2, 2500, 4700), (3, 3, 1400, 3100), (3, 4, 2400, 4600), (3, 9, 950, 2300), (3, 10, 350, 1000),
    (4, 1, 2300, 4200), (4, 3, 1400, 3000), (4, 4, 2400, 4500), (4, 5, 3000, 5300), (4, 11, 400, 1300);

/* ------------------------------------------------------------------
   Clientes
   ------------------------------------------------------------------ */
INSERT INTO CLIENTE (Cedula, Nombre1, Nombre2, Apellido1, Apellido2, Fecha_nacimiento, Correo, Contrasena) VALUES
    ('112340567', N'Laura', NULL, N'Jiménez', N'Mora', '1990-03-12', 'laura.jimenez@correo.cr', '$(HASH_PRUEBA)'),
    ('304560789', N'Andrés', NULL, N'Quesada', N'Rojas', '1985-11-02', 'andres.quesada@correo.cr', '$(HASH_PRUEBA)'),
    ('107450312', N'Marco', N'Vinicio', N'Rojas', N'Brenes', '1978-06-25', 'marco.rojas@correo.cr', '$(HASH_PRUEBA)'),
    ('207890123', N'Sofía', NULL, N'Vargas', N'Castro', '1998-01-17', 'sofia.vargas@correo.cr', '$(HASH_PRUEBA)'),
    ('109870654', N'José', N'Pablo', N'Arias', N'Solís', '1992-09-09', 'jose.arias@correo.cr', '$(HASH_PRUEBA)'),
    ('403210987', N'Valeria', NULL, N'Chaves', N'Brenes', '1995-04-30', 'valeria.chaves@correo.cr', '$(HASH_PRUEBA)'),
    ('502340876', N'Gabriela', NULL, N'Mora', N'Salas', '1988-12-05', 'gabriela.mora@correo.cr', '$(HASH_PRUEBA)'),
    ('115670234', N'Daniela', NULL, N'Herrera', N'Umaña', '2000-07-21', 'daniela.herrera@correo.cr', '$(HASH_PRUEBA)'),
    ('305120441', N'Esteban', NULL, N'Cordero', N'Mata', '1983-02-14', 'esteban.cordero@correo.cr', '$(HASH_PRUEBA)'),
    ('206430918', N'Camila', NULL, N'Navarro', N'Alpízar', '1997-10-10', 'camila.navarro@correo.cr', '$(HASH_PRUEBA)'),
    ('113980721', N'Diego', NULL, N'Solano', N'Villalobos', '1991-05-03', 'diego.solano@correo.cr', '$(HASH_PRUEBA)'),
    ('601880532', N'Natalia', NULL, N'Acuña', N'Pérez', '1994-08-28', 'natalia.acuna@correo.cr', '$(HASH_PRUEBA)'),
    ('123456789', N'Ana', N'María', N'Mora', N'Solís', '2000-05-18', 'cliente@resttec.test', '$(HASH_PRUEBA)');
INSERT INTO TELEFONO_CLIENTE (Cedula, Telefono) VALUES
    ('112340567', '8701-0001'),
    ('304560789', '8701-0002'),
    ('107450312', '8701-0003'),
    ('207890123', '8701-0004'),
    ('109870654', '8701-0005'),
    ('403210987', '8701-0006'),
    ('502340876', '8701-0007'),
    ('115670234', '8701-0008'),
    ('305120441', '8701-0009'),
    ('206430918', '8701-0010'),
    ('113980721', '8701-0011'),
    ('601880532', '8701-0012'),
    ('123456789', '88888888');
INSERT INTO REGISTRA (Cedula, Id_ubicacion) VALUES
    ('112340567', 16),
    ('304560789', 17),
    ('107450312', 18),
    ('207890123', 19),
    ('109870654', 20),
    ('403210987', 21),
    ('502340876', 22),
    ('115670234', 23),
    ('305120441', 24),
    ('206430918', 25),
    ('113980721', 26),
    ('601880532', 27),
    ('123456789', 28);

/* ------------------------------------------------------------------
   Historial: pedidos entregados y facturados
   Uno por día a las 12:00 (almuerzo: 75 min, D-70), así no se traslapan.
   INSERT ... SELECT copia precio y costo de OFRECE, igual que hará la API.
   Tiempo_estimado = tiempo de preparación del plato (la API además lo ajusta
   por ingredientes y carga del chef).
   Las facturas se pagan con SCOPE_IDENTITY(): el id de la factura recién creada.
   ------------------------------------------------------------------ */
-- Pedido 1000: hace 34 días, mesa 5
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1000, DATEADD(MINUTE, 720, DATEADD(DAY, -34, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -34, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -34, @hoy)), '304560789', 1, 5, 3);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1000, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (3, 2), (6, 1), (11, 1)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (1, DATEADD(MINUTE, 790, DATEADD(DAY, -34, @hoy)), 1000);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 3, 2), (SCOPE_IDENTITY(), 6, 1), (SCOPE_IDENTITY(), 11, 1);
-- Pedido 1001: hace 33 días, mesa 2
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1001, DATEADD(MINUTE, 720, DATEADD(DAY, -33, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -33, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -33, @hoy)), '207890123', 1, 2, 4);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1001, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (6, 1), (10, 2), (12, 2)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (2, DATEADD(MINUTE, 790, DATEADD(DAY, -33, @hoy)), 1001);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 6, 1), (SCOPE_IDENTITY(), 10, 2), (SCOPE_IDENTITY(), 12, 2);
-- Pedido 1002: hace 32 días, mesa 5
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1002, DATEADD(MINUTE, 720, DATEADD(DAY, -32, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -32, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -32, @hoy)), '305120441', 1, 5, 3);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1002, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (1, 1), (10, 1)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (3, DATEADD(MINUTE, 790, DATEADD(DAY, -32, @hoy)), 1002);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 1, 1), (SCOPE_IDENTITY(), 10, 1);
-- Pedido 1003: hace 31 días, mesa 6
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1003, DATEADD(MINUTE, 720, DATEADD(DAY, -31, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -31, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -31, @hoy)), '109870654', 1, 6, 4);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1003, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (4, 1), (8, 1), (1, 1)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (4, DATEADD(MINUTE, 790, DATEADD(DAY, -31, @hoy)), 1003);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 4, 1), (SCOPE_IDENTITY(), 8, 1), (SCOPE_IDENTITY(), 1, 1);
-- Pedido 1004: hace 30 días, mesa 4
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1004, DATEADD(MINUTE, 720, DATEADD(DAY, -30, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -30, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -30, @hoy)), '207890123', 1, 4, 3);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1004, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (12, 1), (4, 1)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (5, DATEADD(MINUTE, 790, DATEADD(DAY, -30, @hoy)), 1004);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 12, 1), (SCOPE_IDENTITY(), 4, 1);
-- Pedido 1005: hace 29 días, mesa 4
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1005, DATEADD(MINUTE, 720, DATEADD(DAY, -29, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -29, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -29, @hoy)), '115670234', 1, 4, 4);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1005, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (4, 2), (3, 2), (5, 2)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (6, DATEADD(MINUTE, 790, DATEADD(DAY, -29, @hoy)), 1005);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 4, 2);
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (7, DATEADD(MINUTE, 790, DATEADD(DAY, -29, @hoy)), 1005);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 3, 2), (SCOPE_IDENTITY(), 5, 2);
-- Pedido 1006: hace 28 días, mesa 5
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1006, DATEADD(MINUTE, 720, DATEADD(DAY, -28, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -28, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -28, @hoy)), '107450312', 1, 5, 3);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1006, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (1, 1), (11, 2), (6, 2)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (8, DATEADD(MINUTE, 790, DATEADD(DAY, -28, @hoy)), 1006);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 1, 1), (SCOPE_IDENTITY(), 11, 2), (SCOPE_IDENTITY(), 6, 2);
-- Pedido 1007: hace 27 días, mesa 3
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1007, DATEADD(MINUTE, 720, DATEADD(DAY, -27, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -27, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -27, @hoy)), '112340567', 1, 3, 4);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1007, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (8, 1), (10, 1)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (9, DATEADD(MINUTE, 790, DATEADD(DAY, -27, @hoy)), 1007);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 8, 1), (SCOPE_IDENTITY(), 10, 1);
-- Pedido 1008: hace 26 días, mesa 4
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1008, DATEADD(MINUTE, 720, DATEADD(DAY, -26, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -26, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -26, @hoy)), '207890123', 1, 4, 3);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1008, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (3, 2), (4, 2)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (10, DATEADD(MINUTE, 790, DATEADD(DAY, -26, @hoy)), 1008);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 3, 2), (SCOPE_IDENTITY(), 4, 2);
-- Pedido 1009: hace 25 días, mesa 5
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1009, DATEADD(MINUTE, 720, DATEADD(DAY, -25, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -25, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -25, @hoy)), '601880532', 1, 5, 4);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1009, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (10, 1), (2, 2)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (11, DATEADD(MINUTE, 790, DATEADD(DAY, -25, @hoy)), 1009);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 10, 1), (SCOPE_IDENTITY(), 2, 2);
-- Pedido 1010: hace 24 días, mesa 6
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1010, DATEADD(MINUTE, 720, DATEADD(DAY, -24, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -24, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -24, @hoy)), '403210987', 1, 6, 3);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1010, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (10, 2), (5, 1), (1, 1)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (12, DATEADD(MINUTE, 790, DATEADD(DAY, -24, @hoy)), 1010);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 10, 2), (SCOPE_IDENTITY(), 5, 1), (SCOPE_IDENTITY(), 1, 1);
-- Pedido 1011: hace 23 días, mesa 5
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1011, DATEADD(MINUTE, 720, DATEADD(DAY, -23, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -23, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -23, @hoy)), '207890123', 1, 5, 4);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1011, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (10, 1), (3, 2)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (13, DATEADD(MINUTE, 790, DATEADD(DAY, -23, @hoy)), 1011);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 10, 1), (SCOPE_IDENTITY(), 3, 2);
-- Pedido 1012: hace 22 días, mesa 6
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1012, DATEADD(MINUTE, 720, DATEADD(DAY, -22, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -22, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -22, @hoy)), '107450312', 1, 6, 3);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1012, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (1, 1), (10, 2), (5, 2)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (14, DATEADD(MINUTE, 790, DATEADD(DAY, -22, @hoy)), 1012);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 1, 1), (SCOPE_IDENTITY(), 10, 2), (SCOPE_IDENTITY(), 5, 2);
-- Pedido 1013: hace 21 días, mesa 4
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1013, DATEADD(MINUTE, 720, DATEADD(DAY, -21, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -21, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -21, @hoy)), '112340567', 1, 4, 4);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1013, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (1, 2), (3, 1), (10, 1)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (15, DATEADD(MINUTE, 790, DATEADD(DAY, -21, @hoy)), 1013);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 1, 2), (SCOPE_IDENTITY(), 3, 1), (SCOPE_IDENTITY(), 10, 1);
-- Pedido 1014: hace 20 días, mesa 5
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1014, DATEADD(MINUTE, 720, DATEADD(DAY, -20, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -20, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -20, @hoy)), '112340567', 1, 5, 3);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1014, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (3, 2), (4, 1)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (16, DATEADD(MINUTE, 790, DATEADD(DAY, -20, @hoy)), 1014);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 3, 2), (SCOPE_IDENTITY(), 4, 1);
-- Pedido 1015: hace 19 días, mesa 4
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1015, DATEADD(MINUTE, 720, DATEADD(DAY, -19, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -19, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -19, @hoy)), '115670234', 1, 4, 4);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1015, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (12, 1), (11, 2), (3, 2)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (17, DATEADD(MINUTE, 790, DATEADD(DAY, -19, @hoy)), 1015);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 12, 1), (SCOPE_IDENTITY(), 11, 2), (SCOPE_IDENTITY(), 3, 2);
-- Pedido 1016: hace 18 días, mesa 2
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1016, DATEADD(MINUTE, 720, DATEADD(DAY, -18, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -18, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -18, @hoy)), '112340567', 1, 2, 3);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1016, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (11, 2), (12, 1)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (18, DATEADD(MINUTE, 790, DATEADD(DAY, -18, @hoy)), 1016);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 11, 2), (SCOPE_IDENTITY(), 12, 1);
-- Pedido 1017: hace 17 días, mesa 3
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1017, DATEADD(MINUTE, 720, DATEADD(DAY, -17, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -17, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -17, @hoy)), '304560789', 1, 3, 4);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1017, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (3, 2), (5, 2)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (19, DATEADD(MINUTE, 790, DATEADD(DAY, -17, @hoy)), 1017);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 3, 2), (SCOPE_IDENTITY(), 5, 2);
-- Pedido 1018: hace 16 días, mesa 3
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1018, DATEADD(MINUTE, 720, DATEADD(DAY, -16, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -16, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -16, @hoy)), '304560789', 1, 3, 3);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1018, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (1, 2), (4, 2)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (20, DATEADD(MINUTE, 790, DATEADD(DAY, -16, @hoy)), 1018);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 1, 2), (SCOPE_IDENTITY(), 4, 2);
-- Pedido 1019: hace 15 días, mesa 3
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1019, DATEADD(MINUTE, 720, DATEADD(DAY, -15, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -15, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -15, @hoy)), '403210987', 1, 3, 4);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1019, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (10, 1), (3, 2)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (21, DATEADD(MINUTE, 790, DATEADD(DAY, -15, @hoy)), 1019);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 10, 1), (SCOPE_IDENTITY(), 3, 2);
-- Pedido 1020: hace 14 días, mesa 3
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1020, DATEADD(MINUTE, 720, DATEADD(DAY, -14, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -14, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -14, @hoy)), '109870654', 1, 3, 3);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1020, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (4, 1), (5, 1)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (22, DATEADD(MINUTE, 790, DATEADD(DAY, -14, @hoy)), 1020);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 4, 1);
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (23, DATEADD(MINUTE, 790, DATEADD(DAY, -14, @hoy)), 1020);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 5, 1);
-- Pedido 1021: hace 13 días, mesa 3
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1021, DATEADD(MINUTE, 720, DATEADD(DAY, -13, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -13, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -13, @hoy)), '107450312', 1, 3, 4);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1021, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (3, 1), (9, 2), (8, 1)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (24, DATEADD(MINUTE, 790, DATEADD(DAY, -13, @hoy)), 1021);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 3, 1), (SCOPE_IDENTITY(), 9, 2), (SCOPE_IDENTITY(), 8, 1);
-- Pedido 1022: hace 12 días, mesa 6
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1022, DATEADD(MINUTE, 720, DATEADD(DAY, -12, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -12, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -12, @hoy)), '403210987', 1, 6, 3);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1022, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (6, 1), (3, 2)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (25, DATEADD(MINUTE, 790, DATEADD(DAY, -12, @hoy)), 1022);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 6, 1), (SCOPE_IDENTITY(), 3, 2);
-- Pedido 1023: hace 11 días, mesa 5
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1023, DATEADD(MINUTE, 720, DATEADD(DAY, -11, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -11, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -11, @hoy)), '502340876', 1, 5, 4);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1023, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (4, 2), (1, 1)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (26, DATEADD(MINUTE, 790, DATEADD(DAY, -11, @hoy)), 1023);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 4, 2), (SCOPE_IDENTITY(), 1, 1);
-- Pedido 1024: hace 10 días, mesa 3
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1024, DATEADD(MINUTE, 720, DATEADD(DAY, -10, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -10, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -10, @hoy)), '206430918', 1, 3, 3);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1024, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (6, 1), (4, 2)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (27, DATEADD(MINUTE, 790, DATEADD(DAY, -10, @hoy)), 1024);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 6, 1), (SCOPE_IDENTITY(), 4, 2);
-- Pedido 1025: hace 9 días, mesa 6
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1025, DATEADD(MINUTE, 720, DATEADD(DAY, -9, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -9, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -9, @hoy)), '113980721', 1, 6, 4);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1025, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (6, 2), (4, 1), (1, 1)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (28, DATEADD(MINUTE, 790, DATEADD(DAY, -9, @hoy)), 1025);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 6, 2), (SCOPE_IDENTITY(), 4, 1), (SCOPE_IDENTITY(), 1, 1);
-- Pedido 1026: hace 8 días, mesa 4
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1026, DATEADD(MINUTE, 720, DATEADD(DAY, -8, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -8, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -8, @hoy)), '107450312', 1, 4, 3);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1026, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (10, 2), (4, 1)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (29, DATEADD(MINUTE, 790, DATEADD(DAY, -8, @hoy)), 1026);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 10, 2), (SCOPE_IDENTITY(), 4, 1);
-- Pedido 1027: hace 7 días, mesa 6
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1027, DATEADD(MINUTE, 720, DATEADD(DAY, -7, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -7, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -7, @hoy)), '502340876', 1, 6, 4);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1027, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (10, 2), (2, 1), (6, 1)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (30, DATEADD(MINUTE, 790, DATEADD(DAY, -7, @hoy)), 1027);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 10, 2), (SCOPE_IDENTITY(), 2, 1), (SCOPE_IDENTITY(), 6, 1);
-- Pedido 1028: hace 6 días, mesa 3
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1028, DATEADD(MINUTE, 720, DATEADD(DAY, -6, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -6, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -6, @hoy)), '304560789', 1, 3, 3);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1028, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (4, 1), (3, 1)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (31, DATEADD(MINUTE, 790, DATEADD(DAY, -6, @hoy)), 1028);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 4, 1), (SCOPE_IDENTITY(), 3, 1);
-- Pedido 1029: hace 5 días, mesa 4
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1029, DATEADD(MINUTE, 720, DATEADD(DAY, -5, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -5, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -5, @hoy)), '109870654', 1, 4, 4);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1029, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (1, 1), (8, 2), (11, 1)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (32, DATEADD(MINUTE, 790, DATEADD(DAY, -5, @hoy)), 1029);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 1, 1), (SCOPE_IDENTITY(), 8, 2), (SCOPE_IDENTITY(), 11, 1);
-- Pedido 1030: hace 4 días, mesa 4
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1030, DATEADD(MINUTE, 720, DATEADD(DAY, -4, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -4, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -4, @hoy)), '112340567', 1, 4, 3);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1030, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (11, 2), (4, 2), (5, 2)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (33, DATEADD(MINUTE, 790, DATEADD(DAY, -4, @hoy)), 1030);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 11, 2), (SCOPE_IDENTITY(), 4, 2), (SCOPE_IDENTITY(), 5, 2);
-- Pedido 1031: hace 3 días, mesa 5
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1031, DATEADD(MINUTE, 720, DATEADD(DAY, -3, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -3, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -3, @hoy)), '112340567', 1, 5, 4);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1031, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (5, 2), (3, 1)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (34, DATEADD(MINUTE, 790, DATEADD(DAY, -3, @hoy)), 1031);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 5, 2), (SCOPE_IDENTITY(), 3, 1);
-- Pedido 1032: hace 2 días, mesa 6
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1032, DATEADD(MINUTE, 720, DATEADD(DAY, -2, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -2, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -2, @hoy)), '305120441', 1, 6, 3);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1032, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (2, 2), (5, 2), (8, 2)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (35, DATEADD(MINUTE, 790, DATEADD(DAY, -2, @hoy)), 1032);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 2, 2), (SCOPE_IDENTITY(), 5, 2), (SCOPE_IDENTITY(), 8, 2);
-- Pedido 1033: hace 1 días, mesa 4
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1033, DATEADD(MINUTE, 720, DATEADD(DAY, -1, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -1, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -1, @hoy)), '304560789', 1, 4, 4);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1033, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (4, 2), (3, 2)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (36, DATEADD(MINUTE, 790, DATEADD(DAY, -1, @hoy)), 1033);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 4, 2), (SCOPE_IDENTITY(), 3, 2);

-- San Pedro: 4 pedidos, para que sus reportes no salgan vacíos.
-- Pedido 1034: hace 10 días, mesa 1
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1034, DATEADD(MINUTE, 720, DATEADD(DAY, -10, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -10, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -10, @hoy)), '206430918', 2, 1, 15);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1034, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (4, 2), (10, 2)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 2 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (1, DATEADD(MINUTE, 790, DATEADD(DAY, -10, @hoy)), 1034);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 4, 2), (SCOPE_IDENTITY(), 10, 2);
-- Pedido 1035: hace 8 días, mesa 2
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1035, DATEADD(MINUTE, 720, DATEADD(DAY, -8, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -8, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -8, @hoy)), '113980721', 2, 2, 15);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1035, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (5, 1), (12, 2)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 2 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (2, DATEADD(MINUTE, 790, DATEADD(DAY, -8, @hoy)), 1035);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 5, 1), (SCOPE_IDENTITY(), 12, 2);
-- Pedido 1036: hace 6 días, mesa 3
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1036, DATEADD(MINUTE, 720, DATEADD(DAY, -6, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -6, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -6, @hoy)), '206430918', 2, 3, 15);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1036, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (3, 1), (8, 1)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 2 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (3, DATEADD(MINUTE, 790, DATEADD(DAY, -6, @hoy)), 1036);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 3, 1), (SCOPE_IDENTITY(), 8, 1);
-- Pedido 1037: hace 4 días, mesa 4
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1037, DATEADD(MINUTE, 720, DATEADD(DAY, -4, @hoy)), 2, 'ENTREGADO', 'AHORA', DATEADD(MINUTE, 720, DATEADD(DAY, -4, @hoy)), DATEADD(MINUTE, 795, DATEADD(DAY, -4, @hoy)), '601880532', 2, 4, 15);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1037, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 1
FROM (VALUES (1, 2), (6, 1)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 2 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (4, DATEADD(MINUTE, 790, DATEADD(DAY, -4, @hoy)), 1037);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 1, 2), (SCOPE_IDENTITY(), 6, 1);

-- Sube el precio del Casado en Cartago Centro: los 34 pedidos anteriores
-- conservan el precio de 4300 (congelado en INCLUYE); los nuevos usan 4500.
UPDATE OFRECE SET Precio = 4500 WHERE Id_restaurante = 1 AND Id_plato = 4;

/* ------------------------------------------------------------------
   Pedidos activos de Cartago Centro (los mismos de la web, US07 y US08)
   Modalidad Ahora: Inicio_ocupacion = Fecha_hora = hace N minutos.
   Fin_ocupacion = inicio + duración de la franja horaria (D-70).
   ------------------------------------------------------------------ */
DECLARE @inicio DATETIME2(0), @dur INT;
-- Día de la semana sin depender del idioma de la sesión: el 01/01/1900 fue lunes,
-- así que DATEDIFF(DAY, '19000101', fecha) % 7 da 0 = lunes ... 4 = viernes, 5 = sábado.

-- Pedido 1038: hace 95 min, mesa 7, ENTREGADO
SET @inicio = DATEADD(MINUTE, -95, @ahora);
SET @dur = CASE
    WHEN CAST(@inicio AS TIME) >= '11:00' AND CAST(@inicio AS TIME) < '15:00' THEN 75   -- almuerzo
    WHEN DATEDIFF(DAY, '19000101', @inicio) % 7 IN (4, 5) AND CAST(@inicio AS TIME) >= '18:00' THEN 120  -- cena de viernes (4) y sábado (5)
    ELSE 90 END;
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1038, @inicio, 4, 'ENTREGADO', 'AHORA', @inicio, DATEADD(MINUTE, @dur, @inicio), '304560789', 1, 7, 3);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1038, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, v.Completado
FROM (VALUES (5, 2, 1), (1, 2, 1), (10, 4, 1)) AS v (Id_plato, Cantidad, Completado)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
-- Factura parcial: el resto del pedido queda pendiente de facturar.
INSERT INTO FACTURA (Consecutivo, Fecha_hora, Id_pedido) VALUES (37, DATEADD(MINUTE, -10, @ahora), 1038);
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (SCOPE_IDENTITY(), 5, 2), (SCOPE_IDENTITY(), 10, 2);

-- Pedido 1039: hace 80 min, mesa 9, ENTREGADO
SET @inicio = DATEADD(MINUTE, -80, @ahora);
SET @dur = CASE
    WHEN CAST(@inicio AS TIME) >= '11:00' AND CAST(@inicio AS TIME) < '15:00' THEN 75   -- almuerzo
    WHEN DATEDIFF(DAY, '19000101', @inicio) % 7 IN (4, 5) AND CAST(@inicio AS TIME) >= '18:00' THEN 120  -- cena de viernes (4) y sábado (5)
    ELSE 90 END;
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1039, @inicio, 5, 'ENTREGADO', 'AHORA', @inicio, DATEADD(MINUTE, @dur, @inicio), '107450312', 1, 9, 4);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1039, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, v.Completado
FROM (VALUES (4, 2, 1), (5, 1, 1), (6, 1, 1), (1, 1, 1), (11, 5, 1), (9, 2, 1)) AS v (Id_plato, Cantidad, Completado)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;

-- Pedido 1040: hace 60 min, mesa 5, ENTREGADO
SET @inicio = DATEADD(MINUTE, -60, @ahora);
SET @dur = CASE
    WHEN CAST(@inicio AS TIME) >= '11:00' AND CAST(@inicio AS TIME) < '15:00' THEN 75   -- almuerzo
    WHEN DATEDIFF(DAY, '19000101', @inicio) % 7 IN (4, 5) AND CAST(@inicio AS TIME) >= '18:00' THEN 120  -- cena de viernes (4) y sábado (5)
    ELSE 90 END;
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1040, @inicio, 3, 'ENTREGADO', 'AHORA', @inicio, DATEADD(MINUTE, @dur, @inicio), '109870654', 1, 5, 4);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1040, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, v.Completado
FROM (VALUES (6, 1, 1), (2, 2, 1)) AS v (Id_plato, Cantidad, Completado)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;

-- Pedido 1041: hace 15 min, mesa 8, NO_REALIZADO
SET @inicio = DATEADD(MINUTE, -15, @ahora);
SET @dur = CASE
    WHEN CAST(@inicio AS TIME) >= '11:00' AND CAST(@inicio AS TIME) < '15:00' THEN 75   -- almuerzo
    WHEN DATEDIFF(DAY, '19000101', @inicio) % 7 IN (4, 5) AND CAST(@inicio AS TIME) >= '18:00' THEN 120  -- cena de viernes (4) y sábado (5)
    ELSE 90 END;
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1041, @inicio, 6, 'NO_REALIZADO', 'AHORA', @inicio, DATEADD(MINUTE, @dur, @inicio), '115670234', 1, 8, NULL);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1041, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, v.Completado
FROM (VALUES (3, 3, 0), (4, 3, 0), (11, 6, 0)) AS v (Id_plato, Cantidad, Completado)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;

-- Pedido 1042: hace 38 min, mesa 3, EN_PREPARACION
SET @inicio = DATEADD(MINUTE, -38, @ahora);
SET @dur = CASE
    WHEN CAST(@inicio AS TIME) >= '11:00' AND CAST(@inicio AS TIME) < '15:00' THEN 75   -- almuerzo
    WHEN DATEDIFF(DAY, '19000101', @inicio) % 7 IN (4, 5) AND CAST(@inicio AS TIME) >= '18:00' THEN 120  -- cena de viernes (4) y sábado (5)
    ELSE 90 END;
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1042, @inicio, 2, 'EN_PREPARACION', 'AHORA', @inicio, DATEADD(MINUTE, @dur, @inicio), '112340567', 1, 3, 4);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1042, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, v.Completado
FROM (VALUES (4, 2, 1), (11, 2, 1), (9, 1, 0)) AS v (Id_plato, Cantidad, Completado)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;

-- Pedido 1043: hace 30 min, mesa 4, LISTO
SET @inicio = DATEADD(MINUTE, -30, @ahora);
SET @dur = CASE
    WHEN CAST(@inicio AS TIME) >= '11:00' AND CAST(@inicio AS TIME) < '15:00' THEN 75   -- almuerzo
    WHEN DATEDIFF(DAY, '19000101', @inicio) % 7 IN (4, 5) AND CAST(@inicio AS TIME) >= '18:00' THEN 120  -- cena de viernes (4) y sábado (5)
    ELSE 90 END;
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1043, @inicio, 2, 'LISTO', 'AHORA', @inicio, DATEADD(MINUTE, @dur, @inicio), '502340876', 1, 4, 3);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1043, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, v.Completado
FROM (VALUES (2, 1, 1), (3, 1, 1), (10, 2, 1)) AS v (Id_plato, Cantidad, Completado)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;

-- Pedido 1044: hace 22 min, mesa 2, EN_PREPARACION
SET @inicio = DATEADD(MINUTE, -22, @ahora);
SET @dur = CASE
    WHEN CAST(@inicio AS TIME) >= '11:00' AND CAST(@inicio AS TIME) < '15:00' THEN 75   -- almuerzo
    WHEN DATEDIFF(DAY, '19000101', @inicio) % 7 IN (4, 5) AND CAST(@inicio AS TIME) >= '18:00' THEN 120  -- cena de viernes (4) y sábado (5)
    ELSE 90 END;
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1044, @inicio, 2, 'EN_PREPARACION', 'AHORA', @inicio, DATEADD(MINUTE, @dur, @inicio), '403210987', 1, 2, 4);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1044, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, v.Completado
FROM (VALUES (4, 1, 0), (1, 1, 0), (12, 2, 1)) AS v (Id_plato, Cantidad, Completado)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;

-- Pedido 1045: hace 3 min, mesa 1, NO_REALIZADO
SET @inicio = DATEADD(MINUTE, -3, @ahora);
SET @dur = CASE
    WHEN CAST(@inicio AS TIME) >= '11:00' AND CAST(@inicio AS TIME) < '15:00' THEN 75   -- almuerzo
    WHEN DATEDIFF(DAY, '19000101', @inicio) % 7 IN (4, 5) AND CAST(@inicio AS TIME) >= '18:00' THEN 120  -- cena de viernes (4) y sábado (5)
    ELSE 90 END;
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1045, @inicio, 1, 'NO_REALIZADO', 'AHORA', @inicio, DATEADD(MINUTE, @dur, @inicio), '207890123', 1, 1, NULL);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1045, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, v.Completado
FROM (VALUES (3, 1, 0), (10, 1, 0)) AS v (Id_plato, Cantidad, Completado)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;

-- Reserva para mañana a las 19:00 (cliente del móvil): Fin según la franja.
SET @inicio = DATEADD(MINUTE, 19 * 60, DATEADD(DAY, 1, @hoy));
SET @dur = CASE WHEN DATEDIFF(DAY, '19000101', @inicio) % 7 IN (4, 5) THEN 120 ELSE 90 END;
SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Estado, Modalidad, Inicio_ocupacion, Fin_ocupacion, Observaciones, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef)
VALUES (1046, @ahora, 2, 'NO_REALIZADO', 'RESERVA', @inicio, DATEADD(MINUTE, @dur, @inicio), N'Celebración de aniversario', '123456789', 1, 6, NULL);
SET IDENTITY_INSERT PEDIDO OFF;
INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado, Completado)
SELECT 1046, v.Id_plato, v.Cantidad, o.Precio, o.Costo, pl.Tiempo_preparacion, 0
FROM (VALUES (4, 2), (9, 2)) AS v (Id_plato, Cantidad)
JOIN OFRECE o ON o.Id_restaurante = 1 AND o.Id_plato = v.Id_plato
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;

COMMIT TRANSACTION;
GO
