# Fuel Tracker · v0.5.0 — Alertas AdBlue y mantenimiento

## Cambios de v0.5.0

- Historial: control horizontal superior siempre visible, desplazamiento táctil o nativo mantenido, cabeceras fijas dentro de un área de altura limitada. Fecha, Vehículo y Operación siguen fijas.
- Los iconos de operación y anticristalizante incorporado se muestran junto a la operación. El CSV conserva el campo de anticristalizante y los textos originales.
- Iconos C3, F3 y M2; Otro es una interrogación. Ficha de vehículo con color opcional, blanco por defecto. El campo iconColor se sincroniza como parte de la ficha; los datos anteriores no necesitan migración.
- Alertas independientes: verde con producto y pulgar cuando está dentro del umbral, ámbar con producto y triángulo si lo supera, gris sin referencia válida. Kilómetros restantes calculados como umbral menos distancia y redondeados a la centena más próxima. Es una estimación del umbral personal, no del nivel físico del depósito.

## Cambios de v0.4.1

- Fecha, Vehículo y Operación permanecen fijas durante el desplazamiento horizontal del historial.
- Alertas visibles en Nueva operación e Historial, independientemente de los filtros de la tabla. Estado «Sin alertas» cuando no hay avisos; si faltan referencias válidas, se indica por vehículo y concepto.
- Ambos contadores comparan el kilometraje válido más reciente de cualquier operación del mismo vehículo con el kilometraje válido más reciente de AdBlue o de AdBlue con anticristalizante, respectivamente. Los registros sin kilometraje no sustituyen una referencia anterior válida.
- La mano ✋ identifica los kilómetros de depósito consignados manualmente, incluso si son cero. El CSV conserva el dato numérico.
- La lógica de sincronización, estructura de datos y configuración Firebase no cambian.

## Cambios incorporados en v0.4.0

- En una operación AdBlue, casilla opcional «He añadido anticristalizante». Queda registrada en el historial, CSV y copias JSON. Para un registro antiguo sin ese campo, el valor se considera desconocido, no «No».
- Alertas permanentes en la pantalla principal, sin notificaciones del sistema. Se muestran para todos los vehículos con «Tiene AdBlue» activado.
- Aviso de AdBlue cuando han transcurrido más de 2.000 km desde el último registro AdBlue del vehículo. Aviso de anticristalizante cuando han transcurrido más de 1.000 km desde el último registro AdBlue con la casilla marcada.
- La referencia de kilometraje actual es el último kilometraje válido informado según fecha y momento de creación de cualquier operación del mismo vehículo. Los avisos se actualizan al guardar, editar, borrar o sincronizar registros. Si no consta un registro anterior con kilometraje válido, se informa de que no se puede calcular (sin inventar kilómetros). Una recarga sin la casilla marcada no reinicia el contador de anticristalizante.
- Menú > Umbrales de alertas: establece valores enteros positivos por vehículo, con valores iniciales de 2.000 y 1.000 km. Se guardan en la ficha del vehículo y se sincronizan con Firebase. Restablecer prepara los valores iniciales, pero deben guardarse.
- Los formularios de revisión y limpieza de errores también permiten seleccionar establecimientos vinculados a su operación y «Genérico». Los registros anteriores sin establecimiento específico se muestran como Genérico, sin modificar los datos almacenados.
- Actualización del control de caché: los recursos CSS y JavaScript llevan la versión en su URL; el service worker descarga los recursos de la nueva versión para evitar usar JavaScript antiguo con HTML nuevo.

Los avisos se basan en datos registrados, no en medición del nivel de líquido ni en una recomendación del fabricante. Sigue las instrucciones del fabricante. El manual del Opel Vivaro C advierte que no se añadan aditivos al AdBlue: la casilla sirve para documentar lo que haya ocurrido y el umbral es un recordatorio personal, no una indicación de adición de productos.

## Actualización

1. Exporta una copia JSON en Copias > Exportar copia completa antes de actualizar. Conserva cualquier copia local independiente.
2. Descomprime el ZIP y sube los archivos a la raíz del mismo repositorio GitHub. No subas el ZIP ni los JSON de respaldo.
3. Tras finalizar GitHub Pages, abre la URL habitual. Comprueba que figura «Versión 0.5.0». Actualiza todos los dispositivos; si fuera preciso recarga con Ctrl + F5 en el ordenador. No borres datos del navegador ni reinstales la PWA.
4. No necesitas cambiar Firebase, reglas, proyecto ni importar de nuevo los registros.

## Compatibilidad

Los documentos, identificadores, colecciones, reglas de seguridad, base local IndexedDB y estructura schema=1 se conservan. Se añaden los campos opcionales antiCrystal, alertAdblueKm y alertAntiCrystalKm. No hay migración destructiva ni escritura por abrir la aplicación. La v0.4.1 lee explícitamente los datos de las versiones anteriores. Exportar datos y volver a abrir la aplicación no modifica los registros existentes.

## Prueba de aceptación

- Crea o edita una operación AdBlue y marca la nueva casilla; confirma que se ve en el historial.
- Con un registro marcado a 100.000 km y otro AdBlue sin marcar a 100.500, registra un kilometraje posterior de 101.001: solo se supera el umbral de anticristalizante. A 102.501 se superan ambos.
- Cambia los umbrales desde el menú y comprueba la actualización en la pantalla principal y otro dispositivo.
- Crea una revisión y limpieza de errores con establecimiento vinculado. Comprueba que pueden editarse, filtrarse y exportarse.
- Comprueba que se conservan los repostajes, recargas, comentarios y revisiones anteriores.

Sigue siendo necesario disponer de conexión para guardar en Firebase. La edición simultánea obsoleta no se sobrescribe y se conserva la protección por revisión de la v0.2.0.

## Importación puntual desde hoja de cálculo

Exporta primero una copia completa en modo nube. Se puede convertir una selección de filas de la hoja de cálculo a una copia JSON compatible (schema=1), utilizando los IDs de vehículos y establecimientos existentes. En modo nube, Copias > Combinar copia con Firebase añade registros nuevos sin sobrescribir los existentes. Revisa antes el total de registros nuevos; no uses Restaurar copia local ni subas copias al repositorio público.
