import test from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
const {outputFiles}=await build({entryPoints:['src/sync.ts'],bundle:true,write:false,platform:'node',format:'esm'})
const {reconcile,channel}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const initial={id:'one',title:'Note',rev:'start'}
const a={...initial,rev:'pc'}, b={...initial,rev:'phone'}
const base=[['one','start']]
test('one-sided edit travels in either direction',()=>{
 assert.deepEqual(reconcile([a],[initial],base),[a])
 assert.deepEqual(reconcile([initial],[b],base),[b])
})
test('simultaneous edits retain both versions across retries',()=>{
 const both=reconcile([a],[b],base)
 assert.deepEqual(both.map(n=>n.rev),['pc','phone'])
 assert.deepEqual(reconcile(both,[b],base),both)
})
test('missing local copy cannot erase remote notes',()=>{
 assert.deepEqual(reconcile([],[b],base),[b])
 assert.deepEqual(reconcile([a],[],base),[a])
})
test('reject stale challenges, wrong direction and unrelated notebooks',async()=>{
 const peer=await channel('ab'.repeat(32))
 const other=await channel('cd'.repeat(32))
 const packet=await peer.seal({kind:'push',challenge:'fresh',notes:[a]})
 assert.deepEqual((await peer.open(packet,'fresh','push')).notes,[a])
 await assert.rejects(peer.open(packet,'old','push'))
 await assert.rejects(peer.open(packet,'fresh','reply'))
 await assert.rejects(other.open(packet,'fresh','push'))
})
