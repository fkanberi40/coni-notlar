// The key is returned only after PIN verification and is never persisted by the browser.
export function drafts(secret:string){
 const key=crypto.subtle.importKey('raw',Uint8Array.from(secret.match(/../g)!,s=>parseInt(s,16)),'AES-GCM',false,['encrypt','decrypt'])
 const decode=(s:string)=>Uint8Array.from(atob(s),v=>v.charCodeAt(0))
 function encode(data:Uint8Array){
  let out=''
  for(let i=0;i<data.length;i+=8192)out+=String.fromCharCode(...data.subarray(i,i+8192))
  return btoa(out)
 }
 return {
  async seal(text:string){
   const iv=crypto.getRandomValues(new Uint8Array(12))
   const result=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key,new TextEncoder().encode(text))
   return encode(iv)+'.'+encode(new Uint8Array(result))
  },
  async read(value:string){
   const [iv,data]=value.split('.')
   return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(iv)},await key,decode(data)))
  }
 }
}
