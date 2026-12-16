# Guía de Aprendizaje para el Desarrollador — DevFlow

Bienvenido al manual educativo de **DevFlow**. Esta guía está pensada para que fortalezcas tus conocimientos en el ecosistema .NET moderno, Entity Framework Core y bases de datos PostgreSQL con Supabase.

---

## 1. Conceptos Fundamentales

### ¿Qué es ASP.NET Core?
Es el framework moderno, multiplataforma y de alto rendimiento de Microsoft para construir aplicaciones web y APIs REST. En .NET 10 LTS, ofrece características avanzadas como Minimal APIs, controladores optimizados, soporte nativo para contenedores y serialización JSON ultrarrápida.

### ¿Qué es Entity Framework Core (EF Core)?
Es un **ORM (Object-Relational Mapper)** para .NET. Permite interactuar con la base de datos usando objetos fuertemente tipados en C# en lugar de escribir consultas SQL manuales. Se encarga de traducir consultas LINQ (`_db.Tasks.Where(...)`) en instrucciones SQL nativas para PostgreSQL.

### ¿Qué es PostgreSQL y por qué usarlo?
PostgreSQL es el sistema de gestión de bases de datos relacionales de código abierto más avanzado del mundo. Soporta tipos de datos avanzados (UUIDs, JSONB, arrays), aislamiento ACID robusto y concurrencia optimizada mediante MVCC (Multi-Version Concurrency Control).

### ¿Qué es Supabase?
Supabase es una plataforma de backend como servicio (BaaS) que provee una instancia administrada de PostgreSQL en la nube, acompañada de servicios complementarios como autenticación, almacenamiento de archivos y APIs en tiempo real. En DevFlow, puedes usar Supabase directamente como tu servidor PostgreSQL de producción.

### ¿Qué es una Migración en EF Core?
Una migración es un archivo de código C# que registra los cambios estructurales que deben aplicarse a la base de datos para mantenerla sincronizada con el modelo de entidades en C#.
- Cuando añades una propiedad a una entidad (ej. `TaskItem.Priority`), ejecutas `dotnet ef migrations add ...`.
- EF Core genera el código necesario para alterar la tabla (`ALTER TABLE tasks ADD COLUMN priority integer ...`).
- Al ejecutar `dotnet ef database update`, EF Core aplica estos cambios en PostgreSQL y actualiza la tabla de control `__EFMigrationsHistory`.

### ¿Qué es Dependency Injection (DI)?
Es un patrón de diseño en el cual los componentes reciben sus dependencias desde el exterior en lugar de crearlas ellos mismos (con `new`).
- **Ejemplo en DevFlow:** En `src/DevFlow.Api/Program.cs`:
  ```csharp
  builder.Services.AddScoped<ITaskService, TaskService>();
  ```
  Cuando `TasksController` necesita `ITaskService`, ASP.NET Core se lo inyecta automáticamente en su constructor.

### ¿Qué es un DTO (Data Transfer Object)?
Es un objeto simple que transporta datos entre procesos (por ejemplo, del backend al frontend a través de HTTP).
- **¿Por qué no devolver directamente las entidades del modelo?**
  Las entidades (`User`, `TaskItem`) suelen contener propiedades sensibles (como `PasswordHash`) o referencias circulares en sus relaciones de navegación (`Task.Project -> Project.Tasks -> Task...`). Los DTOs garantizan que sólo se transmita la información requerida de forma controlada.

---

## 2. Flujo Completo: De React a la Base de Datos

Veamos un ejemplo real del proyecto al crear una nueva tarea:

1. **Frontend (React - `KanbanBoardPage.tsx`):**
   El usuario llena el modal y hace clic en "Crear Tarea". La función envía una petición HTTP mediante Axios:
   ```typescript
   await api.post(`/projects/${projectId}/tasks`, {
     columnId: selectedColumnId,
     title: "Configurar índices en Postgres",
     priority: 3
   });
   ```
2. **Intercepción de Red (`api.ts`):**
   El interceptor de Axios extrae el token JWT guardado en `localStorage` y lo añade a los encabezados:
   `Authorization: Bearer eyJhbGciOi...`
3. **Punto de Entrada en Backend (`ProjectsController.cs`):**
   El controlador recibe la petición, extrae el `userId` autenticado del token y delega la ejecución:
   ```csharp
   [HttpPost("{projectId}/tasks")]
   public async Task<ActionResult<TaskSummaryDto>> CreateTask(Guid projectId, [FromBody] CreateTaskDto dto)
   {
       var userId = GetCurrentUserId();
       var task = await _taskService.CreateTaskAsync(userId, projectId, dto);
       return Ok(task);
   }
   ```
4. **Capa de Aplicación y Reglas de Negocio (`TaskService.cs`):**
   El servicio verifica que el usuario pertenezca a la organización del proyecto, calcula el número de tarea (`DEV-10`), crea la entidad y registra el log de auditoría:
   ```csharp
   var task = new TaskItem { ... };
   _db.Tasks.Add(task);
   _db.ActivityLogs.Add(new ActivityLog { Action = "Tarea Creada", ... });
   await _db.SaveChangesAsync(); // Transacción atómica en PostgreSQL
   ```
5. **Persistencia en PostgreSQL (`Npgsql` & `DevFlowDbContext`):**
   EF Core genera y ejecuta las instrucciones `INSERT INTO tasks ...` y `INSERT INTO activity_logs ...`.
6. **Retorno al Frontend:**
   El backend responde con el DTO (`TaskSummaryDto`). El frontend actualiza el estado del tablero Kanban y muestra la tarjeta instantáneamente en la columna correspondiente.

---

## 3. ¿Cómo Agregar una Nueva Funcionalidad a DevFlow?

Si deseas agregar un nuevo módulo (por ejemplo, **Etiquetas Personalizadas / Tags Management**):

1. **Definir la Entidad en `DevFlow.Domain`:**
   En `src/DevFlow.Domain/Entities/LabelAndActivity.cs`, define las propiedades del modelo.
2. **Configurar el Mapeo en `DevFlowDbContext.cs`:**
   En `src/DevFlow.Infrastructure/Persistence/DevFlowDbContext.cs`, añade el `DbSet<Label>` y las restricciones en `OnModelCreating`.
3. **Crear y Aplicar la Migración:**
   ```powershell
   dotnet ef migrations add AddLabelsSupport --project src/DevFlow.Infrastructure --startup-project src/DevFlow.Api
   dotnet ef database update --project src/DevFlow.Infrastructure --startup-project src/DevFlow.Api
   ```
4. **Crear los DTOs e Interfaces en `DevFlow.Application`:**
   Define `CreateLabelDto`, `LabelDto` y el contrato `ILabelService`.
5. **Implementar el Servicio en `DevFlow.Infrastructure`:**
   Escribe la lógica en `LabelService.cs` implementando `ILabelService`.
6. **Registrar el Servicio en `Program.cs`:**
   ```csharp
   builder.Services.AddScoped<ILabelService, LabelService>();
   ```
7. **Exponer el Endpoint en `DevFlow.Api`:**
   Crea `LabelsController.cs` con métodos decorados con `[HttpGet]`, `[HttpPost]`, etc.
8. **Consumir en el Frontend (React):**
   Añade la llamada en `services/api.ts` o directamente en el componente con TanStack Query y muestra los componentes visuales con Tailwind CSS.
