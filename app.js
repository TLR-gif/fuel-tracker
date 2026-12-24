"use strict";
const $=id=>document.getElementById(id);
const OPS=["Repostaje","AdBlue","Revisión","Limpieza errores"];
const TYPES=["Coche","Moto","Furgoneta","Otro"];
const FUELS=["","Gasolina","Diésel","Otro"];
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2);
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")};
const norm=s=>s.trim().toLocaleLowerCase("es");
const fmt=(n,d=2)=>n==null?"—":Number(n).toLocaleString("es-ES",{maximumFractionDigits:d});
const dateFmt=d=>d?d.split("-").reverse().join("/"):"—";
const opts=(values,selected)=>values.map(v=>{const [key,label]=Array.isArray(v)?v:[v,v];return '<option value="'+esc(key)+'"'+(key===selected?' selected':'')+'>'+esc(label)+'</option>'}).join("");
const input=(id,label,value="",extra="")=>'<div><label for="'+id+'">'+label+'</label><input id="'+id+'" value="'+esc(value??"")+'" '+extra+'></div>';
const select=(id,label,options,selected,extra="")=>'<div><label for="'+id+'">'+label+'</label><select id="'+id+'" '+extra+'>'+opts(options,selected)+'</select></div>';
let data=DB.empty(),page="new",editId=null,vehicleEdit=null,placeEdit=null,selection="",filters={vehicle:"",op:"",place:"",from:"",to:"",q:""},sort={key:"date",dir:-1},busy=false;
const vehicle=id=>data.vehicles.find(v=>v.id===id);
const place=id=>data.places.find(p=>p.id===id);
const placeName=id=>place(id)?.name||"Genérico";
const order=(a,b)=>a.date.localeCompare(b.date)||(a.created-b.created)||a.id.localeCompare(b.id);
const isFluid=op=>op==="Repostaje"||op==="AdBlue";
const hasDistance=op=>isFluid(op)||op==="Revisión";
const hasComments=op=>op==="Revisión"||op==="Limpieza errores";

const validColor=v=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v);
const vehicleColor=v=>validColor(v?.iconColor)?v.iconColor:"#ffffff";
function svgIcon(label,view,content,cls=""){
 return '<svg class="app-icon '+cls+'" viewBox="'+view+'" role="img" aria-label="'+esc(label)+'" xmlns="http://www.w3.org/2000/svg"><title>'+esc(label)+'</title>'+content+'</svg>';
}
function productIcon(kind){
 if(kind==="adblue")return svgIcon("AdBlue","0 0 32 32",'<g fill="#e1efff" stroke="#2267b6" stroke-width="1.7" stroke-linejoin="round"><path d="M7 10 L7 6 L13 3 L22 3 L22 8 L26 13 L26 28 L6 28 L6 12 Z"/><path d="M12 7 H19 V11 H12 Z" fill="white"/><path d="M7 6 H3 V10 H7" fill="white"/></g><text x="16" y="23" font-size="10" font-weight="bold" text-anchor="middle" fill="#2267b6">Ad</text>',"product-icon");
 return svgIcon("Anticristalizante añadido","0 0 32 32",'<g stroke="#182528" stroke-width="1.5" stroke-linejoin="round" fill="white"><path d="M16 3 L25 10 L24 23 L16 29 L7 23 L7 10 Z"/><path d="M16 3 L12 11 L16 29 L20 11 Z M7 10 L12 11 L20 11 L25 10" fill="none"/></g><path d="M4 28 L28 4" stroke="white" stroke-width="5" stroke-linecap="round"/><path d="M4 28 L28 4" stroke="#2267b6" stroke-width="2.8" stroke-linecap="round"/>',"product-icon");
}
function operationIcon(op){
 if(op==="AdBlue")return productIcon("adblue");
 const paths={
 "Repostaje":'<path d="M3 28h16 M6 28V5h12v23 M6 7h12 M8 9h8v8H8z M18 14h3l3 3v7a3 3 0 0 0 6 0V12l-4-4 M26 8v7h4"/>',
 "Revisión":'<path d="M19 4a8 8 0 0 0-9 10L3 22a4 4 0 0 0 6 6l8-8a8 8 0 0 0 10-10l-5 5-5-5z"/><path d="M6 25h.1"/>',
 "Limpieza errores":'<path d="M18 17 L27 4 Q28 2 26 2 Q25 2 24 4 L15 15 Z"/><path d="M12 13 L21 19 L16 29 L3 21 Z"/><path d="M9 17 L18 23 M12 20 L8 24 M16 22 L12 27"/>'
 };
 return svgIcon(op,"0 0 32 32",'<g stroke="#182528" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="white">'+(paths[op]||'<path d="M12 10a5 5 0 1 1 8 4c-4 3-4 4-4 7 M16 26h.1"/>')+'</g>');
}
function vehicleIcon(v){
 const type=v?.type||"Otro",fill=vehicleColor(v);
 const wheels='<circle cx="19" cy="42" r="7" fill="#222"/><circle cx="61" cy="42" r="7" fill="#222"/><circle cx="19" cy="42" r="3" fill="white"/><circle cx="61" cy="42" r="3" fill="white"/>';
 const shapes={
 Coche:'<path d="M5 37 Q4 28 15 26 L25 10 H49 Q58 11 63 26 L73 30 L75 42 H5 Z"/><path d="M28 15 H47 Q53 17 58 26 H20 Z" fill="#e1e9ed"/><path d="M39 15 V26 M62 32 H73 M7 32 H14" fill="none"/>'+wheels,
 Furgoneta:'<path d="M5 14 Q5 8 12 8 H46 Q55 8 60 17 L66 26 L74 29 V42 H5 Z"/><rect x="11" y="13" width="17" height="14" rx="2" fill="#e1e9ed"/><rect x="32" y="13" width="16" height="14" rx="2" fill="#e1e9ed"/><path d="M52 14 L61 27 H52 Z" fill="#e1e9ed"/><path d="M30 29 V39 M43 32 H47 M55 32 H59" fill="none"/>'+wheels,
 Moto:'<circle cx="16" cy="40" r="12" fill="#222"/><circle cx="16" cy="40" r="8" fill="white"/><circle cx="64" cy="40" r="12" fill="#222"/><circle cx="64" cy="40" r="8" fill="white"/><path d="M16 40 L29 22 L41 40 H16 M53 15 L64 40 M58 14 L66 39" fill="none"/><path d="M27 21 L39 12 L49 14 L51 7 L56 6 L60 18 L68 22 L55 24 L46 38 H31 L27 30 Z"/><path d="M51 7 L53 1 L59 1 L60 10 Z" fill="#e1e9ed"/><path d="M12 15 L29 16 L37 19 L25 23 L10 21 Z" fill="#222"/><path d="M47 13 L42 8 H37" fill="none"/><path d="M32 29 H43 V38 H32 Z" fill="#abb5ba"/>'
 };
 if(type==="Otro"||!shapes[type])return svgIcon("Otro","0 0 40 40",'<path d="M12 11 C12 0 33 2 30 14 C29 20 20 20 20 27" fill="none" stroke="#151b1e" stroke-width="4" stroke-linecap="round"/><circle cx="20" cy="35" r="2.5" fill="#151b1e"/>',"vehicle-icon");
 return svgIcon(type,"0 0 80 55",'<g stroke="#151b1e" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" fill="'+fill+'">'+shapes[type]+'</g>',"vehicle-icon");
}

const MAINT=[["revision","Revisión general","revisionKm"],["filters","Filtros","filtersKm"],["oil","Aceite","oilKm"],["tyres","Neumáticos","tyresKm"]];
const TASKS=MAINT.slice(1);
const validMode=v=>["name","icon","both"].includes(v);
const displayMode=v=>validMode(v?.historyDisplay)?v.historyDisplay:"both";
const validMaintenance=v=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).every(k=>TASKS.some(t=>t[0]===k))&&Object.values(v).every(x=>x&&typeof x.checked==="boolean"&&typeof x.note==="string"&&x.note.length<=50);
const ALERT_DEFAULTS={adblue:2000,antiCrystal:1000};
const validThreshold=n=>Number.isSafeInteger(n)&&n>0;
const thresholdFor=(v,kind)=>{const n=kind==="adblue"?v.alertAdblueKm:v.alertAntiCrystalKm;return validThreshold(n)?n:ALERT_DEFAULTS[kind]};
function alertStatus(source=data){
  const results=[];
  for(const v of source.vehicles.filter(v=>v.adblue)){
    const records=source.operations.filter(o=>o.vehicleId===v.id&&validOdometer(o.odometer)).sort(order);
    const current=records.at(-1);
    for(const kind of ["adblue","antiCrystal"]){
      const last=records.filter(o=>o.op==="AdBlue"&&(kind==="adblue"||o.antiCrystal===true)).at(-1);
      const distance=current&&last&&current.odometer>=last.odometer?current.odometer-last.odometer:null;
      const limit=thresholdFor(v,kind);
      results.push({vehicleId:v.id,name:v.name,kind,limit,distance,odometer:current?.odometer??null,lastKm:last?.odometer??null,lastDate:last?.date??null,overdue:distance!=null&&distance>limit});
    }
  }
  return results;
}
function maintenanceAlerts(source=data){
 const results=[];
 for(const v of source.vehicles){
  const records=source.operations.filter(o=>o.vehicleId===v.id&&validOdometer(o.odometer)).sort(order),current=records.at(-1);
  for(const [kind,label,field] of MAINT){
   const limit=v[field];if(!validThreshold(limit))continue;
   const last=records.filter(o=>o.op==="Revisión"&&(kind==="revision"||o.maintenance?.[kind]?.checked===true)).at(-1);
   if(!current||!last||current.odometer<last.odometer)continue;
   const distance=current.odometer-last.odometer;
   if(distance>limit)results.push({kind,label,name:v.name,limit,distance,lastKm:last.odometer,odometer:current.odometer});
  }
 }
 return results;
}
function maintenanceIcon(kind,label){
 if(kind==="revision")return operationIcon("Revisión");
 const d={filters:'<path d="M5 5h22v22H5z M10 8v16 M16 8v16 M22 8v16"/>',oil:'<path d="M16 3C10 12 6 16 6 21a10 10 0 0 0 20 0c0-5-4-9-10-18z"/>',tyres:'<circle cx="16" cy="16" r="13"/><circle cx="16" cy="16" r="7"/><path d="M16 9v14 M9 16h14"/>'};
 return svgIcon(label,"0 0 32 32",'<g fill="white" stroke="#182528" stroke-width="2" stroke-linejoin="round">'+d[kind]+'</g>');
}
const approxRemaining=a=>Math.max(0,Math.round((a.limit-a.distance)/100)*100);
function alertMarkup(){
  const alerts=alertStatus(),maintenance=maintenanceAlerts();
  return '<section class="alerts" aria-label="Alertas de kilometraje">'+
    (repairCandidates().length?'<div class="km-alert">Hay kilómetros totales que podrían necesitar revisión. <button id="reviewOdometer" type="button" class="secondary">Revisar kilometraje</button></div>':"")+
    (!alerts.length&&!maintenance.length?'<div class="alert-ok">No hay vehículos con AdBlue.</div>':"")+
    alerts.map(a=>{
      const product=a.kind==="adblue"?"AdBlue":"anticristalizante",icon=productIcon(a.kind),name=esc(a.name);
      if(a.distance==null)return '<div class="alert-unknown alert-line">'+icon+'<div><strong>'+name+' — '+product+'</strong><div>No hay una referencia de kilometraje válida.</div></div></div>';
      if(a.overdue)return '<div class="km-alert alert-line">'+icon+'<div><strong>⚠ '+name+' — '+product+'</strong><div>'+fmt(a.distance)+' km desde el último registro con kilometraje · umbral '+fmt(a.limit)+' km</div><small>Último registro: '+fmt(a.lastKm)+' km ('+esc(dateFmt(a.lastDate))+') · km actual registrado: '+fmt(a.odometer)+'</small></div></div>';
      return '<div class="alert-ok alert-line">'+icon+'<span class="alert-thumb" role="img" aria-label="Dentro del umbral">👍</span><div><strong>'+name+'</strong><div>'+fmt(a.distance)+' km desde que se añadió '+product+' por última vez. Quedan '+fmt(approxRemaining(a),0)+' km aproximadamente.</div></div></div>';
    }).join("")+
    maintenance.map(a=>'<div class="km-alert alert-line">'+maintenanceIcon(a.kind,a.label)+'<div><strong>⚠ '+esc(a.name)+' — '+esc(a.label)+'</strong><div>'+fmt(a.distance)+' km desde el último registro válido · umbral '+fmt(a.limit)+' km</div></div></div>').join("")+
    (alerts.length||maintenance.length?'<p class="muted alert-note">Estimación según el umbral personal y el kilometraje registrado; no indica el nivel real ni recomienda añadir productos.</p><button id="openThresholds" class="secondary" type="button">Umbrales de alertas</button>':"")+'</section>';
}
function bindAlertActions(){if($("openThresholds"))$("openThresholds").onclick=()=>navigate("thresholds");if($("reviewOdometer"))$("reviewOdometer").onclick=()=>navigate("repair")}
function renderThresholds(){
 const vehicles=data.vehicles;
 $("content").innerHTML='<div class="panel"><h2>Umbrales de alertas</h2><p class="muted">Intervalos personales por vehículo. Deja vacío un intervalo de mantenimiento para desactivarlo.</p>'+
 (!vehicles.length?'<p>Crea primero un vehículo.</p><button id="thresholdVehicles">Ir a vehículos</button>':
 '<form id="thresholdForm">'+vehicles.map((v,i)=>'<div class="threshold-item"><h3>'+esc(v.name)+'</h3><div class="fields">'+(v.adblue?input("threshold-ad-"+i,"AdBlue (km)",thresholdFor(v,"adblue"),'type="number" min="1" step="1" required')+input("threshold-anti-"+i,"Anticristalizante (km)",thresholdFor(v,"antiCrystal"),'type="number" min="1" step="1" required'):"")+MAINT.map(([kind,label,field])=>input("threshold-"+kind+"-"+i,label+" (km)",v[field]??"", 'type="number" min="1" step="1" placeholder="Desactivado"')).join("")+'</div></div>').join("")+'<div class="actions"><button type="submit">Guardar umbrales</button><button type="button" class="secondary" id="resetThresholds">Restablecer valores iniciales</button></div></form>')+
 '<p class="muted">Son recordatorios personales, no intervalos del fabricante. Sigue sus instrucciones, también sobre el uso de aditivos.</p></div>';
 if(!vehicles.length){$("thresholdVehicles").onclick=()=>navigate("vehicles");return}
 $("resetThresholds").onclick=()=>{vehicles.forEach((v,i)=>{if(v.adblue){$("threshold-ad-"+i).value=2000;$("threshold-anti-"+i).value=1000}MAINT.forEach(([kind])=>{$("threshold-"+kind+"-"+i).value=""})});dirty=true;notice("Valores iniciales preparados. Pulsa Guardar umbrales.")};
 $("thresholdForm").onsubmit=guard(async()=>{
  const next=structuredClone(data);
  vehicles.forEach((v,i)=>{
   const target=next.vehicles.find(x=>x.id===v.id);
   if(v.adblue){const ad=Number($("threshold-ad-"+i).value),anti=Number($("threshold-anti-"+i).value);if(!validThreshold(ad)||!validThreshold(anti))throw Error("Introduce umbrales positivos.");if(ad!==thresholdFor(v,"adblue")||Object.hasOwn(v,"alertAdblueKm"))target.alertAdblueKm=ad;if(anti!==thresholdFor(v,"antiCrystal")||Object.hasOwn(v,"alertAntiCrystalKm"))target.alertAntiCrystalKm=anti}
   for(const [kind,label,field] of MAINT){const raw=$("threshold-"+kind+"-"+i).value.trim();if(!raw){delete target[field];continue}const n=Number(raw);if(!validThreshold(n))throw Error("Umbral no válido: "+label);target[field]=n}
  });
  await commit(next,"Umbrales guardados.");
 });
}
function previous(o,source=data.operations){
  if(!hasDistance(o.op))return undefined;
  return source.filter(r=>r.id!==o.id&&r.vehicleId===o.vehicleId&&r.op===o.op&&order(r,o)<0&&(o.op!=="Repostaje"||r.odometer!=null)).sort(order).at(-1);
}
function derived(o,source=data.operations){
  const prev=previous(o,source);
  const automatic=hasDistance(o.op)&&prev&&validOdometer(prev.odometer)&&validOdometer(o.odometer)&&o.odometer>=prev.odometer?o.odometer-prev.odometer:null;
  const distance=isFluid(o.op)&&o.manualDistance!=null?o.manualDistance:automatic;
  return {distance,unit:isFluid(o.op)&&o.liters>0&&o.price!=null?o.price/o.liters:null,real:isFluid(o.op)&&o.liters!=null&&distance>0?o.liters/distance*100:null,cost:isFluid(o.op)&&o.price!=null&&distance>0?o.price/distance:null};
}
const validOdometer=n=>Number.isSafeInteger(n)&&n>=0;
function parseOdometer(raw){
 const value=String(raw).trim();if(!value)return null;
 // Spanish thousands separators (dot or space); no decimal fractions.
 if(!/^\d+$/.test(value)&&!/^\d{1,3}(?:\.\d{3})+$/.test(value)&&!/^\d{1,3}(?:[ \u00a0\u202f]\d{3})+$/.test(value))throw Error("Km totales: introduce un número entero, por ejemplo 159589 o 159.589. No se admiten decimales.");
 const n=Number(value.replace(/[. \u00a0\u202f]/g,""));
 if(!validOdometer(n))throw Error("Km totales fuera de rango.");
 return n;
}
function number(id){if(id==="odometer")return parseOdometer($(id).value);const raw=$(id).value.trim().replace(",",".");if(!raw)return null;const n=Number(raw);if(!/^\d+(\.\d+)?$/.test(raw)||!Number.isFinite(n)||n<0)throw new Error("Introduce un número válido en "+$(id).labels?.[0]?.textContent);return n}
function notice(msg="",error=false){$("status").textContent=msg;$("status").classList.toggle("error",error)}
function guard(fn){return async e=>{e?.preventDefault();if(busy)return;busy=true;try{await fn(e)}catch(err){notice(err.message||"No se pudo completar la operación.",true)}finally{busy=false}}}
async function commit(next,msg){await saveData(next);data=next;render();notice(msg)}
function navigate(to){if(busy)return;if(dirty&&!confirm("¿Descartar cambios sin guardar?"))return;page=to;editId=null;vehicleEdit=null;placeEdit=null;notice();render();$("menu").hidden=true;$("menuToggle").setAttribute("aria-expanded","false")}
function render(){
  if(historyResize){historyResize.disconnect();historyResize=null}
  dirty=false;
  document.querySelectorAll(".tabs button").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
  if(page==="new")return renderOperation();
  if(page==="history")return renderHistory();
  if(page==="vehicles")return renderVehicles();
  if(page==="places")return renderPlaces();
  if(page==="settings")return renderSettings();
  if(page==="thresholds")return renderThresholds();
  if(page==="login")return renderLogin();
  if(page==="feedback")return renderFeedback();
  if(page==="help")return renderHelp();
  if(page==="repair")return renderOdometerRepair();
}
function renderOperation(){
  const old=data.operations.find(o=>o.id===editId),draftId=old?.id||uid(),draftCreated=old?.created??Date.now();
  const op=old?.op||OPS[0],vid=old?.vehicleId||(vehicle(selection)?selection:"")||data.vehicles[0]?.id||"";
  $("content").innerHTML=alertMarkup()+'<div class="panel operation-panel"><div class="operation-heading"><h2>'+(old?"Editar registro":"Nuevo registro")+'</h2><span id="opPreview">'+operationIcon(op)+vehicleIcon(vehicle(vid))+'</span></div>'+
    (!data.vehicles.length?'<p class="muted">Antes de registrar una operación, crea tu primer vehículo.</p><button id="firstVehicle">Crear vehículo</button>':
    '<form id="opForm"><div class="fields">'+select("op","Operación",OPS,op)+select("vehicle","Vehículo",data.vehicles.map(v=>[v.id,v.name]),vid)+
    '<div class="full"><label for="date">Fecha</label><div class="inline"><input id="date" type="date" required value="'+esc(old?.date||today())+'" readonly><button type="button" class="secondary" id="editDate">Editar</button></div></div></div><div id="opFields"></div><div class="actions"><button class="primary" id="saveOp">Guardar registro</button>'+(old?'<button type="button" id="cancelOp" class="secondary">Cancelar</button>':'')+'</div></form>')+'</div>';
  bindAlertActions();
  if(!data.vehicles.length){$("firstVehicle").onclick=()=>navigate("vehicles");return}
  $("opForm").dataset.id=draftId;$("opForm").dataset.created=String(draftCreated);
  $("editDate").onclick=()=>{$("date").readOnly=!$("date").readOnly;if(!$("date").readOnly){$("date").focus();try{$("date").showPicker?.()}catch{}}};
  $("op").onchange=()=>{
    const km=$("odometer")?.value||"";
    showOpFields(old?.op===$("op").value?old:null,km);
  };
  $("vehicle").onchange=()=>{selection=$("vehicle").value;updateOp()};
  $("date").onchange=updateOp;
  if(old){$("cancelOp").onclick=()=>navigate("history")}
  showOpFields(old);
  $("opForm").onsubmit=guard(async()=>{
    const op=$("op").value,v=vehicle($("vehicle").value);
    if(!OPS.includes(op)||!v)throw Error("Selecciona una operación y vehículo válidos.");
    if(!$("date").value)throw Error("Introduce una fecha.");
    const fluid=isFluid(op),sameKind=old?.op===op,comments=hasComments(op)?$("comments").value:"";
    if(comments.length>250)throw Error("Los comentarios no pueden superar 250 caracteres.");
    const o={...old,id:draftId,created:draftCreated,date:$("date").value,vehicleId:v.id,op,
      concept:op==="Repostaje"?(sameKind&&old.vehicleId===v.id?old.concept:v.fuel):op==="AdBlue"?"AdBlue":"",
      establishmentId:$("establishment").value,
      consumption:op==="Repostaje"?number("consumption"):null,
      odometer:number("odometer"),liters:fluid?number("liters"):null,price:fluid?number("price"):null,
      manualDistance:fluid&&!$("distance").readOnly?number("distance"):null};
    // Conservar exactamente los campos de los repostajes antiguos salvo los valores editados.
    if(hasComments(op)||Object.hasOwn(old||{},"comments"))o.comments=comments;
    if(op==="AdBlue"){
      const checkbox=$("antiCrystal");
      if(!sameKind||Object.hasOwn(old||{},"antiCrystal")||checkbox.dataset.touched==="true"||checkbox.checked)o.antiCrystal=!!checkbox.checked;
    }else if(!sameKind){delete o.antiCrystal}
    if(op==="Revisión"){
      const details={};for(const [kind,label] of TASKS){const checked=$("task-"+kind).checked,note=$("note-"+kind).value.trim();if(note.length>50)throw Error(label+": máximo 50 caracteres.");details[kind]={checked,note}}
      o.maintenance=details;
    }else if(!sameKind)delete o.maintenance;
    if(o.establishmentId){
      const p=place(o.establishmentId);
      const historical=sameKind&&old.establishmentId===o.establishmentId;
      if(!p||(!p.ops.includes(op)&&!historical))throw Error("El establecimiento no está asociado a esta operación.");
    }
    const prev=previous(o);
    if(prev&&validOdometer(prev.odometer)&&validOdometer(o.odometer)&&o.odometer<prev.odometer&&o.manualDistance==null)
      throw Error("El kilometraje es inferior al anterior de esta misma operación."+(fluid?" Corrígelo o introduce los km depósito manualmente.":" Comprueba el kilometraje introducido."));
    if(old&&!sameKind&&!confirm("¿Cambiar el tipo de operación? Los campos que no correspondan al nuevo tipo se vaciarán."))return;
    selection=v.id; const next=structuredClone(data);next.operations=next.operations.filter(r=>r.id!==o.id);next.operations.push(o);
    validBackup(next);
    await saveData(next);data=next;page=old?"history":"new";editId=null;render();notice(old?"Registro actualizado.":"Registro guardado.");
  });
}
function distanceField(op,old){
  const manual=isFluid(op)&&old?.manualDistance!=null;
  const label=op==="Revisión"?"Km desde última revisión":"Km depósito";
  return '<div><label for="distance">'+label+'</label><div class="inline"><input id="distance" inputmode="decimal" '+(manual?"":"readonly")+' value="'+esc(manual?old.manualDistance:"")+'">'+(isFluid(op)?'<button id="editDistance" class="secondary" type="button">'+(manual?"Auto":"Editar")+'</button>':"")+'</div><span id="prevKm" class="muted"></span></div>';
}
function showOpFields(old,carriedKm){
  const op=$("op").value,fluid=isFluid(op),n='inputmode="decimal" autocomplete="off"';
  let fields="";
  if(op==="Repostaje"){
    fields+=input("concept","Concepto",old?.concept||vehicle($("vehicle").value)?.fuel||"","readonly")+input("consumption","L/100 km (manual)",old?.consumption,n);
  }
  fields+=input("odometer","Km totales",carriedKm??old?.odometer,'inputmode="numeric" autocomplete="off" placeholder="Ej. 159589"');
  if(old?.odometer!=null&&!validOdometer(old.odometer))fields+='<p class="full muted">Este registro tiene un kilometraje anterior no válido. Comprueba el valor antes de guardar o usa Copias → Revisar kilometraje.</p>';
  if(hasDistance(op))fields+=distanceField(op,old);
  if(fluid){
    fields+=input("liters","Litros al llenar",old?.liters,n)+input("price","Precio total (€)",old?.price,n);
  }
  const places=data.places.filter(p=>p.ops.includes(op)||p.id===old?.establishmentId).map(p=>[p.id,p.name]);
  fields+='<div class="full">'+select("establishment","Establecimiento",[["","Genérico"],...places],old?.establishmentId||"")+'</div>';
  if(op==="AdBlue")fields+='<div class="full check-list"><label><input id="antiCrystal" type="checkbox" '+(old?.antiCrystal===true?"checked":"")+'> He añadido anticristalizante</label>'+(old&&old.antiCrystal===undefined?'<span class="muted">Registro antiguo: el uso de anticristalizante no se indicó.</span>':"")+'</div>';
  if(op==="Revisión")fields+='<div class="full maintenance-fields"><strong>Trabajos realizados</strong>'+TASKS.map(([kind,label])=>'<div class="maintenance-field"><label><input id="task-'+kind+'" type="checkbox" '+(old?.maintenance?.[kind]?.checked?'checked':'')+'> '+label+'</label><input id="note-'+kind+'" aria-label="Anotación de '+label+'" maxlength="50" value="'+esc(old?.maintenance?.[kind]?.note||"")+'" placeholder="Máx. 50 caracteres"></div>').join("")+'</div>';
  if(hasComments(op)){
    const value=old?.comments??"";
    fields+='<div class="full"><label for="comments">Comentarios</label><textarea id="comments" maxlength="250" rows="4" placeholder="Escribe un comentario…">'+esc(value)+'</textarea><div class="muted char-count"><span id="commentCount">'+value.length+'</span>/250 caracteres</div></div>';
  }
  const metrics=fluid?'<div class="metrics"><div class="metric"><small>Precio / litro</small><strong id="unit">—</strong></div><div class="metric"><small>Consumo real</small><strong id="real">—</strong></div><div class="metric"><small>Coste / km</small><strong id="cost">—</strong></div></div>':"";
  $("opFields").innerHTML='<div class="fields" style="margin-top:16px">'+fields+'</div>'+metrics;
  if($("editDistance"))$("editDistance").onclick=()=>{const el=$("distance");el.readOnly=!el.readOnly;$("editDistance").textContent=el.readOnly?"Editar":"Auto";if(!el.readOnly)el.focus();dirty=true;updateOp()};
  for(const id of ["odometer","distance","liters","price"])if($(id))$(id).oninput=updateOp;
  if($("antiCrystal")){$("antiCrystal").checked=old?.antiCrystal===true;$("antiCrystal").onchange=()=>{$("antiCrystal").dataset.touched="true";dirty=true}}
  if(op==="Revisión")for(const [kind] of TASKS){const cb=$("task-"+kind),field=$("note-"+kind);cb.checked=old?.maintenance?.[kind]?.checked===true;field.disabled=!cb.checked;cb.onchange=()=>{dirty=true;field.disabled=!cb.checked}}
  if($("comments")){$("comments").value=old?.comments??"";$("comments").oninput=()=>{$("commentCount").textContent=$("comments").value.length};}
  updateOp();
}
function updateOp(){
  if(!$("odometer")||!$("opForm"))return;
  const op=$("op").value,old=data.operations.find(o=>o.id===editId);
  if($("opPreview"))$("opPreview").innerHTML=operationIcon(op)+vehicleIcon(vehicle($("vehicle").value));
  if($("concept"))$("concept").value=(old&&old.op===op&&old.vehicleId===$("vehicle").value?old.concept:vehicle($("vehicle").value)?.fuel)||"Sin especificar";
  const safe=id=>{if(!$(id))return null;try{return number(id)}catch{return null}};
  const o={id:$("opForm").dataset.id,created:Number($("opForm").dataset.created),date:$("date").value,vehicleId:$("vehicle").value,op,odometer:safe("odometer"),liters:safe("liters"),price:safe("price"),manualDistance:isFluid(op)&&$("distance")&&!$("distance").readOnly?safe("distance"):null};
  const prev=previous(o),d=derived(o);
  if($("distance")){
    if($("distance").readOnly)$("distance").value=d.distance??"";
    const label=op==="Revisión"?"Revisión anterior":op==="AdBlue"?"AdBlue anterior":"Repostaje anterior";
    $("prevKm").textContent=prev?(validOdometer(prev.odometer)?label+": "+fmt(prev.odometer)+" km":label+" sin km válidos"):"Sin "+(op==="Revisión"?"revisión":op==="AdBlue"?"AdBlue":"repostaje")+" anterior";
  }
  if($("unit"))$("unit").textContent=d.unit==null?"—":fmt(d.unit,3)+" €";
  if($("real"))$("real").textContent=d.real==null?"—":fmt(d.real)+" L/100";
  if($("cost"))$("cost").textContent=d.cost==null?"—":fmt(d.cost,3)+" €";
}
function nitroIcon(){return svgIcon("Bombona de óxido nitroso","0 0 32 32",'<g stroke="#174c35" stroke-width="1.8" stroke-linejoin="round"><path fill="#d0e7dc" d="M12 2h8v5h-8z"/><path fill="#248b50" d="M10 9l2-2h8l2 2c2 2 3 5 3 8v9a4 4 0 0 1-4 4H11a4 4 0 0 1-4-4v-9c0-3 1-6 3-8z"/><path d="M18 3h7v3h-5" fill="#c6d6d6"/><path d="M11 13v11" stroke="#90d5a5" stroke-linecap="round"/></g><text x="16" y="21" font-size="8" text-anchor="middle" fill="white" font-weight="bold">N₂O</text>');}
function renderVehicles(){
  const old=vehicle(vehicleEdit),draftId=old?.id||uid();
  $("content").innerHTML='<div class="panel"><h2>Vehículos</h2><div class="entries">'+(data.vehicles.length?data.vehicles.map(v=>'<div class="entry"><div><strong class="vehicle-display">'+vehicleIcon(v)+esc(v.name)+'</strong><span class="muted">'+esc([v.type,v.fuel,v.plate,v.adblue?"AdBlue":""].filter(Boolean).join(" · "))+'</span></div><div class="actions"><button class="secondary" data-vehicle="'+esc(v.id)+'">Editar</button><button class="danger" data-delete-vehicle="'+esc(v.id)+'">Eliminar</button></div></div>').join(""):'<p class="muted">No hay vehículos registrados.</p>')+
    '</div><h3>'+(old?"Editar vehículo":"Nuevo vehículo")+'</h3><form id="vehicleForm"><div class="fields">'+select("type","Tipo *",TYPES,old?.type||TYPES[0])+input("name","Apodo *",old?.name,'required maxlength="80"')+select("fuel","Combustible",[["","Sin especificar"],...FUELS.slice(1)],old?.fuel||"")+input("plate","Matrícula",old?.plate,'maxlength="30"')+ '<div class="full vehicle-custom"><label for="iconColor">Color del icono</label><div class="color-controls"><input id="iconColor" type="color" value="'+vehicleColor(old)+'"><span id="iconPreview">'+vehicleIcon(old||{type:TYPES[0]})+'</span><button type="button" class="secondary" id="resetIconColor">Blanco</button></div></div>'+select("historyDisplay","Mostrar en historial",[["name","Solo apodo"],["icon","Solo icono"],["both","Icono y apodo"]],displayMode(old))+'<div class="full check-list"><label><input id="adblue" type="checkbox" '+(old?.adblue?"checked":"")+'> '+productIcon("adblue")+' Tiene AdBlue</label><label><input id="nitro" type="checkbox"> '+nitroIcon()+' Tiene Óxido Nitroso (Nitro)</label><p id="nitroWarning" role="alert" class="nitro-warning" hidden>¡No te flipes, que no eres de LA FAMILIA!</p></div></div><div class="actions"><button id="saveVehicle">Guardar vehículo</button>'+(old?'<button type="button" id="cancelVehicle" class="secondary">Cancelar</button>':'')+'</div></form></div>';
  document.querySelectorAll("[data-vehicle]").forEach(b=>b.onclick=()=>{vehicleEdit=b.dataset.vehicle;render()});
  document.querySelectorAll("[data-delete-vehicle]").forEach(b=>b.onclick=guard(async()=>{let id=b.dataset.deleteVehicle;if(data.operations.some(o=>o.vehicleId===id))throw new Error("Este vehículo tiene operaciones y no se puede eliminar.");if(!confirm("¿Eliminar este vehículo?"))return;const next=structuredClone(data);next.vehicles=next.vehicles.filter(v=>v.id!==id);if(selection===id)selection="";vehicleEdit=null;await commit(next,"Vehículo eliminado.")}));
  if(old)$("cancelVehicle").onclick=()=>{vehicleEdit=null;render()};
  const preview=()=>{$("iconPreview").innerHTML=vehicleIcon({type:$("type").value,iconColor:$("iconColor").value});$("iconColor").disabled=$("type").value==="Otro";$("resetIconColor").disabled=$("type").value==="Otro"};
  $("type").onchange=preview;$("iconColor").oninput=preview;$("resetIconColor").onclick=()=>{$("iconColor").value="#ffffff";dirty=true;preview()};preview();

  const nitroChange=()=>{const checked=$("nitro").checked===true;$("nitroWarning").hidden=!checked;$("saveVehicle").disabled=checked;};
  $("nitro").onchange=nitroChange;nitroChange();
  $("vehicleForm").onsubmit=guard(async()=>{if($("nitro").checked){nitroChange();throw Error("¡No te flipes, que no eres de LA FAMILIA!");}const name=$("name").value.trim();if(!name)throw new Error("El apodo es obligatorio.");if(data.vehicles.some(v=>v.id!==old?.id&&norm(v.name)===norm(name)))throw new Error("Ya existe un vehículo con ese apodo.");
    const v={...old,id:draftId,type:$("type").value,name,fuel:$("fuel").value,plate:$("plate").value.trim(),adblue:$("adblue").checked};const color=$("iconColor").value;if(!validColor(color))throw Error("Color no válido.");if(color!=="#ffffff"||Object.hasOwn(old||{},"iconColor"))v.iconColor=color;const h=$("historyDisplay").value;if(!validMode(h))throw Error("Visualización no válida.");if(h!=="both"||Object.hasOwn(old||{},"historyDisplay"))v.historyDisplay=h;const next=structuredClone(data);next.vehicles=next.vehicles.filter(r=>r.id!==v.id);next.vehicles.push(v);selection=v.id;vehicleEdit=null;await commit(next,"Vehículo guardado.")});
}
function renderPlaces(){
  const old=place(placeEdit),draftId=old?.id||uid();
  $("content").innerHTML='<div class="panel"><h2>Establecimientos</h2><div class="entries"><div class="entry"><div><strong>Genérico</strong><span class="muted">Disponible para todas las operaciones</span></div></div>'+
    data.places.map(p=>'<div class="entry"><div><strong>'+esc(p.name)+'</strong><span class="muted">'+esc(p.ops.join(" · "))+'</span></div><div class="actions"><button class="secondary" data-place="'+esc(p.id)+'">Editar</button><button class="danger" data-delete-place="'+esc(p.id)+'">Eliminar</button></div></div>').join("")+
    '</div><h3>'+(old?"Editar establecimiento":"Nuevo establecimiento")+'</h3><form id="placeForm">'+input("placeName","Apodo *",old?.name,'required maxlength="100"')+'<div class="check-list" style="margin-top:12px"><span class="field-label">Tipos de operación *</span>'+OPS.map(op=>'<label><input type="checkbox" name="ops" value="'+esc(op)+'" '+((old?.ops||["Repostaje"]).includes(op)?"checked":"")+'> '+esc(op)+'</label>').join("")+'</div><div class="actions"><button>Guardar establecimiento</button>'+(old?'<button id="cancelPlace" class="secondary" type="button">Cancelar</button>':'')+'</div></form></div>';
  document.querySelectorAll("[data-place]").forEach(b=>b.onclick=()=>{placeEdit=b.dataset.place;render()});
  document.querySelectorAll("[data-delete-place]").forEach(b=>b.onclick=guard(async()=>{let id=b.dataset.deletePlace;if(data.operations.some(o=>o.establishmentId===id))throw new Error("Este establecimiento tiene operaciones y no se puede eliminar.");if(!confirm("¿Eliminar este establecimiento?"))return;let next=structuredClone(data);next.places=next.places.filter(p=>p.id!==id);placeEdit=null;await commit(next,"Establecimiento eliminado.")}));
  if(old)$("cancelPlace").onclick=()=>{placeEdit=null;render()};
  $("placeForm").onsubmit=guard(async()=>{const name=$("placeName").value.trim(),ops=[...document.querySelectorAll('[name="ops"]:checked')].map(e=>e.value);if(!name||!ops.length)throw new Error("Introduce un apodo y al menos un tipo de operación.");if(norm(name)==="genérico"||data.places.some(p=>p.id!==old?.id&&norm(p.name)===norm(name)))throw new Error("El apodo ya existe.");const p={...old,id:draftId,name,ops};const next=structuredClone(data);next.places=next.places.filter(x=>x.id!==p.id);next.places.push(p);placeEdit=null;await commit(next,"Establecimiento guardado.")});
}
const columns=[["date","Fecha"],["vehicle","Vehículo"],["op","Operación"],["concept","Concepto"],["consumption","L/100 manual"],["odometer","Km totales"],["distance","Km depósito / revisión"],["liters","Litros"],["price","Total (€)"],["establishment","Establecimiento"],["unit","€/L"],["real","L/100 real"],["cost","€/km"],["antiCrystalLabel","Anticristalizante"],["comments","Comentarios"]];
const historyColumns=columns.filter(([key])=>key!=="antiCrystalLabel");
function row(o){return {...o,...derived(o),vehicle:vehicle(o.vehicleId)?.name||"",establishment:placeName(o.establishmentId),antiCrystalLabel:o.op==="AdBlue"&&typeof o.antiCrystal==="boolean"?(o.antiCrystal?"Sí":"No"):null,comments:o.comments||""}}
function filtered(){
 return data.operations.map(row).filter(o=>(!filters.vehicle||o.vehicleId===filters.vehicle)&&(!filters.op||o.op===filters.op)&&(!filters.place||(filters.place==="generic"?!o.establishmentId:o.establishmentId===filters.place))&&(!filters.from||o.date>=filters.from)&&(!filters.to||o.date<=filters.to)&&(!filters.q||[o.vehicle,o.op,o.concept,o.establishment,o.comments,o.antiCrystal===true?"Anticristalizante":""].join(" ").toLowerCase().includes(filters.q.toLowerCase()))).sort((a,b)=>{const x=a[sort.key],y=b[sort.key];if(x==null)return y==null?0:1;if(y==null)return -1;return sort.dir*(typeof x==="number"?x-y:String(x).localeCompare(String(y),"es",{numeric:true}))});
}
function renderHistory(){
 $("content").innerHTML=alertMarkup()+'<div class="panel"><h2>Historial</h2><p class="history-orientation muted">Para leer mejor los datos, te recomendamos girar el móvil y utilizar la pantalla en horizontal.</p><div class="filters">'+select("fVehicle","Vehículo",[["","Todos"],...data.vehicles.map(v=>[v.id,v.name])],filters.vehicle)+select("fOp","Operación",[["","Todas"],...OPS],filters.op)+select("fPlace","Establecimiento",[["","Todos"],["generic","Genérico"],...data.places.map(p=>[p.id,p.name])],filters.place)+input("fFrom","Desde",filters.from,'type="date"')+input("fTo","Hasta",filters.to,'type="date"')+input("fQ","Buscar",filters.q,'type="search"')+'</div><div class="actions"><button id="clearFilters" class="secondary">Limpiar filtros</button><button id="csv">Exportar CSV</button></div><div id="records"></div></div>';
 bindAlertActions();
 const ids={fVehicle:"vehicle",fOp:"op",fPlace:"place",fFrom:"from",fTo:"to",fQ:"q"};
 Object.keys(ids).forEach(id=>$(id).oninput=()=>{filters[ids[id]]=$(id).value;renderRows()});
 $("clearFilters").onclick=()=>{filters={vehicle:"",op:"",place:"",from:"",to:"",q:""};render()};
 $("csv").onclick=()=>exportCSV(filtered());
 renderRows();
}
// Anchuras explícitas para evitar que un nombre largo desplace las columnas fijas.
const historyWidths=[null,null,null,null,115,118,124,165,90,110,155,78,100,90,260];
function manualDistanceIcon(o){
  return isFluid(o.op)&&o.manualDistance!=null?'<span class="manual-icon" title="Km introducidos manualmente" aria-label="Km introducidos manualmente" role="img">✋</span>':"";
}
function actionIcon(kind){return svgIcon(kind==="edit"?"Editar":"Eliminar","0 0 24 24",'<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(kind==="edit"?'<path d="m15 4 5 5-11 11-6 1 1-6z M13 6l5 5"/>':'<path d="M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 10v7 M14 10v7"/>')+'</g>');}
function historyCell(o,key){
  if(key==="vehicle"){const v=vehicle(o.vehicleId),m=displayMode(v);return '<span class="vehicle-display" title="'+esc(o.vehicle||"")+'">'+(m!=="name"?vehicleIcon(v):"")+(m!=="icon"?'<span>'+esc(o.vehicle||"—")+'</span>':"")+'</span>'}
  if(key==="odometer"&&o.odometer!=null&&!validOdometer(o.odometer))return '<span class="invalid-odometer" title="Kilometraje pendiente de revisión">⚠ '+esc(String(o.odometer))+'</span>';
  if(key==="comments"&&o.op==="Revisión")return '<button type="button" class="summary-link" data-edit="'+esc(o.id)+'">Ver resumen</button>';
  if(key==="op")return '<span class="op-icons">'+operationIcon(o.op)+(o.op==="AdBlue"&&o.antiCrystal===true?productIcon("antiCrystal"):"")+'</span>';
  const value=key==="date"?dateFmt(o[key]):typeof o[key]==="number"?fmt(o[key],["unit","cost"].includes(key)?3:2):o[key]??"—";
  return esc(value)+(key==="distance"?manualDistanceIcon(o):"");
}
let historyResize=null;
function connectHistoryScroll(previousLeft=0){
 const wrap=$("historyScroll"),bar=$("historyTopScroll");
 if(!wrap||!bar)return;
 function measure(){
  const max=Math.max(0,wrap.scrollWidth-wrap.clientWidth);
  bar.max=String(max);bar.disabled=max===0;
  bar.value=String(Math.min(max,wrap.scrollLeft||0));
  if(bar.style)bar.style.setProperty("--thumb",Math.max(28,wrap.clientWidth*wrap.clientWidth/Math.max(1,wrap.scrollWidth))+"px");
 }
 wrap.scrollLeft=previousLeft;measure();
 bar.oninput=()=>{wrap.scrollLeft=Number(bar.value)};
 wrap.onscroll=()=>{bar.value=String(wrap.scrollLeft)};
 if(typeof ResizeObserver!=="undefined"){historyResize=new ResizeObserver(measure);historyResize.observe(wrap)}
}
function renderRows(){
 const previousLeft=$("historyScroll")?.scrollLeft||0;
 if(historyResize){historyResize.disconnect();historyResize=null}
 const rows=filtered();
 const iconOnly=rows.length&&rows.every(o=>displayMode(vehicle(o.vehicleId))==="icon");
 const cols='<colgroup>'+historyWidths.map((w,i)=>w==null?'<col class="fixed-col-'+i+'">':'<col style="width:'+w+'px">').join("")+'</colgroup>';
 $("records").innerHTML='<p class="muted">'+rows.length+' operación(es) · Total: '+fmt(rows.reduce((s,o)=>s+(o.price||0),0))+' € · ✋ Km manuales</p><div class="history-top"><input type="range" id="historyTopScroll" min="0" max="0" value="0" step="1" aria-label="Desplazamiento horizontal del historial"></div><div class="table-wrap history-scroll" id="historyScroll" tabindex="0" aria-label="Tabla de historial desplazable"><table class="history-table'+(iconOnly?' icon-only':'')+'">'+cols+'<thead><tr><th scope="col" aria-label="Acciones">Acc.</th>'+historyColumns.map(([key,label])=>'<th scope="col"><button data-sort="'+key+'">'+label+(sort.key===key?(sort.dir===1?" ↑":" ↓"):"")+'</button></th>').join("")+'</tr></thead><tbody>'+
 (rows.length?rows.map(o=>'<tr><td class="row-actions"><button class="edit-row" title="Editar" aria-label="Editar operación" data-edit="'+esc(o.id)+'">'+actionIcon("edit")+'</button><button class="delete-row" title="Eliminar" aria-label="Eliminar operación" data-del="'+esc(o.id)+'">'+actionIcon("delete")+'</button></td>'+historyColumns.map(([key])=>'<td'+(key==="comments"?' class="comments-cell"':'')+'>'+historyCell(o,key)+'</td>').join("")+'</tr>').join(""):'<tr><td class="empty-history" colspan="'+(historyColumns.length+1)+'">No hay operaciones.</td></tr>')+'</tbody></table></div>';
 connectHistoryScroll(previousLeft);
 document.querySelectorAll("[data-sort]").forEach(b=>b.onclick=()=>{sort={key:b.dataset.sort,dir:sort.key===b.dataset.sort?-sort.dir:1};renderRows()});
 document.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>{editId=b.dataset.edit;page="new";render()});
 document.querySelectorAll("[data-del]").forEach(b=>b.onclick=guard(async()=>{if(!confirm("¿Eliminar esta operación? Los cálculos posteriores se actualizarán."))return;const next=structuredClone(data);next.operations=next.operations.filter(o=>o.id!==b.dataset.del);await commit(next,"Operación eliminada.")}));
}
function download(name,contents,type){const url=URL.createObjectURL(new Blob([contents],{type})),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function exportCSV(rows){const cell=v=>{let s=v==null?"":typeof v==="number"?String(v).replace(".",","):String(v);if(typeof v==="string"&&/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};download("vehiculos-"+today()+".csv","\ufeff"+[columns.map(([,label])=>cell(label)).join(";"),...rows.map(o=>columns.map(([key])=>cell(key==="date"?dateFmt(o[key]):o[key])).join(";"))].join("\r\n"),"text/csv;charset=utf-8")}
function validBackup(d){
 const fail=()=>{throw new Error("La copia no tiene un formato válido de Registro de vehículos.")};
 if(!d||d.schema!==1||!["vehicles","places","operations"].every(k=>Array.isArray(d[k])))fail();
 const str=v=>typeof v==="string", id=v=>str(v)&&v.length>0, num=v=>v===null||(typeof v==="number"&&Number.isFinite(v)&&v>=0);
 for(const k of ["vehicles","places","operations"]){if(!d[k].every(x=>x&&id(x.id))||new Set(d[k].map(x=>x.id)).size!==d[k].length)fail()}
 if(!d.vehicles.every(v=>str(v.name)&&v.name.trim()&&TYPES.includes(v.type)&&FUELS.includes(v.fuel)&&str(v.plate)&&typeof v.adblue==="boolean"&&(v.historyDisplay===undefined||validMode(v.historyDisplay))&&MAINT.every(([, ,field])=>v[field]===undefined||validThreshold(v[field]))&&(v.iconColor===undefined||validColor(v.iconColor))&&(v.alertAdblueKm===undefined||validThreshold(v.alertAdblueKm))&&(v.alertAntiCrystalKm===undefined||validThreshold(v.alertAntiCrystalKm)))||new Set(d.vehicles.map(v=>norm(v.name))).size!==d.vehicles.length)fail();
 if(!d.places.every(p=>str(p.name)&&p.name.trim()&&norm(p.name)!=="genérico"&&Array.isArray(p.ops)&&p.ops.length&&p.ops.every(x=>OPS.includes(x)))||new Set(d.places.map(p=>norm(p.name))).size!==d.places.length)fail();
 if(!d.operations.every(o=>OPS.includes(o.op)&&d.vehicles.some(v=>v.id===o.vehicleId)&&(o.establishmentId===""||d.places.some(p=>p.id===o.establishmentId))&&str(o.date)&&/^\d{4}-\d{2}-\d{2}$/.test(o.date)&&Number.isFinite(Date.parse(o.date))&&typeof o.created==="number"&&Number.isFinite(o.created)&&str(o.concept)&&["consumption","odometer","liters","price","manualDistance"].every(k=>num(o[k]))&&(o.comments===undefined||(str(o.comments)&&o.comments.length<=250))&&(o.antiCrystal===undefined||typeof o.antiCrystal==="boolean")&&(o.maintenance===undefined||(o.op==="Revisión"&&validMaintenance(o.maintenance)))))fail();
 return d;
}
function renderSettings(){
 const cloud=mode==="cloud";
 $("content").innerHTML='<div class="panel"><h2>Copias y ajustes</h2><h3>Reparación de kilometraje</h3><p class="muted">Detecta kilómetros totales afectados por el antiguo separador de miles, con vista previa y copia de seguridad.</p><button id="repairOdometer" type="button" class="secondary">Revisar kilometraje</button><hr style="border:0;border-top:1px solid #d4e0e0;margin:22px 0"><h3>Copia de seguridad</h3><p class="muted">Descarga todos los registros del modo activo ('+(cloud?"nube":"local")+') en JSON. Guarda la copia fuera del navegador.</p><button id="backup">Exportar copia completa</button><hr style="border:0;border-top:1px solid #d4e0e0;margin:22px 0"><h3>'+(cloud?"Importar copia sin borrar":"Restaurar copia local")+'</h3><p class="muted">'+(cloud?"Se añaden únicamente registros nuevos. Los registros existentes no se sobrescriben; los conflictos se muestran antes de importar.":"La restauración local sustituye los datos locales; exporta una copia antes. No afecta a Firebase.")+'</p><input type="file" id="restoreFile" accept=".json,application/json"><div class="actions"><button id="restore" class="'+(cloud?"primary":"danger")+'">'+(cloud?"Combinar copia con Firebase":"Restaurar copia local")+'</button></div>'+
 (cloud?'<hr style="border:0;border-top:1px solid #d4e0e0;margin:22px 0"><h3>Datos locales de este dispositivo</h3><p class="muted">Importa los datos de la versión 0.1.0. Conservamos la base local original incluso después de importar. Los IDs ya existentes no se duplican.</p><div class="actions"><button id="importLocal">Importar datos locales</button><button id="backupLocal" class="secondary">Exportar copia local original</button></div>':'')+
 '<hr style="border:0;border-top:1px solid #d4e0e0;margin:22px 0"><p class="muted">'+(cloud?"La edición en Firebase necesita conexión. Los datos se sincronizan al confirmar cada cambio. No subas copias al repositorio público.":"El modo local no sincroniza. Conecta con Google para usar la nube.")+'</p><p>'+data.vehicles.length+' vehículo(s) · '+data.places.length+' establecimiento(s) · '+data.operations.length+' operación(es)</p></div>';
 $("repairOdometer").onclick=()=>navigate("repair");
 $("backup").onclick=()=>download("vehiculos-copia-"+today()+".json",JSON.stringify(data,null,2),"application/json");
 $("restore").onclick=guard(async()=>{const file=$("restoreFile").files[0];if(!file)throw Error("Selecciona una copia JSON.");let next;try{next=validBackup(JSON.parse(await file.text()))}catch(err){throw Error("No se pudo leer la copia: "+err.message)}
 if(cloud){await mergeIntoCloud(next);return}
 if(!confirm("¿Sustituir todos los datos locales por esta copia? Firebase no se modificará."))return;
 download("fuel-tracker-antes-de-restaurar-"+today()+".json",JSON.stringify(data,null,2),"application/json");
 selection="";await commit(next,"Copia local restaurada.")});
 if(cloud){
  $("importLocal").onclick=guard(async()=>{const legacy=await DB.load();await mergeIntoCloud(legacy)});
  $("backupLocal").onclick=guard(async()=>download("fuel-tracker-local-original-"+today()+".json",JSON.stringify(await DB.load(),null,2),"application/json"));
 }
}
async function start(){
 try{data=await DB.load();document.querySelectorAll("[data-page]").forEach(b=>b.onclick=()=>navigate(b.dataset.page));$("menuToggle").onclick=()=>{const m=$("menu");m.hidden=!m.hidden;$("menuToggle").setAttribute("aria-expanded",String(!m.hidden))};render();$("content").addEventListener("input",e=>{if(e.target.closest("form"))dirty=true});$("content").addEventListener("change",e=>{if(e.target.closest("form"))dirty=true});startSync().catch(e=>notice(e.message,true));if("serviceWorker"in navigator&&location.protocol!=="file:")navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).catch(()=>notice("No se ha podido habilitar el funcionamiento sin conexión.",true))}
 catch(err){$("content").textContent="No se pudo abrir la base de datos. Utiliza un navegador compatible y habilita el almacenamiento local.";notice(err.message,true)}
}

function renderFeedback(){
 const configured=typeof FEEDBACK_FORM_ID==="string"&&/^[a-zA-Z0-9]+$/.test(FEEDBACK_FORM_ID);
 $("content").innerHTML='<div class="panel"><h2>Enviar feedback</h2><p>Esta app se ha desarrollado sin ánimo de lucro, con más ilusión que presupuesto. Todas las opiniones serán bienvenidas… y, por esas mismas tarifas, algunas podrán ser ignoradas con muchísimo cariño. ¡Ni la familia de Toretto tiene un departamento de atención al cliente!</p><p class="muted">Tu mensaje se enviará al responsable mediante Formspree. Si quieres respuesta, deja tu correo (es opcional). No incluyas matrículas, contraseñas, datos personales ni copias de seguridad.</p>'+(!configured?'<p class="muted">El formulario todavía no está habilitado para recibir correos.</p>':'')+'<form id="feedbackForm"><label for="feedbackTopic">Tipo de comentario</label><select id="feedbackTopic" name="topic"><option>Propuesta de mejora</option><option>Error</option><option>Otro</option></select><label for="feedbackMessage">Mensaje</label><textarea id="feedbackMessage" maxlength="2000" required placeholder="Describe tu propuesta o problema…"></textarea><label for="feedbackReply">Correo de respuesta (opcional)</label><input id="feedbackReply" type="email" maxlength="254"><input name="_gotcha" id="feedbackTrap" hidden tabindex="-1" autocomplete="off"><div class="actions"><button type="submit" '+(configured?'':'disabled')+'>Enviar feedback</button></div></form></div>';
 $("feedbackForm").onsubmit=guard(async()=>{
  if(!configured)throw Error("Formulario no configurado.");
  const message=$("feedbackMessage").value.trim();if(!message||message.length>2000)throw Error("Escribe un mensaje de hasta 2000 caracteres.");
  const body={topic:$("feedbackTopic").value,message,version:"0.6.2",_gotcha:$("feedbackTrap").value};
  const reply=$("feedbackReply").value.trim();if(reply)body.email=reply;
  const response=await fetch("https://formspree.io/f/"+FEEDBACK_FORM_ID,{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify(body)});
  if(!response.ok)throw Error("No se pudo enviar el mensaje. Conserva el texto y vuelve a intentarlo.");
  $("feedbackMessage").value="";$("feedbackReply").value="";dirty=false;notice("Mensaje recibido por el servicio de feedback. ¡Gracias!");
 });
}
let helpTab="basic";
function renderHelp(){
 $("content").innerHTML='<div class="panel help-panel"><h2>Ayuda y FAQ</h2><div class="tabs help-tabs"><button id="helpBasic" type="button" class="'+(helpTab==="basic"?"active":"")+'">Guía básica para principiantes</button><button id="helpDetail" type="button" class="'+(helpTab==="detail"?"active":"")+'">Información detallada</button></div>'+(helpTab==="basic"?HELP_BASIC:HELP_DETAIL)+'</div>';
 $("helpBasic").onclick=()=>{helpTab="basic";renderHelp()};$("helpDetail").onclick=()=>{helpTab="detail";renderHelp()};
}
function repairCandidates(source=data){
 const result=[];
 for(const v of source.vehicles){
  const records=source.operations.filter(o=>o.vehicleId===v.id&&o.odometer!=null).sort(order);
  for(let i=0;i<records.length;i++){
   const o=records[i],n=o.odometer;
   if(typeof n!=="number"||!Number.isFinite(n))continue;
   const multiplied=n*1000,rounded=Math.round(multiplied),suggestion=validOdometer(rounded)&&Math.abs(multiplied-rounded)<0.000001?rounded:null;
   const prev=records.slice(0,i).reverse().find(x=>validOdometer(x.odometer)&&x.odometer>n*10);
   const next=records.slice(i+1).find(x=>validOdometer(x.odometer)&&x.odometer>n*10);
   const neighbors=[prev,next].filter(Boolean).map(x=>x.odometer);
   if(!validOdometer(n)){
    result.push({id:o.id,date:o.date,vehicle:v.name,op:o.op,raw:n,suggestion,kind:"decimal",neighbors});continue;
   }
   // Lost .000, .010 etc. whose numeric form was already an integer: only flag when a nearby reference supports the hypothesis.
   if(n>0&&suggestion!==null&&neighbors.some(x=>Math.abs(x-suggestion)<=Math.max(1000,Math.min(10000,suggestion*.1)))){
    result.push({id:o.id,date:o.date,vehicle:v.name,op:o.op,raw:n,suggestion,kind:"suspect",neighbors});
   }
  }
 }
 return result;
}
function repairPlan(source,edits){
 const next=structuredClone(source);
 for(const [id,value] of edits){
  if(!validOdometer(value))throw Error("El kilometraje corregido tiene que ser un entero no negativo.");
  const row=next.operations.find(o=>o.id===id);if(!row)throw Error("El registro ya no existe. Sincroniza y revisa de nuevo.");
  row.odometer=value;
 }
 return next;
}
function repairImpact(before,after){
 const changes=[];
 for(const o of before.operations){
  if(!hasDistance(o.op)||(isFluid(o.op)&&o.manualDistance!=null))continue;
  const n=after.operations.find(x=>x.id===o.id);
  if(!n)continue;
  const old=derived(o,before.operations).distance,value=derived(n,after.operations).distance;
  if(old!==value)changes.push({id:o.id,date:o.date,vehicle:before.vehicles.find(v=>v.id===o.vehicleId)?.name||"",op:o.op,old,value});
 }
 return changes;
}
function renderOdometerRepair(){
 const list=repairCandidates();
 $("content").innerHTML='<div class="panel"><h2>Revisar kilometraje</h2><p>El kilometraje total debe ser entero. El error anterior podía convertir 159.589 en 159,589 km. Los valores decimales se proponen multiplicados por 1.000; los enteros sospechosos requieren revisión manual.</p><p class="muted">Comprueba los valores con tus registros originales. No se modifica nada hasta guardar. Conservamos todos los km manuales y recalculamos automáticamente los demás.</p>'+
 (!list.length?'<p>No se han detectado kilómetros decimales ni enteros sospechosos en los datos actuales. Otros errores enteros pueden requerir una comprobación manual en el historial.</p><button id="repairBack" type="button">Volver a Copias</button>':
 '<form id="repairForm">'+list.map((c,i)=>'<div class="repair-item"><label><input id="repair-check-'+i+'" type="checkbox" '+(c.kind==="decimal"&&c.suggestion!==null?'checked':'')+'> '+esc(c.vehicle)+' · '+esc(dateFmt(c.date))+' · '+esc(c.op)+'</label><div class="muted">Guardado: '+esc(String(c.raw))+' km · '+(c.kind==="suspect"?"Entero sospechoso, comprueba el valor":"Kilometraje no entero")+(c.neighbors.length?' · Referencias próximas: '+c.neighbors.map(x=>fmt(x,0)).join(' / ')+' km':"")+'</div>'+input("repair-value-"+i,"Km totales corregidos",c.suggestion??"", 'inputmode="numeric"')+'</div>').join("")+'<div id="repairImpact"></div><div class="actions"><button type="submit">Guardar correcciones</button><button id="repairBack" type="button" class="secondary">Cancelar</button></div></form>')+'</div>';
 $("repairBack").onclick=()=>navigate("settings");if(!list.length)return;
 const edits=()=>list.flatMap((c,i)=>{if(!$("repair-check-"+i).checked)return [];const v=parseOdometer($("repair-value-"+i).value);if(v===null)throw Error("Indica el kilometraje corregido.");return [[c.id,v]]});
 const preview=()=>{try{const selected=edits(),next=repairPlan(data,selected),impacts=repairImpact(data,next);$("repairImpact").innerHTML='<h3>Vista previa</h3><p>'+selected.length+' registros seleccionados. '+impacts.length+' distancias automáticas cambiarán.</p>'+(!impacts.length?"":'<div class="table-wrap"><table><thead><tr><th>Fecha</th><th>Vehículo</th><th>Operación</th><th>Antes</th><th>Después</th></tr></thead><tbody>'+impacts.map(r=>'<tr><td>'+esc(dateFmt(r.date))+'</td><td>'+esc(r.vehicle)+'</td><td>'+esc(r.op)+'</td><td>'+fmt(r.old,3)+'</td><td>'+fmt(r.value,3)+'</td></tr>').join("")+'</tbody></table></div>')}catch(e){$("repairImpact").textContent=e.message}};
 list.forEach((c,i)=>{$("repair-check-"+i).checked=c.kind==="decimal"&&c.suggestion!==null;$("repair-check-"+i).onchange=preview;$("repair-value-"+i).oninput=preview});preview();
 $("repairForm").onsubmit=guard(async()=>{
  const selected=edits();if(!selected.length)throw Error("Selecciona al menos un registro.");
  if(selected.length>400)throw Error("Selecciona como máximo 400 registros por reparación.");
  if(mode==="cloud"&&(!cloudReady||remoteRevision>cloudRevision))throw Error("Sincroniza primero con Firebase y vuelve a revisar.");
  const next=repairPlan(data,selected);validBackup(next);
  if(!confirm("¿Corregir "+selected.length+" registros y recalcular las distancias automáticas? Se descargará una copia JSON de los datos anteriores."))return;
  download("mis-vehiculos-antes-de-reparar-"+today()+".json",JSON.stringify(data,null,2),"application/json");
  await commit(next,"Kilometrajes corregidos. Los kilómetros manuales se han conservado.");
 });
}

start();
