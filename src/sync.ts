import type {Note} from './notes'
import {drafts} from './drafts'

// One phone and one PC. A permanent deletion never erases a remote copy.
export function reconcile(pc:Note[],phone:Note[],base:[string,string][]){
 const previous=new Map(base)
 const result=new Map(pc.map(n=>[n.id,n]))
 for(const n of phone){
  const other=result.get(n.id)
  if(!other){result.set(n.id,n);continue}
  if(n.rev===other.rev||previous.get(n.id)===n.rev)continue
  if(previous.get(n.id)===other.rev){result.set(n.id,n);continue}
  // Preserve both edits. Replaying the same transfer does not create more copies.
  const id='copy-'+n.rev
  if(!result.has(id))result.set(id,{...n,id,trash:false,title:n.title+' (2)'})
 }
 return [...result.values()]
}

export async function channel(secret:string){
 const bytes=Uint8Array.from(secret.match(/../g)!,x=>parseInt(x,16))
 const key=await crypto.subtle.importKey('raw',bytes,'HKDF',false,['deriveBits'])
 const bits=await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt:new Uint8Array(32),info:new TextEncoder().encode('Coni LAN v1')},key,256)
 const box=drafts(Array.from(new Uint8Array(bits),x=>x.toString(16).padStart(2,'0')).join(''))
 return {
  seal:(data:object)=>box.seal(JSON.stringify(data)),
  async open(packet:string,challenge:string,kind:string){
   const data=JSON.parse(await box.read(packet))
   if(data.challenge!==challenge||data.kind!==kind||!Array.isArray(data.notes))throw Error()
   return data
  }
 }
}
