import test from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'

const bundle = await build({
  entryPoints: ['src/portable.ts'], bundle: true, write: false,
  platform: 'node', format: 'esm'
})
const {createVault, openVault} = await import(
  'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64')
)

test('PIN must contain exactly six digits', async () => {
  for (const pin of ['12345', '1234567', 'abc123']) {
    await assert.rejects(createVault([], pin))
  }
})

test('saved notes reopen with the PIN or recovery code', async () => {
  const notes = [{id:'1', rev:'a', title:'Örnek', body:'İstanbul 🌊', modified:1,
    color:0, pin:false, trash:false, cover:false}]
  const {vault, code} = await createVault(notes, '012345')
  const saved = JSON.parse(JSON.stringify(vault))
  assert.deepEqual((await openVault(saved, '012345')).notes, notes)
  assert.deepEqual((await openVault(saved, code, true)).notes, notes)
  await assert.rejects(openVault(saved, '999999'))
})
