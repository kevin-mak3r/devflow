# DevFlow

Aplicación para organizar equipos, proyectos y tareas en tableros Kanban. Cada usuario puede trabajar en varias organizaciones y elegir el espacio activo. Los permisos se comprueban en la API.

## Ejecución local

Necesitas Docker con Compose. En una instalación nueva, copia `.env.example` a `.env` y configura dos secretos independientes, `POSTGRES_PASSWORD` y `JWT_SECRET`. Usa valores aleatorios de 32 bytes o más. Conserva el archivo existente si ya tienes datos.

```sh
docker compose up -d --build
```

Abre [DevFlow](http://127.0.0.1:5173), registra una cuenta de prueba y entra a **Proyectos y Roadmaps**. Abre el tablero para crear una tarea. Puedes arrastrarla o abrir sus detalles y elegir **Mover a columna**.

```mermaid
flowchart LR
  B[Navegador] -->|127.0.0.1 · 5173| W[React y Nginx]
  W -->|/api| A[ASP.NET Core 10]
  A -->|EF Core 10 y Npgsql| D[(PostgreSQL 17)]
```

La API también publica [Swagger](http://127.0.0.1:5000/swagger) y [salud del proceso](http://127.0.0.1:5000/health). Para detener el entorno conservando el volumen usa `docker compose stop`.

## Guías

- [Instalación y desarrollo local](docs/SETUP.md)
- [Arquitectura](docs/ARCHITECTURE.md) y [modelo de datos](docs/DATABASE.md)
- [Permisos, pruebas y resultados de validación](docs/VALIDACION.md)
- [Postman sobre una base de prueba](postman/README.md)
- [Integración continua](.github/workflows/ci.yml)

GitHub Actions ejecuta la compilación y pruebas de la solución .NET y del frontend. La cobertura mínima de líneas de React es del 70 %. El flujo no publica imágenes ni despliega la aplicación.
