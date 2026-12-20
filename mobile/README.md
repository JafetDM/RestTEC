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

Al iniciar sesión se muestran los restaurantes de prueba. Cartago Centro conserva las mesas ocupadas de US07. La modalidad Ahora muestra mesas libres durante el periodo vigente. La modalidad Reservar permite escoger una fecha y uno de los horarios ficticios de los próximos siete días. Los intervalos de dos horas son ejemplos del Sprint 1. La confirmación de reservas y pedidos queda para las siguientes tareas y su integración con el API.
