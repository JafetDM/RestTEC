/*
  RestTEC: crea la base de datos desde cero (US01, AB#116).

  CUIDADO: si la base ya existe, la BORRA con todos sus datos.
  Es solo para desarrollo: así cada integrante puede volver a un estado limpio
  ejecutando los scripts 00, 01, 02 y 03 en orden.
*/
USE master;
GO

IF DB_ID(N'RestTEC') IS NOT NULL
BEGIN
    -- Cierra las conexiones abiertas (por ejemplo, la API) para poder borrarla.
    ALTER DATABASE RestTEC SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    DROP DATABASE RestTEC;
END
GO

-- Intercalación en español, sin distinguir mayúsculas (CI) y con tildes (AS):
-- 'ANA@correo.com' y 'ana@correo.com' cuentan como el mismo correo en UNIQUE.
CREATE DATABASE RestTEC COLLATE Modern_Spanish_CI_AS;
GO
