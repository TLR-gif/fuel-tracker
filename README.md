# Mis vehículos — v0.6.2

## Actualización

1. Exporta una copia JSON completa en modo nube y conserva cualquier dato local independiente.
2. Descomprime este ZIP y sube su contenido a la raíz del mismo repositorio GitHub. No publiques copias de seguridad.
3. Comprueba que la URL habitual indica Versión 0.6.2. Si es necesario, recarga la página. No borres datos del navegador.
4. Activa los proveedores de acceso y comprueba las reglas de seguridad según las instrucciones siguientes. No hace falta crear otro proyecto ni migrar datos.

## Corrección de kilometraje en v0.6.1

- Km totales: solo enteros no negativos; 159589, 159.589 y 159 589 son equivalentes. Se rechazan decimales, agrupaciones incorrectas y comas. Los demás campos numéricos conservan decimales.
- Copias → Revisar kilometraje detecta registros históricos no enteros y posibles enteros erróneos (por ejemplo 150 procedente de 150.000 si las referencias cercanas lo apoyan). Los decimales ofrecen multiplicar por 1.000 cuando es posible obtener un entero; los sospechosos enteros no se seleccionan automáticamente. Revisa todo con los apuntes originales y ajusta las propuestas antes de guardar. No todos los errores enteros son detectables.
- La vista previa muestra las distancias automáticas que cambiarán según los cálculos de esta versión. Los odómetros inválidos no se utilizan como referencias válidas. Se guarda una copia JSON anterior, después se actualizan únicamente los registros seleccionados, conservando las distancias manuales e IDs. No se ejecuta una migración al abrir.
- Ayuda y FAQ: dos pestañas, Guía básica para principiantes e Información detallada.
- El config.js de esta versión conserva el ID de Formspree previamente configurado.

## Novedades de 0.6.2

- Nombre de pestaña «Nuevo registro», recomendación de girar el móvil en Historial (pantallas estrechas en vertical), icono de AdBlue en ficha y casilla Nitro de broma. Si se marca, el guardado queda bloqueado; nunca se almacena el valor Nitro.
- Menú con los resúmenes y texto de feedback con humor.
- Formspree ya configurado con el ID existente, sin mostrar la dirección de destino.
- Firebase Auth usa idioma es. Los avisos de registro y recuperación recomiendan revisar Spam o Correo no deseado. No se controla la clasificación del correo.
- Nueva página propia auth-action.html para confirmar correo, restablecer contraseña, recuperar correo y confirmar cambio de correo, con el mismo estilo. El código de un solo uso se valida mediante Firebase y el enlace de retorno es fijo a la app. Para enlaces de acceso sin contraseña, se devuelve el flujo a la aplicación. La página no sustituye automáticamente la página alojada por Firebase: es necesario configurar el enlace desde la consola.

### Activar la pantalla de confirmación propia (después de subir la versión)

1. Comprueba que https://tlr-gif.github.io/fuel-tracker/auth-action.html carga y muestra «Enlace incompleto» sin parámetros; es lo esperado.
2. Firebase Console → mismo proyecto → Authentication → Templates (Plantillas).
3. Edita una plantilla de verificación de correo (icono lápiz); busca Customize action URL (Personalizar URL de acción).
4. Indica exactamente https://tlr-gif.github.io/fuel-tracker/auth-action.html y guarda. La URL personalizada se aplica a todas las plantillas de gestión de cuenta.
5. Comprueba el idioma de las plantillas si se ofrece selector de idioma. La aplicación ya solicita español mediante auth.languageCode. Si el proyecto tiene plantillas personalizadas en inglés, puedes cambiarlas en la consola conservando los marcadores de Firebase, especialmente el enlace. Comprueba los campos que permite editar el plan actual.
6. Prueba con una cuenta nueva, verifica el correo, solicita un restablecimiento de contraseña y un enlace de acceso sin contraseña. No reutilices códigos antiguos. Si hay un problema, vuelve a la URL de acción anterior en la consola. No cambies las reglas de Firestore ni el proyecto.
Documentación oficial: https://firebase.google.com/docs/auth/custom-email-handler y https://firebase.google.com/docs/auth/customize-auth-emails

## Novedades anteriores

- Nuevo nombre y lema; sección Ayuda y FAQ integrada en el menú.
- Lápiz y papelera al comienzo de cada fila, con confirmación al eliminar; cuatro primeras columnas fijas. Control superior de desplazamiento y encabezados fijos se mantienen.
- Presentación individual en historial: apodo, icono o ambos. Blanco por defecto y ambos para vehículos anteriores. Iconos de operación y vehículo en la cabecera del formulario, actualizados al cambiar los desplegables. Formulario móvil más compacto.
- Icono anticristalizante con línea azul. El CSV mantiene las columnas textuales y los comentarios generales; la copia JSON contiene también los detalles de revisión.
- Revisión: casillas de filtros, aceite y neumáticos con notas independientes de 50 caracteres. Comentario general de 250. En historial «Ver resumen» abre la edición de la revisión.
- Alertas de mantenimiento independientes, opcionales, deshabilitadas hasta configurar un umbral positivo. Solo alertan al superar el intervalo con referencias válidas. Las referencias son por vehículo y por concepto; las revisiones sin casilla marcada no reinician el subcontador.
- Métodos de acceso Google, enlace por correo y contraseña. Verificación de correo para registro por contraseña. No se modifica la identidad ni los documentos de las cuentas existentes.
- Formulario de feedback con destinatario privado configurado en Formspree; no contiene una dirección de correo de destino en el código público. El ID ya se configuró y el envío se comprobó en la versión anterior.
- Copia previa a combinar: ahora guarda el estado actual de la nube antes de importar.

## A. Activar acceso en Firebase

En Firebase Console, mismo proyecto, Authentication → Sign-in method (Método de acceso): conserva Google activo. Habilita Email/Password (Correo electrónico/contraseña) y Email link (inicio de sesión sin contraseña) y guarda.
En Authentication → Settings → Authorized domains, comprueba que tlr-gif.github.io está autorizado (sin ruta). Comprueba que Google sigue funcionando.
Los enlaces y verificaciones requieren conexión; Firebase tiene cuotas, especialmente para los enlaces en el plan gratuito. Si un usuario tiene una cuenta previa, usa su método original. No se importan automáticamente datos entre identidades distintas.
Prueba una cuenta de correo de prueba, verificando el correo, y prueba un enlace sin contraseña. La creación no da acceso a Firestore hasta verificar el correo.
Documentación oficial: https://firebase.google.com/docs/auth/web/email-link-auth ; https://firebase.google.com/docs/auth/web/password-auth ; https://firebase.google.com/docs/auth/limits

## B. Aislamiento de usuarios (obligatorio antes de compartir)

En Firestore Database → Rules, revisa las reglas ya publicadas. El código usa users/{uid}/{colección}/{id}. Cada solicitud debe tener UID igual al dueño del espacio. Si las reglas son abiertas o permiten acceder a cualquier usuario autenticado, no compartas aún la app.

Modelo mínimo para un proyecto dedicado exclusivamente a esta aplicación (revisar las reglas existentes antes de reemplazarlas):
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid}/{document=**} {
      allow read, write: if request.auth != null
        && request.auth.uid == uid
        && request.auth.token.email_verified == true;
    }
  }
}
```
Si hay otras aplicaciones o reglas, no las sustituyas automáticamente. No añadas un permiso general concurrente. La regla de propietario permite las transacciones actuales (incluida metadata) y deniega otros espacios. Prueba lectura y escritura propias y denegación de otra UID en el simulador de reglas y/o con dos cuentas de prueba. Si se desea una lista de invitados, puede restringirse adicionalmente en el servidor mediante email verificado autorizado; no se ha activado para evitar bloquear al propietario y no conocemos las direcciones de invitados. No uses una lista solamente en JavaScript. Documentación: https://firebase.google.com/docs/firestore/security/rules-conditions

## C. Activar el formulario de feedback

1. Crea una cuenta en https://formspree.io/ con el correo que recibirá los mensajes y verifícalo.
2. Crea un formulario/proyecto y configura las notificaciones de envío para ese destinatario en el panel privado de Formspree. No actives una respuesta automática que revele tu dirección al usuario.
3. Copia el ID del endpoint: si el servicio te proporciona https://formspree.io/f/abc123, el ID es abc123.
4. El ID ya está configurado en esta distribución. Si en el futuro necesitas cambiarlo, abre config.js y reemplaza el ID, por ejemplo:
   const FEEDBACK_FORM_ID = "abc123";
   No introduzcas el email ni otras credenciales.
5. Guarda el cambio, espera a GitHub Pages y recarga conectado. Menú → Enviar feedback estará habilitado.
6. Envía un mensaje de prueba y comprueba la bandeja de entrada. El formulario solo muestra confirmación cuando el servicio acepta la solicitud; la entrega final debe verificarse. Formspree puede aplicar límites o filtros antispam; activa sus protecciones según tus preferencias.
El formulario comparte con Formspree el texto, categoría, versión y correo de respuesta opcional, nunca adjunta el historial automáticamente.
Documentación: https://help.formspree.io/articles/building-your-form/submit-forms-with-javascript-ajax

## Compatibilidad

Mismo proyecto Firebase, mismos identificadores, colecciones, esquema 1, IndexedDB y caché por cuenta. Los campos opcionales nuevos son historyDisplay, revisionKm, filtersKm, oilKm, tyresKm en vehículos y maintenance en revisiones. No hay migración destructiva ni escritura por abrir la aplicación. App y datos conservan los nombres e IDs internos, aunque cambie la marca visible. El mantenimiento no proporciona intervalos del fabricante. Sigue las instrucciones del fabricante sobre el uso de aditivos. El modo nube continúa requiriendo internet para escribir.

## Comprobar antes de compartir

- Copia de seguridad, registros antiguos, editar/guardar y sincronizar.
- Iniciar con Google original; alta por correo y contraseña verificada; enlace de acceso; cambio de dispositivo.
- Dos cuentas de prueba aisladas por las reglas.
- Crear revisión con distintas casillas y verificar alertas independientes cuando se superan umbrales.
- Mostrar apodo, icono, ambos; cambio de iconos en formulario; scroll en pantalla móvil.
- Ayuda y FAQ; configurar y probar envío de feedback.
