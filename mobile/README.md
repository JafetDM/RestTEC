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
