import {saveDocument} from './android'
import {createVault,openVault,type Vault} from './portable'
import {drafts} from './drafts'
import type {Note} from './notes'
export const online=false
const profile='local'
const storage='coni-app-v1-'+profile
const send=(body:unknown={},status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}})
type Data={vault:Vault|null,tag:string}
let active:{key:string,token:string,expires:number,salt:string}|undefined
function checkStorage(){
 if(!crypto?.subtle)throw Error('Şifreleme için Android System WebView bileşenini güncelle.')
 try{localStorage.setItem('coni-test','1');localStorage.removeItem('coni-test')}
 catch{throw Error('Telefonda boş alan olduğunu kontrol et.')}
}
async function load():Promise<Data>{
 checkStorage()
 const local=localStorage.getItem(storage)
 const vault=local?JSON.parse(local) as Vault:null
 return {vault,tag:vault?.version||''}
}
async function save(vault:Vault,tag:string){
 const write=()=>{
  const l=localStorage.getItem(storage)
  if(((l?JSON.parse(l):null)?.version||'')!==tag)return false
  localStorage.setItem(storage,JSON.stringify(vault))
  return true
 }
 return navigator.locks?await navigator.locks.request(storage,write):write()
}
function auth(opts:RequestInit){
 return active&&active.expires>Date.now()&&active.token===new Headers(opts.headers).get('x-notebook-session')?active:null
}
function checkAttempts(id:string){
 const count=JSON.parse(localStorage.getItem(id)||'{}')
 if(count.until>Date.now())return send({retry:Math.ceil((count.until-Date.now())/1000)},429)
}
function failed(id:string){
 const previous=JSON.parse(localStorage.getItem(id)||'{}')
 const tries=(previous.tries||0)+1
 localStorage.setItem(id,JSON.stringify(tries>=5?{until:Date.now()+300000}:{tries}))
 return tries>=5?send({retry:300},429):send({},403)
}
export async function request(path:string,opts:RequestInit={}):Promise<Response>{
 const post=opts.method==='POST'
 const body=post?JSON.parse(String(opts.body)):{}
 if(path==='/api/lock'&&body.action==='logout'){active=undefined;return send()}
 const {vault,tag}=await load()
 if(path==='/api/lock'){
  if(!post)return send({setup:!vault,recovery:!!vault})
  const {pin,action,current,code}=body
  if(!/^\d{6}$/.test(pin))return send({},400)
  if((action==='setup')!==!vault)return send({},409)
  const recovery=action==='recover'
  const attempt=storage+(recovery?'-recovery':'-pin')
  const stop=checkAttempts(attempt)
  if(stop)return stop
  let notes:Note[]=[],key='',salt=vault?.salt||'',newCode:string|undefined
  if(vault){
   if(['renew','change'].includes(action)&&auth(opts)?.salt!==vault.salt)return send({},401)
   try{
    const opened=await openVault(vault,recovery?code:action==='change'?current:pin,recovery)
    notes=opened.notes;key=opened.key
   }catch{return failed(attempt)}
  }
  if(action!=='unlock'){
   const built=await createVault(notes,pin,vault?.id)
   if(!await save(built.vault,tag))return send({},409)
   key=built.key;salt=built.vault.salt;newCode=built.code
   localStorage.removeItem(storage+'-pin')
   localStorage.removeItem(storage+'-recovery')
  }
  localStorage.removeItem(attempt)
  active={token:crypto.randomUUID(),key,expires:Date.now()+43200000,salt}
  return send({token:active.token,draftKey:key,expires:active.expires,code:newCode})
 }
 const session=auth(opts)
 if(!session||!vault||session.salt!==vault.salt)return send({},401)
 const box=drafts(session.key)
 const notes=JSON.parse(await box.read(vault.body)) as Note[]
 const owner='portable-'+profile+'-'+vault.id+'-'+vault.salt
 if(!post)return send({notes,owner})
 if(body.owner!==owner)return send({},401)
 const cur=notes.find(n=>n.id===body.id)
 if(cur&&cur.rev===body.rev)return send({modified:cur.modified})
 if((cur?.rev||'')!==body.base)return send({},409)
 const updated=notes.filter(n=>n.id!==body.id)
 const modified=Date.now()
 const {id,rev,title,body:content,pin,color,cover,trash}=body
 if(!body.discard)updated.push({id,rev,modified,title,body:content,pin,color,cover,trash})
 const next={...vault,version:crypto.randomUUID(),body:await box.seal(JSON.stringify(updated))}
 if(next.body.length>4100000)return send({},413)
 if(!await save(next,tag))return send({},503)
 return send({modified})
}
export async function backup(){
 const {vault}=await load()
 if(!active||!vault||vault.salt!==active.salt)throw Error()
 return saveDocument('Coni-'+new Date().toISOString().slice(0,10)+'.coni',JSON.stringify(vault))
}
export async function restore(file:File,pin:string){
 if(!/^\d{6}$/.test(pin))throw Error('Yedeğin 6 haneli PIN’ini gir.')
 const text=await file.text()
 let v:Vault
 try{
  const m=text.match(/<script id="coni-seed" type="application\/json">([^<]+)<\/script>/)
  v=JSON.parse(m?m[1]:text)
  if(!v||v.format!=='Coni-1'||!['id','version','pinBox','codeBox','salt','body'].every(k=>typeof (v as any)[k]==='string'&&(v as any)[k]))throw Error()
  v={format:v.format,id:v.id,version:v.version,pinBox:v.pinBox,codeBox:v.codeBox,salt:v.salt,body:v.body}
 }catch{throw Error('Notları içeren Coni HTML veya .coni dosyasını seç.')}
 let notes:Note[]
 try{notes=(await openVault(v,pin)).notes}catch{throw Error('Yedek PIN’i yanlış veya dosya hasarlı.')}
 const existing=await load()
 if(v.body.length>4100000)throw Error('Yedek bu defterin boyut sınırını aşıyor.')
 if(!existing.vault){
  if(!await save(v,''))throw Error('Başka bir cihazda kurulum yapıldı. Yeniden aç.')
  return
 }
 if(!active||existing.vault.salt!==active.salt)throw Error('Önce bu cihazda defteri açıp Yedekler menüsünden içe aktar.')
 const box=drafts(active.key)
 const combined=JSON.parse(await box.read(existing.vault.body)) as Note[]
 for(const n of notes){
  if(combined.some(x=>x.rev===n.rev&&x.id===n.id))continue
  if(combined.some(x=>x.id===n.id)){
   combined.push({...n,id:crypto.randomUUID(),title:n.title+' (yedek)'})
  }else combined.push(n)
 }
 const body=await box.seal(JSON.stringify(combined))
 if(body.length>4100000)throw Error('Birleştirme için yeterli alan yok. Mevcut defter korunuyor.')
 if(!await save({...existing.vault,version:crypto.randomUUID(),body},existing.tag))throw Error('Başka bir kayıt yapıldı. Tekrar dene.')
}
