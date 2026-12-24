// Configuración pública de la aplicación web de Firebase. No incluye credenciales administrativas.
const Cloud=(()=>{
 const config={
  apiKey:"AIzaSyCdFeI6Yp6TCtHR3gRSD6JKtA8uSYanRkQ",
  authDomain:"fuel-tracker-7e0f1.firebaseapp.com",
  projectId:"fuel-tracker-7e0f1",
  storageBucket:"fuel-tracker-7e0f1.firebasestorage.app",
  messagingSenderId:"112047687343",
  appId:"1:112047687343:web:2ec42a116c7b52d194365a"
 };
 const root="https://www.gstatic.com/firebasejs/13.5.1/";
 let A,F,auth,fire,initPromise;
 const requireUser=()=>{if(!auth?.currentUser)throw Error("Inicia sesión.");return auth.currentUser.uid};
 const meta=uid=>F.doc(fire,"users",uid,"metadata","state");
 const ref=(uid,kind,id)=>F.doc(fire,"users",uid,kind,id);
 function init(){
  if(!initPromise)initPromise=(async()=>{
   const [app,authentication,firestore]=await Promise.all([import(root+"firebase-app.js"),import(root+"firebase-auth.js"),import(root+"firebase-firestore.js")]);
   A=authentication;F=firestore;const instance=app.initializeApp(config);auth=A.getAuth(instance);auth.languageCode="es";fire=F.getFirestore(instance);
   await auth.authStateReady();return auth.currentUser;
  })().catch(e=>{initPromise=null;throw e});
  return initPromise;
 }
 function login(){return A.signInWithPopup(auth,new A.GoogleAuthProvider()).then(res=>res.user)}
 function emailSettings(){return {url:new URL("./",location.href).href,handleCodeInApp:true}}
 function emailLink(email){return A.sendSignInLinkToEmail(auth,email,emailSettings())}
 function isEmailLink(url){return A.isSignInWithEmailLink(auth,url)}
 function completeEmailLink(email,url){return A.signInWithEmailLink(auth,email,url).then(r=>r.user)}
 async function passwordLogin(email,password){
  const u=(await A.signInWithEmailAndPassword(auth,email,password)).user;
  if(!u.emailVerified){try{await A.sendEmailVerification(u,{url:emailSettings().url})}finally{await A.signOut(auth)}throw Error("Verifica tu correo. Se ha solicitado un enlace de verificación; revisa Spam o Correo no deseado y después vuelve a iniciar sesión.")}
  return u;
 }
 async function passwordRegister(email,password){
  const u=(await A.createUserWithEmailAndPassword(auth,email,password)).user;
  try{await A.sendEmailVerification(u,{url:emailSettings().url})}finally{await A.signOut(auth)}
 }
 function passwordReset(email){return A.sendPasswordResetEmail(auth,email,{url:emailSettings().url})}
 function checkEmailAction(code){return A.checkActionCode(auth,code)}
 function applyEmailAction(code){return A.applyActionCode(auth,code)}
 function verifyResetCode(code){return A.verifyPasswordResetCode(auth,code)}
 function confirmReset(code,password){return A.confirmPasswordReset(auth,code,password)}
 function logout(){return A.signOut(auth)}
 function watch(callback){const uid=requireUser();return F.onSnapshot(meta(uid),s=>{if(!s.metadata.fromCache)callback(s.data()?.revision||0)},e=>console.warn("Sincronización",e.code))}
 function onAuth(callback){return A.onAuthStateChanged(auth,callback)}
 async function read(){
  const uid=requireUser();
  if(!navigator.onLine)throw Error("Sin conexión. No se modificarán los datos de la nube.");
  for(let attempt=0;attempt<4;attempt++){
   const first=await F.getDocFromServer(meta(uid)),fm=first.data()||{};
   if(fm.schema&&fm.schema!==1)throw Error("Esta base necesita una versión más reciente de Fuel Tracker.");
   const snaps=await Promise.all(SyncCore.kinds.map(kind=>F.getDocsFromServer(F.collection(fire,"users",uid,kind))));
   const last=await F.getDocFromServer(meta(uid)),lm=last.data()||{};
   if((fm.revision||0)!==(lm.revision||0))continue;
   if(requireUser()!==uid)throw Error("La sesión ha cambiado.");
   const data={schema:1,vehicles:[],places:[],operations:[]},tombstones={vehicles:[],places:[],operations:[]};
   snaps.forEach((snap,i)=>{const kind=SyncCore.kinds[i];snap.forEach(doc=>{
    const v=doc.data();
    if(v.schema!==1||!v.record||v.record.id!==doc.id)throw Error("Documento no compatible. No se modificará la base.");
    if(v.deleted)tombstones[kind].push(doc.id);else data[kind].push(v.record);
   })});
   return {data,tombstones,revision:lm.revision||0,uid};
  }
  throw Error("La base está cambiando desde otro dispositivo. Vuelve a sincronizar.");
 }
 async function write(base,next,revision){
  const uid=requireUser(),changes=SyncCore.diff(base,next);
  if(!changes.length)return revision;
  if(!navigator.onLine)throw Error("Sin conexión: no se ha guardado. Conserva el formulario abierto y reinténtalo al volver a Internet.");
  if(changes.length>400)throw Error("La operación supera 400 documentos. No se ha modificado la base; conserva la copia y divide la importación.");
  return F.runTransaction(fire,async tx=>{
   const m=await tx.get(meta(uid)),state=m.data()||{};
   if((state.revision||0)!==revision)throw Error("Hay cambios de otro dispositivo. No se ha sobrescrito ningún dato. Sincroniza antes de reintentar.");
   if(state.schema&&state.schema!==1)throw Error("La versión de datos no es compatible.");
   const snapshots=await Promise.all(changes.map(c=>tx.get(ref(uid,c.kind,c.id))));
   for(let i=0;i<changes.length;i++){
    const c=changes[i],s=snapshots[i],v=s.data();
    const previous=base[c.kind].find(r=>r.id===c.id);
    if(previous&&(!s.exists()||v.deleted||!SyncCore.equal(previous,v.record)))throw Error("El registro cambió en otro dispositivo. No se ha guardado.");
    if(!previous&&s.exists())throw Error("Este identificador ya existe o fue eliminado. No se ha sobrescrito.");
   }
   for(const c of changes)tx.set(ref(uid,c.kind,c.id),{schema:1,record:c.record,deleted:!!c.deleted,updatedAt:F.serverTimestamp()});
   tx.set(meta(uid),{schema:1,revision:revision+1,updatedAt:F.serverTimestamp()},{merge:true});
   return revision+1;
  });
 }
 return {init,login,emailLink,isEmailLink,completeEmailLink,passwordLogin,passwordRegister,passwordReset,checkEmailAction,applyEmailAction,verifyResetCode,confirmReset,logout,watch,onAuth,read,write,get user(){return auth?.currentUser||null}};
})();
