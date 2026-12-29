import {drafts} from './drafts'
import type {Note} from './notes'

export type Vault={format:'Coni-1',id:string,version:string,salt:string,pinBox:string,codeBox:string,body:string}
export const randomHex=(size:number)=>Array.from(crypto.getRandomValues(new Uint8Array(size)),v=>v.toString(16).padStart(2,'0')).join('')
export async function wrapping(secret:string,salt:string){
 const enc=new TextEncoder()
 const key=await crypto.subtle.importKey('raw',enc.encode(secret),'PBKDF2',false,['deriveBits'])
 const raw=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt),iterations:600000},key,256)
 return drafts(Array.from(new Uint8Array(raw),v=>v.toString(16).padStart(2,'0')).join(''))
}
export async function createVault(notes:Note[],pin:string,id=crypto.randomUUID() as string){
 if(!/^[0-9]{6}$/.test(pin))throw Error()
 const salt=randomHex(16),key=randomHex(32),code=randomHex(16).toUpperCase()
 const [pinBox,codeBox,body]=await Promise.all([
  wrapping(pin,'pin-'+salt).then(v=>v.seal(key)),
  wrapping(code,'code-'+salt).then(v=>v.seal(key)),
  drafts(key).seal(JSON.stringify(notes))
 ])
 const vault:Vault={format:'Coni-1',id,version:crypto.randomUUID(),salt,pinBox,codeBox,body}
 return {vault,code,key}
}
export async function openVault(v:Vault,secret:string,recovery=false){
 const box=await wrapping(secret,(recovery?'code-':'pin-')+v.salt)
 const key=await box.read(recovery?v.codeBox:v.pinBox)
 const notes=JSON.parse(await drafts(key).read(v.body)) as Note[]
 if(!Array.isArray(notes)||!notes.every(n=>n&&typeof n.id==='string'&&typeof n.body==='string'&&typeof n.title==='string'&&typeof n.modified==='number'))throw Error()
 return {notes,key}
}
