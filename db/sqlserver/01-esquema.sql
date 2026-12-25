/*
  RestTEC: esquema de SQL Server (US01, AB#116).

  Fuente: docu/Modelo relacional RestTEC v2.drawio (mapeo del conceptual v4).
  23 tablas. FEEDBACK y RECIBE no están aquí porque viven en MongoDB.

  Convenciones:
  - Nombres de tablas y columnas iguales al relacional (sin tildes ni ñ).
  - Toda restricción lleva nombre (PK_, FK_, UQ_, CK_, DF_, IX_). Si una
    restricción falla, el error trae ese nombre y la API puede traducirlo a un
    mensaje amigable (p. ej. UQ_CLIENTE_Correo -> 409 "El correo ya existe").
  - NVARCHAR para texto escrito por personas (admite tildes y ñ); VARCHAR para
    códigos ASCII (correo, hash, teléfono, cédula, rol, estado, modalidad).
  - Dinero en DECIMAL(12,2), nunca FLOAT (FLOAT tiene error de redondeo).
  - Tiempos de preparación en minutos (INT). Fechas en DATETIME2(0): precisión
    de segundos. El contenedor está en UTC, así que la API envía la hora; las
    tablas no usan la hora del servidor como valor por defecto.
  - Los atributos derivados (PLATO.Cantidad, MESA.Ocupado,
    INCLUYE.Hora_estimada_fin, FACTURA.Monto_total) NO son columnas: se
    calculan en vistas (script 04).
  - Reglas que involucran varias tablas o filas (traslape de mesas,
    consecutivo por restaurante, un restaurante por distrito, etc.) van en
    triggers (script 03). Aquí solo hay restricciones de una sola fila.
*/
USE RestTEC;
GO

/* ------------------------------------------------------------------
   1. Catálogos de ubicación: PROVINCIA -> CANTON -> DISTRITO
   Las llaves no son IDENTITY: se usan los códigos oficiales del INEC,
   que se cargan en el script de datos iniciales.
   ------------------------------------------------------------------ */
CREATE TABLE PROVINCIA (
    Id_provincia INT          NOT NULL,
    Nombre       NVARCHAR(50) NOT NULL,
    CONSTRAINT PK_PROVINCIA        PRIMARY KEY (Id_provincia),
    CONSTRAINT UQ_PROVINCIA_Nombre UNIQUE (Nombre)
);

-- COMPRENDE (PROVINCIA 1:N CANTON): la FK va en el lado N.
CREATE TABLE CANTON (
    Id_canton    INT          NOT NULL,
    Nombre       NVARCHAR(60) NOT NULL,
    Id_provincia INT          NOT NULL,
    CONSTRAINT PK_CANTON           PRIMARY KEY (Id_canton),
    CONSTRAINT FK_CANTON_PROVINCIA FOREIGN KEY (Id_provincia) REFERENCES PROVINCIA (Id_provincia),
    -- Dos provincias pueden tener un cantón con el mismo nombre, pero no la misma provincia.
    CONSTRAINT UQ_CANTON_Nombre    UNIQUE (Id_provincia, Nombre)
);

-- SE_DIVIDE_EN (CANTON 1:N DISTRITO).
CREATE TABLE DISTRITO (
    Id_distrito INT          NOT NULL,
    Nombre      NVARCHAR(60) NOT NULL,
    Id_canton   INT          NOT NULL,
    CONSTRAINT PK_DISTRITO        PRIMARY KEY (Id_distrito),
    CONSTRAINT FK_DISTRITO_CANTON FOREIGN KEY (Id_canton) REFERENCES CANTON (Id_canton),
    CONSTRAINT UQ_DISTRITO_Nombre UNIQUE (Id_canton, Nombre)
);

-- ESTÁ_EN (UBICACION N:1 DISTRITO): solo se guarda el distrito; el cantón y
-- la provincia se obtienen por la jerarquía.
CREATE TABLE UBICACION (
    Id_ubicacion INT IDENTITY(1,1) NOT NULL,
    Senas        NVARCHAR(250)     NOT NULL,
    Id_distrito  INT               NOT NULL,
    CONSTRAINT PK_UBICACION          PRIMARY KEY (Id_ubicacion),
    CONSTRAINT FK_UBICACION_DISTRITO FOREIGN KEY (Id_distrito) REFERENCES DISTRITO (Id_distrito)
);
GO

/* ------------------------------------------------------------------
   2. Catálogo de platos
   ------------------------------------------------------------------ */
CREATE TABLE CATEGORIA (
    Id_categoria INT IDENTITY(1,1) NOT NULL,
    Nombre       NVARCHAR(50)      NOT NULL,
    CONSTRAINT PK_CATEGORIA        PRIMARY KEY (Id_categoria),
    CONSTRAINT UQ_CATEGORIA_Nombre UNIQUE (Nombre)
);

CREATE TABLE INGREDIENTE (
    Id_ingrediente INT IDENTITY(1,1) NOT NULL,
    Nombre         NVARCHAR(60)      NOT NULL,
    CONSTRAINT PK_INGREDIENTE        PRIMARY KEY (Id_ingrediente),
    CONSTRAINT UQ_INGREDIENTE_Nombre UNIQUE (Nombre)
);

-- PLATO.Cantidad (derivado = número de ingredientes) no es columna.
CREATE TABLE PLATO (
    Id_plato           INT IDENTITY(1,1) NOT NULL,
    Nombre             NVARCHAR(80)      NOT NULL,
    Descripcion        NVARCHAR(500)     NULL,
    Calorias           INT               NOT NULL,
    Tiempo_preparacion INT               NOT NULL,  -- minutos
    Es_predeterminado  BIT               NOT NULL CONSTRAINT DF_PLATO_Es_predeterminado DEFAULT 0,
    CONSTRAINT PK_PLATO                    PRIMARY KEY (Id_plato),
    CONSTRAINT UQ_PLATO_Nombre             UNIQUE (Nombre),
    CONSTRAINT CK_PLATO_Calorias           CHECK (Calorias >= 0),
    CONSTRAINT CK_PLATO_Tiempo_preparacion CHECK (Tiempo_preparacion > 0)
);

-- PERTENECE (PLATO N:M CATEGORIA). Tabla puente: la PK son las dos FK.
-- ON DELETE CASCADE: si se borra el plato, sus filas aquí sobran.
CREATE TABLE PERTENECE (
    Id_plato     INT NOT NULL,
    Id_categoria INT NOT NULL,
    CONSTRAINT PK_PERTENECE           PRIMARY KEY (Id_plato, Id_categoria),
    CONSTRAINT FK_PERTENECE_PLATO     FOREIGN KEY (Id_plato)     REFERENCES PLATO (Id_plato) ON DELETE CASCADE,
    CONSTRAINT FK_PERTENECE_CATEGORIA FOREIGN KEY (Id_categoria) REFERENCES CATEGORIA (Id_categoria)
);

-- CONTIENE (PLATO N:M INGREDIENTE).
CREATE TABLE CONTIENE (
    Id_plato       INT NOT NULL,
    Id_ingrediente INT NOT NULL,
    CONSTRAINT PK_CONTIENE             PRIMARY KEY (Id_plato, Id_ingrediente),
    CONSTRAINT FK_CONTIENE_PLATO       FOREIGN KEY (Id_plato)       REFERENCES PLATO (Id_plato) ON DELETE CASCADE,
    CONSTRAINT FK_CONTIENE_INGREDIENTE FOREIGN KEY (Id_ingrediente) REFERENCES INGREDIENTE (Id_ingrediente)
);
GO

/* ------------------------------------------------------------------
   3. EMPLEADO y RESTAURANTE (referencia circular)
   EMPLEADO.Id_restaurante -> RESTAURANTE (TRABAJA_EN) y
   RESTAURANTE.Id_gerente  -> EMPLEADO   (GERENCIA).
   Una FK solo puede apuntar a una tabla que ya existe, así que se crea
   EMPLEADO sin esa FK, luego RESTAURANTE, y al final se agrega la FK
   con ALTER TABLE.
   ------------------------------------------------------------------ */
CREATE TABLE EMPLEADO (
    Id_empleado      INT IDENTITY(1,1) NOT NULL,
    Nombre1          NVARCHAR(40)      NOT NULL,
    Nombre2          NVARCHAR(40)      NULL,
    Apellido1        NVARCHAR(40)      NOT NULL,
    Apellido2        NVARCHAR(40)      NULL,
    Fecha_nacimiento DATE              NOT NULL,
    Salario          DECIMAL(12,2)     NOT NULL,
    Rol              VARCHAR(10)       NOT NULL,
    Correo           VARCHAR(254)      NOT NULL,
    Contrasena       VARCHAR(255)      NOT NULL,  -- hash PBKDF2, nunca texto plano
    Id_restaurante   INT               NULL,      -- TRABAJA_EN; vacío para el Dueño o si no está asignado
    CONSTRAINT PK_EMPLEADO         PRIMARY KEY (Id_empleado),
    CONSTRAINT UQ_EMPLEADO_Correo  UNIQUE (Correo),
    CONSTRAINT CK_EMPLEADO_Rol     CHECK (Rol IN ('DUENO', 'ADMIN', 'CHEF')),
    CONSTRAINT CK_EMPLEADO_Salario CHECK (Salario >= 0),
    CONSTRAINT CK_EMPLEADO_Correo  CHECK (Correo LIKE '_%@_%._%'),
    -- El Dueño no trabaja en un restaurante en particular.
    CONSTRAINT CK_EMPLEADO_Dueno_sin_restaurante CHECK (Rol <> 'DUENO' OR Id_restaurante IS NULL)
);

-- Teléfonos (multivaluado): una fila por teléfono. La PK es (dueño, teléfono).
CREATE TABLE TELEFONO_EMPLEADO (
    Id_empleado INT         NOT NULL,
    Telefono    VARCHAR(20) NOT NULL,
    CONSTRAINT PK_TELEFONO_EMPLEADO          PRIMARY KEY (Id_empleado, Telefono),
    CONSTRAINT FK_TELEFONO_EMPLEADO_EMPLEADO FOREIGN KEY (Id_empleado) REFERENCES EMPLEADO (Id_empleado) ON DELETE CASCADE,
    -- Solo dígitos, espacios, guiones y '+', con al menos 8 caracteres.
    CONSTRAINT CK_TELEFONO_EMPLEADO_Formato  CHECK (Telefono NOT LIKE '%[^0-9 +-]%' AND LEN(Telefono) >= 8)
);

-- RESIDE (EMPLEADO M:N UBICACION).
CREATE TABLE RESIDE (
    Id_empleado  INT NOT NULL,
    Id_ubicacion INT NOT NULL,
    CONSTRAINT PK_RESIDE           PRIMARY KEY (Id_empleado, Id_ubicacion),
    CONSTRAINT FK_RESIDE_EMPLEADO  FOREIGN KEY (Id_empleado)  REFERENCES EMPLEADO (Id_empleado) ON DELETE CASCADE,
    CONSTRAINT FK_RESIDE_UBICACION FOREIGN KEY (Id_ubicacion) REFERENCES UBICACION (Id_ubicacion)
);

-- SE_UBICA y GERENCIA son 1:1 con participación total de RESTAURANTE:
-- FK NOT NULL + UNIQUE (una ubicación y un gerente por restaurante, y viceversa).
-- "Un restaurante por distrito" no se puede expresar aquí (el distrito está en
-- UBICACION): lo refuerza un trigger del script 03.
CREATE TABLE RESTAURANTE (
    Id_restaurante INT IDENTITY(1,1) NOT NULL,
    Nombre         NVARCHAR(80)      NOT NULL,
    Capacidad      INT               NOT NULL,
    Id_ubicacion   INT               NOT NULL,
    Id_gerente     INT               NOT NULL,
    CONSTRAINT PK_RESTAURANTE              PRIMARY KEY (Id_restaurante),
    CONSTRAINT FK_RESTAURANTE_UBICACION    FOREIGN KEY (Id_ubicacion) REFERENCES UBICACION (Id_ubicacion),
    CONSTRAINT FK_RESTAURANTE_GERENTE      FOREIGN KEY (Id_gerente)   REFERENCES EMPLEADO (Id_empleado),
    CONSTRAINT UQ_RESTAURANTE_Id_ubicacion UNIQUE (Id_ubicacion),
    CONSTRAINT UQ_RESTAURANTE_Id_gerente   UNIQUE (Id_gerente),
    CONSTRAINT CK_RESTAURANTE_Capacidad    CHECK (Capacidad > 0)
);
GO

-- Cierra el círculo: ahora que RESTAURANTE existe, se agrega TRABAJA_EN.
-- Sin ON DELETE: no se puede borrar un restaurante con empleados asignados;
-- la API debe desasignarlos primero.
ALTER TABLE EMPLEADO
    ADD CONSTRAINT FK_EMPLEADO_RESTAURANTE
    FOREIGN KEY (Id_restaurante) REFERENCES RESTAURANTE (Id_restaurante);
GO

CREATE TABLE TELEFONO_RESTAURANTE (
    Id_restaurante INT         NOT NULL,
    Telefono       VARCHAR(20) NOT NULL,
    CONSTRAINT PK_TELEFONO_RESTAURANTE             PRIMARY KEY (Id_restaurante, Telefono),
    CONSTRAINT FK_TELEFONO_RESTAURANTE_RESTAURANTE FOREIGN KEY (Id_restaurante) REFERENCES RESTAURANTE (Id_restaurante) ON DELETE CASCADE,
    CONSTRAINT CK_TELEFONO_RESTAURANTE_Formato     CHECK (Telefono NOT LIKE '%[^0-9 +-]%' AND LEN(Telefono) >= 8)
);

-- MESA es entidad débil de RESTAURANTE (relación identificadora TIENE):
-- su PK es la PK del dueño + la llave parcial Numero. La mesa 1 del
-- restaurante A y la mesa 1 del restaurante B son filas distintas.
-- MESA.Ocupado (derivado) no es columna.
CREATE TABLE MESA (
    Id_restaurante INT NOT NULL,
    Numero         INT NOT NULL,
    Capacidad      INT NOT NULL,
    CONSTRAINT PK_MESA             PRIMARY KEY (Id_restaurante, Numero),
    CONSTRAINT FK_MESA_RESTAURANTE FOREIGN KEY (Id_restaurante) REFERENCES RESTAURANTE (Id_restaurante) ON DELETE CASCADE,
    CONSTRAINT CK_MESA_Numero      CHECK (Numero > 0),
    CONSTRAINT CK_MESA_Capacidad   CHECK (Capacidad > 0)
);

-- OFRECE (RESTAURANTE M:N PLATO) = el menú, con costo y precio propios.
-- Borrar un plato del catálogo lo quita de los menús (CASCADE); el trigger del
-- script 03 impide borrar los predeterminados.
CREATE TABLE OFRECE (
    Id_restaurante INT           NOT NULL,
    Id_plato       INT           NOT NULL,
    Costo          DECIMAL(12,2) NOT NULL,
    Precio         DECIMAL(12,2) NOT NULL,
    CONSTRAINT PK_OFRECE             PRIMARY KEY (Id_restaurante, Id_plato),
    CONSTRAINT FK_OFRECE_RESTAURANTE FOREIGN KEY (Id_restaurante) REFERENCES RESTAURANTE (Id_restaurante) ON DELETE CASCADE,
    CONSTRAINT FK_OFRECE_PLATO       FOREIGN KEY (Id_plato)       REFERENCES PLATO (Id_plato) ON DELETE CASCADE,
    CONSTRAINT CK_OFRECE_Costo       CHECK (Costo >= 0),
    CONSTRAINT CK_OFRECE_Precio      CHECK (Precio >= 0)
);
GO

/* ------------------------------------------------------------------
   4. CLIENTE
   ------------------------------------------------------------------ */
CREATE TABLE CLIENTE (
    Cedula           VARCHAR(20)  NOT NULL,
    Nombre1          NVARCHAR(40) NOT NULL,
    Nombre2          NVARCHAR(40) NULL,
    Apellido1        NVARCHAR(40) NOT NULL,
    Apellido2        NVARCHAR(40) NULL,
    Fecha_nacimiento DATE         NOT NULL,
    Correo           VARCHAR(254) NOT NULL,
    Contrasena       VARCHAR(255) NOT NULL,  -- hash PBKDF2
    CONSTRAINT PK_CLIENTE        PRIMARY KEY (Cedula),
    CONSTRAINT UQ_CLIENTE_Correo UNIQUE (Correo),
    CONSTRAINT CK_CLIENTE_Cedula CHECK (Cedula NOT LIKE '%[^0-9]%' AND LEN(Cedula) >= 9),  -- solo dígitos, como valida el móvil
    CONSTRAINT CK_CLIENTE_Correo CHECK (Correo LIKE '_%@_%._%')
);

CREATE TABLE TELEFONO_CLIENTE (
    Cedula   VARCHAR(20) NOT NULL,
    Telefono VARCHAR(20) NOT NULL,
    CONSTRAINT PK_TELEFONO_CLIENTE         PRIMARY KEY (Cedula, Telefono),
    CONSTRAINT FK_TELEFONO_CLIENTE_CLIENTE FOREIGN KEY (Cedula) REFERENCES CLIENTE (Cedula) ON DELETE CASCADE,
    CONSTRAINT CK_TELEFONO_CLIENTE_Formato CHECK (Telefono NOT LIKE '%[^0-9 +-]%' AND LEN(Telefono) >= 8)
);

-- REGISTRA (CLIENTE M:N UBICACION).
CREATE TABLE REGISTRA (
    Cedula       VARCHAR(20) NOT NULL,
    Id_ubicacion INT         NOT NULL,
    CONSTRAINT PK_REGISTRA           PRIMARY KEY (Cedula, Id_ubicacion),
    CONSTRAINT FK_REGISTRA_CLIENTE   FOREIGN KEY (Cedula)       REFERENCES CLIENTE (Cedula) ON DELETE CASCADE,
    CONSTRAINT FK_REGISTRA_UBICACION FOREIGN KEY (Id_ubicacion) REFERENCES UBICACION (Id_ubicacion)
);
GO

/* ------------------------------------------------------------------
   5. PEDIDO, INCLUYE, FACTURA, DETALLA
   ------------------------------------------------------------------ */
-- REALIZA, OCUPA y PREPARA son 1:N: sus FK van en PEDIDO.
-- OCUPA apunta a MESA, cuya PK es compuesta, así que la FK también lo es.
CREATE TABLE PEDIDO (
    Id_pedido        INT IDENTITY(1,1) NOT NULL,
    Fecha_hora       DATETIME2(0)      NOT NULL,
    Comensales       INT               NOT NULL,
    Estado           VARCHAR(15)       NOT NULL CONSTRAINT DF_PEDIDO_Estado DEFAULT 'NO_REALIZADO',
    Modalidad        VARCHAR(10)       NOT NULL,
    Inicio_ocupacion DATETIME2(0)      NOT NULL,
    Fin_ocupacion    DATETIME2(0)      NOT NULL,  -- se guarda (D-70): Inicio + duración de la franja
    Observaciones    NVARCHAR(500)     NULL,
    Cedula_cliente   VARCHAR(20)       NOT NULL,
    Id_restaurante   INT               NOT NULL,
    Numero_mesa      INT               NOT NULL,
    Id_chef          INT               NULL,      -- vacío mientras ningún chef toma el pedido
    CONSTRAINT PK_PEDIDO            PRIMARY KEY (Id_pedido),
    CONSTRAINT FK_PEDIDO_CLIENTE    FOREIGN KEY (Cedula_cliente)              REFERENCES CLIENTE (Cedula),
    CONSTRAINT FK_PEDIDO_MESA       FOREIGN KEY (Id_restaurante, Numero_mesa) REFERENCES MESA (Id_restaurante, Numero),
    CONSTRAINT FK_PEDIDO_CHEF       FOREIGN KEY (Id_chef)                     REFERENCES EMPLEADO (Id_empleado),
    CONSTRAINT CK_PEDIDO_Comensales CHECK (Comensales > 0),
    CONSTRAINT CK_PEDIDO_Estado     CHECK (Estado IN ('NO_REALIZADO', 'EN_PREPARACION', 'LISTO', 'ENTREGADO')),
    CONSTRAINT CK_PEDIDO_Modalidad  CHECK (Modalidad IN ('AHORA', 'RESERVA')),
    CONSTRAINT CK_PEDIDO_Periodo    CHECK (Fin_ocupacion > Inicio_ocupacion),
    -- En modalidad Ahora, la ocupación empieza cuando se hace el pedido.
    CONSTRAINT CK_PEDIDO_Ahora      CHECK (Modalidad = 'RESERVA' OR Inicio_ocupacion = Fecha_hora)
);

-- INCLUYE (PEDIDO N:M PLATO). Precio y costo se copian de OFRECE al crear el
-- pedido; Tiempo_estimado se guarda (no se puede recalcular después).
-- Hora_estimada_fin (derivado) no es columna.
-- FK a PLATO sin CASCADE: un plato con pedidos no se puede borrar (historial).
CREATE TABLE INCLUYE (
    Id_pedido       INT           NOT NULL,
    Id_plato        INT           NOT NULL,
    Cantidad        INT           NOT NULL,
    Precio_unitario DECIMAL(12,2) NOT NULL,
    Costo_unitario  DECIMAL(12,2) NOT NULL,
    Tiempo_estimado INT           NOT NULL,  -- minutos
    Completado      BIT           NOT NULL CONSTRAINT DF_INCLUYE_Completado DEFAULT 0,
    CONSTRAINT PK_INCLUYE                 PRIMARY KEY (Id_pedido, Id_plato),
    CONSTRAINT FK_INCLUYE_PEDIDO          FOREIGN KEY (Id_pedido) REFERENCES PEDIDO (Id_pedido) ON DELETE CASCADE,
    CONSTRAINT FK_INCLUYE_PLATO           FOREIGN KEY (Id_plato)  REFERENCES PLATO (Id_plato),
    CONSTRAINT CK_INCLUYE_Cantidad        CHECK (Cantidad > 0),
    CONSTRAINT CK_INCLUYE_Precio_unitario CHECK (Precio_unitario >= 0),
    CONSTRAINT CK_INCLUYE_Costo_unitario  CHECK (Costo_unitario >= 0),
    CONSTRAINT CK_INCLUYE_Tiempo_estimado CHECK (Tiempo_estimado > 0)
);

-- GENERA (PEDIDO 1:N FACTURA). Monto_total (derivado) no es columna.
-- Consecutivo es único POR RESTAURANTE, pero FACTURA no tiene el restaurante
-- (está en PEDIDO): un UNIQUE no alcanza, lo refuerza un trigger del script 03.
-- Sin CASCADE desde PEDIDO: un pedido facturado no se puede borrar.
CREATE TABLE FACTURA (
    Id_factura  INT IDENTITY(1,1) NOT NULL,
    Consecutivo INT               NOT NULL,
    Fecha_hora  DATETIME2(0)      NOT NULL,
    Id_pedido   INT               NOT NULL,
    CONSTRAINT PK_FACTURA             PRIMARY KEY (Id_factura),
    CONSTRAINT FK_FACTURA_PEDIDO      FOREIGN KEY (Id_pedido) REFERENCES PEDIDO (Id_pedido),
    CONSTRAINT CK_FACTURA_Consecutivo CHECK (Consecutivo > 0)
);

-- DETALLA (FACTURA N:M PLATO): qué platos y cuántos cubre cada factura.
CREATE TABLE DETALLA (
    Id_factura INT NOT NULL,
    Id_plato   INT NOT NULL,
    Cantidad   INT NOT NULL,
    CONSTRAINT PK_DETALLA          PRIMARY KEY (Id_factura, Id_plato),
    CONSTRAINT FK_DETALLA_FACTURA  FOREIGN KEY (Id_factura) REFERENCES FACTURA (Id_factura) ON DELETE CASCADE,
    CONSTRAINT FK_DETALLA_PLATO    FOREIGN KEY (Id_plato)   REFERENCES PLATO (Id_plato),
    CONSTRAINT CK_DETALLA_Cantidad CHECK (Cantidad > 0)
);
GO

/* ------------------------------------------------------------------
   6. Índices
   SQL Server crea índice automáticamente para cada PK y UNIQUE, pero NO
   para las FK. Se agregan en las FK que se consultan seguido.
   ------------------------------------------------------------------ */
CREATE INDEX IX_EMPLEADO_Id_restaurante ON EMPLEADO (Id_restaurante);
CREATE INDEX IX_PEDIDO_Cedula_cliente   ON PEDIDO (Cedula_cliente);   -- "mis pedidos" en el móvil
CREATE INDEX IX_PEDIDO_Mesa_periodo     ON PEDIDO (Id_restaurante, Numero_mesa, Inicio_ocupacion);  -- traslapes y disponibilidad
CREATE INDEX IX_PEDIDO_Id_chef          ON PEDIDO (Id_chef);          -- vista del chef
CREATE INDEX IX_FACTURA_Id_pedido       ON FACTURA (Id_pedido);
GO
