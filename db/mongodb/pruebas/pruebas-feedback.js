/*
  RestTEC: pruebas de la colección FEEDBACK (US01, AB#116).

  Se ejecuta con `node scripts/bd.mjs probar`, después de `reiniciar`. Deja la colección
  como estaba: lo que se inserta para probar se borra al final.

  bd.mjs le pasa en la variable PEDIDOS_JSON los pedidos ENTREGADO de SQL Server con su
  restaurante, su cliente y sus platos (INCLUYE). Con eso se revisan las reglas que
  MongoDB no puede validar solo (la API las valida al guardar).

  Cada línea empieza con OK o FALLA; bd.mjs cuenta las FALLA.
*/
db = db.getSiblingDB('RestTEC');

const marca = 'PRUEBA-' + Date.now(); // para borrar al final lo insertado aquí

function revisar(nombre, condicion, detalle = '') {
  print(`${condicion ? 'OK   ' : 'FALLA'}  ${nombre}${detalle ? '  ' + detalle : ''}`);
}

/** Intenta insertar y devuelve el código de error de MongoDB (0 si se aceptó). */
function codigoAlInsertar(documento) {
  try {
    db.FEEDBACK.insertOne({ Comentario: marca, ...documento });
    return 0;
  } catch (e) {
    return e.code ?? -1;
  }
}

/** Feedback válido de base: el pedido 1033 quedó sin calificar en los datos de prueba. */
function feedback(cambios = {}) {
  return {
    Id_pedido: NumberInt(1033),
    Cedula_cliente: '304560789',
    Fecha_hora: new Date(),
    Calificacion: NumberInt(4),
    Platos: [NumberInt(3)],
    ...cambios,
  };
}

const VALIDACION = 121; // DocumentValidationFailure
const DUPLICADO = 11000; // DuplicateKey

print('--- Validador $jsonSchema');
revisar('Calificación 6', codigoAlInsertar(feedback({ Calificacion: NumberInt(6) })) === VALIDACION);
revisar('Calificación 0', codigoAlInsertar(feedback({ Calificacion: NumberInt(0) })) === VALIDACION);
revisar('Calificación decimal (4.5)', codigoAlInsertar(feedback({ Calificacion: 4.5 })) === VALIDACION);
revisar('Sin platos', codigoAlInsertar(feedback({ Platos: [] })) === VALIDACION);
revisar('Plato repetido en el mismo feedback', codigoAlInsertar(feedback({ Platos: [NumberInt(3), NumberInt(3)] })) === VALIDACION);
revisar('Cédula con letras', codigoAlInsertar(feedback({ Cedula_cliente: '30456078A' })) === VALIDACION);
revisar('Fecha como texto', codigoAlInsertar(feedback({ Fecha_hora: '2026-12-28' })) === VALIDACION);
revisar('Campo que no está en el modelo', codigoAlInsertar(feedback({ Nombre_cliente: 'Andrés' })) === VALIDACION);
revisar('Comentario vacío', (() => {
  try {
    db.FEEDBACK.insertOne({ ...feedback(), Comentario: '' });
    return false;
  } catch (e) {
    return e.code === VALIDACION;
  }
})());

print('--- Índice único: cada plato del pedido se califica una sola vez');
revisar('Feedback válido del pedido 1033 (se acepta)', codigoAlInsertar(feedback()) === 0);
revisar('Otro plato del mismo pedido (se acepta)', codigoAlInsertar(feedback({ Platos: [NumberInt(4)] })) === 0);
revisar('Calificar otra vez el Gallo pinto del 1033', codigoAlInsertar(feedback({ Platos: [NumberInt(3)] })) === DUPLICADO);
revisar('Plato ya calificado en los datos de prueba (1000, plato 11)',
  codigoAlInsertar(feedback({ Id_pedido: NumberInt(1000), Platos: [NumberInt(11)] })) === DUPLICADO);

db.FEEDBACK.deleteMany({ Comentario: marca });
revisar('La colección quedó como estaba (40 feedback)', db.FEEDBACK.countDocuments() === 40,
  `[hay ${db.FEEDBACK.countDocuments()}]`);

print('--- Datos de prueba contra SQL Server');
const pedidos = new Map(JSON.parse(process.env.PEDIDOS_JSON || '[]').map((p) => [p.Id_pedido, p]));
revisar('SQL Server devolvió los pedidos entregados', pedidos.size > 0, `[${pedidos.size} pedidos]`);
const problemas = [];
db.FEEDBACK.find().forEach((f) => {
  const p = pedidos.get(f.Id_pedido);
  if (!p) problemas.push(`${f.Id_pedido}: no existe o no está ENTREGADO`);
  else {
    if (p.Cedula_cliente !== f.Cedula_cliente) problemas.push(`${f.Id_pedido}: ${f.Cedula_cliente} no es el cliente del pedido`);
    const ajenos = f.Platos.filter((id) => !p.Platos.includes(id));
    if (ajenos.length) problemas.push(`${f.Id_pedido}: platos ${ajenos} no están en el pedido`);
  }
});
revisar('Todo feedback evalúa un pedido ENTREGADO, de su cliente y con sus platos', problemas.length === 0,
  problemas.join('; '));

print('--- Top 10 platos con mejor feedback, RestTEC Cartago Centro (referencia para US08)');
// Orden: promedio de estrellas (mayor primero), luego más calificaciones, luego Id_plato.
// Un feedback de varios platos cuenta su calificación una vez para cada plato.
print('Esperado: 9 Tres leches 5.00 (1), 5 Olla de carne 4.86 (7), 10 Café chorreado 4.71 (7), ...,');
print('          4 Casado 3.64 (11). Queda fuera el 11.º: 1 Arroz con Pollo.');
const pedidosCartago = [...pedidos.values()].filter((p) => p.Id_restaurante === 1).map((p) => p.Id_pedido);
const top = db.FEEDBACK.aggregate([
  { $match: { Id_pedido: { $in: pedidosCartago } } },
  { $unwind: '$Platos' },
  { $group: { _id: '$Platos', Promedio: { $avg: '$Calificacion' }, Calificaciones: { $sum: 1 } } },
  { $sort: { Promedio: -1, Calificaciones: -1, _id: 1 } },
  { $limit: 10 },
  { $project: { _id: 0, Id_plato: '$_id', Promedio: { $round: ['$Promedio', 2] }, Calificaciones: 1 } },
]).toArray();
top.forEach((t, i) => print(`${String(i + 1).padStart(2)}  plato ${String(t.Id_plato).padStart(2)}  ${t.Promedio.toFixed(2)}  (${t.Calificaciones})`));
revisar('El Top 10 recorta: hay más de 10 platos calificados', top.length === 10);
const orden = top.map((t) => t.Id_plato).join(',');
revisar('Orden del Top 10', orden === '9,5,10,3,8,11,6,2,12,4', `[${orden}]`);
