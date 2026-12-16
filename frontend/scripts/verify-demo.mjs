import { copyFile, readFile, readdir, rm } from 'node:fs/promises'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const dir = 'dist-demo'
// Retira los recursos del proyecto inicial solo de la salida generada.
for (const icon of ['favicon.svg', 'icons.svg']) await rm(join(dir, icon), { force: true })
await copyFile('hosting/_headers', join(dir, '_headers'))
for (const name of await readdir(dir, { recursive: true })) {
  const relative = name.replaceAll('\\', '/')
  assert(/^(?:index\.html|devflow\.svg|_headers|assets(?:\/index-[\w-]+\.(?:js|css))?)$/.test(relative), 'Recurso fuera de la lista permitida')
  assert(!/(^|[\\/])\.env|\.(map|pem|key|pfx|dump)$/i.test(name), 'Archivo privado en el resultado')
  if (/\.(js|html|css)$/.test(name)) {
    const text = await readFile(join(dir, name), 'utf8')
    assert(!/localhost:5248|postgres(ql)?:\/\/|\.neon\.tech|\.onrender\.com/i.test(text), 'La demo contiene una referencia a infraestructura')
  }
}
const headers = await readFile(join(dir, '_headers'), 'utf8')
assert(headers.includes("connect-src 'none'") && headers.includes("frame-ancestors 'none'"))
console.log('Demo estática verificada')
