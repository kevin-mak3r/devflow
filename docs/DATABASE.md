# Diseño y Modelo de Base de Datos DevFlow

DevFlow utiliza PostgreSQL como su motor relacional. Toda la estructura de datos se encuentra gestionada mediante migraciones de código primero (*Code-First*) con Entity Framework Core 9 y el proveedor oficial Npgsql.

---

## 1. Diagrama Entidad - Relación (ERD)

```mermaid
erDiagram
    USERS ||--o{ ORGANIZATION_MEMBERS : belongs_to
    ORGANIZATIONS ||--o{ ORGANIZATION_MEMBERS : has
    ORGANIZATIONS ||--o{ TEAMS : owns
    TEAMS ||--o{ TEAM_MEMBERS : contains
    USERS ||--o{ TEAM_MEMBERS : belongs_to
    ORGANIZATIONS ||--o{ PROJECTS : manages
    PROJECTS ||--o{ PROJECT_MEMBERS : has
    USERS ||--o{ PROJECT_MEMBERS : assigned_to
    PROJECTS ||--o{ BOARDS : contains
    BOARDS ||--o{ BOARD_COLUMNS : defines
    BOARD_COLUMNS ||--o{ TASKS : holds
    PROJECTS ||--o{ TASKS : categorizes
    USERS ||--o{ TASKS : creates
    TASKS ||--o{ SUBTASKS : divides_into
    TASKS ||--o{ TASK_ASSIGNMENTS : assigned_to
    USERS ||--o{ TASK_ASSIGNMENTS : works_on
    TASKS ||--o{ TASK_COMMENTS : receives
    USERS ||--o{ TASK_COMMENTS : writes
    ORGANIZATIONS ||--o{ LABELS : defines
    TASKS ||--o{ TASK_LABELS : tagged_with
    LABELS ||--o{ TASK_LABELS : classifies
    ORGANIZATIONS ||--o{ ACTIVITY_LOGS : tracks
```

---

## 2. Diccionario de Tablas y Restricciones

### `users`
Almacena las credenciales y perfiles de los usuarios del sistema.
- `id` (UUID, PK)
- `email` (VARCHAR(256), UNIQUE, NOT NULL)
- `password_hash` (TEXT, NOT NULL)
- `full_name` (VARCHAR(150), NOT NULL)
- `job_title` (TEXT, NULL)
- `avatar_url` (TEXT, NULL)
- `is_active` (BOOLEAN, DEFAULT true)
- `created_at_utc` (TIMESTAMPTZ)

### `organizations`
Espacios empresariales de colaboración y aislamiento *multi-tenant*.
- `id` (UUID, PK)
- `name` (VARCHAR(150), NOT NULL)
- `slug` (VARCHAR(100), UNIQUE, NOT NULL)
- `description` (TEXT, NULL)

### `organization_members`
Tabla intermedia que define qué usuarios pertenecen a una organización y su nivel de privilegios.
- `id` (UUID, PK)
- `organization_id` (UUID, FK -> organizations.id, ON DELETE CASCADE)
- `user_id` (UUID, FK -> users.id, ON DELETE CASCADE)
- `role` (INT: 1=Owner, 2=Admin, 3=Member, 4=Guest)
- **Constraint:** UNIQUE(`organization_id`, `user_id`)

### `projects`
Contenedor principal de objetivos y tableros.
- `id` (UUID, PK)
- `organization_id` (UUID, FK -> organizations.id, ON DELETE CASCADE)
- `name` (VARCHAR(150), NOT NULL)
- `key` (VARCHAR(10), NOT NULL) - Ej: "DEV", "OPS"
- `status` (VARCHAR, DEFAULT 'Active')
- **Constraint:** UNIQUE(`organization_id`, `key`)

### `boards` y `board_columns`
Representación del tablero Kanban y sus columnas configurables (Backlog, In Progress, Review, Done).
- `boards`: `id`, `project_id` (FK), `name`, `is_default`.
- `board_columns`: `id`, `board_id` (FK), `name`, `position` (INT), `color_hex`, `is_done_column` (BOOLEAN).

### `tasks` y `subtasks`
Unidades mínimas de trabajo y sus listas de chequeo.
- `tasks`: `id`, `project_id` (FK), `column_id` (FK), `task_number` (VARCHAR(50), UNIQUE por proyecto), `title`, `description`, `priority` (INT), `position` (INT), `due_date`, `created_by_user_id` (FK).
- `subtasks`: `id`, `task_id` (FK), `title`, `is_completed` (BOOLEAN), `position` (INT).

### `activity_logs`
Bitácora de auditoría inmutable para trazabilidad de cambios en proyectos y tareas.
- `id` (UUID, PK)
- `organization_id` (UUID, FK)
- `project_id` (UUID, FK, NULL)
- `task_id` (UUID, FK, NULL)
- `user_id` (UUID, FK)
- `action` (VARCHAR(100))
- `details` (TEXT)
- `created_at_utc` (TIMESTAMPTZ)

---

## 3. Modo Local vs Modo Supabase

DevFlow está preparado para alternar sin ningún cambio de código entre:

| Característica | Modo Local (Docker / Nativo) | Modo Supabase (Cloud) |
| :--- | :--- | :--- |
| **Cadena de Conexión** | `Host=localhost;Port=5432;...` | `Host=db.[ref].supabase.co;Port=5432;SslMode=Require;...` |
| **Seguridad de Transporte** | Opcional / Deshabilitada local | **Obligatoria** (`SSL Mode=Require`) |
| **Migraciones** | `dotnet ef database update` | Idéntica: `dotnet ef database update` apuntando a la cadena de Supabase |
| **Pooled Connections** | No requerida | Soportada en el puerto `6543` si se requiere alto tráfico |
