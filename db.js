// IndexedDB: toda la información reside en el navegador; nunca se envía al servidor.
const DB = (() => {
  const name = "registro-vehiculos", store = "local", key = "data";
  let connection;
  const empty = () => ({schema:1,vehicles:[],places:[],operations:[]});
  function open(){
    if(connection) return connection;
    connection = new Promise((resolve,reject)=>{
      const req=indexedDB.open(name,1);
      req.onupgradeneeded=()=>req.result.createObjectStore(store);
      req.onsuccess=()=>{req.result.onversionchange=()=>{req.result.close();connection=null};resolve(req.result)};
      req.onerror=()=>{connection=null;reject(req.error)};
    });
    return connection;
  }
  async function load(cacheKey=key){
    const db=await open();
    return new Promise((resolve,reject)=>{
      const req=db.transaction(store,"readonly").objectStore(store).get(cacheKey);
      req.onsuccess=()=>resolve(req.result||empty());req.onerror=()=>reject(req.error);
    });
  }
  async function save(data,cacheKey=key){
    const db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(store,"readwrite");
      tx.objectStore(store).put(data,cacheKey);
      tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error("Guardado cancelado"));
    });
  }
  return {load,save,empty};
})();
