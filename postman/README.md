# DevFlow local

Importa DevFlow.postman_collection.json en Postman y usa Run collection en orden. Cada ejecución deja una cuenta ficticia y su espacio inicial. El token dura solo durante la ejecución de la colección. La URL predeterminada usa el puerto de pruebas 15004 para mantener separada la base principal.

Con PostgreSQL de Compose activo y la base devflow_qa4 de la fase 4 creada, ejecuta desde la raíz en PowerShell:

```powershell
$previous = $env:DEVFLOW_DATABASE
try {
    $env:DEVFLOW_DATABASE = 'devflow_qa4'
    docker compose run --no-deps --rm -d --name devflow4-runner -p 127.0.0.1:15004:5000 devflow-api
} finally {
    $env:DEVFLOW_DATABASE = $previous
}
```

Espera a que http://127.0.0.1:15004/health responda. Ejecuta la colección y detén la API auxiliar con `docker stop devflow4-runner`. En una instalación nueva crea primero la base con `docker compose exec devflow-postgres createdb -U postgres devflow_qa4`.
