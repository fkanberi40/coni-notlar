import {t} from './locale'
'use client'
import {useState,useLayoutEffect,useRef,useEffect} from 'react'
import {Bold,Italic,Underline,Strikethrough,List,ListOrdered,ListChecks,Undo2,Redo2,RemoveFormatting} from 'lucide-react'
import {Note} from './notes'
export function safeBody(raw:string){
 const template=document.createElement('template')
 template.innerHTML=raw
 function copy(from:Node,to:Node){
  for(const node of Array.from(from.childNodes)){
   if(node.nodeType===3)to.appendChild(document.createTextNode(node.textContent||''))
   else if(node instanceof HTMLElement){
    const tag=node.tagName.toLowerCase()
    if(!['b','strong','i','u','em','s','strike','br','p','div','ul','ol','li','span'].includes(tag)){copy(node,to);continue}
    const el=document.createElement(tag)
    if(tag==='ul'&&node.classList.contains('tasks'))el.className='tasks'
    if(tag==='li'&&node.dataset.done==='1')el.dataset.done='1'
    if(tag==='span'&&['line-through','underline'].includes(node.style.textDecorationLine))el.style.textDecorationLine=node.style.textDecorationLine
    copy(node,el);to.appendChild(el)
   }
  }
 }
 const out=document.createElement('div')
 copy(template.content,out)
 return out.innerHTML
}
export function plain(raw:string){
 const template=document.createElement('template')
 template.innerHTML=raw.replace(/<br\s*\/?>|<\/(?:div|p|li)>/gi,'\n')
 return (template.content.textContent||'').trim()
}
type Props={note:Note,edit:(changes:Partial<Note>)=>void,onFocus:()=>void}
export default function Editor({note,edit,onFocus}:Props){
 const box=useRef<HTMLDivElement>(null)
 const last=useRef<string|undefined>(undefined)
 const [active,setActive]=useState<string[]>([])
 const toolDefs=[
  ['bold',t('Kalın'),Bold],['italic',t('İtalik'),Italic],['underline',t('Altı çizili'),Underline],['strikeThrough',t('Üstü çizili'),Strikethrough],
  ['sep','',null],['insertUnorderedList',t('Madde işaretleri'),List],['insertOrderedList',t('Numaralı liste'),ListOrdered],['tasks',t('Kontrol listesi'),ListChecks],
  ['sep','',null],['removeFormat',t('Biçimi temizle'),RemoveFormatting],['spacer','',null],['undo',t('Geri al'),Undo2],['redo',t('Yinele'),Redo2]
 ] as const
 useLayoutEffect(()=>{
  if(note.body!==last.current){box.current!.innerHTML=safeBody(note.body);last.current=note.body}
 },[note.body])
 function currentList(){
  const n=window.getSelection()?.anchorNode
  const el=n?.nodeType===1?n as HTMLElement:n?.parentElement
  return el?.closest('ul,ol')
 }
 function state(){
  const inside=box.current?.contains(window.getSelection()?.anchorNode||null)
  const task=inside&&currentList()?.classList.contains('tasks')
  setActive(!inside?[]:toolDefs.filter(([k,,icon])=>icon&&(k==='tasks'?task:k==='insertUnorderedList'&&task?false:document.queryCommandState(k))).map(([k])=>k))
 }
 useEffect(()=>{document.addEventListener('selectionchange',state);return ()=>document.removeEventListener('selectionchange',state)},[])
 function save(){
  const raw=box.current!.innerHTML
  if(last.current!==raw){last.current=raw;edit({body:raw})}
 }
 function format(cmd:string){
  if(!box.current!.contains(getSelection()?.anchorNode||null))box.current!.focus()
  const list=currentList()
  if(cmd==='tasks'){
   if(list?.classList.contains('tasks'))document.execCommand('insertUnorderedList')
   else{
    if(list?.tagName!=='UL')document.execCommand('insertUnorderedList')
    currentList()?.classList.add('tasks')
   }
  }else if(cmd==='insertUnorderedList'&&list?.classList.contains('tasks'))list.classList.remove('tasks')
  else document.execCommand(cmd)
  save();state()
 }
 function toggle(li:HTMLElement){li.dataset.done=li.dataset.done==='1'?'0':'1';save()}
 return <>
  {!note.trash&&<div className="toolbar" role="toolbar" aria-label={t('Yazı biçimi')}>{toolDefs.map(([key,name,Icon],i)=>Icon?<button type="button" key={key} title={name} aria-label={name} className={active.includes(key)?'active':''} onMouseDown={e=>e.preventDefault()} onClick={()=>format(key)}><Icon/></button>:<span key={i} className={key}/>)}</div>}
  <div className="writing" data-placeholder={t('Notunu buraya yaz…')} ref={box} role="textbox" aria-multiline="true" aria-label={t('Not metni')} contentEditable={!note.trash} suppressContentEditableWarning spellCheck lang={t('tr-TR')} onFocus={onFocus}
   onInput={save} onPaste={e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))}} onDrop={e=>e.preventDefault()}
   onClick={e=>{const li=(e.target as Element).closest<HTMLElement>('.tasks li');if(!note.trash&&li&&e.clientX<=li.getBoundingClientRect().left+26){e.preventDefault();toggle(li)}}}
   onKeyDown={e=>{if(note.trash)return
    if(e.key==='Enter'&&currentList()?.classList.contains('tasks')){
     if(e.ctrlKey||e.metaKey){e.preventDefault();const node=getSelection()?.anchorNode;const li=(node instanceof HTMLElement?node:node?.parentElement)?.closest('li');if(li)toggle(li);return}
     requestAnimationFrame(()=>{if(!box.current)return;const n=getSelection()?.anchorNode;const li=(n instanceof HTMLElement?n:n?.parentElement)?.closest('li');if(li?.dataset.done==='1'){li.removeAttribute('data-done');save()}})
    }
   }}/>
 </>
}
