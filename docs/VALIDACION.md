# Validación de DevFlow

## Demo pública · 16 de diciembre de 2026

[Versión evaluada](https://45b76931.devflow-kevin.pages.dev/demo) · Lighthouse 12.8.2 en Edge sobre la URL de producción. Una medición de laboratorio por perfil.

| Perfil | Rendimiento | Accesibilidad | Buenas prácticas | LCP | Bloqueo total | CLS |
|---|---|---|---|---|---|---|
| Móvil | 92 | 100 | 100 | 1,7 s | 310 ms | 0 |
| Escritorio | 100 | 100 | 100 | 0,5 s | 0 ms | 0 |

Playwright y axe-core cubrieron ocho estados en vistas de 390 y 1366 px sin infracciones detectadas en las reglas WCAG 2.0 y 2.1 A y AA evaluadas. Se comprobó navegación con teclado, movimiento de tareas, comentarios, subtareas y reinicio al recargar. Queda pendiente una revisión manual con lector de pantalla.

La política CSP bloquea conexiones de datos, formularios y marcos externos mediante connect-src, form-action y frame-ancestors en none. Permite estilos en línea. Durante el recorrido no se observaron peticiones de datos ni infracciones de CSP. La demo incluye noindex y sigue siendo accesible para quien tenga el enlace.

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

## Migración a .NET 10 LTS

Los seis proyectos usan net10.0. ASP.NET Core y EF Core se alinearon en 10.0.16 con Npgsql.EntityFrameworkCore.PostgreSQL 10.0.0. Swagger sigue usando Swashbuckle. El contenedor Alpine incluye ICU, zonas horarias y las bibliotecas de Kerberos. El SDK de compilación y GitHub Actions usan la misma versión mayor.

La API arrancó sobre una restauración aislada de PostgreSQL 17. Se compararon las 91 filas antes y después, incluida la fila de historial de EF. La migración inicial existente mantuvo su versión original. Sobre otra base vacía EF Core 10 creó 17 tablas, incluido el historial. Swagger enumeró 16 rutas y la colección de Postman pasó 17 comprobaciones sobre 14 solicitudes.

## React y accesibilidad

Vitest y V8 incluyen todos los archivos TS y TSX de src. Con 22 pruebas se obtuvo 79,39 % de líneas, 76,53 % de sentencias, 70,83 % de funciones y 67,41 % de ramas. El script de cobertura exige un mínimo de 70 % de líneas en local y en CI.

En Edge se revisaron inicio de sesión, dashboard, equipo, proyectos, tablero, creación y detalle de tarea, y el tablero a 390 px. Se verificó la apertura con Enter, el cambio de columna sin arrastrar y el cierre con Escape. Las reglas automatizadas WCAG 2.0 y 2.1 A y AA de axe-core no detectaron infracciones en los estados finales revisados. Quedan fuera los lectores de pantalla y la certificación de conformidad.

## Carga sostenida local

El script [load-local.mjs](../scripts/load-local.mjs) crea cinco cuentas temporales en una base de pruebas. Usa solo el puerto 15175 de la máquina local. Ejecuta desde PowerShell en la raíz del repositorio, con Docker iniciado y los secretos locales configurados. Usa un nombre de proyecto nuevo por ejecución para no reutilizar datos previos.

```powershell
$project = 'devflow-load-' + [guid]::NewGuid().ToString('N').Substring(0,8)
$previous = $env:DEVFLOW_DATABASE
try {
    $env:DEVFLOW_DATABASE = 'devflow_db'
    $config = (Get-Content docker-compose.yml -Raw).Replace('127.0.0.1:5173:80','127.0.0.1:15175:80').Replace('127.0.0.1:5000:5000','127.0.0.1::5000').Replace('127.0.0.1:5432:5432','127.0.0.1::5432')
    $config | docker compose --project-directory . -p $project -f - up --build -d --wait
    if ($LASTEXITCODE) { throw 'No se pudo iniciar el entorno de carga' }
    # Espera a que la API rechace con 401 la solicitud sin credenciales.
    for ($i=0; $i -lt 60; $i++) {
        $code = curl.exe -s -o NUL -w '%{http_code}' http://127.0.0.1:15175/api/organizations
        if ($code -eq '401') { break }
        Start-Sleep 2
    }
    if ($code -ne '401') { throw 'API no disponible' }
    node scripts/load-local.mjs
} finally {
    $env:DEVFLOW_DATABASE = $previous
    docker compose -p $project down
}
```

El volumen de prueba se conserva. En 180,14 segundos se completaron 3.930 lecturas autenticadas con cero errores y una pausa de 200 ms entre solicitudes por sesión. El registro inicial no se incluye. Se alternaron dashboard, miembros, proyectos y tablero. La mediana fue 13 ms, el percentil 95 fue 56 ms y el percentil 99 fue 155 ms. El resultado mide este equipo local y esta carga de lectura. No estima la capacidad de producción.

## Fase 8 · Comprobaciones locales

La API en modo Production se probó con Docker, 512 MiB, media CPU y PostgreSQL de pruebas local. Se midió desde el inicio del contenedor ya creado hasta el primer HTTP 200 de /health con sondeo periódico. Cada variante arrancó tres veces y ejecutó la colección Postman en el tercer arranque.

| Métrica | Antes | Después |
|---|---:|---:|
| Mediana del arranque | 6,007 s | 4,329 s |
| Mediana de memoria del contenedor al iniciar | 49,4 MiB | 49,1 MiB |
| Pico del tercer arranque con Postman | 86,7 MiB | 81,4 MiB |

Son mediciones locales de una muestra pequeña. El arranque en un proveedor incluye latencia de red, activación y conexión a la base remota. El máximo corresponde al contenedor, no solo al proceso administrado.

Se verificaron el puerto dinámico 10000, una respuesta 401 sin sesión, Swagger deshabilitado en Production y la aceptación exclusiva del origen HTTPS configurado en los preflight CORS probados. Las 17 comprobaciones HTTP pasaron en ambas variantes. Se reutilizan hasta 16 contextos EF, con recolección de memoria de estación de trabajo en Docker. Los diagnósticos del runtime se desactivaron para esta imagen. Para usar dotnet-trace se requiere reactivarlos en un entorno de diagnóstico.

La demo aislada se validó en Edge con las cabeceras de seguridad aplicadas por un servidor de prueba local. Al navegar por las rutas de entrada, crear tareas, actualizar subtareas, comentar y cambiar de columna, no se detectaron conexiones XHR o fetch. La sesión de control permaneció intacta. El último conjunto de React incluye 27 pruebas y alcanza 80,35 % de líneas. No se probaron servicios remotos de DevFlow.
