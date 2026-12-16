# Decisiones Técnicas y Arquitectónicas (ADR) — DevFlow

Este documento describe las principales decisiones de diseño de software y tecnología adoptadas en el proyecto DevFlow.

---

## 1. Stack Tecnológico

### ¿Por qué .NET 10 LTS para el Backend?
- El ciclo de soporte prolongado y la compatibilidad verificada con PostgreSQL 17 permiten mantener el mismo SDK en Docker y en CI.
- **Tipado Fuerte y Escalabilidad:** C# proporciona seguridad en tiempo de compilación y constructores modernos (`records`, *pattern matching*).
- **Soporte Enterprise:** El ecosistema de Microsoft cuenta con herramientas maduras de inyección de dependencias, telemetría y pruebas automatizadas.

### ¿Por qué React + TypeScript + Vite para el Frontend?
- **Vite:** Reemplazo moderno y ultrarrápido para Create React App / Webpack, ofreciendo HMR (*Hot Module Replacement*) instantáneo.
- **TypeScript:** Garantiza contratos idénticos entre los DTOs de C# y los tipos en el cliente, eliminando errores de tipado en runtime.
- **Tailwind CSS v4:** Motor CSS basado en utilidades de alto rendimiento para interfaces empresariales con paletas oscuras optimizadas.

### ¿Por qué PostgreSQL y Npgsql?
- Soporte de primer nivel para identificadores `UUID/GUID` nativos (`gen_random_uuid()`).
- Índices únicos compuestos (por ejemplo `organization_id + key`) que protegen la integridad referencial.
- Soporte dual: facilidad de ejecución local mediante contenedores o nativo, y compatibilidad directa 100% con Supabase Cloud.

---

## 2. Decisiones de Seguridad y Aislamiento

### Hashing con BCrypt
- Se utiliza `BCrypt.Net-Next` con factor de coste de trabajo regulable. Nunca se almacenan contraseñas en texto plano.

### Autenticación Stateless con JWT Bearer
- La sesión se mantiene mediante tokens JWT firmados con algoritmo HMAC-SHA256. El servidor valida la firma criptográfica en cada petición sin requerir consultas de sesión a disco o memoria distribuida.

### Aislamiento Multi-Tenant (Seguridad en Backend)
- **Principio Fundamental:** La URL nunca confía en el identificador pasado por el cliente.
- En cada servicio (`ProjectService`, `TaskService`), se verifica explícitamente:
  ```csharp
  var isMember = await _db.OrganizationMembers.AnyAsync(m => m.OrganizationId == targetOrgId && m.UserId == authenticatedUserId);
  if (!isMember) throw new UnauthorizedAccessException("Acceso denegado a esta organización.");
  ```
  Esto previene ataques de **Insecure Direct Object References (IDOR)**.

---

## 3. Pruebas y Aseguramiento de Calidad (QA)

- **Unit Tests:** Cobertura de funciones criptográficas y entidades de dominio con `FluentAssertions`.
- **Integration Tests:** Pruebas completas de flujo HTTP utilizando `WebApplicationFactory<Program>` y base de datos en memoria para verificar endpoints de registro, login y salud sin depender de infraestructura externa.
- **CI Pipeline:** Configuración de GitHub Actions para validar compilación y pasar pruebas en cada pull request.
