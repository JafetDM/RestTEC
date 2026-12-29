/*
  RestTEC: pruebas de los triggers (03-triggers.sql).

  Ejecutar después de 00, 01, 02 y 03. Crea unos datos mínimos con ids 9001+
  (para no chocar con nada), intenta romper cada regla y revisa que la BD la
  rechace con el código esperado. Cada prueba corre en su propia transacción y
  se revierte siempre, aunque pase. Al final borra los datos de prueba.

  Salida esperada: todas las líneas empiezan con "OK".
*/
USE RestTEC;
GO
SET NOCOUNT ON;
GO

/* ------------------------------------------------------------------
   Utilidades
   ------------------------------------------------------------------ */
-- Ejecuta @sql en una transacción, compara el número de error con @esperado
-- (0 = debe aceptarse) y revierte siempre.
CREATE OR ALTER PROCEDURE #probar
    @nombre   NVARCHAR(200),
    @sql      NVARCHAR(MAX),
    @esperado INT
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @obtenido INT = 0, @mensaje NVARCHAR(4000) = N'';
    BEGIN TRANSACTION;
    BEGIN TRY
        EXEC sp_executesql @sql;
    END TRY
    BEGIN CATCH
        SELECT @obtenido = ERROR_NUMBER(), @mensaje = ERROR_MESSAGE();
    END CATCH;
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;

    PRINT CASE WHEN @obtenido = @esperado THEN N'OK     ' ELSE N'FALLA  ' END
        + @nombre
        + N'  [esperado ' + CAST(@esperado AS NVARCHAR(10)) + N', obtenido ' + CAST(@obtenido AS NVARCHAR(10)) + N']'
        + CASE WHEN LEN(@mensaje) > 0 THEN N'  ' + @mensaje ELSE N'' END;
END;
GO

CREATE OR ALTER PROCEDURE #limpiar
AS
BEGIN
    SET NOCOUNT ON;
    DELETE FROM DETALLA WHERE Id_factura IN (SELECT Id_factura FROM FACTURA WHERE Id_pedido >= 9001);
    DELETE FROM FACTURA WHERE Id_pedido >= 9001;
    DELETE FROM PEDIDO WHERE Id_pedido >= 9001;          -- INCLUYE se borra en cascada
    DELETE FROM CLIENTE WHERE Cedula = '999999999';
    UPDATE EMPLEADO SET Id_restaurante = NULL WHERE Id_empleado >= 9001;
    DELETE FROM RESTAURANTE WHERE Id_restaurante >= 9001; -- MESA se borra en cascada
    DELETE FROM EMPLEADO WHERE Id_empleado >= 9001;
    DELETE FROM UBICACION WHERE Id_ubicacion >= 9001;
END;
GO

EXEC #limpiar;  -- por si una ejecución anterior quedó a medias
GO

/* ------------------------------------------------------------------
   Datos mínimos
   R9001 (capacidad 10, distrito Carmen) con mesas 1 y 2 de 4 personas.
   Gerente 9001 (ADMIN), otro admin 9002 sin restaurante, chef 9003.
   Pedido 9001 en la mesa 1, el 10/01/2027 de 12:00 a 13:15, con 2 Arroz con
   Pollo; factura 9001 (consecutivo 1) que cobra 1 de los 2.
   ------------------------------------------------------------------ */
BEGIN TRANSACTION;

SET IDENTITY_INSERT UBICACION ON;
INSERT INTO UBICACION (Id_ubicacion, Senas, Id_distrito) VALUES
    (9001, N'Prueba 1', 10101), (9002, N'Prueba 2', 10102), (9003, N'Prueba 3, mismo distrito que 9001', 10101);
SET IDENTITY_INSERT UBICACION OFF;

SET IDENTITY_INSERT EMPLEADO ON;
INSERT INTO EMPLEADO (Id_empleado, Nombre1, Apellido1, Fecha_nacimiento, Salario, Rol, Correo, Contrasena) VALUES
    (9001, N'Gerente', N'Prueba', '1990-01-01', 1, 'ADMIN', 'gerente9001@prueba.test', 'x'),
    (9002, N'Admin',   N'Prueba', '1990-01-01', 1, 'ADMIN', 'admin9002@prueba.test',   'x'),
    (9003, N'Chef',    N'Prueba', '1990-01-01', 1, 'CHEF',  'chef9003@prueba.test',    'x');
SET IDENTITY_INSERT EMPLEADO OFF;

-- La secuencia de la FK circular: admin sin restaurante -> restaurante -> asignar.
SET IDENTITY_INSERT RESTAURANTE ON;
INSERT INTO RESTAURANTE (Id_restaurante, Nombre, Capacidad, Id_ubicacion, Id_gerente)
VALUES (9001, N'Restaurante de prueba', 10, 9001, 9001);
SET IDENTITY_INSERT RESTAURANTE OFF;
UPDATE EMPLEADO SET Id_restaurante = 9001 WHERE Id_empleado IN (9001, 9003);

INSERT INTO MESA (Id_restaurante, Numero, Capacidad) VALUES (9001, 1, 4), (9001, 2, 4);

INSERT INTO CLIENTE (Cedula, Nombre1, Apellido1, Fecha_nacimiento, Correo, Contrasena)
VALUES ('999999999', N'Cliente', N'Prueba', '1995-01-01', 'cliente@prueba.test', 'x');

SET IDENTITY_INSERT PEDIDO ON;
INSERT INTO PEDIDO (Id_pedido, Fecha_hora, Comensales, Modalidad, Inicio_ocupacion, Fin_ocupacion,
                    Cedula_cliente, Id_restaurante, Numero_mesa)
VALUES (9001, '2027-01-05 10:00', 2, 'RESERVA', '2027-01-10 12:00', '2027-01-10 13:15', '999999999', 9001, 1);
SET IDENTITY_INSERT PEDIDO OFF;

INSERT INTO INCLUYE (Id_pedido, Id_plato, Cantidad, Precio_unitario, Costo_unitario, Tiempo_estimado)
VALUES (9001, 1, 2, 5000, 2000, 25);

SET IDENTITY_INSERT FACTURA ON;
INSERT INTO FACTURA (Id_factura, Consecutivo, Fecha_hora, Id_pedido) VALUES (9001, 1, '2027-01-10 13:00', 9001);
SET IDENTITY_INSERT FACTURA OFF;
INSERT INTO DETALLA (Id_factura, Id_plato, Cantidad) VALUES (9001, 1, 1);

COMMIT TRANSACTION;
GO

/* ------------------------------------------------------------------
   Pruebas
   ------------------------------------------------------------------ */
PRINT N'--- PLATO';
-- Si el plato ya tiene pedidos, la FK de INCLUYE rechaza el DELETE (547) antes que el
-- trigger. Para probar el trigger en sí, se borra antes su historial (todo se revierte).
EXEC #probar N'Borrar un plato con historial (lo ataja la FK)',
    N'IF NOT EXISTS (SELECT 1 FROM INCLUYE WHERE Id_plato = 3) INSERT INTO INCLUYE VALUES (9001, 3, 1, 1, 1, 1, 0); DELETE FROM PLATO WHERE Id_plato = 3;', 547;
EXEC #probar N'Borrar un plato predeterminado sin historial (lo ataja el trigger)',
    N'DELETE dt FROM DETALLA dt WHERE dt.Id_plato = 3; DELETE i FROM INCLUYE i WHERE i.Id_plato = 3; DELETE FROM PLATO WHERE Id_plato = 3;', 50001;
EXEC #probar N'Renombrar un plato predeterminado',          N'UPDATE PLATO SET Nombre = N''Pinto'' WHERE Id_plato = 3;', 50002;
EXEC #probar N'Quitar la marca de predeterminado',          N'UPDATE PLATO SET Es_predeterminado = 0 WHERE Id_plato = 3;', 50002;
EXEC #probar N'Crear un plato predeterminado nuevo',        N'INSERT INTO PLATO (Nombre, Calorias, Tiempo_preparacion, Es_predeterminado) VALUES (N''Nuevo'', 1, 1, 1);', 50002;
EXEC #probar N'Crear y borrar un plato normal (se acepta)', N'INSERT INTO PLATO (Nombre, Calorias, Tiempo_preparacion) VALUES (N''Normal'', 1, 1); DELETE FROM PLATO WHERE Nombre = N''Normal'';', 0;
EXEC #probar N'Quitar un predeterminado del menú (se acepta)',
    N'INSERT INTO OFRECE VALUES (9001, 3, 1000, 2000); DELETE FROM OFRECE WHERE Id_restaurante = 9001 AND Id_plato = 3;', 0;

PRINT N'--- RESTAURANTE y EMPLEADO';
EXEC #probar N'Segundo restaurante en el mismo distrito',   N'INSERT INTO RESTAURANTE (Nombre, Capacidad, Id_ubicacion, Id_gerente) VALUES (N''Otro'', 10, 9003, 9002);', 50003;
EXEC #probar N'Restaurante en otro distrito (se acepta)',   N'INSERT INTO RESTAURANTE (Nombre, Capacidad, Id_ubicacion, Id_gerente) VALUES (N''Otro'', 10, 9002, 9002);', 0;
EXEC #probar N'Mover la ubicación al distrito ocupado',     N'INSERT INTO RESTAURANTE (Nombre, Capacidad, Id_ubicacion, Id_gerente) VALUES (N''Otro'', 10, 9002, 9002); UPDATE UBICACION SET Id_distrito = 10101 WHERE Id_ubicacion = 9002;', 50003;
EXEC #probar N'Un chef como gerente',                       N'INSERT INTO RESTAURANTE (Nombre, Capacidad, Id_ubicacion, Id_gerente) VALUES (N''Otro'', 10, 9002, 9003);', 50004;
EXEC #probar N'El gerente deja de ser ADMIN',               N'UPDATE EMPLEADO SET Rol = ''CHEF'' WHERE Id_empleado = 9001;', 50004;

PRINT N'--- MESA';
EXEC #probar N'Mesas por encima de la capacidad (4+4+3 > 10)', N'INSERT INTO MESA VALUES (9001, 3, 3);', 50008;
EXEC #probar N'Mesa que sí cabe (4+4+2 = 10, se acepta)',      N'INSERT INTO MESA VALUES (9001, 3, 2);', 0;
EXEC #probar N'Bajar la capacidad del restaurante a 7',        N'UPDATE RESTAURANTE SET Capacidad = 7 WHERE Id_restaurante = 9001;', 50008;

PRINT N'--- PEDIDO';
DECLARE @pedido NVARCHAR(MAX) = N'INSERT INTO PEDIDO (Fecha_hora, Comensales, Modalidad, Inicio_ocupacion, Fin_ocupacion, Cedula_cliente, Id_restaurante, Numero_mesa, Id_chef) VALUES ';
DECLARE @sql NVARCHAR(MAX);
SET @sql = @pedido + N'(''2027-01-05'', 5, ''RESERVA'', ''2027-01-11 12:00'', ''2027-01-11 13:15'', ''999999999'', 9001, 1, NULL);';
EXEC #probar N'Más comensales que la capacidad de la mesa', @sql, 50006;
SET @sql = @pedido + N'(''2027-01-05'', 2, ''RESERVA'', ''2027-01-10 13:20'', ''2027-01-10 14:35'', ''999999999'', 9001, 1, NULL);';
EXEC #probar N'Traslape dentro del margen (13:20 < 13:15 + 15 min)', @sql, 50007;
SET @sql = @pedido + N'(''2027-01-05'', 2, ''RESERVA'', ''2027-01-10 13:30'', ''2027-01-10 14:45'', ''999999999'', 9001, 1, NULL);';
EXEC #probar N'Justo después del margen, 13:30 (se acepta)', @sql, 0;
SET @sql = @pedido + N'(''2027-01-05'', 2, ''RESERVA'', ''2027-01-10 12:30'', ''2027-01-10 13:45'', ''999999999'', 9001, 2, NULL);';
EXEC #probar N'Misma hora en otra mesa (se acepta)', @sql, 0;
SET @sql = @pedido + N'(''2027-01-05'', 2, ''RESERVA'', ''2027-01-12 12:00'', ''2027-01-12 13:15'', ''999999999'', 9001, 1, 9001);';
EXEC #probar N'Un ADMIN como chef del pedido', @sql, 50005;
SET @sql = @pedido + N'(''2027-01-12 12:00'', 2, ''AHORA'', ''2027-01-12 12:30'', ''2027-01-12 13:45'', ''999999999'', 9001, 1, NULL);';
EXEC #probar N'Modalidad Ahora con otra hora de inicio (CHECK 547)', @sql, 547;
EXEC #probar N'Asignar el chef 9003 (se acepta)',             N'UPDATE PEDIDO SET Id_chef = 9003 WHERE Id_pedido = 9001;', 0;
EXEC #probar N'Chef con pedido activo cambia de restaurante', N'UPDATE PEDIDO SET Id_chef = 9003 WHERE Id_pedido = 9001; UPDATE EMPLEADO SET Id_restaurante = NULL WHERE Id_empleado = 9003;', 50005;

PRINT N'--- FACTURA, DETALLA e INCLUYE';
EXEC #probar N'Facturar más de lo pedido (1 + 2 > 2)',      N'INSERT INTO FACTURA VALUES (2, ''2027-01-10 13:10'', 9001); INSERT INTO DETALLA VALUES (SCOPE_IDENTITY(), 1, 2);', 50009;
EXEC #probar N'Facturar el resto (1 + 1 = 2, se acepta)',   N'INSERT INTO FACTURA VALUES (2, ''2027-01-10 13:10'', 9001); INSERT INTO DETALLA VALUES (SCOPE_IDENTITY(), 1, 1);', 0;
EXEC #probar N'Facturar un plato que no está en el pedido', N'INSERT INTO DETALLA VALUES (9001, 2, 1);', 50009;
EXEC #probar N'Consecutivo repetido en el restaurante',     N'INSERT INTO FACTURA VALUES (1, ''2027-01-10 13:10'', 9001);', 50010;
EXEC #probar N'Cambiar el precio congelado',                N'UPDATE INCLUYE SET Precio_unitario = 1 WHERE Id_pedido = 9001;', 50011;
EXEC #probar N'Bajar la cantidad pedida bajo lo facturado (2 facturados, pedir 1)',
    N'INSERT INTO FACTURA VALUES (2, ''2027-01-10 13:10'', 9001); INSERT INTO DETALLA VALUES (SCOPE_IDENTITY(), 1, 1); UPDATE INCLUYE SET Cantidad = 1 WHERE Id_pedido = 9001;', 50009;
EXEC #probar N'Completar un plato (se acepta)',             N'UPDATE INCLUYE SET Completado = 1 WHERE Id_pedido = 9001;', 0;
GO

EXEC #limpiar;
GO
