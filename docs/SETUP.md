# Desarrollo local

## Con Docker

Sigue el [inicio rápido](../README.md). El SDK .NET 10 viene en la imagen de compilación. Los puertos de desarrollo solo se publican en la interfaz local. En PostgreSQL el usuario predeterminado es `postgres` y la base inicial es `devflow_db`. La variable opcional `DEVFLOW_DATABASE` selecciona otra base existente dentro del mismo servidor.

Antes de migrar una instalación con datos, crea una copia lógica con `pg_dump -Fc` fuera del repositorio y comprueba que `pg_restore` pueda restaurarla en una base independiente. Conserva el volumen y las credenciales existentes. La API ejecuta las migraciones al arrancar. Revisa `docker compose logs devflow-api` si no responde.

## Desarrollo en Windows sin contenedores de aplicación

Instala el SDK .NET 10 y Node.js 22. Verifica el SDK con `dotnet --list-sdks`. Si la aplicación completa está en ejecución, detén primero los servicios de API y frontend. Inicia la base con `docker compose up -d --wait devflow-postgres`.

En el archivo local `.env`, configura `ConnectionStrings__DefaultConnection` para el servidor 127.0.0.1, puerto 5432, la base seleccionada y el usuario de desarrollo. Configura `Jwt__SecretKey` con el mismo valor que `JWT_SECRET`. No incluyas secretos en variables VITE ni en archivos versionados.

Desde la raíz en PowerShell ejecuta `.\run-api.ps1`. El perfil HTTP local usa el puerto 5248. En otra terminal ejecuta lo siguiente.

```sh
cd frontend
npm ci
npm run dev
```

El frontend de desarrollo usa http://localhost:5248/api de forma predeterminada. La imagen de Docker utiliza la ruta relativa /api y el proxy Nginx.

## Pruebas

Desde la raíz ejecuta `dotnet test DevFlow.sln -c Release`. Dentro de frontend ejecuta `npm run build` y `npm run coverage`. Las pruebas de integración en memoria no requieren datos locales. Para pruebas reales usa [Postman](../postman/README.md) sobre una instancia aislada.
