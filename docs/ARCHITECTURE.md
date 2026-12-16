# Arquitectura del Sistema DevFlow

DevFlow ha sido diseñado bajo los principios de la **Clean Architecture** (Arquitectura Limpia) y la arquitectura en capas empresarial, garantizando que el núcleo de negocio sea independiente de los frameworks, bases de datos e interfaces de usuario.

---

## 1. Diagrama de Capas

```
┌─────────────────────────────────────────────────────────────┐
│                       DevFlow.Api                           │
│  Controllers | Middlewares | Filters | OpenAPI (Swagger)    │
└──────────────────────────────┬──────────────────────────────┘
                               │ Referencia
┌──────────────────────────────▼──────────────────────────────┐
│                    DevFlow.Infrastructure                   │
│   EF Core DbContext | PostgreSQL (Npgsql) | Migrations      │
│   BCrypt Password Hasher | JWT Generator | Services Impl    │
└──────────────┬──────────────────────────────┬───────────────┘
               │                              │
               │ Referencia                   │ Referencia
┌──────────────▼──────────────┐┌──────────────▼───────────────┐
│     DevFlow.Application     ││        DevFlow.Domain        │
│ Interfaces | DTOs | Rules   ││ Entities | Enums | ValueObjs │
└──────────────┬──────────────┘└──────────────────────────────┘
               │
               │ Referencia
               └──────────────────────────────┘
```

---

## 2. Responsabilidades por Capa

### A. DevFlow.Domain
- **Propósito:** El corazón del negocio.
- **Dependencias:** Cero dependencias externas o de base de datos.
- **Contenido:**
  - `BaseEntity`: Clase base con `Id` (GUID), `CreatedAtUtc` y `UpdatedAtUtc`.
  - Entidades: `User`, `Organization`, `OrganizationMember`, `Team`, `TeamMember`, `Project`, `ProjectMember`, `Board`, `BoardColumn`, `TaskItem`, `Subtask`, `TaskAssignment`, `TaskComment`, `Label`, `TaskLabel`, `ActivityLog`.
  - Enums: `OrganizationRole`, `ProjectRole`, `TaskPriority`, `ActivityType`.

### B. DevFlow.Application
- **Propósito:** Casos de uso, contratos de servicios y transferencia de datos.
- **Contenido:**
  - Interfaces (`IServices.cs`): `IAuthService`, `IOrganizationService`, `IProjectService`, `ITaskService`, `IDashboardService`, `IPasswordHasher`, `IJwtTokenGenerator`.
  - DTOs (`DevFlowDtos.cs`): Objetos planos (C# records) inmutables que viajan hacia y desde la API. Protegen las entidades de dominio para no exponer el modelo interno a la red.

### C. DevFlow.Infrastructure
- **Propósito:** Adaptadores de persistencia, seguridad e integraciones externas.
- **Contenido:**
  - `DevFlowDbContext`: Mapeo fluido (Fluent API) con Entity Framework Core 9 para PostgreSQL.
  - Implementación de servicios: `AuthService`, `ProjectService`, `TaskService`, `OrganizationService`, `DashboardService`.
  - Seguridad: `BCrypt.Net` para hashing unidireccional y `System.IdentityModel.Tokens.Jwt` para firma y validación de tokens.

### D. DevFlow.Api
- **Propósito:** Punto de entrada HTTP y orquestación del framework.
- **Contenido:**
  - Controladores REST: `AuthController`, `OrganizationsController`, `ProjectsController`, `TasksController`.
  - Middlewares: `ExceptionHandlingMiddleware` para captura centralizada de errores y respuestas JSON estandarizadas (RFC 7807/REST).
  - Documentación OpenAPI/Swagger con soporte de autenticación Bearer Token interactiva.

---

## 3. Flujo de Datos Vertical: Frontend → Backend → Base de Datos

```mermaid
sequenceDiagram
    autonumber
    actor User as Usuario (React Frontend)
    participant API as ASP.NET Core API (Controllers)
    participant Auth as JWT & Exception Middleware
    participant Service as Application Service (DevFlow.Infrastructure)
    participant DB as PostgreSQL / Supabase
    
    User->>API: HTTP POST /api/tasks (con Bearer Token en Headers)
    API->>Auth: Validar Token JWT y Claims de Usuario
    Auth-->>API: Identidad Verificada (UserId)
    API->>Service: CreateTaskAsync(userId, projectId, dto)
    Service->>DB: Consultar permisos de Organización (OrganizationMembers)
    DB-->>Service: Membresía Válida
    Service->>DB: INSERT INTO tasks (...) + INSERT INTO activity_logs (...)
    DB-->>Service: Confirmación de Commit
    Service-->>API: TaskSummaryDto
    API-->>User: HTTP 200 OK con JSON de Tarea creada
```

---

## 4. Patrones de Diseño Aplicados

1. **Dependency Injection (DI):** Inversión de control en toda la aplicación para desacoplar implementaciones de contratos, facilitando pruebas unitarias con mocks (`Moq`).
2. **DTO (Data Transfer Object):** Desacopla la vista de la base de datos y previene ataques de asignación masiva (*over-posting*).
3. **Repository / Unit of Work Pattern:** Implementado intrínsecamente mediante `DbContext` y `DbSet` de EF Core.
4. **Optimistic Locking / Soft Validation:** Control de posiciones e índices únicos a nivel de base de datos para prevenir colisiones en tableros Kanban.
