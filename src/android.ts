import {t} from './locale'
declare global {
 interface Window {
  Coni:{listen:(on:boolean)=>void,save:(name:string,text:string)=>void,choose:()=>void,reload:()=>void}
  coniBack:()=>boolean
  coniSaved:(status:number)=>void
  coniRead:(chunk:string,last:boolean)=>void
  coniCancel:()=>void
 }
}
if(!crypto.randomUUID) crypto.randomUUID=()=>('10000000-1000-4000-8000-100000000000'.replace(/[018]/g,x=>(Number(x)^crypto.getRandomValues(new Uint8Array(1))[0]&15>>Number(x)/4).toString(16)) as ReturnType<typeof crypto.randomUUID>)
export function saveDocument(name:string,text:string):Promise<boolean>{
 return new Promise((resolve,reject)=>{
  window.coniSaved=status=>status<0?reject(Error()):resolve(status===1)
  window.Coni.save(name,text)
 })
}
export function chooseDocument():Promise<File|null>{
 return new Promise(resolve=>{
  const parts:Uint8Array[]=[]
  window.coniCancel=()=>{parts.length=0;resolve(null)}
  window.coniRead=(chunk,last)=>{
   parts.push(Uint8Array.from(atob(chunk),c=>c.charCodeAt(0)))
   if(last){resolve(new File(parts,t('Seçilen yedek')));parts.length=0}
  }
  window.Coni.choose()
 })
}
function click(selector:string){
 const el=document.querySelector<HTMLElement>(selector)
 if(!el||!el.getClientRects().length)return false
 el.click()
 return true
}
window.coniBack=()=>{
 if(click('.backupdialog > .restart')||click('[role=alertdialog] button'))return true
 if(document.querySelector('.menu')){document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));return true}
 if(click('.mobile .back')||click('.top .panel:last-child')||click('footer .bin.active'))return true
 const btn=[...document.querySelectorAll<HTMLButtonElement>('.gate .restart')].find(b=>b.textContent!==t('PIN’imi unuttum'))
 if(btn){btn.click();return true}
 return false
}
