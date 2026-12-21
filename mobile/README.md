# RestTEC móvil

Aplicación Android de RestTEC desarrollada con React Native, Expo y TypeScript.

## Desarrollo local

Se requiere Node.js LTS, npm, Android SDK y un emulador Android o dispositivo físico. La compilación nativa utiliza el JDK compatible con el proyecto.

Desde la carpeta `mobile`, instalar las dependencias y comprobar los tipos.

```bash
npm ci
npm run typecheck
```

Con el emulador iniciado y visible en `adb devices`, ejecutar la aplicación.

```bash
npm run android
```

Expo Go permite probar las pantallas durante el desarrollo. Para compilar e instalar una aplicación Android propia mediante el SDK local, ejecutar `npx expo run:android`.

## Cuenta de prueba del Sprint 1

- Correo `cliente@resttec.test`
- Contraseña `RestTEC-Prueba123`

El acceso de prueba permite consultar el perfil, actualizar datos, cambiar la contraseña, cerrar sesión y eliminar la cuenta. También se pueden crear nuevas cuentas desde el registro. Las cuentas viven en memoria y se reinician al recargar la aplicación. La autenticación real se conectará al API durante el Sprint 2.

## Restaurante y mesa de prueba

Al iniciar sesión se muestra el inicio personalizado. Desde Restaurantes se muestran las sucursales de prueba. Cartago Centro conserva las mesas ocupadas de US07. La modalidad Ahora muestra mesas libres durante el periodo vigente. La modalidad Reservar permite escoger una fecha y uno de los horarios ficticios de los próximos siete días. Los intervalos de dos horas son ejemplos del Sprint 1. Se puede seleccionar el menú, armar el carrito y confirmar un pedido con los comensales y observaciones. La confirmación registra el pedido en memoria. La integración con el API está prevista para el Sprint 2.

## Flujo de pedidos y feedback

- Desde Inicio, entrar a Restaurantes y seleccionar una mesa inmediata o una reserva futura.
- Agregar platos al carrito, revisar cantidades y confirmar el pedido.
- Pulsar **Ver estado del pedido** en el comprobante para consultar el avance por plato.
- Desde Mis pedidos, alternar Activos y Entregados. La cuenta de demostración incluye los pedidos #1901 (reserva pendiente), #1902 (en preparación), #1903 (listo) y #1904 (entregado).
- En el pedido #1904 se puede entrar a Calificar platos y registrar de una a cinco estrellas y un comentario. Se puede consultar el feedback guardado durante la ejecución.
- El logo RestTEC regresa al inicio. Los botones de regreso y Atrás de Android recorren las pantallas anteriores.

Los pedidos y calificaciones son datos ficticios en memoria. Una recarga completa restaura los datos de prueba.
