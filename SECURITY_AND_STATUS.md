# Estado técnico y seguridad — Alerta Canina Alpha 0.1

## Qué incluye el repositorio
- React + TypeScript + Vite.
- Firebase Authentication anónima y Cloud Firestore usando la base nombrada indicada en `firebase-applet-config.json`.
- Leaflet/OpenStreetMap, PWA e íconos de instalación.
- Formularios y vistas de alertas, detalle, observaciones y moderación.
- Reglas Firestore, índices y una suite de pruebas para el emulador.
- Instrucciones de producto y diseño en `AI_STUDIO_BRIEF.md`.

## Qué no se verificó
No se ejecutaron `npm install`, `npm run build`, `npm run lint`, ni las pruebas del emulador desde este entorno. Tampoco se accedió a Firebase Console ni se confirmó que Authentication anónima esté habilitada, que la base nombrada exista o que sus reglas e índices estén desplegados. No se hizo una prueba real desde dos teléfonos.

## Riesgos conocidos a revisar en AI Studio
1. Verificar que la autenticación anónima esté activa y que la app apunte a la base nombrada correcta.
2. Verificar el despliegue de reglas e índices sobre esa base (no asumir que GitHub los publica).
3. Probar creación de reportes y ambas observaciones con dos cuentas/dispositivos.
4. Revisar el vencimiento de alertas: Firestore no reevalúa una query solo porque avance el reloj.
5. Revisar la sincronización de detalle e historial cuando otro teléfono cambia el reporte.
6. Revisar la lectura pública de `reportUpdates` ligada a reportes moderados/ocultos.
7. Revisar paginación: algunas consultas están limitadas a 100/120 documentos.
8. Revisar el modelo de incidente: un reporte con animal ausente y lesión puede no equivaler a un avistamiento activo.
9. La caché persistente permite conservar datos previamente descargados, pero no constituye una cola de publicación offline garantizada.
10. Los filtros de texto detectan patrones comunes de datos personales; no sustituyen moderación humana ni impiden texto ofuscado.

## Seguridad
No se incluyen claves privadas de cuenta de servicio. La configuración web de Firebase contiene identificadores públicos de cliente que el SDK web necesita; la autorización real depende de Authentication y Security Rules. Nunca subir `serviceAccountKey.json`, claves privadas ni secretos a este repositorio.

## Criterio de validación
Una función no se considera probada por existir en el código. Marcar como validada solo después de ejecutar la prueba y anotar el resultado y el dispositivo/entorno usado.
