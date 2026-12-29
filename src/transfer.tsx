import {t} from './locale'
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
  try{pick((await chooseDocument())||undefined)}catch{say(t('Dosya açılamadı.'))}finally{wait(false)}
 }
 async function go(){
  if(!file)return
  wait(true);say('')
  try{await restore(file,pin);window.Coni.reload()}
  catch(e){say((e as Error).message);wait(false)}
 }
 return <div className="importer">
  <button type="button" className="filebutton" disabled={busy} onClick={choose}><FolderOpen/>{file?t('Başka dosya seç'):setup?t('Mevcut defteri aç'):t('Yedeği içe aktar')}</button>
  {file&&<>
   <p>{setup?t('Seçtiğin yedeğin PIN’i ve kurtarma kodu geçerli olacak.'):t('Değişen notlar ayrı birer kopya olarak eklenecek.')}</p>
   <input className="codeinput" type="password" inputMode="numeric" placeholder={t('Yedeğin 6 haneli PIN’i')} value={pin} autoComplete="off" maxLength={6} onChange={e=>set(e.target.value.replace(/\D/g,''))} onKeyDown={e=>{if(e.key==='Enter'&&pin.length===6&&!busy)void go()}}/>
   <button className="new" onClick={go} disabled={busy||pin.length!==6}>{busy?t('Açılıyor…'):setup?t('Bu defteri kullan'):t('Notları birleştir')}</button>
   <button className="restart" onClick={()=>{pick(undefined);set('');say('')}}>{t('Vazgeç')}</button>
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
  try{say(await backup()?t('Yedek kaydedildi. Bu dosya şu anki PIN’inle açılır.'):t('Kaydetme iptal edildi.'))}
  catch{say(t('Yedek kaydedilemedi. Farklı bir klasör seçip tekrar dene.'))}
  finally{wait(false)}
 }
 return <>
  <button className="backupbtn" onClick={()=>{say('');toggle(true)}}><HardDrive/>{t('Yedekler ve eşitleme')}</button>
  <div className="shade" style={{display:show?undefined:"none"}}><div className="dialog backupdialog">
   <h3>{t('Yedekler')}</h3><p>{t('Uygulamayı kaldırmadan veya cihazını değiştirmeden önce şifreli bir yedek kaydet.')}</p>
   {ready?<><button className="new" disabled={busy} onClick={write}><Download/>{t('Şifreli yedek kaydet')}</button>
   {msg&&<p>{msg}</p>}<Import/></>:<p>{t('Yedek almak için kaydın tamamlanmasını bekle.')}</p>}
   <Network visible={show}/>
   <button className="restart" onClick={()=>toggle(false)}>{t('Kapat')}</button>
  </div></div>
 </>
}

import {useEffect} from 'react'
import {configure,connect,desktop,peer} from './backend'
import {english} from './locale'
const msg=(tr:string,en:string)=>english?en:tr
function Network({visible}:{visible:boolean}){
 const [enabled,setEnabled]=useState(!!peer())
 const [ip,setIp]=useState(peer())
 const [status,setStatus]=useState('')
 useEffect(()=>{
  const update=(e:Event)=>setStatus((e as CustomEvent).detail)
  window.addEventListener('sync-status',update)
  connect()
  const timer=setInterval(()=>{if(!desktop)connect()},15000)
  return ()=>{clearInterval(timer);window.removeEventListener('sync-status',update);if(desktop)window.Coni.listen(false)}
 },[])
 function toggle(){
  if(!enabled&&!desktop&&(!/^(10\.\d{1,3}|192\.168|172\.(1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}$/.test(ip)||ip.split('.').some(n=>Number(n)>255))){
   setStatus(msg('Yerel IPv4 adresi gir.','Enter a private IPv4 address.'));return
  }
  setStatus('')
  configure(enabled?'':desktop?'pc':ip)
  setEnabled(!enabled)
 }
 if(!visible)return null
 return <section className="network">
  <strong>{msg('Yerel ağ eşitlemesi','Local network sync')}</strong>
  <p>{msg('İki cihazda aynı .coni yedeğini aç. Yalnızca güvendiğin ağda kullan. İki uygulama açıkken 15 saniyede bir eşitlenir.','Open the same .coni backup on both devices. Use a trusted network. Sync runs every 15 seconds while both apps are open.')}</p>
  {!desktop&&<input className="codeinput" inputMode="decimal" aria-label="PC IPv4" placeholder="PC IPv4 • 192.168.1.10" value={ip} readOnly={enabled} onChange={e=>setIp(e.target.value.trim())}/>}
  <button className="filebutton" onClick={toggle}>{enabled?msg('Eşitlemeyi kapat','Disable sync'):msg('Eşitlemeyi aç','Enable sync')}</button>
  {enabled&&<button className="restart" onClick={connect}>{desktop?msg('IP adresini göster','Show IP address'):msg('Şimdi eşitle','Sync now')}</button>}
  <p role="status">{status}</p>
 </section>
}
