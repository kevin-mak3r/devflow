# Catálogo de API REST — DevFlow Enterprise

La API de DevFlow expone endpoints JSON bajo estándares REST con autenticación Bearer JWT.

---

## 1. Autenticación (`/api/auth`)

### `POST /api/auth/register`
Registra un nuevo usuario, crea automáticamente su primera Organización personal y un Proyecto de muestra Kanban.
- **Body:**
```json
{
  "email": "usuario@empresa.com",
  "password": "<LOCAL>",
  "fullName": "Juan Pérez",
  "jobTitle": "Tech Lead"
}
```
- **Respuesta (200 OK):**
```json
{
  "token": "<LOCAL>",
  "user": {
    "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    "email": "usuario@empresa.com",
    "fullName": "Juan Pérez",
    "jobTitle": "Tech Lead"
  }
}
```

### `POST /api/auth/login`
Autentica con email y contraseña, retornando un nuevo JWT.
- **Body:**
```json
{
  "email": "usuario@empresa.com",
  "password": "<LOCAL>"
}
```

### `GET /api/auth/me` *(Requiere Bearer Token)*
Obtiene el perfil del usuario autenticado en la sesión.

---

## 2. Organizaciones (`/api/organizations`)

*(Todos los endpoints requieren cabecera `Authorization: Bearer {token}`)*

### `GET /api/organizations`
Lista todas las organizaciones a las que pertenece el usuario autenticado con conteo de proyectos y miembros.

### `POST /api/organizations`
Crea una nueva organización empresarial independiente.
```json
{
  "name": "Fintech Solutions",
  "slug": "fintech-solutions",
  "description": "Desarrollo de servicios bancarios"
}
```

### `GET /api/organizations/{orgId}/dashboard`
Obtiene métricas agregadas en tiempo real:
- Total de proyectos y tareas.
- Tareas completadas vs pendientes.
- Conteo de tareas urgentes.
- Proyectos recientes y registro de auditoría (`activity_logs`).

### `GET /api/organizations/{orgId}/members`
Lista los miembros de la organización con sus roles.

### `POST /api/organizations/{orgId}/members`
Incorpora a un usuario a la organización por su correo electrónico.
```json
{
  "email": "colaborador@empresa.com",
  "role": 3
}
```
*(Roles: 1 = Owner, 2 = Admin, 3 = Member, 4 = Guest)*

---

## 3. Proyectos (`/api/projects`)

### `GET /api/projects/by-org/{orgId}?search={txt}&status={st}&page=1&pageSize=10`
Lista paginada de proyectos con soporte de búsqueda textual por nombre o clave y filtros de estado (`Active`, `Archived`, `OnHold`).

### `POST /api/projects/by-org/{orgId}`
Crea un proyecto con su clave única y genera automáticamente el Tablero Kanban con sus 4 columnas base (`Backlog`, `In Progress`, `Review`, `Done`).
```json
{
  "name": "DevFlow Backend Core",
  "key": "DEV",
  "description": "Implementación de arquitectura limpia"
}
```

### `GET /api/projects/{projectId}/board`
Obtiene el tablero Kanban del proyecto, incluyendo columnas y tarjetas de tareas ordenadas por posición relativa.

---

## 4. Tareas Kanban (`/api/tasks`)

### `POST /api/projects/{projectId}/tasks`
Crea una tarea en una columna específica del tablero Kanban.
```json
{
  "columnId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "title": "Configurar Npgsql y Migraciones EF Core",
  "description": "Configurar las llaves foráneas y tipos nativos de PostgreSQL",
  "priority": 3,
  "dueDate": "2026-11-28T00:00:00Z"
}
```

### `GET /api/tasks/{taskId}`
Obtiene el detalle completo de una tarea: creador, subtareas, comentarios, etiquetas y asignados.

### `PATCH /api/tasks/{taskId}`
Actualiza campos de la tarea, incluyendo movimiento entre columnas Kanban al arrastrar:
```json
{
  "columnId": "c5f590a9-25f3-4e4b-9759-718501258284",
  "position": 1
}
```

### `POST /api/tasks/{taskId}/subtasks`
Añade una subtarea a la lista de chequeo.
```json
{
  "title": "Verificar índices únicos en base de datos"
}
```

### `PATCH /api/tasks/subtasks/{subtaskId}/toggle`
Alterna el estado completado (`isCompleted: true/false`) de una subtarea.

### `POST /api/tasks/{taskId}/comments`
Agrega un comentario técnico a la tarea y registra la actividad en la bitácora de auditoría.
```json
{
  "content": "Migración ejecutada satisfactoriamente en entorno de staging."
}
```

### `DELETE /api/tasks/{taskId}`
Elimina una tarea de forma definitiva junto a sus dependencias directas en cascada.
