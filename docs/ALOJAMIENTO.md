# Alojamiento de DevFlow

Fase 9 · [Demo en Cloudflare Pages](https://devflow-kevin.pages.dev/demo) publicada por carga directa en devflow-kevin. La CI no publica cambios. La API y PostgreSQL siguen en local.

## Compilación local para Pages

Para actualizar la demo, sube únicamente el contenido verificado de dist-demo. Este modo no necesita credenciales, base de datos ni servidor de aplicación. Los cambios de un visitante se mantienen en la memoria de su pestaña y desaparecen al recargar.

| Campo de Cloudflare Pages | Valor |
|---|---|
| Directorio raíz | `frontend` |
| Versión de Node | 22 |
| Comando de compilación | `npm ci && npm run build:demo` |
| Directorio de salida | `dist-demo` |
| Ruta compartida | `/demo` |
| Variables privadas y funciones | Ninguna |

La raíz y los accesos fuera de la demo se normalizan a `/demo` antes de montar React. Conserva el comportamiento SPA de Pages, sin un archivo 404.html en la raíz. La aplicación usa BrowserRouter. Verifica también la recarga de una URL de tablero.

El script de compilación copia [las cabeceras](../frontend/hosting/_headers) y comprueba que no aparezcan conexiones de infraestructura ni mapas de código en la salida. Para este sitio estático se bloquean conexiones, formularios hacia servidores, objetos y marcos externos. Los estilos dinámicos del dashboard necesitan estilos en línea. No reutilices estas cabeceras para el cliente conectado a una API. Un servidor de previsualización que ignore `_headers` no reproduce la política de Pages.

Pruebas previas a compartir el enlace de producción

1. Confirmar que la respuesta HTML lleva la política CSP y que la ruta de inicio muestra datos ficticios.
2. Abrir una tarea, moverla y verificar que el dashboard cambie. Recargar y confirmar que se restablece el estado.
3. Revisar en el navegador que no se envíen peticiones a servicios externos ni se use una sesión de usuario existente.

Referencias de [cabeceras](https://developers.cloudflare.com/pages/configuration/headers/), [rutas SPA](https://developers.cloudflare.com/pages/configuration/serving-pages/) y [límites de Pages](https://developers.cloudflare.com/pages/platform/limits/).

## Aplicación completa opcional

La [plantilla de Render](../hosting/render.yaml) está fuera de la raíz del repositorio y define un servicio Docker gratuito en Ohio con despliegue automático desactivado. Vincular por primera vez un Blueprint puede crear recursos y lanzar una compilación. Esta fase solo valida su esquema.

Para una activación posterior se requiere un proyecto separado en Neon con PostgreSQL 17 y una región cercana a la API. No reutilizar la base de FinCore, su usuario ni las claves de desarrollo. Crear primero el proyecto y obtener la conexión directa para las migraciones. La aplicación aplica las migraciones pendientes al inicio y requiere permisos para ello. Conservar una copia lógica antes de actualizar bases con datos.

| Variable en Render | Configuración |
|---|---|
| `ConnectionStrings__DefaultConnection` | Secreto del servicio. Formato Npgsql indicado abajo. |
| `Jwt__SecretKey` | Clave aleatoria generada para el servicio. |
| `FrontendOrigin` | Origen HTTPS exacto del frontend completo, sin ruta ni barra final. |
| `PORT` | Asignado por Render. La API escucha en todas las interfaces del contenedor. |
| `ASPNETCORE_ENVIRONMENT` | Production |

Formato de ejemplo sin valores reales

```text
Host=<host-directo>;Port=5432;Database=<base>;Username=<rol>;Password=<secreto>;SSL Mode=VerifyFull;Pooling=true;Minimum Pool Size=0;Maximum Pool Size=10;Timeout=15
```

La aplicación completa se compila con `npm run build`, salida `dist` y `VITE_API_URL` con la URL HTTPS pública de la API terminada en `/api`. Esa variable es pública. No usarla para secretos. El frontend completo debe tener su propia política de conexiones. Antes de habilitar registros públicos, revisar límites de solicitudes, recuperación de cuentas y protección frente a abuso.

La ruta `/health` indica que el proceso arrancó. No prueba la disponibilidad continua de la base. Comprobar una operación autenticada y una consulta de lectura tras el arranque. Swagger queda reservado al entorno de desarrollo.

Referencias de [Blueprints](https://render.com/docs/blueprint-spec), [plan gratuito de Render](https://render.com/docs/free), [planes de Neon](https://neon.com/pricing) y [conexión a PostgreSQL](https://neon.com/docs/connect/connect-from-any-app).
