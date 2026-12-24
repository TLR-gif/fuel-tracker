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
const ALERT_DEFAULTS={adblue:2000,antiCrystal:1000};
const validThreshold=n=>Number.isSafeInteger(n)&&n>0;
const thresholdFor=(v,kind)=>{const n=kind==="adblue"?v.alertAdblueKm:v.alertAntiCrystalKm;return validThreshold(n)?n:ALERT_DEFAULTS[kind]};
function alertStatus(source=data){
  const results=[];
  for(const v of source.vehicles.filter(v=>v.adblue)){
    const records=source.operations.filter(o=>o.vehicleId===v.id&&Number.isFinite(o.odometer)&&o.odometer>=0).sort(order);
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
function alertMarkup(){
  const alerts=alertStatus(),overdue=alerts.filter(a=>a.overdue),unknown=alerts.filter(a=>a.distance==null);
  return '<section class="alerts" aria-label="Alertas de kilometraje">'+
    (!overdue.length?'<div class="alert-ok">✓ Sin alertas'+(unknown.length?' <span class="muted">(en las operaciones evaluables)</span>':'')+'</div>':"")+
    overdue.map(a=>'<div class="km-alert"><div><strong>⚠ '+esc(a.name)+' — '+(a.kind==="adblue"?"AdBlue":"Anticristalizante")+'</strong><div>'+fmt(a.distance)+' km desde el último registro con kilometraje · umbral '+fmt(a.limit)+' km</div><small>Último registro: '+fmt(a.lastKm)+' km ('+esc(dateFmt(a.lastDate))+') · km actual registrado: '+fmt(a.odometer)+'</small></div></div>').join("")+
    (unknown.length?'<div class="alert-unknown"><strong>Sin datos para calcular</strong>'+unknown.map(a=>'<div>'+esc(a.name)+' — '+(a.kind==="adblue"?"AdBlue":"Anticristalizante")+': no hay una referencia de kilometraje válida.</div>').join("")+'</div>':"")+
    (overdue.length||unknown.length?'<p class="muted alert-note">Recordatorios por kilometraje registrado; no indican el nivel real ni recomiendan añadir productos.</p><button id="openThresholds" class="secondary" type="button">Umbrales de alertas</button>':"")+'</section>';
}
function bindAlertActions(){if($("openThresholds"))$("openThresholds").onclick=()=>navigate("thresholds")}
function renderThresholds(){
  const vehicles=data.vehicles.filter(v=>v.adblue);
  $("content").innerHTML='<div class="panel"><h2>Umbrales de alertas</h2><p class="muted">Personaliza los kilómetros máximos entre registros para cada vehículo con AdBlue. Los avisos aparecen en Nueva operación e Historial cuando el valor se supera.</p>'+
    (!vehicles.length?'<p>No hay vehículos con AdBlue. Activa «Tiene AdBlue» en la ficha del vehículo.</p><button id="thresholdVehicles">Ir a vehículos</button>':
    '<form id="thresholdForm">'+vehicles.map((v,i)=>'<div class="threshold-item"><h3>'+esc(v.name)+'</h3><div class="fields">'+input("threshold-ad-"+i,"AdBlue (km)",thresholdFor(v,"adblue"),'type="number" min="1" step="1" inputmode="numeric" required')+input("threshold-anti-"+i,"Anticristalizante (km)",thresholdFor(v,"antiCrystal"),'type="number" min="1" step="1" inputmode="numeric" required')+'</div></div>').join("")+'<div class="actions"><button type="submit">Guardar umbrales</button><button type="button" class="secondary" id="resetThresholds">Restablecer valores iniciales</button></div></form>')+
    '<p class="muted" style="margin-top:16px">Estos umbrales son recordatorios personales, no intervalos de mantenimiento del fabricante. Sigue las instrucciones del fabricante sobre el uso de aditivos.</p></div>';
  if(!vehicles.length){$("thresholdVehicles").onclick=()=>navigate("vehicles");return}
  $("resetThresholds").onclick=()=>{vehicles.forEach((v,i)=>{$("threshold-ad-"+i).value=ALERT_DEFAULTS.adblue;$("threshold-anti-"+i).value=ALERT_DEFAULTS.antiCrystal});dirty=true;notice("Valores iniciales preparados. Pulsa Guardar umbrales para aplicarlos.")};
  $("thresholdForm").onsubmit=guard(async()=>{
    const next=structuredClone(data);
    for(let i=0;i<vehicles.length;i++){
      const ad=Number($("threshold-ad-"+i).value),anti=Number($("threshold-anti-"+i).value);
      if(!validThreshold(ad)||!validThreshold(anti))throw Error("Introduce umbrales enteros mayores que cero.");
      const v=next.vehicles.find(v=>v.id===vehicles[i].id);
      // No reescribir los valores implícitos antiguos si no se han modificado.
      if(ad!==thresholdFor(v,"adblue")||Object.hasOwn(v,"alertAdblueKm"))v.alertAdblueKm=ad;
      if(anti!==thresholdFor(v,"antiCrystal")||Object.hasOwn(v,"alertAntiCrystalKm"))v.alertAntiCrystalKm=anti;
    }
    await commit(next,"Umbrales guardados.");
  });
}
function previous(o,source=data.operations){
  if(!hasDistance(o.op))return undefined;
  return source.filter(r=>r.id!==o.id&&r.vehicleId===o.vehicleId&&r.op===o.op&&order(r,o)<0&&(o.op!=="Repostaje"||r.odometer!=null)).sort(order).at(-1);
}
function derived(o){
  const prev=previous(o);
  const automatic=hasDistance(o.op)&&prev&&prev.odometer!=null&&o.odometer!=null&&o.odometer>=prev.odometer?o.odometer-prev.odometer:null;
  const distance=isFluid(o.op)&&o.manualDistance!=null?o.manualDistance:automatic;
  return {distance,unit:isFluid(o.op)&&o.liters>0&&o.price!=null?o.price/o.liters:null,real:isFluid(o.op)&&o.liters!=null&&distance>0?o.liters/distance*100:null,cost:isFluid(o.op)&&o.price!=null&&distance>0?o.price/distance:null};
}
function number(id){const raw=$(id).value.trim().replace(",",".");if(!raw)return null;const n=Number(raw);if(!/^\d+(\.\d+)?$/.test(raw)||!Number.isFinite(n)||n<0)throw new Error("Introduce un número válido en "+$(id).labels?.[0]?.textContent);return n}
function notice(msg="",error=false){$("status").textContent=msg;$("status").classList.toggle("error",error)}
function guard(fn){return async e=>{e?.preventDefault();if(busy)return;busy=true;try{await fn(e)}catch(err){notice(err.message||"No se pudo completar la operación.",true)}finally{busy=false}}}
async function commit(next,msg){await saveData(next);data=next;render();notice(msg)}
function navigate(to){if(busy)return;if(dirty&&!confirm("¿Descartar cambios sin guardar?"))return;page=to;editId=null;vehicleEdit=null;placeEdit=null;notice();render();$("menu").hidden=true;$("menuToggle").setAttribute("aria-expanded","false")}
function render(){
  dirty=false;
  document.querySelectorAll(".tabs button").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
  if(page==="new")return renderOperation();
  if(page==="history")return renderHistory();
  if(page==="vehicles")return renderVehicles();
  if(page==="places")return renderPlaces();
  if(page==="settings")return renderSettings();
  if(page==="thresholds")return renderThresholds();
}
function renderOperation(){
  const old=data.operations.find(o=>o.id===editId),draftId=old?.id||uid(),draftCreated=old?.created??Date.now();
  const op=old?.op||OPS[0],vid=old?.vehicleId||(vehicle(selection)?selection:"")||data.vehicles[0]?.id||"";
  $("content").innerHTML=alertMarkup()+'<div class="panel"><h2>'+(old?"Editar operación":"Nueva operación")+'</h2>'+
    (!data.vehicles.length?'<p class="muted">Antes de registrar una operación, crea tu primer vehículo.</p><button id="firstVehicle">Crear vehículo</button>':
    '<form id="opForm"><div class="fields">'+select("op","Operación",OPS,op)+select("vehicle","Vehículo",data.vehicles.map(v=>[v.id,v.name]),vid)+
    '<div class="full"><label for="date">Fecha</label><div class="inline"><input id="date" type="date" required value="'+esc(old?.date||today())+'" readonly><button type="button" class="secondary" id="editDate">Editar</button></div></div></div><div id="opFields"></div><div class="actions"><button class="primary" id="saveOp">Guardar operación</button>'+(old?'<button type="button" id="cancelOp" class="secondary">Cancelar</button>':'')+'</div></form>')+'</div>';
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
    if(o.establishmentId){
      const p=place(o.establishmentId);
      const historical=sameKind&&old.establishmentId===o.establishmentId;
      if(!p||(!p.ops.includes(op)&&!historical))throw Error("El establecimiento no está asociado a esta operación.");
    }
    const prev=previous(o);
    if(prev&&prev.odometer!=null&&o.odometer!=null&&o.odometer<prev.odometer&&o.manualDistance==null)
      throw Error("El kilometraje es inferior al anterior de esta misma operación."+(fluid?" Corrígelo o introduce los km depósito manualmente.":" Comprueba el kilometraje introducido."));
    if(old&&!sameKind&&!confirm("¿Cambiar el tipo de operación? Los campos que no correspondan al nuevo tipo se vaciarán."))return;
    selection=v.id; const next=structuredClone(data);next.operations=next.operations.filter(r=>r.id!==o.id);next.operations.push(o);
    validBackup(next);
    await saveData(next);data=next;page=old?"history":"new";editId=null;render();notice(old?"Operación actualizada.":"Operación guardada.");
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
  fields+=input("odometer","Km totales",carriedKm??old?.odometer,n);
  if(hasDistance(op))fields+=distanceField(op,old);
  if(fluid){
    fields+=input("liters","Litros al llenar",old?.liters,n)+input("price","Precio total (€)",old?.price,n);
  }
  const places=data.places.filter(p=>p.ops.includes(op)||p.id===old?.establishmentId).map(p=>[p.id,p.name]);
  fields+='<div class="full">'+select("establishment","Establecimiento",[["","Genérico"],...places],old?.establishmentId||"")+'</div>';
  if(op==="AdBlue")fields+='<div class="full check-list"><label><input id="antiCrystal" type="checkbox" '+(old?.antiCrystal===true?"checked":"")+'> He añadido anticristalizante</label>'+(old&&old.antiCrystal===undefined?'<span class="muted">Registro antiguo: el uso de anticristalizante no se indicó.</span>':"")+'</div>';
  if(hasComments(op)){
    const value=old?.comments??"";
    fields+='<div class="full"><label for="comments">Comentarios</label><textarea id="comments" maxlength="250" rows="4" placeholder="Escribe un comentario…">'+esc(value)+'</textarea><div class="muted char-count"><span id="commentCount">'+value.length+'</span>/250 caracteres</div></div>';
  }
  const metrics=fluid?'<div class="metrics"><div class="metric"><small>Precio / litro</small><strong id="unit">—</strong></div><div class="metric"><small>Consumo real</small><strong id="real">—</strong></div><div class="metric"><small>Coste / km</small><strong id="cost">—</strong></div></div>':"";
  $("opFields").innerHTML='<div class="fields" style="margin-top:16px">'+fields+'</div>'+metrics;
  if($("editDistance"))$("editDistance").onclick=()=>{const el=$("distance");el.readOnly=!el.readOnly;$("editDistance").textContent=el.readOnly?"Editar":"Auto";if(!el.readOnly)el.focus();dirty=true;updateOp()};
  for(const id of ["odometer","distance","liters","price"])if($(id))$(id).oninput=updateOp;
  if($("antiCrystal")){$("antiCrystal").checked=old?.antiCrystal===true;$("antiCrystal").onchange=()=>{$("antiCrystal").dataset.touched="true";dirty=true}}
  if($("comments")){$("comments").value=old?.comments??"";$("comments").oninput=()=>{$("commentCount").textContent=$("comments").value.length};}
  updateOp();
}
function updateOp(){
  if(!$("odometer")||!$("opForm"))return;
  const op=$("op").value,old=data.operations.find(o=>o.id===editId);
  if($("concept"))$("concept").value=(old&&old.op===op&&old.vehicleId===$("vehicle").value?old.concept:vehicle($("vehicle").value)?.fuel)||"Sin especificar";
  const safe=id=>{if(!$(id))return null;try{return number(id)}catch{return null}};
  const o={id:$("opForm").dataset.id,created:Number($("opForm").dataset.created),date:$("date").value,vehicleId:$("vehicle").value,op,odometer:safe("odometer"),liters:safe("liters"),price:safe("price"),manualDistance:isFluid(op)&&$("distance")&&!$("distance").readOnly?safe("distance"):null};
  const prev=previous(o),d=derived(o);
  if($("distance")){
    if($("distance").readOnly)$("distance").value=d.distance??"";
    const label=op==="Revisión"?"Revisión anterior":op==="AdBlue"?"AdBlue anterior":"Repostaje anterior";
    $("prevKm").textContent=prev?(prev.odometer!=null?label+": "+fmt(prev.odometer)+" km":label+" sin km informados"):"Sin "+(op==="Revisión"?"revisión":op==="AdBlue"?"AdBlue":"repostaje")+" anterior";
  }
  if($("unit"))$("unit").textContent=d.unit==null?"—":fmt(d.unit,3)+" €";
  if($("real"))$("real").textContent=d.real==null?"—":fmt(d.real)+" L/100";
  if($("cost"))$("cost").textContent=d.cost==null?"—":fmt(d.cost,3)+" €";
}
function renderVehicles(){
  const old=vehicle(vehicleEdit),draftId=old?.id||uid();
  $("content").innerHTML='<div class="panel"><h2>Vehículos</h2><div class="entries">'+(data.vehicles.length?data.vehicles.map(v=>'<div class="entry"><div><strong>'+esc(v.name)+'</strong><span class="muted">'+esc([v.type,v.fuel,v.plate,v.adblue?"AdBlue":""].filter(Boolean).join(" · "))+'</span></div><div class="actions"><button class="secondary" data-vehicle="'+esc(v.id)+'">Editar</button><button class="danger" data-delete-vehicle="'+esc(v.id)+'">Eliminar</button></div></div>').join(""):'<p class="muted">No hay vehículos registrados.</p>')+
    '</div><h3>'+(old?"Editar vehículo":"Nuevo vehículo")+'</h3><form id="vehicleForm"><div class="fields">'+select("type","Tipo *",TYPES,old?.type||TYPES[0])+input("name","Apodo *",old?.name,'required maxlength="80"')+select("fuel","Combustible",[["","Sin especificar"],...FUELS.slice(1)],old?.fuel||"")+input("plate","Matrícula",old?.plate,'maxlength="30"')+'<div class="full check-list"><label><input id="adblue" type="checkbox" '+(old?.adblue?"checked":"")+'> Tiene AdBlue</label></div></div><div class="actions"><button>Guardar vehículo</button>'+(old?'<button type="button" id="cancelVehicle" class="secondary">Cancelar</button>':'')+'</div></form></div>';
  document.querySelectorAll("[data-vehicle]").forEach(b=>b.onclick=()=>{vehicleEdit=b.dataset.vehicle;render()});
  document.querySelectorAll("[data-delete-vehicle]").forEach(b=>b.onclick=guard(async()=>{let id=b.dataset.deleteVehicle;if(data.operations.some(o=>o.vehicleId===id))throw new Error("Este vehículo tiene operaciones y no se puede eliminar.");if(!confirm("¿Eliminar este vehículo?"))return;const next=structuredClone(data);next.vehicles=next.vehicles.filter(v=>v.id!==id);if(selection===id)selection="";vehicleEdit=null;await commit(next,"Vehículo eliminado.")}));
  if(old)$("cancelVehicle").onclick=()=>{vehicleEdit=null;render()};
  $("vehicleForm").onsubmit=guard(async()=>{const name=$("name").value.trim();if(!name)throw new Error("El apodo es obligatorio.");if(data.vehicles.some(v=>v.id!==old?.id&&norm(v.name)===norm(name)))throw new Error("Ya existe un vehículo con ese apodo.");
    const v={...old,id:draftId,type:$("type").value,name,fuel:$("fuel").value,plate:$("plate").value.trim(),adblue:$("adblue").checked};const next=structuredClone(data);next.vehicles=next.vehicles.filter(r=>r.id!==v.id);next.vehicles.push(v);selection=v.id;vehicleEdit=null;await commit(next,"Vehículo guardado.")});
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
function row(o){return {...o,...derived(o),vehicle:vehicle(o.vehicleId)?.name||"",establishment:placeName(o.establishmentId),antiCrystalLabel:o.op==="AdBlue"&&typeof o.antiCrystal==="boolean"?(o.antiCrystal?"Sí":"No"):null,comments:o.comments||""}}
function filtered(){
 return data.operations.map(row).filter(o=>(!filters.vehicle||o.vehicleId===filters.vehicle)&&(!filters.op||o.op===filters.op)&&(!filters.place||(filters.place==="generic"?!o.establishmentId:o.establishmentId===filters.place))&&(!filters.from||o.date>=filters.from)&&(!filters.to||o.date<=filters.to)&&(!filters.q||[o.vehicle,o.op,o.concept,o.establishment,o.comments,o.antiCrystal===true?"Anticristalizante":""].join(" ").toLowerCase().includes(filters.q.toLowerCase()))).sort((a,b)=>{const x=a[sort.key],y=b[sort.key];if(x==null)return y==null?0:1;if(y==null)return -1;return sort.dir*(typeof x==="number"?x-y:String(x).localeCompare(String(y),"es",{numeric:true}))});
}
function renderHistory(){
 $("content").innerHTML=alertMarkup()+'<div class="panel"><h2>Historial</h2><div class="filters">'+select("fVehicle","Vehículo",[["","Todos"],...data.vehicles.map(v=>[v.id,v.name])],filters.vehicle)+select("fOp","Operación",[["","Todas"],...OPS],filters.op)+select("fPlace","Establecimiento",[["","Todos"],["generic","Genérico"],...data.places.map(p=>[p.id,p.name])],filters.place)+input("fFrom","Desde",filters.from,'type="date"')+input("fTo","Hasta",filters.to,'type="date"')+input("fQ","Buscar",filters.q,'type="search"')+'</div><div class="actions"><button id="clearFilters" class="secondary">Limpiar filtros</button><button id="csv">Exportar CSV</button></div><div id="records"></div></div>';
 bindAlertActions();
 const ids={fVehicle:"vehicle",fOp:"op",fPlace:"place",fFrom:"from",fTo:"to",fQ:"q"};
 Object.keys(ids).forEach(id=>$(id).oninput=()=>{filters[ids[id]]=$(id).value;renderRows()});
 $("clearFilters").onclick=()=>{filters={vehicle:"",op:"",place:"",from:"",to:"",q:""};render()};
 $("csv").onclick=()=>exportCSV(filtered());
 renderRows();
}
// Anchuras explícitas para evitar que un nombre largo desplace las columnas fijas.
const historyWidths=[null,null,null,115,118,124,165,90,110,155,78,100,90,135,260,175];
function manualDistanceIcon(o){
  return isFluid(o.op)&&o.manualDistance!=null?'<span class="manual-icon" title="Km introducidos manualmente" aria-label="Km introducidos manualmente" role="img">✋</span>':"";
}
function historyCell(o,key){
  const value=key==="date"?dateFmt(o[key]):typeof o[key]==="number"?fmt(o[key],["unit","cost"].includes(key)?3:2):o[key]??"—";
  return esc(value)+(key==="distance"?manualDistanceIcon(o):"");
}
function renderRows(){
 const rows=filtered();
 const cols='<colgroup>'+historyWidths.map((w,i)=>w==null?'<col class="fixed-col-'+i+'">':'<col style="width:'+w+'px">').join("")+'</colgroup>';
 $("records").innerHTML='<p class="muted">'+rows.length+' operación(es) · Total: '+fmt(rows.reduce((s,o)=>s+(o.price||0),0))+' € · ✋ Km manuales</p><div class="table-wrap"><table class="history-table">'+cols+'<thead><tr>'+columns.map(([key,label])=>'<th scope="col"><button data-sort="'+key+'">'+label+(sort.key===key?(sort.dir===1?" ↑":" ↓"):"")+'</button></th>').join("")+'<th scope="col">Acciones</th></tr></thead><tbody>'+
 (rows.length?rows.map(o=>'<tr>'+columns.map(([key])=>'<td'+(key==="comments"?' class="comments-cell"':'')+'>'+historyCell(o,key)+'</td>').join("")+'<td><button class="secondary" data-edit="'+esc(o.id)+'">Editar</button> <button class="danger" data-del="'+esc(o.id)+'">Eliminar</button></td></tr>').join(""):'<tr><td class="empty-history" colspan="'+(columns.length+1)+'">No hay operaciones.</td></tr>')+'</tbody></table></div>';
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
 if(!d.vehicles.every(v=>str(v.name)&&v.name.trim()&&TYPES.includes(v.type)&&FUELS.includes(v.fuel)&&str(v.plate)&&typeof v.adblue==="boolean"&&(v.alertAdblueKm===undefined||validThreshold(v.alertAdblueKm))&&(v.alertAntiCrystalKm===undefined||validThreshold(v.alertAntiCrystalKm)))||new Set(d.vehicles.map(v=>norm(v.name))).size!==d.vehicles.length)fail();
 if(!d.places.every(p=>str(p.name)&&p.name.trim()&&norm(p.name)!=="genérico"&&Array.isArray(p.ops)&&p.ops.length&&p.ops.every(x=>OPS.includes(x)))||new Set(d.places.map(p=>norm(p.name))).size!==d.places.length)fail();
 if(!d.operations.every(o=>OPS.includes(o.op)&&d.vehicles.some(v=>v.id===o.vehicleId)&&(o.establishmentId===""||d.places.some(p=>p.id===o.establishmentId))&&str(o.date)&&/^\d{4}-\d{2}-\d{2}$/.test(o.date)&&Number.isFinite(Date.parse(o.date))&&typeof o.created==="number"&&Number.isFinite(o.created)&&str(o.concept)&&["consumption","odometer","liters","price","manualDistance"].every(k=>num(o[k]))&&(o.comments===undefined||(str(o.comments)&&o.comments.length<=250))&&(o.antiCrystal===undefined||typeof o.antiCrystal==="boolean")))fail();
 return d;
}
function renderSettings(){
 const cloud=mode==="cloud";
 $("content").innerHTML='<div class="panel"><h2>Copias y ajustes</h2><h3>Copia de seguridad</h3><p class="muted">Descarga todos los registros del modo activo ('+(cloud?"nube":"local")+') en JSON. Guarda la copia fuera del navegador.</p><button id="backup">Exportar copia completa</button><hr style="border:0;border-top:1px solid #d4e0e0;margin:22px 0"><h3>'+(cloud?"Importar copia sin borrar":"Restaurar copia local")+'</h3><p class="muted">'+(cloud?"Se añaden únicamente registros nuevos. Los registros existentes no se sobrescriben; los conflictos se muestran antes de importar.":"La restauración local sustituye los datos locales; exporta una copia antes. No afecta a Firebase.")+'</p><input type="file" id="restoreFile" accept=".json,application/json"><div class="actions"><button id="restore" class="'+(cloud?"primary":"danger")+'">'+(cloud?"Combinar copia con Firebase":"Restaurar copia local")+'</button></div>'+
 (cloud?'<hr style="border:0;border-top:1px solid #d4e0e0;margin:22px 0"><h3>Datos locales de este dispositivo</h3><p class="muted">Importa los datos de la versión 0.1.0. Conservamos la base local original incluso después de importar. Los IDs ya existentes no se duplican.</p><div class="actions"><button id="importLocal">Importar datos locales</button><button id="backupLocal" class="secondary">Exportar copia local original</button></div>':'')+
 '<hr style="border:0;border-top:1px solid #d4e0e0;margin:22px 0"><p class="muted">'+(cloud?"La edición en Firebase necesita conexión. Los datos se sincronizan al confirmar cada cambio. No subas copias al repositorio público.":"El modo local no sincroniza. Conecta con Google para usar la nube.")+'</p><p>'+data.vehicles.length+' vehículo(s) · '+data.places.length+' establecimiento(s) · '+data.operations.length+' operación(es)</p></div>';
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
start();
