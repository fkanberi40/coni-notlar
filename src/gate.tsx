import {t,english} from './locale'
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
  <h1>{action==='change'?t('PIN değiştirildi'):action==='recover'?t('PIN sıfırlandı'):action==='renew'?t('Kod yenilendi'):t('Kurtarma kodun')}</h1>
  <p>{t('PIN’ini unutursan bu kodla yenileyebilirsin. Kodu not defterinin dışında, güvenli bir yerde sakla.')}</p>
  <div className="codecard">
   <code>{text.slice(0,19)}<br/>{text.slice(20)}</code>
   <button type="button" onClick={save}>{copied?<Check/>:<Copy/>}{copied?t('Kopyalandı'):t('Kodu kopyala')}</button>
  </div>
  {manual&&<div className="pinerror">{t('Kodu seçip elle kopyalayabilirsin.')}</div>}
  <p className="subtle">{t('Bu kod yalnızca şimdi gösterilir.')}{rotated?' '+t('Bu defterin önceki kodu iptal edildi. Eski yedeklerde değişiklik olmaz.'):''}</p>
  <button className="new" onClick={done}><Check/>{t('Kodu kaydettim')}</button>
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
   if(!/^[A-F0-9]{32}$/.test(clean(code))){say(t('32 karakterli kurtarma kodunu kontrol et.'));return}
   go('first');return
  }
  if(pin.length!==6)return
  if(step==='current'&&action==='change'){setProof(pin);go('first');return}
  if(step==='first'){
   if(action==='change'&&pin===proof){go('first',t('Yeni PIN, mevcut PIN’den farklı olmalı.'));return}
   remember(pin);go('repeat');return
  }
  if(step==='repeat'&&first!==pin){go('first',t('PIN’ler eşleşmedi. Yeniden belirle.'));return}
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
   if(res.status===429)go(retry,t('Çok fazla hatalı giriş.')+' '+Math.max(1,Math.ceil(data.retry/60))+' '+t('dakika sonra tekrar dene.'))
   else if((res.status===401||res.status===409)&&session)lock?.()
   else if(res.status===409){await check();say(t('Ayarlar değişti. Tekrar dene.'))}
   else if(res.status===403)go(retry,action==='recover'?t('Kurtarma kodu geçersiz. En son kaydettiğin kodu kullan.'):t('PIN hatalı. Tekrar dene.'))
   else throw Error()
  }catch{say(t('İşlem doğrulanamadı. Telefonda boş alan olduğundan emin ol. PIN’i değiştirdiysen yeni PIN ile giriş yapmayı dene.'))}
  finally{wait(false)}
 }
 const title=step==='code'?t('PIN’i sıfırla'):step==='current'?action==='renew'?t('Kodu yenile'):t('PIN’i değiştir'):step==='first'?action==='setup'?t('PIN oluştur') :t('Yeni PIN belirle'):step==='repeat'?t('PIN’i doğrula'):t('Not defterini aç')
 const prompt=step==='code'?t('Kaydettiğin kurtarma kodunu gir. Notların korunacak.'):step==='current'?action==='renew'?t('Yeni bir kurtarma kodu almak için mevcut PIN’ini gir. Önceki kod iptal edilecek.'):t('Önce mevcut 6 haneli PIN’ini gir.'):step==='first'?(action==='setup'?t('Yeni defter için 6 haneli PIN belirle veya yedeğini aç.'):t('Yeni 6 haneli PIN’ini gir.')):step==='repeat'?t('Onaylamak için aynı 6 haneyi tekrar gir.'):t('Notlarına erişmek için 6 haneli PIN’ini gir.')
 const label=step==='unlock'?t('Kilidi aç'):step==='current'&&action==='renew'?t('Kodu yenile'):step==='repeat'?action==='change'?t('PIN’i değiştir'):action==='recover'?t('PIN’i sıfırla'):t('PIN’i kaydet'):t('Devam et')
 return <div className="app gate"><div className="lockbox">
  <div className="lockscene"><div className="locklogo"><img src="/favicon.svg" alt=""/>{t('Notlarım')}</div></div>
  <div className="lockbody">
   {!receipt&&!session&&(step==='unlock'||step==='first'&&action==='setup')&&<button type="button" className="lang" disabled={busy} onClick={()=>{localStorage.setItem('coni-lang',english?'tr':'en');location.reload()}}>{english?'Türkçe':'English'}</button>}
   {receipt?<Recovery receipt={receipt} action={action} done={()=>enter(receipt.session)}/>:
    step==='check'?<div className="checking"><LoaderCircle className="spin"/> {t('Açılıyor…')}</div>:
    step==='error'?<>
     <h1>{t('Defter açılamadı')}</h1><p>{reason}</p>
     <button className="new" onClick={check}>{t('Tekrar dene')}</button>
    </>:step==='settings'?<>
     <h1>{t('PIN ayarları')}</h1><p>{online?t('Değişiklikler bağlı cihazlarda geçerli olur.'):t('Değişiklik bu cihazda geçerlidir. Eski yedekler eski PIN ile açılır. Eşitleme için yeni yedeği diğer cihazda aç.')}</p>
     <button className="securityChoice" onClick={()=>start('change')}><KeyRound/>{t('PIN’i değiştir')}</button>
     <button className="securityChoice" onClick={()=>start('renew')}><RefreshCw/>{t('Kurtarma kodunu yenile')}</button>
     <button className="restart" onClick={close}>{t('Notlara dön')}</button>
    </>:step==='unavailable'?<>
     <h1>{t('Kurtarma kodu yok')}</h1><p>{t('Henüz bir kurtarma kodu oluşturulmadı. İlk kodunu almak için mevcut PIN’inle giriş yapman gerekiyor.')}</p>
     <button className="new" onClick={()=>start('unlock')}>{t('Girişe dön')}</button>
    </>:<form onSubmit={submit} autoComplete="off">
     <h1>{title}</h1><p>{prompt}</p>
     {step==='code'?<input className="codeinput" type="password" autoComplete="off" spellCheck={false} aria-label={t('Kurtarma kodu')} placeholder={t('Kurtarma kodunu yapıştır')} maxLength={80} value={code} autoFocus readOnly={busy} onChange={e=>{setCode(e.target.value);say('')}}/>:
     <label className="digits" dir="ltr">
      <input ref={field} type="password" inputMode="numeric" autoComplete="off" aria-label={step==='repeat'?t('PIN tekrarı'):step==='current'?t('Mevcut PIN'):t('6 haneli PIN')} value={pin} maxLength={6} pattern="[0-9]{6}" autoFocus required readOnly={busy} onChange={e=>{change(e.target.value.replace(/[^0-9]/g,'').slice(0,6));say('')}}/>
      {Array.from({length:6},(_,i)=><span aria-hidden key={i} className={pin.length===i?'next':''}>{pin.length>i?'●':''}</span>)}
     </label>}
     {message&&<div className="pinerror" role="alert">{message}</div>}
     <button className="new" disabled={busy||(step==='code'?!code.trim():pin.length!==6)} type="submit">{busy?<LoaderCircle className="spin"/>:step==='unlock'?<LockKeyhole/>:<ShieldCheck/>}{busy?t('Kontrol ediliyor…'):label}</button>
     {step==='unlock'?<button className="restart" type="button" disabled={busy} onClick={()=>start('recover')}>{t('PIN’imi unuttum')}</button>:
      step==='repeat'&&action==='setup'?<button className="restart" type="button" disabled={busy} onClick={()=>go('first')}>{t('Baştan belirle')}</button>:
      action!=='setup'&&<button className="restart" type="button" disabled={busy} onClick={()=>session?go('settings'):start('unlock')}>{t('Vazgeç')}</button>}
    </form>}
    {!receipt&&step==='first'&&action==='setup'&&<><Import setup/><p className="subtle">{online?t('Bağlı cihazlar arasında eşitlenir.'):t('Notlar bu cihazda saklanır. Yedek için .coni veya kişisel HTML dosyanı seç.')}</p></>}
  </div>
 </div></div>
}
