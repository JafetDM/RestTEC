/*
  RestTEC: feedback de prueba en MongoDB (US01, AB#116).

  Se ejecuta después de 01-coleccion-feedback.js y de los scripts de SQL Server
  (05-datos-prueba.sql crea los pedidos que aquí se califican). NO va a producción.

  Cumple las reglas de FEEDBACK: cada feedback evalúa un pedido ENTREGADO de
  05-datos-prueba.sql, lo escribe el cliente de ese pedido, califica solo platos
  incluidos en él (INCLUYE) y cada plato de un pedido se califica una sola vez.
  pruebas/pruebas-feedback.js comprueba estas reglas contra SQL Server.

  - 40 feedback: 36 de los 33 pedidos entregados de Cartago Centro (1000 a 1032)
    y 4 de San Pedro. Los pedidos 1000, 1009 y 1030 tienen dos feedback con platos
    distintos (lo permite el modelo).
  - En Cartago Centro se califican 11 platos distintos, así el Top 10 recorta uno.
  - Los pedidos 1033, 1038, 1039 y 1040 quedan sin calificar para probar la app.

  FECHAS RELATIVAS, como en 05-datos-prueba.sql: "dia" es la cantidad de días
  antes de hoy (hoy en Costa Rica) y "hora" es la hora de Costa Rica. Se guarda
  el instante en UTC (Costa Rica = UTC-6, sin horario de verano).
*/
db = db.getSiblingDB('RestTEC');

/** Fecha de hoy en Costa Rica (año, mes, día), sin importar la zona del contenedor. */
const CR_MS = -6 * 60 * 60 * 1000;
const hoyCR = new Date(Date.now() + CR_MS);

/** Instante UTC de "hace `dia` días, a la hora `hora` de Costa Rica". */
function fechaCR(dia, hora) {
  const [h, m] = hora.split(':').map(Number);
  return new Date(Date.UTC(hoyCR.getUTCFullYear(), hoyCR.getUTCMonth(), hoyCR.getUTCDate() - dia, h + 6, m));
}

// [Id_pedido, Cedula_cliente, dia, hora, Platos, Calificacion, Comentario]
// Platos: 1 Arroz con Pollo, 2 Sopa de albóndigas, 3 Gallo pinto, 4 Casado,
// 5 Olla de carne, 6 Sopa de Mondongo, 8 Chifrijo, 9 Tres leches,
// 10 Café chorreado, 11 Refresco natural, 12 Cerveza nacional.
const filas = [
  // RestTEC Cartago Centro (restaurante 1)
  [1000, '304560789', 34, '13:40', [3, 6], 5, 'El gallo pinto y el mondongo saben como en casa.'],
  [1000, '304560789', 34, '13:42', [11], 4, 'Refresco natural bien frío.'],
  [1001, '207890123', 33, '13:35', [6, 10], 4, 'Mondongo sabroso y café recién chorreado.'],
  [1002, '305120441', 32, '14:05', [1], 4, 'Arroz con pollo bien servido.'],
  [1003, '109870654', 31, '13:50', [1, 4, 8], 3, 'Buena comida, pero tardó un poco.'],
  [1004, '207890123', 30, '13:30', [4, 12], 4, 'Casado completo y la cerveza bien fría.'],
  [1005, '115670234', 29, '13:45', [5], 5, 'La mejor olla de carne que he probado.'],
  [1006, '107450312', 28, '14:10', [1, 6, 11], 4, 'Todo muy rico, porciones generosas.'],
  [1007, '112340567', 27, '13:25', [8, 10], 5, 'Chifrijo excelente y el café de primera.'],
  [1008, '207890123', 26, '13:55', [3, 4], 4, 'Buen desayuno tardío y casado sabroso.'],
  [1009, '601880532', 25, '13:40', [2], 3, 'La sopa de albóndigas llegó tibia.'],
  [1009, '601880532', 25, '13:41', [10], 5, 'El café chorreado es excelente.'],
  [1010, '403210987', 24, '14:00', [1, 5, 10], 5, 'Atención rápida y todo delicioso.'],
  [1011, '207890123', 23, '13:30', [3, 10], 5, 'Gallo pinto con natilla y buen café.'],
  [1012, '107450312', 22, '13:45', [5], 5, 'Olla de carne abundante y caliente.'],
  [1013, '112340567', 21, '14:15', [1, 3], 4, 'Muy rico, volveré.'],
  [1014, '112340567', 20, '13:35', [3, 4], 5, 'Sabor tradicional, como debe ser.'],
  [1015, '115670234', 19, '13:50', [12], 3, 'La cerveza no estaba muy fría.'],
  [1016, '112340567', 18, '13:40', [11, 12], 4, 'Bebidas bien servidas.'],
  [1017, '304560789', 17, '14:20', [3, 5], 5, 'Excelente sazón.'],
  [1018, '304560789', 16, '13:30', [4], 3, 'El casado traía poca ensalada.'],
  [1019, '403210987', 15, '13:55', [3, 10], 4, 'Buen gallo pinto.'],
  [1020, '109870654', 14, '13:45', [4, 5], 4, 'Platos bien preparados.'],
  [1021, '107450312', 13, '14:05', [8, 9], 5, 'El tres leches, espectacular.'],
  [1022, '403210987', 12, '13:40', [6], 4, 'Mondongo suave y bien condimentado.'],
  [1023, '502340876', 11, '13:35', [1, 4], 3, 'Correcto, sin nada especial.'],
  [1024, '206430918', 10, '14:00', [4, 6], 4, 'Rico y a buen precio.'],
  [1025, '113980721', 9, '13:50', [1, 4, 6], 2, 'Los platos llegaron fríos.'],
  [1026, '107450312', 8, '13:30', [10], 5, 'El mejor café de Cartago.'],
  [1027, '502340876', 7, '13:45', [2, 6], 4, 'Las sopas estaban muy buenas.'],
  [1028, '304560789', 6, '13:40', [3, 4], 4, 'Siempre cumplen.'],
  [1029, '109870654', 5, '14:10', [8, 11], 4, 'Chifrijo bien cargado.'],
  [1030, '112340567', 4, '13:35', [5], 5, 'La olla de carne nunca falla.'],
  [1030, '112340567', 4, '13:37', [4, 11], 4, 'Buen casado y refresco natural.'],
  [1031, '112340567', 3, '13:50', [3, 5], 5, 'Todo excelente.'],
  [1032, '305120441', 2, '14:00', [2, 8], 4, 'Chifrijo muy bueno; la sopa, normal.'],
  // RestTEC San Pedro (restaurante 2)
  [1034, '206430918', 10, '13:45', [4, 10], 5, 'Excelente atención en San Pedro.'],
  [1035, '113980721', 8, '13:40', [5, 12], 4, 'Buena olla de carne.'],
  [1036, '206430918', 6, '14:05', [3, 8], 3, 'El chifrijo estaba algo salado.'],
  [1037, '601880532', 4, '13:30', [1, 6], 4, 'Rico y rápido.'],
];

const documentos = filas.map(([idPedido, cedula, dia, hora, platos, calificacion, comentario]) => ({
  Id_pedido: NumberInt(idPedido),
  Cedula_cliente: cedula,
  Fecha_hora: fechaCR(dia, hora),
  Calificacion: NumberInt(calificacion),
  Comentario: comentario,
  Platos: platos.map((id) => NumberInt(id)),
}));

const r = db.FEEDBACK.insertMany(documentos);
print(`${Object.keys(r.insertedIds).length} feedback de prueba insertados.`);
