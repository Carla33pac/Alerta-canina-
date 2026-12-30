# AI Studio — contexto de trabajo para Alerta Canina Alpha 0.1

## Qué es este proyecto
Aplicación web móvil para avisos comunitarios sobre perros sueltos y situaciones observables de riesgo en la vía pública. El primer piloto se piensa para Treinta y Tres, Uruguay.

## Objetivo inmediato
No hacer una reescritura ni generar un mockup. Importar este proyecto existente, abrirlo en Preview y trabajar sobre él en ciclos cortos: **Construir → Usar → Romper → Corregir**. Prioridad: conseguir una Alpha 0.1 que pueda usarse desde dos teléfonos, con avisos compartidos mediante Firebase/Firestore.

## Arquitectura a preservar salvo razón técnica demostrada
- React + TypeScript + Vite.
- Firebase Authentication anónima y Cloud Firestore.
- Leaflet + OpenStreetMap.
- PWA mediante vite-plugin-pwa.
- Reglas e índices de Firestore en la raíz.

No reemplaces esto por una demo local ni datos simulados. No agregues Gemini para inferir raza o agresividad.

## Producto
- El mapa es la pantalla principal y debe priorizar móvil.
- Ubicación con permiso explícito y posibilidad de corregir manualmente el pin.
- Reportes por conducta observable, no por raza ni apariencia.
- Acciones distintas: «Sigue ahí» y «Ya no lo veo».
- Estado sin verificar, corroborado o resuelto.
- No publicar nombres, teléfonos ni números exactos de puertas. Ubicación pública aproximada (~100 m).
- Una calle sin reportes no debe presentarse como una calle segura.
- Mordida/lesión histórica no debe representarse automáticamente como un perro que sigue presente.

## Diseño: trabajar ahora, no al final
Mobile-first, sobrio y moderno. Fondo claro cálido, superficies limpias, tipografía legible, verde petróleo/azul oscuro, ámbar/naranja/rojo solo para alertas. Mapa central, controles discretos, panel inferior compacto, tarjetas con hora/zona/conducta/corroboraciones, formularios por pasos y botones cómodos. Evitar estética infantil, neón y tonos policiales saturados. Mantener contraste, foco visible, etiquetas y no depender solo del color.

## Reglas para modificar
1. Inspeccioná primero cómo arranca la app y qué pantallas existen.
2. Conservá funcionalidades y estructura; no borres módulos sin justificación.
3. Cambios pequeños y verificables; después ejecutá build/lint y corregí errores introducidos.
4. No afirmes que Firebase, reglas o pruebas entre teléfonos funcionan sin comprobarlo.
5. No inventes credenciales, endpoints, project IDs ni secretos.
6. No cambies reglas ni esquema sin explicar motivo y efecto.
7. Si falta configuración externa, indicá el paso concreto; no simules éxito.
8. Evitá funciones nuevas que no sean esenciales para probar el flujo principal.

## Riesgos conocidos que requieren verificación
- La app tiene suscripciones en tiempo real para reportes activos, pero no se hizo una prueba real en dos teléfonos.
- La configuración de Firestore utiliza una base nombrada; confirmar que reglas e índices se desplieguen sobre esa misma base.
- La autenticación anónima debe estar habilitada en Firebase Console.
- No está verificado que las reglas actuales estén desplegadas.
- El historial y los detalles seleccionados pueden requerir sincronización realtime.
- La confirmación positiva debería renovar vencimiento; una observación negativa no debe ser confirmación positiva.
- La consulta tiene un límite de alertas; revisar paginación antes de ampliar piloto.
- La cola de envíos offline no está garantizada.
- Moderación, privacidad, spam y abuso requieren revisión antes de piloto público.
- Se agregó @firebase/rules-unit-testing como dependencia, pero no se ejecutaron las pruebas.

## Primera tarea al importar
1. Confirmá que detectás package.json, src/, firebase.json, reglas e índices.
2. Iniciá la app y abrí Preview sin reescribirla.
3. Reportá qué funciona realmente, qué no inicia y qué configuración externa falta.
4. Aplicá una primera mejora visual móvil concreta, conservando la lógica.
5. Enumerá archivos cambiados, pruebas ejecutadas y bloqueos pendientes.
