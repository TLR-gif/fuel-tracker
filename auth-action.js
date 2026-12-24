"use strict";
// Página pública de gestión de cuenta. No almacena los códigos de un solo uso ni redirige a URLs externas.
const el=id=>document.getElementById(id);
function actionState(title,message,kind=""){
  el("actionTitle").textContent=title;
  el("actionMessage").textContent=message;
  el("actionMessage").className=kind?"action-"+kind:"";
}
function clearActionCode(){history.replaceState(null,"",location.pathname);}
function actionError(e){
  const messages={"auth/expired-action-code":"Este enlace ha caducado. Solicita uno nuevo desde la aplicación.","auth/invalid-action-code":"Este enlace no es válido o ya se ha utilizado. Si ya confirmaste tu correo, vuelve a iniciar sesión.","auth/user-disabled":"Esta cuenta ha sido deshabilitada.","auth/user-not-found":"No se ha encontrado la cuenta.","auth/weak-password":"Elige una contraseña más segura, de al menos seis caracteres.","auth/network-request-failed":"No hay conexión con Firebase. Comprueba Internet e inténtalo de nuevo.","auth/too-many-requests":"Demasiados intentos. Espera un rato."};
  return messages[e?.code]||"No se pudo completar la solicitud. Comprueba la conexión o solicita un enlace nuevo.";
}
async function runEmailAction(){
 const params=new URLSearchParams(location.search),mode=params.get("mode"),code=params.get("oobCode");
 if(!mode||!code){actionState("Enlace incompleto","Abre el enlace que recibiste en tu correo.","error");return}
 if(mode==="signIn"){
  // Los enlaces sin contraseña se finalizan en la aplicación, que conserva el correo pendiente.
  const target=new URL("./",location.href);target.search=location.search;location.replace(target.href);return;
 }
 if(!["verifyEmail","resetPassword","recoverEmail","verifyAndChangeEmail"].includes(mode)){actionState("Enlace no reconocido","Esta acción no está disponible. Regresa a la aplicación.","error");return}
 try{
  await Cloud.init();
  if(mode==="resetPassword"){
   await Cloud.verifyResetCode(code);
   actionState("Restablecer contraseña","Escribe tu nueva contraseña. No se guardará en esta página.");
   el("actionControls").innerHTML='<form id="actionPasswordForm"><label for="actionPassword">Nueva contraseña</label><input id="actionPassword" type="password" minlength="6" required autocomplete="new-password"><label for="actionPasswordAgain">Repite la contraseña</label><input id="actionPasswordAgain" type="password" minlength="6" required autocomplete="new-password"><div class="actions"><button id="actionSubmit" type="submit">Guardar contraseña</button></div></form>';
   el("actionPasswordForm").onsubmit=async e=>{
    e.preventDefault();const p=el("actionPassword").value;
    if(p.length<6||p!==el("actionPasswordAgain").value){actionState("Restablecer contraseña","Las contraseñas deben coincidir y tener al menos seis caracteres.","error");return;}
    el("actionSubmit").disabled=true;
    try{await Cloud.confirmReset(code,p);el("actionControls").innerHTML="";clearActionCode();actionState("¡Contraseña actualizada!","Ya puedes acceder a Mis vehículos con tu nueva contraseña.","success");}
    catch(err){actionState("No se pudo cambiar la contraseña",actionError(err),"error");el("actionSubmit").disabled=false;}
   };
   return;
  }
  const action=await Cloud.checkEmailAction(code);
  const expected={verifyEmail:"VERIFY_EMAIL",recoverEmail:"RECOVER_EMAIL",verifyAndChangeEmail:"VERIFY_AND_CHANGE_EMAIL"};
  if(action.operation!==expected[mode]){actionState("Enlace no válido","El tipo de solicitud no coincide con este enlace.","error");return;}
  const title=mode==="verifyEmail"?"Confirma tu correo":mode==="recoverEmail"?"Recuperar dirección de correo":"Confirmar cambio de correo";
  actionState(title,mode==="verifyEmail"?"Confirma que esta dirección es tuya para empezar a usar Mis vehículos.":mode==="recoverEmail"?"Confirma que quieres recuperar la dirección anterior. Si no reconoces el cambio, restablece después tu contraseña.":"Confirma que deseas cambiar el correo de tu cuenta.");
  el("actionControls").innerHTML='<button id="actionSubmit" type="button">'+(mode==="verifyEmail"?"Verificar correo":"Confirmar")+'</button>';
  el("actionSubmit").onclick=async()=>{
   el("actionSubmit").disabled=true;
   try{await Cloud.applyEmailAction(code);el("actionControls").innerHTML="";clearActionCode();actionState(mode==="verifyEmail"?"¡Correo verificado!":"¡Correo actualizado!",mode==="recoverEmail"?"La dirección anterior se ha recuperado. Por seguridad, restablece la contraseña desde la aplicación.":"Ya puedes volver a Mis vehículos e iniciar sesión.","success");}
   catch(err){actionState("No se pudo confirmar",actionError(err),"error");el("actionSubmit").disabled=false;}
  };
 }catch(e){actionState("No se pudo abrir el enlace",actionError(e),"error");}
}
runEmailAction();
