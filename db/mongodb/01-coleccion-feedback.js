/*
  RestTEC: colección FEEDBACK en MongoDB (US01, AB#116).

  Se ejecuta con mongosh (ver scripts/bd.mjs). Borra y crea la base RestTEC de MongoDB.

  Un documento por FEEDBACK del modelo relacional v2. RECIBE (FEEDBACK–PLATO, M:N) va
  dentro del documento como un arreglo de ids de plato, porque un feedback califica
  pocos platos y siempre se leen junto con él:

    {
      _id:            ObjectId,      // Id_feedback (lo genera MongoDB)
      Id_pedido:      1007,          // EVALÚA: pedido ENTREGADO (SQL Server)
      Cedula_cliente: "112340567",   // ESCRIBE: el cliente del pedido (SQL Server)
      Fecha_hora:     ISODate(...),  // instante en UTC (Costa Rica = UTC-6)
      Calificacion:   5,             // estrellas, entero de 1 a 5
      Comentario:     "…",
      Platos:         [8, 10]        // RECIBE: Id_plato de platos incluidos en el pedido
    }

  Qué valida MongoDB (la última barrera, como los triggers en SQL Server):
  - El validador $jsonSchema: campos obligatorios, tipos, Calificacion de 1 a 5,
    al menos un plato y sin platos repetidos en el mismo documento.
  - El índice único { Id_pedido, Platos }: como Platos es un arreglo, MongoDB indexa
    cada plato por separado (índice multiclave), así que un plato de un pedido no puede
    aparecer en dos feedback. Es la regla "cada plato del pedido se califica una sola vez".

  Qué valida la API (MongoDB no puede ver SQL Server): que el pedido exista y esté
  ENTREGADO, que Cedula_cliente sea el cliente del pedido y que los platos estén en
  INCLUYE de ese pedido.
*/
db = db.getSiblingDB('RestTEC');
db.dropDatabase();

db.createCollection('FEEDBACK', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['Id_pedido', 'Cedula_cliente', 'Fecha_hora', 'Calificacion', 'Comentario', 'Platos'],
      additionalProperties: false,
      properties: {
        _id: { bsonType: 'objectId' },
        Id_pedido: { bsonType: ['int', 'long'], minimum: 1 },
        Cedula_cliente: { bsonType: 'string', pattern: '^[0-9]{9,}$' },
        Fecha_hora: { bsonType: 'date' },
        Calificacion: { bsonType: ['int', 'long'], minimum: 1, maximum: 5 },
        Comentario: { bsonType: 'string', minLength: 1, maxLength: 500 },
        Platos: {
          bsonType: 'array',
          minItems: 1,
          uniqueItems: true,
          items: { bsonType: ['int', 'long'], minimum: 1 },
        },
      },
    },
  },
  validationLevel: 'strict',
  validationAction: 'error',
});

db.FEEDBACK.createIndex({ Id_pedido: 1, Platos: 1 }, { unique: true, name: 'UQ_FEEDBACK_Pedido_Plato' });
db.FEEDBACK.createIndex({ Cedula_cliente: 1 }, { name: 'IX_FEEDBACK_Cliente' });

print('Colección FEEDBACK creada con su validador e índices.');
