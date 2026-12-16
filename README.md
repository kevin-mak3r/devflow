# DevFlow

Organiza proyectos, asigna prioridades y sigue el avance de tareas en un tablero Kanban. El mismo flujo funciona con teclado, ratón y pantalla táctil.

![Resumen del equipo con datos ficticios](docs/demo/dashboard.png)

## Probar en un minuto

**[Probar DevFlow sin cuenta](https://devflow-kevin.pages.dev/demo)** · [Recorrido de un minuto](docs/DEMO.md) · [Resultados de validación](docs/VALIDACION.md)

La demo pública usa datos ficticios en memoria. Mueve una tarea a completadas y revisa el avance en el resumen. Recarga para empezar de nuevo. La API .NET y PostgreSQL se ejecutan solo en local.

1. Abre el tablero de **Aplicación móvil** y elige una tarjeta de **En curso**.
2. Marca una subtarea y cambia la columna a **Hecho**.
3. Vuelve al dashboard. El avance pasa de 50 % a 55 %. Reinicia la demo para repetir el recorrido.

[Recorrido y capturas](docs/DEMO.md) · [Kanban móvil](docs/demo/mobile.png) · [Detalle de tarea](docs/demo/detail.png)

## Arquitectura

```mermaid
flowchart LR
  B[Navegador] --> D[Demo React]
  D --> M[Datos en memoria]
  B --> F[Aplicación React y Nginx]
  F -->|/api| A[ASP.NET Core 10]
  A -->|EF Core y Npgsql| P[(PostgreSQL 17)]
```

| Modalidad | Uso | Persistencia |
|---|---|---|
| Demo | Explorar el producto sin registro | Datos ficticios por pestaña |
| Aplicación completa | Gestionar organizaciones y permisos | PostgreSQL |

## Ejecución local

En una instalación nueva, copia `.env.example` a `.env` y configura `POSTGRES_PASSWORD` y `JWT_SECRET` con valores aleatorios independientes de al menos 32 bytes. Conserva las credenciales del volumen si ya tienes datos. Con Docker y Compose disponibles, ejecuta desde la raíz del repositorio

```sh
docker compose up -d --build
```

Abre [DevFlow](http://127.0.0.1:5173), [Swagger de desarrollo](http://127.0.0.1:5000/swagger) o [salud del proceso](http://127.0.0.1:5000/health). Para detener el entorno sin borrar el volumen usa `docker compose stop`.

## Calidad y entrega

La [CI](.github/workflows/ci.yml) restaura y compila la solución, ejecuta las pruebas .NET y React, exige un 70 % de cobertura de líneas del frontend y comprueba la compilación estática. No publica artefactos en servicios de alojamiento.

| Prueba local de fase 8 | Resultado |
|---|---|
| .NET 10 | 3 pruebas unitarias y 15 de integración |
| React y TypeScript | 27 pruebas y 80,35 % de cobertura de líneas |
| Postman sobre PostgreSQL aislado | 14 solicitudes y 17 comprobaciones |
| Demo estática | Sin solicitudes HTTP de datos en el recorrido probado |

Para generar únicamente la demo con Node.js 22, ejecuta `npm ci` y `npm run build:demo` desde `frontend`. El resultado queda en `frontend/dist-demo` y se excluye de Git.

## Documentación

- [Instalación y configuración](docs/SETUP.md)
- [Arquitectura](docs/ARCHITECTURE.md) y [modelo de datos](docs/DATABASE.md)
- [Permisos y validaciones](docs/VALIDACION.md)
- [Colección de Postman](postman/README.md)
- [Preparación de Cloudflare Pages, Render y Neon](docs/ALOJAMIENTO.md)

## Licencia

El código propio de DevFlow se distribuye bajo la [licencia MIT](LICENSE). Las dependencias conservan sus licencias originales. Consulta los [avisos del frontend](THIRD_PARTY_NOTICES.txt) y los metadatos de cada paquete NuGet.

Para comunicar problemas de seguridad, sigue la [guía de reporte privado](SECURITY.md).
