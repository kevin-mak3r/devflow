# Demo para reclutadores

La ruta local [Abrir demostración](http://127.0.0.1:5173/demo) entra en Estudio Norte con una cuenta ficticia. También se puede entrar desde la pantalla de inicio de sesión. Para verla en otra computadora hay que ejecutar el proyecto allí o publicar el frontend en un paso posterior.

## Recorrido de un minuto

1. En el resumen comprueba el avance inicial de 10 de 20 tareas. Las barras representan el número de tareas de cada proyecto, no su porcentaje de finalización.
2. Abre el tablero de Aplicación móvil. En un teléfono usa los botones de columna o desliza el tablero. En escritorio puedes arrastrar una tarjeta.
3. Abre una tarea de **En curso** con un toque o con Enter. Marca una subtarea, agrega un comentario y elige **Hecho** en el selector de columna.
4. Cierra el panel con Escape o con la X. Regresa al dashboard. El avance ahora es de 11 de 20 tareas, equivalente al 55 %.
5. Usa **Reiniciar demo** para volver al estado inicial.

## Capturas de la demo

![Resumen de Estudio Norte](demo/dashboard.png)

[Tablero de escritorio](demo/board.png) · [Tablero móvil](demo/mobile.png) · [Detalle de tarea](demo/detail.png)

## Alcance

React utiliza las mismas páginas y un adaptador de Axios en memoria. Las solicitudes de la demo se resuelven en el navegador. Las rutas desconocidas fallan localmente. El modo de demostración no lee el token de la sesión habitual. No solicita credenciales ni envía invitaciones y se reinicia al recargar. No introduzcas datos personales.

El backend .NET y PostgreSQL se prueban por separado con la [colección de Postman](../postman/README.md). Una demo estática permite evaluar el producto sin depender del tiempo de arranque del servidor. La compilación estática exclusiva normaliza las rutas de entrada a /demo. Consulta la [guía de alojamiento](ALOJAMIENTO.md).

## Presentación breve

DevFlow organiza el trabajo de un equipo desde el resumen de proyectos hasta cada tarea. El tablero permite cambiar el estado con ratón, teclado o pantalla táctil. La aplicación completa usa React, TypeScript, ASP.NET Core 10 y PostgreSQL 17. Esta muestra interactiva permite explorar los flujos con datos ficticios sin crear una cuenta.

## Revisión pendiente

- Comprobar lectores de pantalla y más dispositivos físicos. Las pruebas automáticas no garantizan conformidad completa.
- La búsqueda se limita a proyectos. No hay un centro de notificaciones ni una planificación de sprints.
- El historial de actividad de la demo es simulado. Revisar la paridad de eventos con la API antes de presentar estadísticas de uso real.
- Probar la experiencia de cada rol con cuentas reales en un entorno aislado. Las invitaciones están fuera de la demo.
