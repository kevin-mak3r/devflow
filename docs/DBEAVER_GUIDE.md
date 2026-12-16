# Guía de Conexión y Gestión de Base de Datos con DBeaver

**DevFlow** utiliza PostgreSQL como motor relacional primario tanto en entorno local (motor nativo o Docker) como en la nube administrada con Supabase. Esta guía te orientará paso a paso para inspeccionar tablas, revisar relaciones y validar migraciones en DBeaver.

---

## 1. Conexión a PostgreSQL Local

### Parámetros de Conexión:
- **Host:** `localhost` o `127.0.0.1`
- **Puerto:** `5432`
- **Database:** `devflow_db` (o `postgres` para creación inicial)
- **Usuario:** `postgres`
- **Contraseña:** `<LOCAL>` (o `REDACTED_LOCAL_ONLY` en Docker Compose)
- **Driver:** PostgreSQL (DBeaver lo descarga automáticamente si es necesario)

### Pasos en DBeaver:
1. Abre DBeaver (`C:\Program Files\DBeaver\dbeaver.exe`).
2. En el menú superior, selecciona **Base de datos → Nueva conexión**.
3. Elige **PostgreSQL** y haz clic en **Siguiente**.
4. Completa:
   - **Host:** `localhost`
   - **Port:** `5432`
   - **Database:** `devflow_db`
   - **Authentication:** Database Native
   - **Username:** `postgres`
   - **Password:** tu contraseña local.
5. Haz clic en **Test Connection ...** para verificar la comunicación.
6. Haz clic en **Finalizar**.

---

## 2. Conexión a Supabase (PostgreSQL Cloud)

Supabase expone un PostgreSQL estándar con SSL obligatorio.

### Dónde encontrar las credenciales en Supabase:
1. Ingresa a [https://supabase.com/dashboard](https://supabase.com/dashboard).
2. Selecciona tu proyecto.
3. Ve a **Project Settings → Database → Connection string → URI o Direct connection**.
4. Verás un host con el formato: `db.[TU-PROJECT-REF].supabase.co` en el puerto `5432` o `6543` (Connection Pooling).

### Configuración en DBeaver:
1. **Base de datos → Nueva conexión → PostgreSQL**.
2. **Host:** `db.[TU-PROJECT-REF].supabase.co`
3. **Port:** `5432`
4. **Database:** `postgres`
5. **Username:** `postgres`
6. **Password:** la contraseña maestra que definiste al crear el proyecto en Supabase.
7. Ve a la pestaña **SSL**:
   - Marca la casilla **Use SSL**.
   - SSL mode: `require` o `verify-ca`.
8. Haz clic en **Test Connection ...** y luego en **Finalizar**.

---

## 3. Comprobar Tablas y Migraciones

Entity Framework Core almacena el historial de migraciones en la tabla especial `__EFMigrationsHistory`.

### Consultar migraciones aplicadas:
En el Editor SQL de DBeaver (`Ctrl + Enter` para ejecutar):

```sql
SELECT * FROM "__EFMigrationsHistory" ORDER BY "MigrationId" DESC;
```

Deberás observar el registro de la migración:
`20261122224040_InitialCreate` con la versión de EF Core.

---

## 4. Consultar Entidades y Datos de Muestra

Una vez registrado el primer usuario en DevFlow o habiendo corrido la semilla de datos, puedes consultar las tablas principales:

### Consultar Organizaciones y Miembros:
```sql
SELECT 
    o.id AS org_id,
    o.name AS org_name,
    u.full_name,
    u.email,
    om.role
FROM organizations o
INNER JOIN organization_members om ON om.organization_id = o.id
INNER JOIN users u ON u.id = om.user_id;
```

### Consultar Tareas por Columna Kanban:
```sql
SELECT 
    p.key AS project_key,
    t.task_number,
    t.title,
    t.priority,
    bc.name AS column_name,
    u.full_name AS created_by
FROM tasks t
INNER JOIN projects p ON p.id = t.project_id
INNER JOIN board_columns bc ON bc.id = t.column_id
INNER JOIN users u ON u.id = t.created_by_user_id
ORDER BY bc.position ASC, t.position ASC;
```

### Consultar Actividades de Auditoría:
```sql
SELECT 
    a.created_at_utc,
    u.full_name,
    a.action,
    a.details
FROM activity_logs a
INNER JOIN users u ON u.id = a.user_id
ORDER BY a.created_at_utc DESC;
```

---

## 5. Diagrama Entidad-Relación (ERD) en DBeaver

DBeaver permite visualizar gráficamente todas las claves foráneas e índices creados por EF Core:
1. En el panel **Navegador de bases de datos**, expande `devflow_db → Schemas → public → Tables`.
2. Haz doble clic sobre cualquiera de las tablas (ej: `tasks` o `projects`).
3. En las pestañas superiores de la ventana derecha, selecciona la pestaña **Diagrama ER**.
4. Podrás observar visualmente todas las relaciones (1:N, N:M) entre Usuarios, Tareas, Proyectos, Columnas y Comentarios.
