/*
  RestTEC: vistas de SQL Server (US01, AB#116).

  Una vista es una consulta guardada con nombre: se usa como una tabla
  (SELECT ... FROM VW_PLATO), pero no guarda datos; se calcula cada vez.
  Aquí se usan para dos cosas (D-71):
  1. Los atributos derivados del modelo, que no son columnas:
       PLATO.Cantidad, MESA.Ocupado, INCLUYE.Hora_estimada_fin, FACTURA.Monto_total.
  2. Los reportes Top 10 del administrador de restaurante. La API solo lee:
       SELECT ... FROM VW_REPORTE_... WHERE Id_restaurante = @id AND Posicion <= 10
     (una vista no recibe parámetros; el filtro va en el WHERE de la API).

  El reporte "Top 10 platos con mejor feedback" no está aquí: el feedback vive en
  MongoDB y lo calcula la API con una agregación de MongoDB.

  Criterios de los reportes (D-73):
  - Vendido = facturado (DETALLA), no solo pedido: un plato cuenta cuando se cobra.
  - Precios y costos son los congelados en INCLUYE (los de cada pedido), no los
    actuales del menú. Precio_unitario y Costo_unitario del reporte son el
    promedio ponderado de esas ventas.
  - Empates: se ordena por el nombre para que la posición sea siempre la misma.

  Las columnas usan los nombres del relacional; la API las mapea a los DTO de la
  web (p. ej. Unidades_vendidas -> unidadesVendidas).
*/
USE RestTEC;
GO

/* ------------------------------------------------------------------
   Atributos derivados
   ------------------------------------------------------------------ */

-- PLATO.Cantidad = número de ingredientes del plato (filas de CONTIENE).
-- LEFT JOIN: un plato sin ingredientes (no debería existir) sale con 0 en vez de desaparecer.
CREATE OR ALTER VIEW VW_PLATO
AS
SELECT p.Id_plato,
       p.Nombre,
       p.Descripcion,
       p.Calorias,
       p.Tiempo_preparacion,
       p.Es_predeterminado,
       COUNT(c.Id_ingrediente) AS Cantidad
FROM PLATO p
LEFT JOIN CONTIENE c ON c.Id_plato = p.Id_plato
GROUP BY p.Id_plato, p.Nombre, p.Descripcion, p.Calorias, p.Tiempo_preparacion, p.Es_predeterminado;
GO

-- MESA.Ocupado = algún pedido de la mesa tiene un periodo [Inicio, Fin) que
-- incluye la hora actual.
-- Las fechas se guardan en hora de Costa Rica (las envía la API), pero el
-- contenedor de SQL Server está en UTC: por eso la hora actual se convierte
-- con AT TIME ZONE. Es T-SQL propio; en PostgreSQL (Sprint 3) será
-- now() AT TIME ZONE 'America/Costa_Rica'.
CREATE OR ALTER VIEW VW_MESA
AS
SELECT m.Id_restaurante,
       m.Numero,
       m.Capacidad,
       CAST(CASE WHEN EXISTS (
                SELECT 1
                FROM PEDIDO p
                WHERE p.Id_restaurante = m.Id_restaurante
                  AND p.Numero_mesa    = m.Numero
                  AND p.Inicio_ocupacion <= ahora.Hora
                  AND ahora.Hora < p.Fin_ocupacion
            ) THEN 1 ELSE 0 END AS BIT) AS Ocupado
FROM MESA m
CROSS JOIN (SELECT CAST(SYSDATETIMEOFFSET() AT TIME ZONE 'Central America Standard Time' AS DATETIME2(0)) AS Hora) ahora;
GO

-- INCLUYE.Hora_estimada_fin = PEDIDO.Inicio_ocupacion + INCLUYE.Tiempo_estimado.
CREATE OR ALTER VIEW VW_INCLUYE
AS
SELECT i.Id_pedido,
       i.Id_plato,
       i.Cantidad,
       i.Precio_unitario,
       i.Costo_unitario,
       i.Tiempo_estimado,
       i.Completado,
       DATEADD(MINUTE, i.Tiempo_estimado, p.Inicio_ocupacion) AS Hora_estimada_fin
FROM INCLUYE i
JOIN PEDIDO p ON p.Id_pedido = i.Id_pedido;
GO

-- FACTURA.Monto_total = Σ (DETALLA.Cantidad × INCLUYE.Precio_unitario).
-- Se agrega Id_restaurante (viene del pedido) porque la API filtra por él.
CREATE OR ALTER VIEW VW_FACTURA
AS
SELECT f.Id_factura,
       f.Consecutivo,
       f.Fecha_hora,
       f.Id_pedido,
       p.Id_restaurante,
       COALESCE(SUM(d.Cantidad * i.Precio_unitario), 0) AS Monto_total
FROM FACTURA f
JOIN PEDIDO p       ON p.Id_pedido = f.Id_pedido
LEFT JOIN DETALLA d ON d.Id_factura = f.Id_factura
LEFT JOIN INCLUYE i ON i.Id_pedido = f.Id_pedido AND i.Id_plato = d.Id_plato
GROUP BY f.Id_factura, f.Consecutivo, f.Fecha_hora, f.Id_pedido, p.Id_restaurante;
GO

/* ------------------------------------------------------------------
   Apoyo para la API
   ------------------------------------------------------------------ */

-- Ubicación con su cantón y provincia: solo se guarda el distrito, el resto
-- sale de la jerarquía. Lo usan las vistas de restaurantes, empleados y clientes.
CREATE OR ALTER VIEW VW_UBICACION
AS
SELECT u.Id_ubicacion,
       u.Senas,
       d.Id_distrito,
       d.Nombre AS Distrito,
       c.Id_canton,
       c.Nombre AS Canton,
       p.Id_provincia,
       p.Nombre AS Provincia
FROM UBICACION u
JOIN DISTRITO d  ON d.Id_distrito = u.Id_distrito
JOIN CANTON c    ON c.Id_canton = d.Id_canton
JOIN PROVINCIA p ON p.Id_provincia = c.Id_provincia;
GO

/* ------------------------------------------------------------------
   Reportes Top 10 (por restaurante)
   Patrón común:
   1. Un CTE (WITH ventas AS ...) suma lo facturado por restaurante y plato.
   2. ROW_NUMBER() OVER (PARTITION BY Id_restaurante ORDER BY ...) numera
      los platos de cada restaurante del mejor al peor: la columna Posicion.
   ------------------------------------------------------------------ */

-- Top 10 platos más vendidos (unidades facturadas).
CREATE OR ALTER VIEW VW_REPORTE_PLATOS_MAS_VENDIDOS
AS
WITH ventas AS (
    SELECT p.Id_restaurante,
           d.Id_plato,
           SUM(d.Cantidad)                     AS Unidades_vendidas,
           SUM(d.Cantidad * i.Precio_unitario) AS Ingresos_totales
    FROM DETALLA d
    JOIN FACTURA f ON f.Id_factura = d.Id_factura
    JOIN PEDIDO p  ON p.Id_pedido = f.Id_pedido
    JOIN INCLUYE i ON i.Id_pedido = f.Id_pedido AND i.Id_plato = d.Id_plato
    GROUP BY p.Id_restaurante, d.Id_plato
)
SELECT v.Id_restaurante,
       ROW_NUMBER() OVER (PARTITION BY v.Id_restaurante
                          ORDER BY v.Unidades_vendidas DESC, pl.Nombre) AS Posicion,
       v.Id_plato,
       pl.Nombre,
       -- Categorías en un solo texto: 'Almuerzos, Cenas'. La API lo separa en una lista.
       (SELECT STRING_AGG(cat.Nombre, ', ') WITHIN GROUP (ORDER BY cat.Nombre)
        FROM PERTENECE pe
        JOIN CATEGORIA cat ON cat.Id_categoria = pe.Id_categoria
        WHERE pe.Id_plato = v.Id_plato) AS Categorias,
       v.Unidades_vendidas,
       CAST(v.Ingresos_totales / v.Unidades_vendidas AS DECIMAL(12,2)) AS Precio_unitario,
       v.Ingresos_totales
FROM ventas v
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
GO

-- Top 10 platos con más ganancia: Σ cantidad facturada × (precio − costo).
CREATE OR ALTER VIEW VW_REPORTE_PLATOS_MAS_GANANCIA
AS
WITH ventas AS (
    SELECT p.Id_restaurante,
           d.Id_plato,
           SUM(d.Cantidad)                                          AS Unidades_vendidas,
           SUM(d.Cantidad * i.Precio_unitario)                      AS Ingresos_totales,
           SUM(d.Cantidad * i.Costo_unitario)                       AS Costos_totales,
           SUM(d.Cantidad * (i.Precio_unitario - i.Costo_unitario)) AS Ganancia_total
    FROM DETALLA d
    JOIN FACTURA f ON f.Id_factura = d.Id_factura
    JOIN PEDIDO p  ON p.Id_pedido = f.Id_pedido
    JOIN INCLUYE i ON i.Id_pedido = f.Id_pedido AND i.Id_plato = d.Id_plato
    GROUP BY p.Id_restaurante, d.Id_plato
)
SELECT v.Id_restaurante,
       ROW_NUMBER() OVER (PARTITION BY v.Id_restaurante
                          ORDER BY v.Ganancia_total DESC, pl.Nombre) AS Posicion,
       v.Id_plato,
       pl.Nombre,
       CAST(v.Costos_totales   / v.Unidades_vendidas AS DECIMAL(12,2)) AS Costo_unitario,
       CAST(v.Ingresos_totales / v.Unidades_vendidas AS DECIMAL(12,2)) AS Precio_unitario,
       CAST(v.Ganancia_total   / v.Unidades_vendidas AS DECIMAL(12,2)) AS Ganancia_unitaria,
       v.Unidades_vendidas,
       v.Ganancia_total
FROM ventas v
JOIN PLATO pl ON pl.Id_plato = v.Id_plato;
GO

-- Top 10 clientes con más órdenes (pedidos) en el restaurante, con lo que han
-- gastado (suma de sus facturas en ese restaurante).
CREATE OR ALTER VIEW VW_REPORTE_CLIENTES_MAS_ORDENES
AS
WITH ordenes AS (
    SELECT p.Id_restaurante,
           p.Cedula_cliente,
           COUNT(*) AS Cantidad_ordenes
    FROM PEDIDO p
    GROUP BY p.Id_restaurante, p.Cedula_cliente
),
gastos AS (
    SELECT f.Id_restaurante,
           p.Cedula_cliente,
           SUM(f.Monto_total) AS Monto_total_gastado
    FROM VW_FACTURA f
    JOIN PEDIDO p ON p.Id_pedido = f.Id_pedido
    GROUP BY f.Id_restaurante, p.Cedula_cliente
)
SELECT o.Id_restaurante,
       ROW_NUMBER() OVER (PARTITION BY o.Id_restaurante
                          ORDER BY o.Cantidad_ordenes DESC, COALESCE(g.Monto_total_gastado, 0) DESC, c.Cedula) AS Posicion,
       c.Cedula,
       -- CONCAT_WS une con espacios y omite las partes vacías (Nombre2, Apellido2).
       CONCAT_WS(' ', c.Nombre1, c.Nombre2, c.Apellido1, c.Apellido2) AS Nombre_completo,
       c.Correo,
       o.Cantidad_ordenes,
       COALESCE(g.Monto_total_gastado, 0) AS Monto_total_gastado
FROM ordenes o
JOIN CLIENTE c     ON c.Cedula = o.Cedula_cliente
LEFT JOIN gastos g ON g.Id_restaurante = o.Id_restaurante AND g.Cedula_cliente = o.Cedula_cliente;
GO
