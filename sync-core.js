// Motor puro: conserva IDs, calcula cambios por documento y combina copias sin borrar.
const SyncCore=(()=>{
 const kinds=["vehicles","places","operations"];
 const clone=x=>JSON.parse(JSON.stringify(x));
 const stable=x=>x===null||typeof x!=="object"?JSON.stringify(x):Array.isArray(x)?"["+x.map(stable).join(",")+"]":"{"+Object.keys(x).sort().map(k=>JSON.stringify(k)+":"+stable(x[k])).join(",")+"}";
 const equal=(a,b)=>stable(a)===stable(b);
 const norm=x=>String(x).trim().toLocaleLowerCase("es");
 function diff(base,next){
  if(base.schema!==1||next.schema!==1)throw Error("Versión de datos no compatible.");
  const changes=[];
  for(const kind of kinds){
   const before=new Map(base[kind].map(r=>[r.id,r])),after=new Map(next[kind].map(r=>[r.id,r]));
   for(const [id,r] of after)if(!before.has(id)||!equal(before.get(id),r))changes.push({kind,id,record:r});
   for(const [id,r] of before)if(!after.has(id))changes.push({kind,id,record:r,deleted:true});
  }
  return changes;
 }
 function merge(base,incoming,tombstones={}){
  const next=clone(base),maps={vehicles:new Map(),places:new Map()},summary={added:0,existing:0,skippedDeleted:0,conflicts:[]};
  const dead=(kind,id)=>(tombstones[kind]||[]).includes(id);
  for(const kind of kinds){
   for(const original of incoming[kind]){
    let r=clone(original);
    if(dead(kind,r.id)){summary.skippedDeleted++;continue}
    if(kind==="operations"){
     r.vehicleId=maps.vehicles.get(r.vehicleId)||r.vehicleId;
     if(r.establishmentId)r.establishmentId=maps.places.get(r.establishmentId)||r.establishmentId;
     if(!next.vehicles.some(x=>x.id===r.vehicleId)||(r.establishmentId&&!next.places.some(x=>x.id===r.establishmentId))){
      summary.conflicts.push("Operación "+r.id+": vehículo o establecimiento no disponible.");continue;
     }
    }
    const existing=next[kind].find(x=>x.id===r.id);
    if(existing){
     if(equal(existing,r))summary.existing++;
     else summary.conflicts.push(kind+": "+(r.name||r.date||r.id)+" tiene el mismo ID pero datos distintos.");
     if(kind!=="operations")maps[kind].set(original.id,existing.id);
     continue;
    }
    if(kind!=="operations"){
     const nameCollision=next[kind].find(x=>norm(x.name)===norm(r.name));
     if(nameCollision){
      const {id:a,...aa}=nameCollision,{id:b,...bb}=r;
      if(equal(aa,bb)){maps[kind].set(r.id,a);summary.existing++;continue}
      summary.conflicts.push(kind+": apodo «"+r.name+"» ya existe con datos diferentes.");continue;
     }
    }
    next[kind].push(r);summary.added++;
   }
  }
  return {next,summary};
 }
 return {kinds,diff,merge,equal};
})();
