import {t} from './locale'
import {saveDocument} from './android'
import {Tools} from './transfer'
import {request,online} from './backend'
'use client'
import {useEffect,useRef,useState,useReducer,ReactNode} from 'react'
import {Search,Plus,SlidersHorizontal,Pin,Trash2,CloudCheck,CloudOff,LoaderCircle,PanelLeft,Ellipsis,ChevronLeft,Check,Moon,Sun,CalendarDays,Copy,Download,RotateCcw,Image as Picture,ImageOff,X,NotebookPen,Palette,RefreshCw,LockKeyhole,KeyRound} from 'lucide-react'
import Gate,{Session} from './gate'
import {Note,colors,labels} from './notes'
import {createBook,uid} from './store'
import Editor,{plain} from './editor'
const shortTime=(ms:number)=>new Date(ms).toLocaleTimeString(t('tr-TR'),{hour:'2-digit',minute:'2-digit'})
function stamp(ms:number){
 const date=new Date(ms)
 return date.toDateString()===new Date().toDateString()?shortTime(ms):date.toLocaleDateString(t('tr-TR'),{day:'numeric',month:'short'})
}
const norm=(s:string)=>s.toLocaleLowerCase(t('tr-TR')).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ı','i')
function Btn({name,action,children,extra=''}:{name:string,action:()=>void,children:ReactNode,extra?:string}){
 return <button type="button" className={'icon '+extra} onClick={action} title={name} aria-label={name}>{children}</button>
}
export default function Page(){
 const [session,enter]=useState<Session|null>(null)
 const [settings,configure]=useState(false)
 function lock(){
  configure(false)
  enter(null)
  if(session)void request('/api/lock',{method:'POST',headers:{'Content-Type':'application/json','x-notebook-session':session.token},body:JSON.stringify({action:'logout'}),keepalive:true}).catch(()=>{})
 }
 useEffect(()=>{
  if(!session)return
  const timer=setTimeout(lock,Math.max(0,session.expires-Date.now()))
  const back=(e:PageTransitionEvent)=>{if(e.persisted)lock()}
  const check=()=>{if(Date.now()>=session.expires)lock()}
  window.addEventListener('pageshow',back)
  document.addEventListener('visibilitychange',check)
  return ()=>{clearTimeout(timer);window.removeEventListener('pageshow',back);document.removeEventListener('visibilitychange',check)}
 },[session])
 if(!session)return <Gate key="entry" enter={enter}/>
 if(settings)return <Gate key="settings" session={session} lock={lock} close={()=>configure(false)} enter={s=>{enter(s);configure(false)}}/>
 return <Notebook session={session} lock={lock} settings={()=>configure(true)}/>
}
function Notebook({session,lock,settings}:{session:Session,lock:()=>void,settings:()=>void}){
 const [,rerender]=useReducer(n=>n+1,0)
 const [id,select]=useState('')
 const [mobile,show]=useState(false)
 const [wide,expand]=useState(false)
 const [dark,theme]=useState(false)
 const [bin,setBin]=useState(false)
 const [query,search]=useState('')
 const [sort,order]=useState(t('Son düzenlenen'))
 const [filter,setFilter]=useState(-1)
 const [menu,open]=useState('')
 const [toast,tell]=useState('')
 const [confirm,setConfirm]=useState<Note|null>(null)
 const notice=useRef<ReturnType<typeof setTimeout>|null>(null)
 function message(s:string){tell(s);if(notice.current)clearTimeout(notice.current);notice.current=setTimeout(()=>tell(''),4300)}
 const [book]=useState(()=>createBook(session,lock,rerender,(old,fresh)=>{
  if(fresh){select(v=>v===old?fresh:v);message(t('Diğer cihazdaki sürüm korundu. Değişikliklerin bir kopyaya kaydediliyor.'))}
  else message(t('Bu not başka bir cihazda değişti. Silme işlemi iptal edildi.'))
 }))
 const title=useRef<HTMLInputElement>(null)
 const find=useRef<HTMLInputElement>(null)
 const focusNext=useRef(false)
 const lastSelected=useRef('')
 useEffect(()=>book.start(),[book])
 useEffect(()=>{const refresh=()=>void book.refresh();window.addEventListener('coni-refresh',refresh);return ()=>window.removeEventListener('coni-refresh',refresh)},[book])
 useEffect(()=>{
  try{theme(localStorage.getItem('coni-dark')==='1')}catch{}
  const click=(e:Event)=>{if(!(e.target as Element).closest('.popover'))open('')}
  const key=(e:KeyboardEvent)=>{
   if(e.key==='Escape'){open('');setConfirm(null)}
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();expand(false);show(false);requestAnimationFrame(()=>find.current?.focus())}
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();void book.flush()}
  }
  document.addEventListener('pointerdown',click);document.addEventListener('keydown',key)
  return ()=>{document.removeEventListener('pointerdown',click);document.removeEventListener('keydown',key)}
 },[book])
 const all=book.list()
 const inBin=all.filter(n=>n.trash).length
 const notes=all.filter(n=>n.trash===bin).sort((a,b)=>(!bin?Number(b.pin)-Number(a.pin):0)||(sort===t('Başlık (A-Z)')?a.title.localeCompare(b.title,t('tr-TR')):sort===t('En eski')?a.modified-b.modified:b.modified-a.modified))
 const current=notes.find(n=>n.id===id)
 const visible=notes.filter(n=>(filter<0||n.color===filter)&&(!query||norm(n.title).includes(norm(query.trim()))))
 useEffect(()=>{
  if(!current&&id)select('')
  if(!current)show(false)
  if(current?.id!==lastSelected.current){
   lastSelected.current=current?.id||''
   document.querySelector('.scroll')?.scrollTo(0,0)
   if(focusNext.current){title.current?.focus();focusNext.current=false}
  }
 },[current?.id,id])
 function update(changes:Partial<Note>,now=false){
  if(current)book.queue({...current,...changes},false,now)
 }
 function reset(){search('');setFilter(-1);open('')}
 function add(copy=false){
  if(!book.ready)return
  const original=copy?current:undefined
  const n:Note={id:uid(),title:original?((original.title||t('Başlıksız'))+t(' (kopya)')):'',body:original?original.body:'',pin:false,color:original?original.color:Math.max(0,filter),cover:!!original?.cover,trash:false,modified:Date.now(),rev:''}
  focusNext.current=true
  reset();setBin(false);select(n.id);show(true);book.queue(n,false,true)
  if(copy)message(t('Notun kopyası oluşturuldu.'))
 }
 function changeFolder(){
  setBin(!bin);select('');show(false);reset()
 }
 function move(){
  update({trash:!bin},true);show(false);open('');select('');expand(false)
  message(bin?t('Not geri yüklendi.'):t('Not çöp kutusuna taşındı.'))
 }
 async function download(){
  if(!current)return
  open('')
  const name=(current.title.trim().slice(0,50)||t('Not')).replace(/[^\p{L}\d -]/gu,'_')+'.txt'
  try{if(await saveDocument(name,'\uFEFF'+current.title+'\n\n'+plain(current.body)))message(t('Metin dosyası kaydedildi.'))}
  catch{message(t('Dosya kaydedilemedi.'))}
 }
 function pop(name:string){open(menu===name?'':name)}
 function group(label:string,list:Note[],pinned=false){
  return list.length?<section><h2>{pinned&&<Pin size={14}/>} {label}</h2>
   {list.map(n=>{
    return <button key={n.id} className={'row '+(n.id===current?.id?'selected':'')} onClick={()=>{select(n.id);show(true);open('')}}>
     <span className="rowtitle"><i style={{background:colors[n.color]}}/><b>{n.title||t('Başlıksız not')}</b><time>{stamp(n.modified)}</time></span>
    </button>
   })}
  </section>:null
 }
 const wc=current?plain(current.body).split(/\s+/).filter(Boolean).length:0
 const status=<button className="status" aria-label={book.status} title={online?t('Şimdi eşitle'):t('Cihaz kaydını kontrol et')} onClick={()=>book.refresh()}>{book.failed?<CloudOff/>:book.status===t('Kaydedildi')?<CloudCheck/>:<LoaderCircle className="spin"/>}<span>{!online&&book.status===t('Kaydedildi')?t('Kaydedildi'):book.status}</span></button>
 return <div className={'app '+(dark?'dark ':'')+(mobile?'mobile ':'')+(wide?'wide':'')}>
 <aside>
  <header className="brand"><img src="/favicon.svg" alt=""/><h1>{t('Notlarım')}</h1><button className="new" disabled={!book.ready} onClick={()=>add()}><Plus/>{t('Yeni not')}</button></header>
  <div className="searchbar">
   <label className="search"><Search/><input ref={find} placeholder={t('Başlıklarda ara')} aria-label={t('Başlıklarda ara')} value={query} onChange={e=>search(e.target.value)}/>{query&&<button aria-label={t('Aramayı temizle')} onClick={()=>search('')}><X size={17}/></button>}</label>
   <div className="popover"><Btn name={t('Sırala ve filtrele')} extra={'filter '+(menu==='sort'||filter>=0?'active':'')} action={()=>pop('sort')}><SlidersHorizontal/></Btn>
    {menu==='sort'&&<div className="menu"><strong>{t('Sıralama')}</strong>{[t('Son düzenlenen'),t('En eski'),t('Başlık (A-Z)')].map(s=><button key={s} onClick={()=>{order(s);open('')}}>{s}{sort===s&&<Check/>}</button>)}
     <strong>{t('Renk filtresi')}</strong><div className="swatches">{colors.map((c,i)=><button key={i} style={{background:c}} title={labels[i]} aria-label={labels[i]} onClick={()=>{setFilter(i===filter?-1:i);open('')}}>{filter===i&&<Check/>}</button>)}</div>
    </div>}
   </div>
  </div>
  {filter!==-1&&<button className="chip" onClick={()=>setFilter(-1)}>{labels[filter]} <X/></button>}
  <div className="list">
   {!book.ready?<div className="empty">{book.failed?<button onClick={()=>book.refresh()}><RefreshCw/> {t('Yeniden dene')}</button>:t('Notlar yükleniyor…')}</div>:
   !visible.length?<div className="empty">{query||filter!==-1?t('Eşleşen not bulunamadı.'):bin?t('Çöp kutusu boş.'):t('Henüz not yok.')}</div>:
   bin?group(t('Çöp kutusu'),visible):<>
   {group(t('Sabitlenenler'),visible.filter(n=>n.pin),true)}
   {group(visible.some(n=>n.pin)?t('Diğer notlar'):t('Tüm notlar'),visible.filter(n=>!n.pin))}
   </>}
  </div>
  <Tools ready={book.status===t('Kaydedildi')}/>
  <footer><button className={bin?'bin active':'bin'} onClick={changeFolder}>{bin?<><ChevronLeft/>{t('Notlara dön')}</>:<><Trash2/>{t('Çöp kutusu')} {inBin>0&&<span>{inBin}</span>}</>}</button>
   <button className="pinsettings" aria-label={t('PIN ayarları')} title={t('PIN ayarları')} onClick={()=>{if(book.status===t('Kaydedildi'))settings();else {void book.refresh();message(t('Kayıt tamamlanınca PIN ayarlarını tekrar aç.'))}}}><KeyRound/>PIN</button>
   <Btn name={t('Defteri kilitle')} action={()=>{void book.flush();lock()}}><LockKeyhole/></Btn>
   <Btn name={dark?t('Açık tema'):t('Koyu tema')} action={()=>{theme(!dark);try{localStorage.setItem('coni-dark',dark?'0':'1')}catch{}}}>{dark?<Sun/>:<Moon/>}</Btn>
  </footer>
 </aside>
 <main>
  <header className="top">
   <Btn name={t('Not listesi')} extra="back" action={()=>{select('');show(false);expand(false);void book.flush()}}><ChevronLeft/></Btn>
   <Btn name={wide?t('Notları göster'):t('Notları gizle')} extra="panel" action={()=>expand(!wide)}><PanelLeft/></Btn>
   <span className="sep panel"/>{status}
   <div className="spacer"/>
   {current&&(bin?<><button className="restore" onClick={move}><RotateCcw/>{t('Geri yükle')}</button><Btn name={t('Kalıcı olarak sil')} action={()=>setConfirm(current)}><Trash2/></Btn></>:<>
    <Btn name={current.pin?t('Sabitlemeyi kaldır'):t('Sabitle')} extra={current.pin?'pinned':''} action={()=>update({pin:!current.pin},true)}><Pin/></Btn>
    <div className="popover"><Btn name={t('Not rengi')} action={()=>pop('color')}><Palette/></Btn>
     {menu==='color'&&<div className="menu"><strong>{t('Not rengi')}</strong><div className="swatches">{colors.map((c,i)=><button key={c} style={{background:c}} aria-label={labels[i]} title={labels[i]} onClick={()=>{update({color:i},true);open('')}}>{i===current.color&&<Check/>}</button>)}</div></div>}
    </div>
    <Btn name={t('Çöp kutusuna taşı')} extra="delete" action={move}><Trash2/></Btn>
    <span className="sep"/>
    <div className="popover"><Btn name={t('Diğer seçenekler')} action={()=>pop('more')}><Ellipsis/></Btn>
     {menu==='more'&&<div className="menu more">
      <button onClick={()=>{update({cover:!current.cover});open('')}}>{current.cover?<ImageOff/>:<Picture/>}{current.cover?t('Kapağı kaldır'):t('Kapak ekle')}</button>
      <button onClick={()=>add(true)}><Copy/>{t('Kopyasını oluştur')}</button>
      <button onClick={download}><Download/>{t('Şifresiz metin kaydet')}</button>
      <button className="danger" onClick={move}><Trash2/>{t('Çöp kutusuna taşı')}</button>
     </div>}
    </div>
   </>)}
   {current&&<Btn name={t('Notu kapat')} extra="panel" action={()=>{select('');show(false);expand(false);open('');void book.flush()}}><X/></Btn>}
  </header>
  <div className="scroll">
   {!current?<div className="placeholder"><NotebookPen size={46}/>{!book.ready?book.failed?t('Defter okunamadı. Tekrar dene.'):t('Notlar yükleniyor…'):notes.length?t('Açmak için listeden bir not seç'):bin?t('Çöp kutusu boş'):t('Yeni bir notla başla')}{book.ready&&!notes.length?<button className="new" onClick={()=>bin?changeFolder():add()}>{bin?t('Notlara dön'):t('Yeni not')}</button>:book.failed&&<button className="new" onClick={()=>book.refresh()}>{t('Yeniden dene')}</button>}</div>:
   <article>
    {current.cover&&<div className="cover" aria-hidden="true"/>}
    <input ref={title} className="title" placeholder={t('Başlık')} readOnly={bin} aria-label={t('Not başlığı')} value={current.title} onChange={e=>update({title:e.target.value})} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();document.querySelector<HTMLElement>('.writing')?.focus()}}}/>
    <div className="meta"><CalendarDays/>{new Date(current.modified).toLocaleDateString(t('tr-TR'),{day:'numeric',month:'long',year:'numeric'})} <span>·</span> {shortTime(current.modified)} <span>·</span> {wc} {t('kelime')}</div>
    <Editor key={current.id} note={current} edit={update} onFocus={()=>open('')}/>
   </article>}
  </div>
 </main>
 {toast&&<div className="toast" role="status">{toast}<button aria-label={t('Kapat')} onClick={()=>tell('')}><X/></button></div>}
 {confirm&&<div className="shade" onClick={()=>setConfirm(null)}><div className="dialog" role="alertdialog" aria-label={t('Kalıcı olarak sil')} onClick={e=>e.stopPropagation()}><h3>{t('Not kalıcı olarak silinsin mi?')}</h3><p>“{confirm.title||t('Başlıksız not')}” {t('silindikten sonra geri yüklenemez.')}</p><div><button onClick={()=>setConfirm(null)} autoFocus>{t('Vazgeç')}</button><button className="danger" onClick={()=>{book.queue(confirm,true,true);show(false);setConfirm(null);select('');expand(false)}}>{t('Kalıcı olarak sil')}</button></div></div></div>}
 </div>
}
