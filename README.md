# Fuel Tracker · v0.3.0 — AdBlue y mantenimiento

Actualización de la versión 0.2.0 estable. Añade tres tipos de operaciones, manteniendo el mismo proyecto Firebase, los mismos identificadores, las mismas colecciones y la misma estructura base (schema=1). No se migra, borra ni reescribe ningún registro por instalar la actualización.

## Actualización

1. Desde la versión 0.2.0, exporta la copia de seguridad JSON de la nube (Copias > Exportar copia completa). Si mantienes registros locales independientes, exporta también su copia. Guarda los archivos fuera de GitHub.
2. Sube el contenido de este ZIP descomprimido a la raíz del mismo repositorio GitHub. No subas el ZIP ni los JSON de respaldo. Se han modificado app.js, styles.css, index.html, sw.js y README.md; los demás archivos se conservan idénticos.
3. Tras finalizar GitHub Pages, abre la URL habitual. Comprueba el pie «Versión 0.3.0». Actualiza todos los dispositivos antes de registrar las nuevas operaciones. La v0.2.0 no reconoce registros distintos de Repostaje; puede mostrar un error de compatibilidad hasta actualizarla. No borres la caché ni el almacenamiento del navegador. Cierra y vuelve a abrir la app o recarga la página.
4. Si ya tenías sesión iniciada, comprueba los datos anteriores. No tienes que volver a configurar Firebase, ni reimportar la copia, ni modificar reglas.

## Operaciones

- Repostaje: sigue funcionando como antes.
- AdBlue: fecha, vehículo, km totales, km depósito automático o editable, litros, precio, y establecimiento asociado a AdBlue (o Genérico). Precio/litro, consumo real y coste/km calculados como en Repostaje, pero de manera independiente.
- Revisión: fecha, vehículo, km totales, km desde la anterior revisión (automáticos, no editable), comentarios libres de hasta 250 caracteres. Sin litros, precio o establecimiento.
- Limpieza errores: fecha, vehículo, km totales, comentarios libres de hasta 250 caracteres. Sin cálculo de distancia ni campos de establecimiento, litros o precio.
- Los distintos tipos pueden aparecer en la misma tabla. Distancia se muestra en «Km depósito / revisión». Las columnas no aplicables quedan sin valor. Comentarios tiene su propia columna, participa en la búsqueda y la exportación CSV y está incluido en las copias JSON.

## Cálculos

El orden se establece por fecha y momento de creación, con ID como desempate estable. Para calcular la distancia se filtra por el mismo vehicleId y exactamente el mismo tipo de operación. Nunca se cruza entre AdBlue, Repostaje y Revisión ni entre vehículos. La limpieza de errores no tiene distancia. Para AdBlue y Revisión, si el registro previo inmediato no contiene km, la distancia queda vacía; no se salta una operación. Repostaje conserva la búsqueda anterior por último registro con km informado. Si es el primer registro, la distancia automática queda vacía; en Repostaje y AdBlue se puede introducir manualmente.

Las distancias automáticas se recalculan si se edita o elimina un registro previo, y las introducidas manualmente permanecen intactas. Si el odómetro es inferior al anterior con km informado, se pide corregirlo o introducir distancia manual donde esté habilitada.

No se obliga a marcar «Tiene AdBlue» para registrar esta operación. En registros históricos se conserva el establecimiento previamente indicado aunque ya no se encuentre asociado a ese tipo. Los registros nuevos solo ofrecen los establecimientos asociados y Genérico.

## Comprobar actualización

- Confirma que el historial anterior coincide con la copia de seguridad de 0.2.0.
- Intercala registros de Repostaje, AdBlue y Revisión para dos vehículos y comprueba que las distancias se calculan entre operaciones del mismo tipo y vehículo.
- Comprueba que se puede cambiar a km manuales en AdBlue y que el valor se conserva cuando se edita.
- Introduce comentarios en Revisión y Limpieza errores: comprueba máximo 250 caracteres, guardado, edición, búsqueda, historial, copia JSON y CSV.
- Abre otro dispositivo con 0.3.0 y verifica que se muestran los registros nuevos.

## Sincronización

Se conserva la configuración y funcionamiento de la v0.2.0: documentos individuales, revisión de metadata, transacciones, protección contra sobrescritura, marcadores de borrado e importación no destructiva. Para guardar en Firebase se necesita conexión. El modo local sigue separado de la nube. Las copias anteriores con schema=1 se aceptan. Una versión anterior del código no admite los tipos nuevos, por lo que no se debe retroceder a 0.2.0 para editar datos una vez creados dichos registros.
