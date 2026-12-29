import fs from 'node:fs'
import {build} from 'esbuild'
import {createHash} from 'node:crypto'
const read=p=>fs.readFileSync(p,'utf8')
const asset=p=>'data:image/svg+xml;base64,'+fs.readFileSync(p).toString('base64')
const result=await build({entryPoints:['src/main.tsx'],bundle:true,write:false,minify:true,jsx:'automatic',target:'chrome88',define:{'process.env.NODE_ENV':'"production"'}})
const code=result.outputFiles[0].text.replaceAll('/favicon.svg',asset('favicon.svg')).replace(/<\/script/gi,'<\\/script')
const hash=createHash('sha256').update(code).digest('base64')
const css=read('src/globals.css').replaceAll('/lake.svg',asset('lake.svg'))
const licenses=['react','react-dom','lucide-react','scheduler'].map(n=>read('node_modules/'+n+'/LICENSE')).join('\n').replaceAll('--','—')
const html=`<!doctype html><html lang="tr" data-mode="offline"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><meta name="viewport" content="width=device-width,initial-scale=1,interactive-widget=resizes-content"><title>Coni Notlar</title><style>${css}</style></head><body><div id="root">Coni Notlar açılıyor… Bu ekran kalırsa Android System WebView bileşenini güncelle.</div><script>${code}</script><!--${licenses}--></body></html>`
fs.mkdirSync('assets',{recursive:true})
fs.writeFileSync('assets/index.html',html)
