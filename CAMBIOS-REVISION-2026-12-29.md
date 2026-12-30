# Alerta Canina — revisión del código base

Fecha de revisión de referencia: 29 de diciembre de 2026.

Este archivo acompaña la base de código para conservar el contexto de la revisión. No certifica que la app compile o funcione en producción.

## Cambios y elementos presentes en la base
- La vista principal usa una suscripción Firestore `onSnapshot` para recibir reportes activos.
- Firebase intenta habilitar persistencia IndexedDB y tiene una alternativa de caché en memoria.
- El formulario valida texto público y aproximación de coordenadas.
- Las reglas de Firestore restringen datos personales comunes, coordenadas no redondeadas, IDs y cambios de contadores.
- Los detalles permiten registrar «Sigue ahí» y «Ya no lo veo».
- Se incluyen vistas de moderación, guía de seguridad y ajustes del mapa.
- Se agregó un chequeo de ubicación explícita antes de publicar en el formulario.

## Pendiente de verificación
- `npm install`, build, chequeo TypeScript y pruebas de reglas.
- Existencia/configuración de la base Firestore nombrada y autenticación anónima.
- Despliegue de reglas e índices en la base correcta.
- Prueba real entre dos teléfonos.
- Realtime del historial y sincronización del reporte seleccionado.
- Vencimiento automático visible, cola offline, paginación y abuso/spam.

Ver `SECURITY_AND_STATUS.md` y `AI_STUDIO_BRIEF.md` para el contexto completo.
