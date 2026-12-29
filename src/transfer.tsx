import {useState} from 'react'
import {Download,FolderOpen,HardDrive} from 'lucide-react'
import {backup,restore} from './backend'
import {chooseDocument} from './android'
export function Import({setup=false}:{setup?:boolean}){
 const [file,pick]=useState<File>()
 const [pin,set]=useState('')
 const [error,say]=useState('')
 const [busy,wait]=useState(false)
 async function choose(){
  wait(true);say('');set('')
  try{pick((await chooseDocument())||undefined)}catch{say('Dosya açılamadı.')}finally{wait(false)}
 }
 async function go(){
  if(!file)return
  wait(true);say('')
  try{await restore(file,pin);window.Coni.reload()}
  catch(e){say((e as Error).message);wait(false)}
 }
 return <div className="importer">
  <button type="button" className="filebutton" disabled={busy} onClick={choose}><FolderOpen/>{file?'Başka dosya seç':setup?'Mevcut defteri aç':'Yedeği içe aktar'}</button>
  {file&&<>
   <p>{setup?'Seçtiğin yedeğin PIN’i ve kurtarma kodu geçerli olacak.':'Değişen notlar ayrı birer kopya olarak eklenecek.'}</p>
   <input className="codeinput" type="password" inputMode="numeric" placeholder="Yedeğin 6 haneli PIN’i" value={pin} autoComplete="off" maxLength={6} onChange={e=>set(e.target.value.replace(/\D/g,''))} onKeyDown={e=>{if(e.key==='Enter'&&pin.length===6&&!busy)void go()}}/>
   <button className="new" onClick={go} disabled={busy||pin.length!==6}>{busy?'Açılıyor…':setup?'Bu defteri kullan':'Notları birleştir'}</button>
   <button className="restart" onClick={()=>{pick(undefined);set('');say('')}}>Vazgeç</button>
  </>}
  {error&&<div className="pinerror">{error}</div>}
 </div>
}
export function Tools({ready}:{ready:boolean}){
 const [show,toggle]=useState(false)
 const [msg,say]=useState('')
 const [busy,wait]=useState(false)
 async function write(){
  wait(true);say('')
  try{say(await backup()?'Yedek kaydedildi. Bu dosya şu anki PIN’inle açılır.':'Kaydetme iptal edildi.')}
  catch{say('Yedek kaydedilemedi. Farklı bir klasör seçip tekrar dene.')}
  finally{wait(false)}
 }
 return <>
  <button className="backupbtn" onClick={()=>{say('');toggle(true)}}><HardDrive/>Cihazdaki notlar ve yedekler</button>
  {show&&<div className="shade"><div className="dialog backupdialog">
   <h3>Yedekler</h3><p>Notların yalnızca bu telefonda. Uygulamayı kaldırmadan veya telefonunu değiştirmeden önce şifreli bir yedek kaydet.</p>
   {ready?<><button className="new" disabled={busy} onClick={write}><Download/>Şifreli yedek kaydet</button>
   {msg&&<p>{msg}</p>}<Import/></>:<p>Yedek almak için kaydın tamamlanmasını bekle.</p>}
   <button className="restart" onClick={()=>toggle(false)}>Kapat</button>
  </div></div>}
 </>
}
