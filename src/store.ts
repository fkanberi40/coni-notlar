import {t} from './locale'
import {request,online} from './backend'
import {drafts} from './drafts'
import type {Session} from './gate'
import {Note} from './notes'
type Change=Note & {base:string,discard?:boolean}
export const uid=()=>crypto.randomUUID()
export function createBook(session:Session,lock:()=>void,notify:()=>void,conflict:(id:string,fresh:string)=>void){
 const pending=new Map<string,Change>()
 const remote=new Map<string,Note>()
 let owner='',busy=false,syncing=false,generation=0,stopped=false,offline=false,warning='',local=true
 let timer:ReturnType<typeof setTimeout>
 const headers={'x-notebook-session':session.token}
 const vault=drafts(session.draftKey)
 const key=()=> 'notlar-v2-'+owner
 const legacy=()=> 'notlar-v1-'+owner
 let serial=0
 async function persist(){
  const seq=++serial
  local=false
  try{
   if(!pending.size)localStorage.removeItem(key())
   else {
    const encrypted=await vault.seal(JSON.stringify([...pending.values()]))
    if(seq!==serial)return
    localStorage.setItem(key(),encrypted)
   }
   localStorage.removeItem(legacy())
   local=true
  }catch{local=false}
 }
 function queue(note:Note,discard=false,immediate=false){
  const id=note.id
  const base=pending.get(id)?.base??remote.get(id)?.rev??''
  pending.set(id,{...note,base,rev:uid(),modified:Date.now(),discard})
  warning=''
  generation++
  persist()
  notify()
  clearTimeout(timer)
  timer=setTimeout(flush,immediate?0:480)
 }
 async function flush(){
  if(busy||!pending.size||stopped)return
  busy=true
  try{
   while(pending.size&&!stopped){
    const [id,change]=pending.entries().next().value!
    const body=JSON.stringify({...change,owner})
    const r=await request('/api/notes',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body,keepalive:new Blob([body]).size<58000})
    if(stopped)return
    if(r.status===401){lock();return}
    const last=pending.get(id)!
    if(r.status===409){
     pending.delete(id)
     if(!last.discard){
      const next=uid()
      pending.set(next,{...last,id:next,rev:uid(),base:'',title:(last.title||t('Başlıksız'))+t(' (kopya)'),trash:false})
      conflict(id,next)
     }else conflict(id,'')
    }else{
     if(!r.ok){warning=r.status===413?t('Defter boyut sınırına ulaştı'):r.status===401?t('Oturumunu yenile'):'';throw Error()}
     const {modified}=await r.json() as {modified:number}
     const last=pending.get(id)!
     if(change.discard)remote.delete(id)
     else remote.set(id,{id,modified,rev:change.rev,title:change.title,body:change.body,pin:change.pin,cover:change.cover,trash:change.trash,color:change.color})
     if(last.rev===change.rev)pending.delete(id)
     else last.base=change.rev
    }
    generation++
    offline=false
    persist()
    notify()
   }
  }catch{offline=true;notify()}
  finally{busy=false}
 }
 async function refresh(){
  if(stopped||syncing||busy)return
  if(pending.size){await flush();if(pending.size||busy)return}
  syncing=true
  const version=generation
  try{
   const res=await request('/api/notes',{cache:'no-store',headers})
   if(res.status===401){if(!stopped)lock();return}
   if(!res.ok)throw Error()
   const rec=await res.json() as {owner:string,notes:Note[]}
   if(stopped||version!==generation)return
   if(owner&&owner!==rec.owner){window.Coni.reload();return}
   if(!owner){
    owner=rec.owner
    try{
     const encrypted=localStorage.getItem(key())
     const saved:Change[]=JSON.parse(encrypted?await vault.read(encrypted):localStorage.getItem(legacy())||'[]')
     if(stopped)return
     for(const item of saved)pending.set(item.id,item)
     if(saved.length&&!encrypted)void persist()
    }catch{local=false}
   }
   remote.clear()
   for(const n of rec.notes)remote.set(n.id,n)
   offline=false
   if(pending.size)void flush()
  }catch{offline=true}
  finally{syncing=false;if(!stopped)notify()}
 }
 function list(){
  const items=new Map(remote)
  pending.forEach((n,k)=>{if(n.discard)items.delete(k);else items.set(k,n)})
  return [...items.values()]
 }
 const hide=()=>{if(document.hidden)void flush();else void refresh()}
 const quit=(e:BeforeUnloadEvent)=>{if(pending.size){void flush();if(!local){e.preventDefault();e.returnValue=true}}}
 return {queue,list,refresh,flush,
  get ready(){return !!owner},
  get status(){return warning||(offline?(pending.size?(local?t('Cihazda bekliyor'):t('Kaydedilemedi')):t('Kayda erişilemiyor')):pending.size?t('Kaydediliyor…'):owner?t('Kaydedildi'):t('Yükleniyor…'))},
  get failed(){return offline},
  start(){
   stopped=false
   void refresh()
   const interval=setInterval(()=>{if(!document.hidden)void refresh()},online?45000:8000)
   window.addEventListener('focus',refresh)
   window.addEventListener('online',refresh)
   document.addEventListener('visibilitychange',hide)
   window.addEventListener('beforeunload',quit)
   window.addEventListener('pagehide',flush)
   return ()=>{stopped=true;clearInterval(interval);clearTimeout(timer)
    window.removeEventListener('focus',refresh);window.removeEventListener('online',refresh)
    document.removeEventListener('visibilitychange',hide);window.removeEventListener('beforeunload',quit)
    window.removeEventListener('pagehide',flush)}
  }}
}
