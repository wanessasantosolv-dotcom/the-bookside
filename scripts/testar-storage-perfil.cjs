const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs");
const ts = require("typescript");
const vm = require("node:vm");
const source = ts.transpileModule(fs.readFileSync("src/lib/perfil-storage.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
function ambiente() {
  const local = new Map(), banco = new Map();
  const storage = {
    get length(){return local.size;}, key:i=>[...local.keys()][i],
    getItem:k=>local.get(k)??null, removeItem:k=>local.delete(k),
    setItem(k,v){
      const tamanho = [...local].filter(([key])=>key!==k).reduce((n,[key,val])=>n+key.length+val.length,0);
      if(tamanho+k.length+v.length>5*1024*1024) throw new DOMException("quota","QuotaExceededError");
      local.set(k,v);
    },
  };
  let bloquear = false;
  const db = { close(){}, createObjectStore(){}, transaction(){
    const tx = {};
    const request = fn => { const req = {}; queueMicrotask(()=>{ req.result=fn(); tx.oncomplete(); }); return req; };
    tx.objectStore = ()=>({
      get:k=>request(()=>banco.get(k)),
      put:(v,k)=>request(()=>banco.set(k,v)),
      delete:k=>request(()=>banco.delete(k)),
    });
    return tx;
  }};
  const indexedDB = {open(){if(bloquear)throw Error("bloqueado");const req={result:db};queueMicrotask(()=>req.onsuccess());return req;}};
  const abrir = () => {const ctx = {exports:{},localStorage:storage,indexedDB};vm.runInNewContext(source,ctx);return ctx.exports;};
  return {storage,banco,abrir,bloquear:()=>bloquear=true};
}
const aguardar = () => new Promise(r=>setImmediate(r));
const chave = "bookside-perfil", dono="bookside-perfil-dono";
test("quota: guarda perfil completo, recupera após recarregar e mantém outros dados", async()=>{
  const e=ambiente(), a=e.abrir();
  e.storage.setItem(dono,"a");
  e.storage.setItem(chave,JSON.stringify({state:{nome:"antes"}}));
  e.storage.setItem("outros-dados","x".repeat(4*1024*1024));
  const valor=JSON.stringify({state:{nome:"depois",aparencia:"escuro",livros:[{anotacao:"y".repeat(6*1024*1024)}]}});
  assert.throws(()=>e.storage.setItem(chave,valor),{name:"QuotaExceededError"});
  assert.doesNotThrow(()=>a.armazenamentoPerfil.setItem(chave,valor));
  await aguardar();
  assert.ok(JSON.parse(e.storage.getItem(chave)).indexedDB);
  assert.equal(JSON.parse(e.storage.getItem(chave)).state.aparencia,"escuro");
  assert.equal(await e.abrir().armazenamentoPerfil.getItem(chave),valor);
  assert.equal(e.storage.getItem("outros-dados").length,4*1024*1024);
  e.storage.setItem(dono,"b");
  assert.equal(await e.abrir().armazenamentoPerfil.getItem(chave),null);
  const outro=JSON.stringify({state:{nome:"outra"}});
  a.armazenamentoPerfil.setItem(chave,outro);
  await aguardar();
  assert.equal(e.abrir().armazenamentoPerfil.getItem(chave),outro);
});
test("IndexedDB bloqueado: a aplicação não cai, preserva último salvamento e avisa",async()=>{
  const e=ambiente(), a=e.abrir();
  const antes=JSON.stringify({state:{nome:"antes"}});
  a.armazenamentoPerfil.setItem(chave,antes);
  e.bloquear();
  a.armazenamentoPerfil.setItem(chave,"x".repeat(6*1024*1024));
  await aguardar();
  assert.equal(e.storage.getItem(chave),antes);
  assert.equal(a.falhaArmazenamentoPerfil(),true);
});
test("uma gravação grande pendente não sobrescreve a saída ou troca de conta",async()=>{
  const e=ambiente(), a=e.abrir();
  e.storage.setItem(dono,"a");
  a.armazenamentoPerfil.setItem(chave,"x".repeat(6*1024*1024));
  e.storage.removeItem(dono);
  const vazio=JSON.stringify({state:{nome:""}});
  a.armazenamentoPerfil.setItem(chave,vazio);
  await aguardar();
  assert.equal(e.storage.getItem(chave),vazio);
});
test("não sobrescreve referência cujo conteúdo não pôde ser aberto",async()=>{
  const e=ambiente(), a=e.abrir(), valor=JSON.stringify({state:{nome:"x".repeat(2*1024*1024)}});
  a.armazenamentoPerfil.setItem(chave,valor);
  await aguardar();
  const original=e.storage.getItem(chave);
  e.bloquear();
  const depois=e.abrir();
  assert.equal(await depois.armazenamentoPerfil.getItem(chave),null);
  assert.equal(depois.falhaLeituraPerfil(),true);
  depois.armazenamentoPerfil.setItem(chave,"{}");
  assert.equal(e.storage.getItem(chave),original);
});
