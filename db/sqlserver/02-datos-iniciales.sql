/*
  RestTEC: datos iniciales (US01, AB#116). SEED REFERENCE SCRIPT

  Solo lo que el sistema necesita para arrancar, no datos de prueba:
  - Catálogos completos de PROVINCIA (7), CANTON (84) y DISTRITO (492), con
    los códigos y nombres oficiales de la División Territorial Administrativa
    (Decreto Ejecutivo 44882-MGP, Alcance 12 a La Gaceta 17 del 28/01/2025).
    El código del distrito es provincia (1) + cantón (2) + distrito (2):
    30101 = Cartago (3), cantón Cartago (01), distrito Oriental (01).
    Los códigos 20306, 60109 y 60702 no existen: el decreto los declara
    desiertos porque esos distritos pasaron a ser los cantones Río Cuarto,
    Monteverde y Puerto Jiménez.
  - Las 11 categorías por defecto y los ingredientes iniciales.
  - Los 6 platos predeterminados del enunciado, con sus categorías e ingredientes.
  - El usuario Dueño, para poder entrar a la web la primera vez y crear todo lo demás.

  Los restaurantes, empleados, mesas, clientes y pedidos de prueba van en un
  script aparte (05), que se ejecuta DESPUÉS de los triggers para que también
  ellos se validen.

  Los ids de categorías, ingredientes, platos y del Dueño coinciden con los
  datos de prueba del Sprint 1 (web y móvil).

  CONTRASEÑA: el repo no guarda contraseñas ni hashes conocidos. El hash del
  Dueño llega como variable de sqlcmd al ejecutar el script:
      sqlcmd ... -v HASH_PRUEBA="PBKDF2-SHA256$..." -i 02-datos-iniciales.sql
  El hash se genera con:  dotnet run --project api/RestTEC.Api -- hash "TuContraseña"
  Lo normal es no hacerlo a mano: "node scripts/bd.mjs reiniciar" corre del 00 al 05
  y pasa el hash de api/RestTEC.Api/appsettings.Development.json.
*/
USE RestTEC;
GO
SET NOCOUNT ON;
-- Si una instrucción falla, se revierte toda la transacción (no quedan datos a medias).
SET XACT_ABORT ON;
BEGIN TRANSACTION;

/* ------------------------------------------------------------------
   Ubicación: provincia -> cantón -> distrito
   Generado a partir del texto del decreto 44882-MGP (no se escribió a mano).
   ------------------------------------------------------------------ */
INSERT INTO PROVINCIA (Id_provincia, Nombre) VALUES
    (1, N'San José'), (2, N'Alajuela'), (3, N'Cartago'), (4, N'Heredia'),
    (5, N'Guanacaste'), (6, N'Puntarenas'), (7, N'Limón');

INSERT INTO CANTON (Id_canton, Nombre, Id_provincia) VALUES
    (101, N'San José', 1), (102, N'Escazú', 1), (103, N'Desamparados', 1), (104, N'Puriscal', 1),
    (105, N'Tarrazú', 1), (106, N'Aserrí', 1), (107, N'Mora', 1), (108, N'Goicoechea', 1),
    (109, N'Santa Ana', 1), (110, N'Alajuelita', 1), (111, N'Vázquez de Coronado', 1), (112, N'Acosta', 1),
    (113, N'Tibás', 1), (114, N'Moravia', 1), (115, N'Montes de Oca', 1), (116, N'Turrubares', 1),
    (117, N'Dota', 1), (118, N'Curridabat', 1), (119, N'Pérez Zeledón', 1), (120, N'León Cortés Castro', 1),
    (201, N'Alajuela', 2), (202, N'San Ramón', 2), (203, N'Grecia', 2), (204, N'San Mateo', 2),
    (205, N'Atenas', 2), (206, N'Naranjo', 2), (207, N'Palmares', 2), (208, N'Poás', 2),
    (209, N'Orotina', 2), (210, N'San Carlos', 2), (211, N'Zarcero', 2), (212, N'Sarchí', 2),
    (213, N'Upala', 2), (214, N'Los Chiles', 2), (215, N'Guatuso', 2), (216, N'Río Cuarto', 2),
    (301, N'Cartago', 3), (302, N'Paraíso', 3), (303, N'La Unión', 3), (304, N'Jiménez', 3),
    (305, N'Turrialba', 3), (306, N'Alvarado', 3), (307, N'Oreamuno', 3), (308, N'El Guarco', 3),
    (401, N'Heredia', 4), (402, N'Barva', 4), (403, N'Santo Domingo', 4), (404, N'Santa Bárbara', 4),
    (405, N'San Rafael', 4), (406, N'San Isidro', 4), (407, N'Belén', 4), (408, N'Flores', 4),
    (409, N'San Pablo', 4), (410, N'Sarapiquí', 4),
    (501, N'Liberia', 5), (502, N'Nicoya', 5), (503, N'Santa Cruz', 5), (504, N'Bagaces', 5),
    (505, N'Carrillo', 5), (506, N'Cañas', 5), (507, N'Abangares', 5), (508, N'Tilarán', 5),
    (509, N'Nandayure', 5), (510, N'La Cruz', 5), (511, N'Hojancha', 5),
    (601, N'Puntarenas', 6), (602, N'Esparza', 6), (603, N'Buenos Aires', 6), (604, N'Montes de Oro', 6),
    (605, N'Osa', 6), (606, N'Quepos', 6), (607, N'Golfito', 6), (608, N'Coto Brus', 6),
    (609, N'Parrita', 6), (610, N'Corredores', 6), (611, N'Garabito', 6), (612, N'Monteverde', 6),
    (613, N'Puerto Jiménez', 6),
    (701, N'Limón', 7), (702, N'Pococí', 7), (703, N'Siquirres', 7), (704, N'Talamanca', 7),
    (705, N'Matina', 7), (706, N'Guácimo', 7);

INSERT INTO DISTRITO (Id_distrito, Nombre, Id_canton) VALUES
    -- 101 San José
    (10101, N'Carmen', 101), (10102, N'Merced', 101), (10103, N'Hospital', 101), (10104, N'Catedral', 101),
    (10105, N'Zapote', 101), (10106, N'San Francisco de Dos Ríos', 101), (10107, N'Uruca', 101), (10108, N'Mata Redonda', 101),
    (10109, N'Pavas', 101), (10110, N'Hatillo', 101), (10111, N'San Sebastián', 101),
    -- 102 Escazú
    (10201, N'Escazú', 102), (10202, N'San Antonio', 102), (10203, N'San Rafael', 102),
    -- 103 Desamparados
    (10301, N'Desamparados', 103), (10302, N'San Miguel', 103), (10303, N'San Juan de Dios', 103), (10304, N'San Rafael Arriba', 103),
    (10305, N'San Antonio', 103), (10306, N'Frailes', 103), (10307, N'Patarrá', 103), (10308, N'San Cristóbal', 103),
    (10309, N'Rosario', 103), (10310, N'Damas', 103), (10311, N'San Rafael Abajo', 103), (10312, N'Gravilias', 103),
    (10313, N'Los Guido', 103),
    -- 104 Puriscal
    (10401, N'Santiago', 104), (10402, N'Mercedes Sur', 104), (10403, N'Barbacoas', 104), (10404, N'Grifo Alto', 104),
    (10405, N'San Rafael', 104), (10406, N'Candelarita', 104), (10407, N'Desamparaditos', 104), (10408, N'San Antonio', 104),
    (10409, N'Chires', 104),
    -- 105 Tarrazú
    (10501, N'San Marcos', 105), (10502, N'San Lorenzo', 105), (10503, N'San Carlos', 105),
    -- 106 Aserrí
    (10601, N'Aserrí', 106), (10602, N'Tarbaca', 106), (10603, N'Vuelta de Jorco', 106), (10604, N'San Gabriel', 106),
    (10605, N'Legua', 106), (10606, N'Monterrey', 106), (10607, N'Salitrillos', 106),
    -- 107 Mora
    (10701, N'Colón', 107), (10702, N'Guayabo', 107), (10703, N'Tabarcia', 107), (10704, N'Piedras Negras', 107),
    (10705, N'Picagres', 107), (10706, N'Jaris', 107), (10707, N'Quitirrisí', 107),
    -- 108 Goicoechea
    (10801, N'Guadalupe', 108), (10802, N'San Francisco', 108), (10803, N'Calle Blancos', 108), (10804, N'Mata de Plátano', 108),
    (10805, N'Ipís', 108), (10806, N'Rancho Redondo', 108), (10807, N'Purral', 108),
    -- 109 Santa Ana
    (10901, N'Santa Ana', 109), (10902, N'Salitral', 109), (10903, N'Pozos', 109), (10904, N'Uruca', 109),
    (10905, N'Piedades', 109), (10906, N'Brasil', 109),
    -- 110 Alajuelita
    (11001, N'Alajuelita', 110), (11002, N'San Josecito', 110), (11003, N'San Antonio', 110), (11004, N'Concepción', 110),
    (11005, N'San Felipe', 110),
    -- 111 Vázquez de Coronado
    (11101, N'San Isidro', 111), (11102, N'San Rafael', 111), (11103, N'Dulce Nombre de Jesús', 111), (11104, N'Patalillo', 111),
    (11105, N'Cascajal', 111),
    -- 112 Acosta
    (11201, N'San Ignacio', 112), (11202, N'Guaitil', 112), (11203, N'Palmichal', 112), (11204, N'Cangrejal', 112),
    (11205, N'Sabanillas', 112),
    -- 113 Tibás
    (11301, N'San Juan', 113), (11302, N'Cinco Esquinas', 113), (11303, N'Anselmo Llorente', 113), (11304, N'León Xiii', 113),
    (11305, N'Colima', 113),
    -- 114 Moravia
    (11401, N'San Vicente', 114), (11402, N'San Jerónimo', 114), (11403, N'La Trinidad', 114),
    -- 115 Montes de Oca
    (11501, N'San Pedro', 115), (11502, N'Sabanilla', 115), (11503, N'Mercedes', 115), (11504, N'San Rafael', 115),
    -- 116 Turrubares
    (11601, N'San Pablo', 116), (11602, N'San Pedro', 116), (11603, N'San Juan de Mata', 116), (11604, N'San Luis', 116),
    (11605, N'Carara', 116),
    -- 117 Dota
    (11701, N'Santa María', 117), (11702, N'Jardín', 117), (11703, N'Copey', 117),
    -- 118 Curridabat
    (11801, N'Curridabat', 118), (11802, N'Granadilla', 118), (11803, N'Sánchez', 118), (11804, N'Tirrases', 118),
    -- 119 Pérez Zeledón
    (11901, N'San Isidro de El General', 119), (11902, N'El General', 119), (11903, N'Daniel Flores', 119), (11904, N'Rivas', 119),
    (11905, N'San Pedro', 119), (11906, N'Platanares', 119), (11907, N'Pejibaye', 119), (11908, N'Cajón', 119),
    (11909, N'Barú', 119), (11910, N'Río Nuevo', 119), (11911, N'Páramo', 119), (11912, N'La Amistad', 119),
    -- 120 León Cortés Castro
    (12001, N'San Pablo', 120), (12002, N'San Andrés', 120), (12003, N'Llano Bonito', 120), (12004, N'San Isidro', 120),
    (12005, N'Santa Cruz', 120), (12006, N'San Antonio', 120),
    -- 201 Alajuela
    (20101, N'Alajuela', 201), (20102, N'San José', 201), (20103, N'Carrizal', 201), (20104, N'San Antonio', 201),
    (20105, N'Guácima', 201), (20106, N'San Isidro', 201), (20107, N'Sabanilla', 201), (20108, N'San Rafael', 201),
    (20109, N'Río Segundo', 201), (20110, N'Desamparados', 201), (20111, N'Turrúcares', 201), (20112, N'Tambor', 201),
    (20113, N'Garita', 201), (20114, N'Sarapiquí', 201),
    -- 202 San Ramón
    (20201, N'San Ramón', 202), (20202, N'Santiago', 202), (20203, N'San Juan', 202), (20204, N'Piedades Norte', 202),
    (20205, N'Piedades Sur', 202), (20206, N'San Rafael', 202), (20207, N'San Isidro', 202), (20208, N'Ángeles', 202),
    (20209, N'Alfaro', 202), (20210, N'Volio', 202), (20211, N'Concepción', 202), (20212, N'Zapotal', 202),
    (20213, N'Peñas Blancas', 202), (20214, N'San Lorenzo', 202),
    -- 203 Grecia
    (20301, N'Grecia', 203), (20302, N'San Isidro', 203), (20303, N'San José', 203), (20304, N'San Roque', 203),
    (20305, N'Tacares', 203), (20307, N'Puente de Piedra', 203), (20308, N'Bolívar', 203),
    -- 204 San Mateo
    (20401, N'San Mateo', 204), (20402, N'Desmonte', 204), (20403, N'Jesús María', 204), (20404, N'Labrador', 204),
    -- 205 Atenas
    (20501, N'Atenas', 205), (20502, N'Jesús', 205), (20503, N'Mercedes', 205), (20504, N'San Isidro', 205),
    (20505, N'Concepción', 205), (20506, N'San José', 205), (20507, N'Santa Eulalia', 205), (20508, N'Escobal', 205),
    -- 206 Naranjo
    (20601, N'Naranjo', 206), (20602, N'San Miguel', 206), (20603, N'San José', 206), (20604, N'Cirrí Sur', 206),
    (20605, N'San Jerónimo', 206), (20606, N'San Juan', 206), (20607, N'El Rosario', 206), (20608, N'Palmitos', 206),
    -- 207 Palmares
    (20701, N'Palmares', 207), (20702, N'Zaragoza', 207), (20703, N'Buenos Aires', 207), (20704, N'Santiago', 207),
    (20705, N'Candelaria', 207), (20706, N'Esquipulas', 207), (20707, N'La Granja', 207),
    -- 208 Poás
    (20801, N'San Pedro', 208), (20802, N'San Juan', 208), (20803, N'San Rafael', 208), (20804, N'Carrillos', 208),
    (20805, N'Sabana Redonda', 208),
    -- 209 Orotina
    (20901, N'Orotina', 209), (20902, N'El Mastate', 209), (20903, N'Hacienda Vieja', 209), (20904, N'Coyolar', 209),
    (20905, N'La Ceiba', 209),
    -- 210 San Carlos
    (21001, N'Quesada', 210), (21002, N'Florencia', 210), (21003, N'Buenavista', 210), (21004, N'Aguas Zarcas', 210),
    (21005, N'Venecia', 210), (21006, N'Pital', 210), (21007, N'La Fortuna', 210), (21008, N'La Tigra', 210),
    (21009, N'La Palmeira', 210), (21010, N'Venado', 210), (21011, N'Cutris', 210), (21012, N'Monterrey', 210),
    (21013, N'Pocosol', 210),
    -- 211 Zarcero
    (21101, N'Zarcero', 211), (21102, N'Laguna', 211), (21103, N'Tapesco', 211), (21104, N'Guadalupe', 211),
    (21105, N'Palmira', 211), (21106, N'Zapote', 211), (21107, N'Brisas', 211),
    -- 212 Sarchí
    (21201, N'Sarchí Norte', 212), (21202, N'Sarchí Sur', 212), (21203, N'Toro Amarillo', 212), (21204, N'San Pedro', 212),
    (21205, N'Rodríguez', 212),
    -- 213 Upala
    (21301, N'Upala', 213), (21302, N'Aguas Claras', 213), (21303, N'San José o Pizote', 213), (21304, N'Bijagua', 213),
    (21305, N'Delicias', 213), (21306, N'Dos Ríos', 213), (21307, N'Yolillal', 213), (21308, N'Canalete', 213),
    -- 214 Los Chiles
    (21401, N'Los Chiles', 214), (21402, N'Caño Negro', 214), (21403, N'El Amparo', 214), (21404, N'San Jorge', 214),
    -- 215 Guatuso
    (21501, N'San Rafael', 215), (21502, N'Buenavista', 215), (21503, N'Cote', 215), (21504, N'Katira', 215),
    -- 216 Río Cuarto
    (21601, N'Río Cuarto', 216), (21602, N'Santa Rita', 216), (21603, N'Santa Isabel', 216),
    -- 301 Cartago
    (30101, N'Oriental', 301), (30102, N'Occidental', 301), (30103, N'Carmen', 301), (30104, N'San Nicolás', 301),
    (30105, N'Aguacaliente o San Francisco', 301), (30106, N'Guadalupe o Arenilla', 301), (30107, N'Corralillo', 301), (30108, N'Tierra Blanca', 301),
    (30109, N'Dulce Nombre', 301), (30110, N'Llano Grande', 301), (30111, N'Quebradilla', 301),
    -- 302 Paraíso
    (30201, N'Paraíso', 302), (30202, N'Santiago', 302), (30203, N'Orosi', 302), (30204, N'Cachí', 302),
    (30205, N'Llanos de Santa Lucía', 302), (30206, N'Birrisito', 302),
    -- 303 La Unión
    (30301, N'Tres Ríos', 303), (30302, N'San Diego', 303), (30303, N'San Juan', 303), (30304, N'San Rafael', 303),
    (30305, N'Concepción', 303), (30306, N'Dulce Nombre', 303), (30307, N'San Ramón', 303), (30308, N'Río Azul', 303),
    -- 304 Jiménez
    (30401, N'Juan Viñas', 304), (30402, N'Tucurrique', 304), (30403, N'Pejibaye', 304), (30404, N'La Victoria', 304),
    -- 305 Turrialba
    (30501, N'Turrialba', 305), (30502, N'La Suiza', 305), (30503, N'Peralta', 305), (30504, N'Santa Cruz', 305),
    (30505, N'Santa Teresita', 305), (30506, N'Pavones', 305), (30507, N'Tuis', 305), (30508, N'Tayutic', 305),
    (30509, N'Santa Rosa', 305), (30510, N'Tres Equis', 305), (30511, N'La Isabel', 305), (30512, N'Chirripó', 305),
    -- 306 Alvarado
    (30601, N'Pacayas', 306), (30602, N'Cervantes', 306), (30603, N'Capellades', 306),
    -- 307 Oreamuno
    (30701, N'San Rafael', 307), (30702, N'Cot', 307), (30703, N'Potrero Cerrado', 307), (30704, N'Cipreses', 307),
    (30705, N'Santa Rosa', 307),
    -- 308 El Guarco
    (30801, N'El Tejar', 308), (30802, N'San Isidro', 308), (30803, N'Tobosi', 308), (30804, N'Patio de Agua', 308),
    -- 401 Heredia
    (40101, N'Heredia', 401), (40102, N'Mercedes', 401), (40103, N'San Francisco', 401), (40104, N'Ulloa', 401),
    (40105, N'Varablanca', 401),
    -- 402 Barva
    (40201, N'Barva', 402), (40202, N'San Pedro', 402), (40203, N'San Pablo', 402), (40204, N'San Roque', 402),
    (40205, N'Santa Lucía', 402), (40206, N'San José de la Montaña', 402), (40207, N'Puente Salas', 402),
    -- 403 Santo Domingo
    (40301, N'Santo Domingo', 403), (40302, N'San Vicente', 403), (40303, N'San Miguel', 403), (40304, N'Paracito', 403),
    (40305, N'Santo Tomás', 403), (40306, N'Santa Rosa', 403), (40307, N'Tures', 403), (40308, N'Pará', 403),
    -- 404 Santa Bárbara
    (40401, N'Santa Bárbara', 404), (40402, N'San Pedro', 404), (40403, N'San Juan', 404), (40404, N'Jesús', 404),
    (40405, N'Santo Domingo', 404), (40406, N'Purabá', 404),
    -- 405 San Rafael
    (40501, N'San Rafael', 405), (40502, N'San Josecito', 405), (40503, N'Santiago', 405), (40504, N'Ángeles', 405),
    (40505, N'Concepción', 405),
    -- 406 San Isidro
    (40601, N'San Isidro', 406), (40602, N'San José', 406), (40603, N'Concepción', 406), (40604, N'San Francisco', 406),
    -- 407 Belén
    (40701, N'San Antonio', 407), (40702, N'La Ribera', 407), (40703, N'La Asunción', 407),
    -- 408 Flores
    (40801, N'San Joaquín', 408), (40802, N'Barrantes', 408), (40803, N'Llorente', 408),
    -- 409 San Pablo
    (40901, N'San Pablo', 409), (40902, N'Rincón de Sabanilla', 409),
    -- 410 Sarapiquí
    (41001, N'Puerto Viejo', 410), (41002, N'La Virgen', 410), (41003, N'Las Horquetas', 410), (41004, N'Llanuras del Gaspar', 410),
    (41005, N'Cureña', 410),
    -- 501 Liberia
    (50101, N'Liberia', 501), (50102, N'Cañas Dulces', 501), (50103, N'Mayorga', 501), (50104, N'Nacascolo', 501),
    (50105, N'Curubandé', 501),
    -- 502 Nicoya
    (50201, N'Nicoya', 502), (50202, N'La Mansión', 502), (50203, N'San Antonio', 502), (50204, N'Quebrada Honda', 502),
    (50205, N'Sámara', 502), (50206, N'Nosara', 502), (50207, N'Belén de Nosarita', 502),
    -- 503 Santa Cruz
    (50301, N'Santa Cruz', 503), (50302, N'Bolsón', 503), (50303, N'Veintisiete de Abril', 503), (50304, N'Tempate', 503),
    (50305, N'Cartagena', 503), (50306, N'Cuajiniquil', 503), (50307, N'Diriá', 503), (50308, N'Cabo Velas', 503),
    (50309, N'Tamarindo', 503),
    -- 504 Bagaces
    (50401, N'Bagaces', 504), (50402, N'La Fortuna', 504), (50403, N'Mogote', 504), (50404, N'Río Naranjo', 504),
    -- 505 Carrillo
    (50501, N'Filadelfia', 505), (50502, N'Palmira', 505), (50503, N'Sardinal', 505), (50504, N'Belén', 505),
    -- 506 Cañas
    (50601, N'Cañas', 506), (50602, N'Palmira', 506), (50603, N'San Miguel', 506), (50604, N'Bebedero', 506),
    (50605, N'Porozal', 506),
    -- 507 Abangares
    (50701, N'Las Juntas', 507), (50702, N'Sierra', 507), (50703, N'San Juan', 507), (50704, N'Colorado', 507),
    -- 508 Tilarán
    (50801, N'Tilarán', 508), (50802, N'Quebrada Grande', 508), (50803, N'Tronadora', 508), (50804, N'Santa Rosa', 508),
    (50805, N'Líbano', 508), (50806, N'Tierras Morenas', 508), (50807, N'Arenal', 508), (50808, N'Cabeceras', 508),
    -- 509 Nandayure
    (50901, N'Carmona', 509), (50902, N'Santa Rita', 509), (50903, N'Zapotal', 509), (50904, N'San Pablo', 509),
    (50905, N'Porvenir', 509), (50906, N'Bejuco', 509),
    -- 510 La Cruz
    (51001, N'La Cruz', 510), (51002, N'Santa Cecilia', 510), (51003, N'La Garita', 510), (51004, N'Santa Elena', 510),
    -- 511 Hojancha
    (51101, N'Hojancha', 511), (51102, N'Monte Romo', 511), (51103, N'Puerto Carrillo', 511), (51104, N'Huacas', 511),
    (51105, N'Matambú', 511),
    -- 601 Puntarenas
    (60101, N'Puntarenas', 601), (60102, N'Pitahaya', 601), (60103, N'Chomes', 601), (60104, N'Lepanto', 601),
    (60105, N'Paquera', 601), (60106, N'Manzanillo', 601), (60107, N'Guacimal', 601), (60108, N'Barranca', 601),
    (60110, N'Isla del Coco', 601), (60111, N'Cóbano', 601), (60112, N'Chacarita', 601), (60113, N'Chira', 601),
    (60114, N'Acapulco', 601), (60115, N'El Roble', 601), (60116, N'Arancibia', 601),
    -- 602 Esparza
    (60201, N'Espíritu Santo', 602), (60202, N'San Juan Grande', 602), (60203, N'Macacona', 602), (60204, N'San Rafael', 602),
    (60205, N'San Jerónimo', 602), (60206, N'Caldera', 602),
    -- 603 Buenos Aires
    (60301, N'Buenos Aires', 603), (60302, N'Volcán', 603), (60303, N'Potrero Grande', 603), (60304, N'Boruca', 603),
    (60305, N'Pilas', 603), (60306, N'Colinas', 603), (60307, N'Chánguena', 603), (60308, N'Biolley', 603),
    (60309, N'Brunka', 603),
    -- 604 Montes de Oro
    (60401, N'Miramar', 604), (60402, N'La Unión', 604), (60403, N'San Isidro', 604),
    -- 605 Osa
    (60501, N'Puerto Cortés', 605), (60502, N'Palmar', 605), (60503, N'Sierpe', 605), (60504, N'Bahía Ballena', 605),
    (60505, N'Piedras Blancas', 605), (60506, N'Bahía Drake', 605),
    -- 606 Quepos
    (60601, N'Quepos', 606), (60602, N'Savegre', 606), (60603, N'Naranjito', 606),
    -- 607 Golfito
    (60701, N'Golfito', 607), (60703, N'Guaycará', 607), (60704, N'Pavón', 607),
    -- 608 Coto Brus
    (60801, N'San Vito', 608), (60802, N'Sabalito', 608), (60803, N'Aguabuena', 608), (60804, N'Limoncito', 608),
    (60805, N'Pittier', 608), (60806, N'Gutiérrez Braun', 608),
    -- 609 Parrita
    (60901, N'Parrita', 609),
    -- 610 Corredores
    (61001, N'Corredor', 610), (61002, N'La Cuesta', 610), (61003, N'Canoas', 610), (61004, N'Laurel', 610),
    -- 611 Garabito
    (61101, N'Jacó', 611), (61102, N'Tárcoles', 611), (61103, N'Lagunillas', 611),
    -- 612 Monteverde
    (61201, N'Monteverde', 612),
    -- 613 Puerto Jiménez
    (61301, N'Puerto Jiménez', 613),
    -- 701 Limón
    (70101, N'Limón', 701), (70102, N'Valle La Estrella', 701), (70103, N'Río Blanco', 701), (70104, N'Matama', 701),
    -- 702 Pococí
    (70201, N'Guápiles', 702), (70202, N'Jiménez', 702), (70203, N'Rita', 702), (70204, N'Roxana', 702),
    (70205, N'Cariari', 702), (70206, N'Colorado', 702), (70207, N'La Colonia', 702),
    -- 703 Siquirres
    (70301, N'Siquirres', 703), (70302, N'Pacuarito', 703), (70303, N'Florida', 703), (70304, N'Germania', 703),
    (70305, N'El Cairo', 703), (70306, N'Alegría', 703), (70307, N'Reventazón', 703),
    -- 704 Talamanca
    (70401, N'Bratsi', 704), (70402, N'Sixaola', 704), (70403, N'Cahuita', 704), (70404, N'Telire', 704),
    -- 705 Matina
    (70501, N'Matina', 705), (70502, N'Batán', 705), (70503, N'Carrandí', 705),
    -- 706 Guácimo
    (70601, N'Guácimo', 706), (70602, N'Mercedes', 706), (70603, N'Pocora', 706), (70604, N'Río Jiménez', 706),
    (70605, N'Duacarí', 706);

/* ------------------------------------------------------------------
   Categorías e ingredientes
   Son IDENTITY, pero aquí se fijan los ids para que coincidan con la web.
   IDENTITY_INSERT permite escribir el id a mano; luego SQL Server sigue
   numerando desde el mayor (la próxima categoría nueva será la 12).
   ------------------------------------------------------------------ */
SET IDENTITY_INSERT CATEGORIA ON;
INSERT INTO CATEGORIA (Id_categoria, Nombre) VALUES
    (1, N'Desayunos'), (2, N'Almuerzos'), (3, N'Cenas'), (4, N'Ensaladas'),
    (5, N'Postres'), (6, N'Café'), (7, N'Cerveza'), (8, N'Vino'),
    (9, N'Licor'), (10, N'Panadería'), (11, N'Aperitivos');
SET IDENTITY_INSERT CATEGORIA OFF;

SET IDENTITY_INSERT INGREDIENTE ON;
INSERT INTO INGREDIENTE (Id_ingrediente, Nombre) VALUES
    (1, N'Arroz'), (2, N'Pollo'), (3, N'Ensalada rusa'), (4, N'Papas tostadas'),
    (5, N'Frijoles molidos'), (6, N'Té frío'), (7, N'Albóndigas de carne'), (8, N'Fideos'),
    (9, N'Frijoles'), (10, N'Cebolla'), (11, N'Chile dulce'), (12, N'Culantro'),
    (13, N'Salsa Lizano'), (14, N'Huevo'), (15, N'Natilla'), (16, N'Queso fresco'),
    (17, N'Plátano maduro'), (18, N'Café'), (19, N'Ensalada'), (20, N'Picadillo'),
    (21, N'Proteína a elegir'), (22, N'Res'), (23, N'Yuca'), (24, N'Chayote'),
    (25, N'Elote'), (26, N'Zanahoria'), (27, N'Papa'), (28, N'Plátano verde'),
    (29, N'Mondongo'), (30, N'Verduras'), (31, N'Tubérculos'), (32, N'Palmito'),
    (33, N'Lechuga'), (34, N'Tomate'), (35, N'Leche'), (36, N'Harina'),
    (37, N'Chicharrón'), (38, N'Pico de gallo'), (39, N'Tortilla tostada');
SET IDENTITY_INSERT INGREDIENTE OFF;

/* ------------------------------------------------------------------
   Platos predeterminados (Es_predeterminado = 1): no se pueden borrar del
   catálogo (trigger del script 03), pero sí quitar del menú de un restaurante.
   Calorías y tiempos son de ejemplo (el enunciado no los define).
   ------------------------------------------------------------------ */
SET IDENTITY_INSERT PLATO ON;
INSERT INTO PLATO (Id_plato, Nombre, Descripcion, Calorias, Tiempo_preparacion, Es_predeterminado) VALUES
    (1, N'Arroz con Pollo',
        N'Arroz con pollo, acompañado de ensalada rusa, papas tostadas y frijoles molidos, con té frío.', 780, 25, 1),
    (2, N'Sopa de albóndigas',
        N'Albóndigas de carne con fideos y té frío.', 520, 30, 1),
    (3, N'Gallo pinto',
        N'Arroz y frijoles sofritos con cebolla, chile dulce, culantro y salsa Lizano, con huevo, natilla, queso fresco, plátano maduro y café.', 690, 15, 1),
    (4, N'Casado',
        N'Arroz blanco, frijoles, ensalada, plátano maduro frito, picadillo y proteína a elegir (pollo, res, cerdo o pescado), con té frío.', 850, 20, 1),
    (5, N'Olla de carne',
        N'Caldo casero con res, yuca, chayote, elote, zanahoria, papa y plátano verde, con té frío.', 610, 45, 1),
    (6, N'Sopa de Mondongo',
        N'Mondongo, verduras y tubérculos, con té frío.', 540, 40, 1);
SET IDENTITY_INSERT PLATO OFF;

-- PERTENECE: todo plato tiene al menos una categoría.
INSERT INTO PERTENECE (Id_plato, Id_categoria) VALUES
    (1, 2),          -- Arroz con Pollo: Almuerzos
    (2, 2), (2, 3),  -- Sopa de albóndigas: Almuerzos, Cenas
    (3, 1),          -- Gallo pinto: Desayunos
    (4, 2), (4, 3),  -- Casado: Almuerzos, Cenas
    (5, 2),          -- Olla de carne: Almuerzos
    (6, 2);          -- Sopa de Mondongo: Almuerzos

-- CONTIENE: todo plato tiene al menos un ingrediente.
INSERT INTO CONTIENE (Id_plato, Id_ingrediente) VALUES
    (1, 1), (1, 2), (1, 3), (1, 4), (1, 5), (1, 6),
    (2, 7), (2, 8), (2, 6),
    (3, 1), (3, 9), (3, 10), (3, 11), (3, 12), (3, 13), (3, 14), (3, 15), (3, 16), (3, 17), (3, 18),
    (4, 1), (4, 9), (4, 19), (4, 17), (4, 20), (4, 21), (4, 6),
    (5, 22), (5, 23), (5, 24), (5, 25), (5, 26), (5, 27), (5, 28), (5, 6),
    (6, 29), (6, 30), (6, 31), (6, 6);

/* ------------------------------------------------------------------
   Usuario Dueño (id 1, mismos datos que la web)
   ------------------------------------------------------------------ */
SET IDENTITY_INSERT EMPLEADO ON;
INSERT INTO EMPLEADO (Id_empleado, Nombre1, Nombre2, Apellido1, Apellido2, Fecha_nacimiento,
                      Salario, Rol, Correo, Contrasena, Id_restaurante) VALUES
    (1, N'Esteban', N'José', N'Arias', N'Monge', '1984-05-12',
     1850000, 'DUENO', 'dueno@resttec.test', '$(HASH_PRUEBA)', NULL);
SET IDENTITY_INSERT EMPLEADO OFF;

INSERT INTO TELEFONO_EMPLEADO (Id_empleado, Telefono) VALUES (1, '8810-0001');

-- Residencia del Dueño: Cartago, Cartago, Oriental.
INSERT INTO UBICACION (Senas, Id_distrito) VALUES (N'Barrio El Molino, 200 m norte de la iglesia', 30101);
INSERT INTO RESIDE (Id_empleado, Id_ubicacion) VALUES (1, SCOPE_IDENTITY());

COMMIT TRANSACTION;
GO
