# Guía de Puesta en Marcha (Setup) — DevFlow

Esta guía te muestra cómo ejecutar tanto el backend (.NET 9) como el frontend (React + Vite) en tu máquina local con Windows 11 o mediante contenedores Docker.

---

## 1. Requisitos Previos

- .NET 9 SDK (`dotnet --version` => `9.0.x`)
- Node.js 22+ y npm 10+ (`node -v`, `npm -v`)
- PostgreSQL (vía Docker Desktop o instalación local nativa)

---

## 2. Puesta en Marcha Local (Desarrollo Paso a Paso)

### Paso A: Base de Datos PostgreSQL

Si tienes PostgreSQL nativo en Windows:
1. Asegúrate de que el servicio esté corriendo o inicia el servicio con:
   ```powershell
   Start-Service postgresql-x64-17
   ```
2. Asegúrate de tener creada la base de datos `devflow_db`:
   ```powershell
   & "C:\Program Files\PostgreSQL\17\bin\createdb.exe" -U postgres devflow_db
   ```

Si prefieres usar Docker para PostgreSQL:
```powershell
cd D:\Repositorio\OWN-PROYECT\01-DevFlow
docker compose up -d devflow-postgres
```

### Paso B: Aplicar Migraciones EF Core
Para sincronizar las 16 tablas y relaciones:
```powershell
cd D:\Repositorio\OWN-PROYECT\01-DevFlow
dotnet ef database update --project src/DevFlow.Infrastructure --startup-project src/DevFlow.Api
```

### Paso C: Iniciar el Backend (.NET 9 Web API)
```powershell
cd D:\Repositorio\OWN-PROYECT\01-DevFlow\src\DevFlow.Api
dotnet run
```
- La API iniciará en: `http://localhost:5000`
- Swagger UI interactivo: `http://localhost:5000/swagger`
- Endpoint de verificación: `http://localhost:5000/health`

### Paso D: Iniciar el Frontend (React + Vite)
En otra ventana de PowerShell:
```powershell
cd D:\Repositorio\OWN-PROYECT\01-DevFlow\frontend
npm run dev
```
- El frontend estará disponible en: `http://localhost:5173`

---

## 3. Puesta en Marcha Completa con Docker Compose

Si deseas desplegar todo el stack unificado (PostgreSQL + Backend + Frontend Nginx):

```powershell
cd D:\Repositorio\OWN-PROYECT\01-DevFlow
docker compose up --build -d
```

- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:5000`
- **PostgreSQL:** `localhost:5432`

---

## 4. Conexión a Supabase (Modo Nube)

Para cambiar de PostgreSQL local a Supabase:
1. Crea un proyecto en [https://supabase.com](https://supabase.com).
2. Obtén la URI de conexión en **Settings → Database**.
3. Abre `src/DevFlow.Api/appsettings.json` y actualiza `ConnectionStrings:DefaultConnection`:
   ```json
   "ConnectionStrings": {
     "DefaultConnection": "Host=db.[TU-PROJECT-REF].supabase.co;Port=5432;Database=postgres;Username=postgres;Password=[TU-PASSWORD];SslMode=Require;TrustServerCertificate=true"
   }
   ```
4. Ejecuta `dotnet ef database update --project src/DevFlow.Infrastructure --startup-project src/DevFlow.Api`.
5. ¡Listo! Todo el sistema operará contra Supabase.
