# Registro de vehículos · v0.1.0

Primera versión de una aplicación web progresiva (PWA). No usa servicios externos ni requiere compilación. Los datos se almacenan en IndexedDB, en el navegador de cada dispositivo.

## Publicación gratuita (GitHub Pages)

1. Crea una cuenta en https://github.com/signup.
2. Crea un repositorio público, por ejemplo `fuel-tracker`, inicializado con README.
3. En el repositorio, selecciona **Add file > Upload files**. Sube el contenido de esta carpeta, no el ZIP, conservando la carpeta `icons` con sus dos PNG. El archivo `index.html` debe quedar en la raíz.
4. Confirma los cambios (Commit changes).
5. Abre **Settings > Pages**. En **Build and deployment**, elige **Deploy from a branch**, selecciona `main` y `/(root)`; guarda.
6. Espera a que aparezca la dirección publicada, normalmente https://TU_USUARIO.github.io/fuel-tracker/.
7. Abre esa dirección en Chrome de Android. En el menú del navegador, usa **Instalar aplicación** o **Añadir a pantalla de inicio**. El texto exacto depende de la versión del navegador. La primera visita necesita conexión.

No publiques en el repositorio ni tus copias JSON ni tus datos reales. El nombre de la aplicación es independiente de tu nombre de usuario de GitHub.

## Prueba local opcional en Windows

Si tienes Python instalado, abre una consola en la carpeta descomprimida, ejecuta `py -m http.server 8000` y abre http://localhost:8000. No abras directamente index.html con doble clic: la instalación PWA y el almacenamiento no están garantizados con URLs file://. Los datos de localhost son independientes de los de la dirección publicada.

## Qué probar

- Crea un vehículo. No se aceptan apodos duplicados.
- Crea un establecimiento y marca sus operaciones asociadas.
- Registra un primer repostaje (puedes introducir los km de depósito manualmente).
- Registra otro con kilometraje mayor: debe calcular la distancia.
- Edita registros en el historial y comprueba el recálculo.
- Exporta una copia JSON y guárdala fuera del navegador; restaúrala solo si deseas sustituir el historial actual.
- Después de la primera carga online, prueba el funcionamiento sin conexión.

## Decisiones de la v0.1.0

- Repostaje es la única operación habilitada; AdBlue, revisión y limpieza de errores tienen selector, pero sus campos quedan pendientes.
- El concepto se toma del combustible del vehículo y se conserva en registros históricos. Los cálculos de precio/litro, consumo real y coste/km se derivan de los valores de entrada; no se editan directamente. La distancia admite una modificación manual.
- La distancia automática usa el repostaje previo del mismo vehículo con kilometraje informado, ordenado por fecha y, para el mismo día, por momento de creación. No se inventa una distancia en el primer registro.
- Los valores numéricos pueden quedar en blanco; se admite coma decimal. Un valor cero es distinto de un valor vacío.
- No se permite borrar un vehículo o establecimiento con operaciones asociadas.
- Los datos son locales, no se sincronizan entre móviles y ordenadores. Evita editar la aplicación simultáneamente en varias pestañas. Borrar los datos del navegador puede eliminar el historial.
- En futuras versiones se debe incrementar el nombre de caché en sw.js al actualizar los archivos.

## Archivos

index.html, styles.css, db.js, app.js, manifest.webmanifest, sw.js, icons/icon-192.png, icons/icon-512.png y .nojekyll.
