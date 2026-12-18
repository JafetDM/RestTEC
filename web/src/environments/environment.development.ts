/**
 * Configuración de desarrollo local.
 * `/api` pasa por el proxy de `ng serve` (proxy.conf.json) hacia la API C# .NET en http://localhost:5081.
 */
export const environment = {
  production: false,
  apiBaseUrl: '/api',
};
