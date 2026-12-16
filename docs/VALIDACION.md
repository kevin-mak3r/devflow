# Verificación local de DevFlow

## Entornos y datos

Docker Compose usa PostgreSQL 17 y publica los puertos solo en la interfaz local.
En una instalación nueva copia .env.example a .env y configura POSTGRES_PASSWORD y JWT_SECRET con valores aleatorios independientes de al menos 32 bytes. Ejecuta `docker compose up -d --build` y abre http://127.0.0.1:5173. La base inicial es devflow_db. DEVFLOW_DATABASE permite seleccionar otra base existente. No cambia las credenciales de un volumen inicializado.

Para probar sin tocar datos personales usa un proyecto Compose y un volumen independientes. Conserva una copia lógica de la base antes de aplicar migraciones. La API aplica migraciones al arrancar y falla si no puede aplicarlas.

## Permisos

- El propietario puede invitar administradores, miembros e invitados. El administrador solo puede invitar miembros e invitados. No se puede asignar el rol de propietario mediante invitaciones.
- Los invitados tienen acceso de lectura. Los miembros pueden crear proyectos y editar tareas. El rol Viewer de un proyecto bloquea los cambios de tareas de ese proyecto.
- Los usuarios desactivados no pueden iniciar sesión ni continuar usando tokens anteriores. Las solicitudes sin identidad válida reciben 401. Un usuario autenticado sin permisos recibe 403.

## Pruebas

- `dotnet test -c Release --collect:"XPlat Code Coverage"` ejecuta las pruebas .NET. Las pruebas de integración emplean EF InMemory.
- Desde frontend ejecuta `npm ci`, `npm run build` y `npm run coverage`.
- Para PostgreSQL y HTTP reales usa la [colección de Postman](../postman/README.md) sobre una base de prueba.
- GitHub Actions compila y prueba ambas aplicaciones sin publicar imágenes ni desplegar.

## Evaluación de .NET 10

El proyecto principal sigue en net9.0. Su [soporte oficial](https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core) terminó el 10 de noviembre de 2026. Se recomienda migrar a .NET 10 LTS antes de exponer la aplicación.

En una copia separada se cambió el destino de los seis proyectos a net10.0, se alinearon las referencias Microsoft 9.0.23 a 10.0.16, se usó Npgsql.EntityFrameworkCore.PostgreSQL 10.0.0 y se retiró la referencia directa a Microsoft.AspNetCore.OpenApi para conservar Swashbuckle. Antes de adoptar el cambio hay que validar las migraciones sobre una restauración, revisar los cambios de EF Core y probar el contenedor final, el contrato OpenAPI y la CI con el nuevo SDK.
