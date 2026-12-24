# Fuel Tracker · v0.2.0 — Cloud Sync

Actualización de la versión 0.1.0, conservando el diseño, formularios, cálculos, historial y exportación. Usa el proyecto existente Fuel Tracker en Firebase, Google Authentication y Cloud Firestore. No habilita Google Analytics ni cambia de alojamiento.

## Antes de actualizar

1. Desde cada dispositivo con la versión 0.1.0, abre Menú > Copias y ajustes > Exportar copia completa. Guarda los JSON **fuera** de GitHub. Si ya hay datos en otros dispositivos, repite el paso allí.
2. Mantén el repositorio y la URL originales (`https://tlr-gif.github.io/fuel-tracker/`). No borres datos del navegador, la PWA ni IndexedDB.
3. Firebase debe tener Firestore Standard, autenticación Google y dominio autorizado `tlr-gif.github.io`. Las reglas publicadas deben coincidir con las instrucciones de configuración (ruta users/{uid}/{collection}/{documentId}, colecciones vehicles, places, operations, metadata).
4. Sube el contenido descomprimido de esta versión a la raíz del mismo repositorio, reemplazando los archivos anteriores. Los tres archivos nuevos son `sync-core.js`, `cloud.js` y `sync-ui.js`. Los iconos y manifest se conservan. Puedes subir todos los archivos de una vez. No subas el ZIP ni las copias de seguridad.
5. Comprueba en Actions que GitHub Pages terminó. Abre la URL habitual, recarga y comprueba que el pie dice 0.2.0. Si parece seguir en 0.1.0, vuelve a recargar o cierra y abre las pestañas. **No borres los datos del navegador**.

## Primer uso en cada dispositivo

- La aplicación abre inicialmente en **Modo local** y conserva los registros v0.1.0. Si había datos, revisa el historial.
- Pulsa **Conectar con Google** y usa la misma cuenta en todos tus dispositivos. (Si el SDK aún no estaba disponible, pulsa de nuevo cuando indique que está listo.)
- Al conectarte, verás los registros ya presentes en Firebase. Si el primer dispositivo tiene una base vacía en Firebase pero datos locales, no significa que se hayan perdido.
- En **Copias > Importar datos locales**, confirma el número de registros nuevos, existentes y eliminados previamente. La app descarga una copia del origen y añade solo datos nuevos. La base local se conserva, no se vacía. Repetir la importación no duplica IDs.
- En un segundo dispositivo con datos locales, repite la importación. Para combinar una copia JSON de otra instalación, usa **Combinar copia con Firebase**. Si dos vehículos/establecimientos con IDs diferentes tienen igual apodo y exactamente iguales atributos, se asocian al existente. Los conflictos no se resuelven sobrescribiendo: se cancela toda la importación y se informa de los registros.
- En un segundo dispositivo sin registros, basta con iniciar sesión y comprobar el historial. No hace falta importar nada.
- Salir de la nube abre la base local original, no borra el contenido de Firebase.

## Comportamiento de sincronización

Cada registro dispone de un identificador permanente y de un documento independiente. La metadata incluye schema=1 y revisión. Una transacción comprueba la revisión y los registros previos para impedir que una edición desactualizada sobrescriba una nueva. Las bajas se conservan como marcadores para no reaparecer por importar una copia antigua. La versión 0.2.0 no cambia el formato de los JSON completos (schema:1).

Los cambios de otro dispositivo se detectan automáticamente por la revisión. Si estás editando un formulario o ficha, no se reemplaza por sorpresa; se indica actualización disponible. Usa Sincronizar cuando estés listo. Si se rechaza una escritura antigua, el formulario queda abierto: conserva los valores antes de sincronizar y vuelve a introducirlos si es necesario.

La edición en Firebase de esta versión necesita Internet para garantizar que se confirma la transacción. Si la red se pierde, la última copia de nube confirmada se puede consultar localmente cuando esté disponible; las modificaciones no se anuncian como guardadas. Se conserva el modo local independiente. La cola de cambios offline en nube queda para una versión posterior; para evitar duplicados, no alternes entre nube y local como si fueran una única base.

La importación se cancela si supera 400 documentos nuevos/modificados en una sola transacción (dividir copia en lotes con referencias coherentes); los datos originales permanecen intactos. Se deduplica por ID, no por contenido de repostajes registrados independientemente en distintos dispositivos.

## Prueba de aceptación

1. Comprueba una copia JSON de v0.1.0 antes de actualizar y después de importar.
2. Crea un vehículo de prueba y registra dos repostajes en el ordenador.
3. Abre el móvil con la misma cuenta. Verifica los datos y la distancia automática.
4. Edita desde el móvil y comprueba que se actualiza en el ordenador. Cambia un registro mientras el otro dispositivo tiene la ficha abierta: el intento de guardar la versión antigua debe rechazarse.
5. Exporta una copia desde la nube. Comprueba que incluye todas las filas; importa la misma copia y verifica que añade 0 registros.
6. Comprueba que una operación eliminada no reaparece al importar una copia antigua. Las bajas siguen disponibles en Firestore como documentos con deleted:true.
7. Desconecta Internet y prueba que la app señala que no ha guardado un cambio de nube. Reconecta y sincroniza.

No se incluyen claves privadas ni contraseñas; firebaseConfig es la configuración pública del SDK de navegador. Las reglas de Firebase y autenticación son quienes limitan acceso a cada cuenta.
