import {Import} from './transfer'
import {request,online} from './backend'
'use client'
import {useEffect,useRef,useState,FormEvent} from 'react'
import {LockKeyhole,LoaderCircle,ShieldCheck,KeyRound,RefreshCw,Copy,Check} from 'lucide-react'
export type Session={token:string,expires:number,draftKey:string}
type Action='setup'|'unlock'|'change'|'recover'|'renew'
type Step='check'|'error'|'settings'|'current'|'code'|'first'|'repeat'|'unlock'|'unavailable'
type Props={enter:(s:Session)=>void,session?:Session,close?:()=>void,lock?:()=>void}
type Receipt={code:string,session:Session}
const clean=(s:string)=>s.replace(/[\s-]/g,'').toUpperCase()
function Recovery({receipt,action,done}:{receipt:Receipt,action:Action,done:()=>void}){
 const [copied,copy]=useState(false)
 const [manual,help]=useState(false)
 const text=receipt.code.match(/.{4}/g)!.join('-')
 async function save(){
  try{await navigator.clipboard.writeText(text);copy(true);help(false)}
  catch{help(true)}
 }
 const rotated=['change','renew','recover'].includes(action)
 return <>
  <h1>{action==='change'?'PIN değiştirildi':action==='recover'?'PIN sıfırlandı':action==='renew'?'Kod yenilendi':'Kurtarma kodun'}</h1>
  <p>PIN’ini unutursan bu kodla yenileyebilirsin. Kodu not defterinin dışında, güvenli bir yerde sakla.</p>
  <div className="codecard">
   <code>{text.slice(0,19)}<br/>{text.slice(20)}</code>
   <button type="button" onClick={save}>{copied?<Check/>:<Copy/>}{copied?'Kopyalandı':'Kodu kopyala'}</button>
  </div>
  {manual&&<div className="pinerror">Kodu seçip elle kopyalayabilirsin.</div>}
  <p className="subtle">Bu kod yalnızca şimdi gösterilir.{rotated?' Bu defterin önceki kodu iptal edildi. Eski yedeklerde değişiklik olmaz.':''}</p>
  <button className="new" onClick={done}><Check/>Kodu kaydettim</button>
 </>
}
export default function Gate({enter,session,close,lock}:Props){
 const [step,setStep]=useState<Step>(session?'settings':'check')
 const [action,choose]=useState<Action>('unlock')
 const [pin,change]=useState('')
 const [first,remember]=useState('')
 const [proof,setProof]=useState('')
 const [code,setCode]=useState('')
 const [available,enable]=useState(false)
 const [message,say]=useState('')
 const [busy,wait]=useState(false)
 const [reason,explain]=useState('')
 const [receipt,issue]=useState<Receipt|null>(null)
 const field=useRef<HTMLInputElement>(null)
 function go(next:Step,msg=''){
  change('');say(msg);setStep(next)
  if(next!=='repeat')remember('')
  if(next!=='first'&&next!=='repeat'){setProof('');setCode('')}
 }
 function start(a:Action){
  choose(a)
  go(a==='setup'?'first':a==='unlock'?'unlock':a==='recover'?(available?'code':'unavailable'):'current')
 }
 async function check(){
  setStep('check')
  try{
   const r=await request('/api/lock',{cache:'no-store'})
   if(!r.ok)throw Error()
   const data=await r.json() as {setup:boolean,recovery:boolean}
   if(typeof data.setup!=='boolean')throw Error()
   enable(data.recovery);start(data.setup?'setup':'unlock')
  }catch(e){explain((e as Error).message);setStep('error')}
 }
 useEffect(()=>{if(!session)void check()},[session])
 useEffect(()=>{if(!receipt)field.current?.focus()},[step,receipt])
 async function submit(e:FormEvent){
  e.preventDefault()
  if(busy)return
  if(step==='code'){
   if(!/^[A-F0-9]{32}$/.test(clean(code))){say('32 karakterli kurtarma kodunu kontrol et.');return}
   go('first');return
  }
  if(pin.length!==6)return
  if(step==='current'&&action==='change'){setProof(pin);go('first');return}
  if(step==='first'){
   if(action==='change'&&pin===proof){go('first','Yeni PIN, mevcut PIN’den farklı olmalı.');return}
   remember(pin);go('repeat');return
  }
  if(step==='repeat'&&first!==pin){go('first','PIN’ler eşleşmedi. Yeniden belirle.');return}
  wait(true);say('')
  try{
   const res=await request('/api/lock',{method:'POST',headers:{'Content-Type':'application/json',...(session?{'x-notebook-session':session.token}:{})},body:JSON.stringify({action,pin,current:proof,code:clean(code)})})
   const data=await res.json() as Session & {code?:string,setup:boolean,retry:number}
   if(res.ok&&data.token&&data.draftKey){
    const {token,expires,draftKey}=data
    const next={token,expires,draftKey}
    remember('');change('');setCode('');setProof('')
    if(data.code)issue({code:data.code,session:next})
    else enter(next)
    return
   }
   const retry=action==='recover'?'code':session?'current':'unlock'
   if(res.status===429)go(retry,'Çok fazla hatalı giriş. '+Math.max(1,Math.ceil(data.retry/60))+' dakika sonra tekrar dene.')
   else if((res.status===401||res.status===409)&&session)lock?.()
   else if(res.status===409){await check();say('Ayarlar değişti. Tekrar dene.')}
   else if(res.status===403)go(retry,action==='recover'?'Kurtarma kodu geçersiz. En son kaydettiğin kodu kullan.':'PIN hatalı. Tekrar dene.')
   else throw Error()
  }catch{say('İşlem doğrulanamadı. Telefonda boş alan olduğundan emin ol. PIN’i değiştirdiysen yeni PIN ile giriş yapmayı dene.')}
  finally{wait(false)}
 }
 const title=step==='code'?'PIN’i sıfırla':step==='current'?action==='renew'?'Kodu yenile':'PIN’i değiştir':step==='first'?action==='setup'?'PIN oluştur' :'Yeni PIN belirle':step==='repeat'?'PIN’i doğrula':'Not defterini aç'
 const prompt=step==='code'?'Kaydettiğin kurtarma kodunu gir. Notların korunacak.':step==='current'?action==='renew'?'Yeni bir kurtarma kodu almak için mevcut PIN’ini gir. Önceki kod iptal edilecek.':'Önce mevcut 6 haneli PIN’ini gir.':step==='first'?(action==='setup'?'Yeni defter için 6 haneli PIN belirle veya yedeğini aç.':'Yeni 6 haneli PIN’ini gir.'):step==='repeat'?'Onaylamak için aynı 6 haneyi tekrar gir.':'Notlarına erişmek için 6 haneli PIN’ini gir.'
 const label=step==='unlock'?'Kilidi aç':step==='current'&&action==='renew'?'Kodu yenile':step==='repeat'?action==='change'?'PIN’i değiştir':action==='recover'?'PIN’i sıfırla':'PIN’i kaydet':'Devam et'
 return <div className="app gate"><div className="lockbox">
  <div className="lockscene"><div className="locklogo"><img src="/favicon.svg" alt=""/>Notlarım</div></div>
  <div className="lockbody">
   {receipt?<Recovery receipt={receipt} action={action} done={()=>enter(receipt.session)}/>:
    step==='check'?<div className="checking"><LoaderCircle className="spin"/> Açılıyor…</div>:
    step==='error'?<>
     <h1>Defter açılamadı</h1><p>{reason}</p>
     <button className="new" onClick={check}>Tekrar dene</button>
    </>:step==='settings'?<>
     <h1>PIN ayarları</h1><p>{online?'Değişiklikler bağlı cihazlarda geçerli olur.':'Değişiklik yalnızca bu telefonda geçerli olur. Eski yedekler eski PIN ile açılır.'}</p>
     <button className="securityChoice" onClick={()=>start('change')}><KeyRound/>PIN’i değiştir</button>
     <button className="securityChoice" onClick={()=>start('renew')}><RefreshCw/>Kurtarma kodunu yenile</button>
     <button className="restart" onClick={close}>Notlara dön</button>
    </>:step==='unavailable'?<>
     <h1>Kurtarma kodu yok</h1><p>Henüz bir kurtarma kodu oluşturulmadı. İlk kodunu almak için mevcut PIN’inle giriş yapman gerekiyor.</p>
     <button className="new" onClick={()=>start('unlock')}>Girişe dön</button>
    </>:<form onSubmit={submit} autoComplete="off">
     <h1>{title}</h1><p>{prompt}</p>
     {step==='code'?<input className="codeinput" type="password" autoComplete="off" spellCheck={false} aria-label="Kurtarma kodu" placeholder="Kurtarma kodunu yapıştır" maxLength={80} value={code} autoFocus readOnly={busy} onChange={e=>{setCode(e.target.value);say('')}}/>:
     <label className="digits" dir="ltr">
      <input ref={field} type="password" inputMode="numeric" autoComplete="off" aria-label={step==='repeat'?'PIN tekrarı':step==='current'?'Mevcut PIN':'6 haneli PIN'} value={pin} maxLength={6} pattern="[0-9]{6}" autoFocus required readOnly={busy} onChange={e=>{change(e.target.value.replace(/[^0-9]/g,'').slice(0,6));say('')}}/>
      {Array.from({length:6},(_,i)=><span aria-hidden key={i} className={pin.length===i?'next':''}>{pin.length>i?'●':''}</span>)}
     </label>}
     {message&&<div className="pinerror" role="alert">{message}</div>}
     <button className="new" disabled={busy||(step==='code'?!code.trim():pin.length!==6)} type="submit">{busy?<LoaderCircle className="spin"/>:step==='unlock'?<LockKeyhole/>:<ShieldCheck/>}{busy?'Kontrol ediliyor…':label}</button>
     {step==='unlock'?<button className="restart" type="button" disabled={busy} onClick={()=>start('recover')}>PIN’imi unuttum</button>:
      step==='repeat'&&action==='setup'?<button className="restart" type="button" disabled={busy} onClick={()=>go('first')}>Baştan belirle</button>:
      action!=='setup'&&<button className="restart" type="button" disabled={busy} onClick={()=>session?go('settings'):start('unlock')}>Vazgeç</button>}
    </form>}
    {!receipt&&step==='first'&&action==='setup'&&<><Import setup/><p className="subtle">{online?'Bağlı cihazlar arasında eşitlenir.':'Notlar bu telefonda saklanır. Yedek için .coni veya kişisel HTML dosyanı seç.'}</p></>}
  </div>
 </div></div>
}
