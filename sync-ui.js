// Adaptación del almacenamiento: las escrituras locales de 0.1.0 permanecen intactas.
let mode="local",cloudReady=false,cloudRevision=0,cloudTombstones={},remoteRevision=0,cloudUid="",sdkReady=false,cloudIssue="",watchStop=null,authStop=null,dirty=false,refreshing=false;
function pref(k,value){try{if(value===undefined)return localStorage.getItem("fueltracker:"+k);localStorage.setItem("fueltracker:"+k,value)}catch{}}
function resetScreen(){page="new";editId=null;vehicleEdit=null;placeEdit=null;selection="";filters={vehicle:"",op:"",place:"",from:"",to:"",q:""};dirty=false}
function cloudBar(){
 const bar=$("syncbar");if(!bar)return;
 const user=Cloud.user,cloud=mode==="cloud",changed=cloud&&remoteRevision>cloudRevision;
 const title=cloud?(cloudReady?(changed?"Actualización disponible":"Nube conectada"):"Nube · solo lectura"):"Modo local";
 const detail=cloud?(cloudIssue||(changed?"Hay cambios de otro dispositivo. Sincroniza antes de editar.":user?.email||"Copia local de la última sincronización")):(cloudIssue||"Los cambios locales no se envían a Google.");
 bar.innerHTML='<div class="sync-label"><span class="cloud-title">'+esc(title)+'</span><small>'+esc(detail)+'</small></div>'+
 (cloud?'<button id="cloudRefresh" class="secondary">Sincronizar</button><button id="cloudSettings" class="secondary">Copias</button><button id="cloudExit" class="secondary">Salir</button>':'<button id="cloudLogin">'+(sdkReady?"Conectar con Google":"Conectar / reintentar")+'</button>');
 if(cloud){
  $("cloudRefresh").onclick=guard(async()=>{if(dirty&&!confirm("El formulario tiene cambios sin guardar. ¿Descartarlos y sincronizar?"))return;await refreshCloud(true);notice("Datos sincronizados.")});
  $("cloudSettings").onclick=()=>navigate("settings");
  $("cloudExit").onclick=guard(async()=>{
   if(!confirm("¿Salir de la nube y volver a los datos locales de este dispositivo? Los datos de Firebase se conservan."))return;
   watchStop?.();watchStop=null;mode="local";cloudReady=false;remoteRevision=0;cloudRevision=0;pref("mode","local");pref("uid","");cloudIssue="";await Cloud.logout().catch(()=>{});data=await DB.load();resetScreen();render();cloudBar();notice("Datos locales. La nube no se ha modificado.");
  });
 }else $("cloudLogin").onclick=guard(async()=>{
  if(dirty&&!confirm("Hay cambios sin guardar. ¿Descartarlos y conectar con Google?"))return;
  if(!sdkReady){await setupCloudSDK();if(!sdkReady)throw Error("No se pudo conectar con Firebase. Comprueba Internet.");cloudBar();notice("Firebase listo. Pulsa Conectar con Google de nuevo.");return}
  const user=Cloud.user||await Cloud.login();
  await enterCloud(user);
 });
}
async function cacheCloud(snapshot){try{await DB.save(snapshot,"cloud:"+snapshot.uid)}catch(e){console.warn("No se pudo almacenar la copia local de la nube",e)}}
async function setupCloudSDK(){
 try{
  await Cloud.init();sdkReady=true;cloudIssue="";
  if(!authStop)authStop=Cloud.onAuth(user=>{
   if(mode==="cloud"&&(!user||user.uid!==cloudUid)){
    watchStop?.();watchStop=null;cloudReady=false;cloudIssue="La sesión cambió. Vuelve a conectar con Google.";
    // El historial de una cuenta no se muestra tras un cambio de identidad.
    data=DB.empty();resetScreen();render();cloudBar();
   }
  });
 }catch(e){sdkReady=false;cloudIssue="Firebase no disponible: "+(e.code||e.message||"sin conexión");}
 cloudBar();
}
async function enterCloud(user){
 if(!user)throw Error("Inicia sesión con Google.");
 const snapshot=await Cloud.read();validBackup(snapshot.data);
 mode="cloud";cloudUid=user.uid;remoteRevision=0;pref("mode","cloud");pref("uid",cloudUid);applySnapshot(snapshot);
 resetScreen();render();cloudBar();startWatch();
 // La copia antigua se conserva y se importa explícitamente, nunca se sustituye automáticamente.
 const legacy=await DB.load();
 if(SyncCore.kinds.some(k=>legacy[k]?.length)){
  notice("Se han detectado datos locales de la versión anterior. Ve a Copias → Importar datos locales para incorporarlos a Firebase sin borrar el historial.");
 }else notice("Conectado a Firebase. Los dispositivos con esta misma cuenta compartirán los registros.");
}
function applySnapshot(s){
 if(s.uid!==cloudUid)throw Error("La sesión de Firebase no coincide.");
 data=s.data;cloudRevision=s.revision;remoteRevision=Math.max(remoteRevision,s.revision);cloudTombstones=s.tombstones||{};cloudReady=true;cloudIssue="";
 cacheCloud(s);
}
function startWatch(){
 watchStop?.();
 watchStop=Cloud.watch(revision=>{
  remoteRevision=Math.max(remoteRevision,revision);cloudBar();
  if(revision>cloudRevision&&!busy&&!dirty&&!editId&&!vehicleEdit&&!placeEdit&&!refreshing)refreshCloud(false).catch(e=>{cloudIssue=e.message;cloudBar()});
 });
}
async function refreshCloud(force){
 if(mode!=="cloud"||refreshing)return;
 refreshing=true;
 try{
  if(!sdkReady)await setupCloudSDK();
  if(!Cloud.user||Cloud.user.uid!==cloudUid){
   if(!sdkReady)throw Error("Firebase no está disponible.");
   throw Error("La cuenta ya no está conectada. Sal y vuelve a iniciar sesión.");
  }
  const s=await Cloud.read();validBackup(s.data);
  if(!force&&(dirty||busy||editId||vehicleEdit||placeEdit))return;
  applySnapshot(s);
  if(force){editId=null;vehicleEdit=null;placeEdit=null;dirty=false}
  render();cloudBar();
 }catch(e){cloudReady=false;cloudIssue=e.message;cloudBar();throw e}finally{refreshing=false}
}
async function saveData(next){
 if(mode==="local"){await DB.save(next);return}
 if(!cloudReady||!navigator.onLine)throw Error("Sin conexión a Firebase. No se ha guardado; los campos del formulario se conservan.");
 if(remoteRevision>cloudRevision)throw Error("Hay cambios de otro dispositivo. Sincroniza antes de guardar. Tu formulario no se ha sobrescrito.");
 validBackup(next);
 const base=data,changes=SyncCore.diff(base,next);
 let revision;try{revision=await Cloud.write(base,next,cloudRevision)}catch(e){cloudIssue=e.message;cloudBar();throw e}
 const dead=structuredClone(cloudTombstones);
 for(const c of changes)if(c.deleted){dead[c.kind]||=[];dead[c.kind].push(c.id)}
 cloudRevision=revision;remoteRevision=Math.max(remoteRevision,revision);cloudTombstones=dead;
 await cacheCloud({data:next,revision,uid:cloudUid,tombstones:dead});
 cloudBar();
}
async function mergeIntoCloud(incoming){
 if(!cloudReady||remoteRevision>cloudRevision)throw Error("Sincroniza primero con Firebase.");
 validBackup(incoming);
 const plan=SyncCore.merge(data,incoming,cloudTombstones);
 const s=plan.summary;
 if(s.conflicts.length)throw Error("No se ha importado nada. Hay conflictos que requieren revisión: "+s.conflicts.slice(0,5).join(" | "));
 if(!confirm("Importación no destructiva: "+s.added+" nuevos, "+s.existing+" ya existentes, "+s.skippedDeleted+" previamente eliminados (se mantienen eliminados). ¿Continuar?"))return;
 // Copia de los registros originales antes de cualquier migración.
 download("fuel-tracker-antes-de-importar-"+today()+".json",JSON.stringify(incoming,null,2),"application/json");
 await commit(plan.next,"Importación completada: "+s.added+" registros añadidos. No se han eliminado registros de Firebase.");
}
async function startSync(){
 const wanted=pref("mode"),lastUid=pref("uid");
 if(wanted==="cloud"&&lastUid){
  mode="cloud";cloudUid=lastUid;cloudReady=false;cloudIssue="Comprobando sesión y conexión…";
  const cache=await DB.load("cloud:"+lastUid);
  if(cache.uid===lastUid){data=cache.data;cloudRevision=cache.revision;cloudTombstones=cache.tombstones||{}}
  else data=DB.empty();
  resetScreen();render();cloudBar();
  await setupCloudSDK();
  if(sdkReady&&Cloud.user?.uid===lastUid){
   try{await refreshCloud(true);startWatch()}catch(e){cloudIssue=e.message;cloudBar()}
  }else if(sdkReady){data=DB.empty();render();cloudIssue="No hay una sesión Google válida. Sal y vuelve a conectar.";cloudBar()}
 }else{cloudBar();await setupCloudSDK()}
}
window.addEventListener("offline",()=>{if(mode==="cloud"){cloudReady=false;cloudIssue="Sin conexión. Consulta la copia disponible; no se guardarán cambios hasta sincronizar.";cloudBar()}});
window.addEventListener("online",()=>{if(mode==="cloud"&&!busy&&!dirty&&!editId&&!vehicleEdit&&!placeEdit)refreshCloud(false).catch(()=>{});else cloudBar()});
setInterval(()=>{if(mode==="cloud"&&navigator.onLine&&!busy&&!dirty&&!editId&&!vehicleEdit&&!placeEdit&&!refreshing&&(!cloudReady||remoteRevision>cloudRevision))refreshCloud(false).catch(()=>{})},15000);
