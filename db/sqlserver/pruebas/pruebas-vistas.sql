/*
  RestTEC: pruebas de las vistas (04-vistas.sql).

  Ejecutar después de 00 a 04. Arma un escenario pequeño con resultados
  conocidos dentro de una transacción y al final la revierte (ROLLBACK):
  la BD queda igual que antes.

  Escenario: restaurante con mesas 1 y 2. Ana tiene un pedido ocupando la mesa 1
  ahora mismo y otro de ayer; Luis tiene uno de anteayer.
    Casado (4):      precio 5000, costo 2000
    Gallo pinto (3): precio 3000 en el pedido de Ana y 3500 en el de Luis, costo 1000
    Factura 1 (pedido de ayer de Ana): 2 Casados + 1 Gallo pinto = 13 000
    Factura 2 (pedido de Luis):        4 Gallos pintos           = 14 000

  Cada consulta indica en el PRINT el resultado esperado.
*/
USE RestTEC;
GO
SET NOCOUNT ON;
BEGIN TRAN;
INSERT INTO UBICACION (Senas, Id_distrito) VALUES (N'x', 30102); DECLARE @u INT = SCOPE_IDENTITY();
INSERT INTO EMPLEADO (Nombre1,Apellido1,Fecha_nacimiento,Salario,Rol,Correo,Contrasena) VALUES (N'G',N'P','1990-01-01',1,'ADMIN','g@p.test','x'); DECLARE @g INT = SCOPE_IDENTITY();
INSERT INTO RESTAURANTE (Nombre,Capacidad,Id_ubicacion,Id_gerente) VALUES (N'R',20,@u,@g); DECLARE @r INT = SCOPE_IDENTITY();
INSERT INTO MESA VALUES (@r,1,4),(@r,2,4);
INSERT INTO CLIENTE (Cedula,Nombre1,Apellido1,Apellido2,Fecha_nacimiento,Correo,Contrasena) VALUES ('111111111',N'Ana',N'Mora',NULL,'1990-01-01','ana@p.test','x'),('222222222',N'Luis',N'Soto',N'Vargas','1990-01-01','luis@p.test','x');
DECLARE @ahora DATETIME2(0) = CAST(SYSDATETIMEOFFSET() AT TIME ZONE 'Central America Standard Time' AS DATETIME2(0));
-- P1 Ana, mesa 1, ocupando AHORA; P2 Ana, mesa 2, ayer; P3 Luis, mesa 2, anteayer
INSERT INTO PEDIDO (Fecha_hora,Comensales,Modalidad,Inicio_ocupacion,Fin_ocupacion,Cedula_cliente,Id_restaurante,Numero_mesa) VALUES
 (DATEADD(MINUTE,-10,@ahora),2,'AHORA',DATEADD(MINUTE,-10,@ahora),DATEADD(MINUTE,80,@ahora),'111111111',@r,1);
DECLARE @p1 INT = SCOPE_IDENTITY();
INSERT INTO PEDIDO (Fecha_hora,Comensales,Modalidad,Inicio_ocupacion,Fin_ocupacion,Cedula_cliente,Id_restaurante,Numero_mesa) VALUES
 (DATEADD(DAY,-1,@ahora),2,'AHORA',DATEADD(DAY,-1,@ahora),DATEADD(MINUTE,90,DATEADD(DAY,-1,@ahora)),'111111111',@r,2);
DECLARE @p2 INT = SCOPE_IDENTITY();
INSERT INTO PEDIDO (Fecha_hora,Comensales,Modalidad,Inicio_ocupacion,Fin_ocupacion,Cedula_cliente,Id_restaurante,Numero_mesa) VALUES
 (DATEADD(DAY,-2,@ahora),2,'AHORA',DATEADD(DAY,-2,@ahora),DATEADD(MINUTE,90,DATEADD(DAY,-2,@ahora)),'222222222',@r,2);
DECLARE @p3 INT = SCOPE_IDENTITY();
-- Casado (4): precio 5000 costo 2000; Gallo pinto (3): precio 3000 costo 1000
INSERT INTO INCLUYE (Id_pedido,Id_plato,Cantidad,Precio_unitario,Costo_unitario,Tiempo_estimado) VALUES
 (@p1,4,1,5000,2000,20),(@p2,4,2,5000,2000,20),(@p2,3,1,3000,1000,15),(@p3,3,4,3500,1000,15);
INSERT INTO FACTURA VALUES (1,@ahora,@p2); DECLARE @f1 INT = SCOPE_IDENTITY();
INSERT INTO DETALLA VALUES (@f1,4,2),(@f1,3,1);            -- 10000 + 3000 = 13000
INSERT INTO FACTURA VALUES (2,@ahora,@p3); DECLARE @f2 INT = SCOPE_IDENTITY();
INSERT INTO DETALLA VALUES (@f2,3,4);                      -- 14000
PRINT 'VW_PLATO (Casado 7, Gallo pinto 11):';
SELECT Nombre, Cantidad FROM VW_PLATO WHERE Id_plato IN (3,4);
PRINT 'VW_MESA (mesa 1 ocupada, mesa 2 libre):';
SELECT Numero, Ocupado FROM VW_MESA WHERE Id_restaurante=@r;
PRINT 'VW_INCLUYE (empezó hace 10 min + 20 min de preparación = termina en 10 min):';
SELECT Id_plato, DATEDIFF(MINUTE, @ahora, Hora_estimada_fin) AS min_desde_ahora FROM VW_INCLUYE WHERE Id_pedido=@p1;
PRINT 'VW_FACTURA (13000 y 14000):';
SELECT Consecutivo, Monto_total FROM VW_FACTURA WHERE Id_restaurante=@r;
PRINT 'MAS VENDIDOS (Gallo 5 uds, 17000, prom 3400; Casado 2 uds 10000):';
SELECT Posicion, Nombre, Categorias, Unidades_vendidas, Precio_unitario, Ingresos_totales FROM VW_REPORTE_PLATOS_MAS_VENDIDOS WHERE Id_restaurante=@r ORDER BY Posicion;
PRINT 'MAS GANANCIA (Gallo 12000; Casado 6000):';
SELECT Posicion, Nombre, Costo_unitario, Precio_unitario, Ganancia_unitaria, Unidades_vendidas, Ganancia_total FROM VW_REPORTE_PLATOS_MAS_GANANCIA WHERE Id_restaurante=@r ORDER BY Posicion;
PRINT 'CLIENTES (Ana 2 ordenes 13000; Luis 1 orden 14000):';
SELECT Posicion, Cedula, Nombre_completo, Cantidad_ordenes, Monto_total_gastado FROM VW_REPORTE_CLIENTES_MAS_ORDENES WHERE Id_restaurante=@r ORDER BY Posicion;
PRINT 'VW_UBICACION (Occidental, Cartago, Cartago):';
SELECT Distrito, Canton, Provincia FROM VW_UBICACION WHERE Id_ubicacion=@u;
ROLLBACK;
