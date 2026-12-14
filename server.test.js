const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const crearApp = require('./server')
const datos = require('./datos')
let servidor
let pedir

before(async () => {
  servidor = crearApp(async () => datos).listen(0, '127.0.0.1')
  await require('node:events').once(servidor, 'listening')
  pedir = (ruta, opciones) => fetch('http://127.0.0.1:' + servidor.address().port + ruta, opciones)
})
after(() => servidor.close())

test('Las cinco páginas se sirven sin scripts incrustados ni variables pendientes', async () => {
  for (const ruta of ['/', '/recetas.html', '/receta/1', '/consejos.html', '/sobrenosotros.html']) {
    const respuesta = await pedir(ruta)
    assert.equal(respuesta.status, 200)
    const texto = await respuesta.text()
    assert.doesNotMatch(texto, /{{|<script(?! defer src="web.js">)|<!--|undefined/i)
    assert.equal(texto.match(/<body\b/g).length, 1)
    for (const [,src] of texto.matchAll(/src="([^"]+)"/g)) {
      const url = new URL(src, new URL("/", respuesta.url))
      assert.equal((await pedir(url.pathname)).status, 200, src)
    }
  }
})

test('Búsqueda por ingrediente sin tildes y filtros combinados', async () => {
  const ruta = '/api/recetas?q=platano&categoria=Desayunos&etiqueta=Recetas%20f%C3%A1ciles'
  assert.equal((await (await pedir(ruta)).json()).length, 1)
  assert.deepEqual(await (await pedir(ruta + '&sin=Gluten')).json(), [])
})

test('Raciones, alérgenos y consejos relacionados', async () => {
  const receta = await (await pedir('/api/recetas/1?raciones=3')).json()
  assert.equal(receta.ingredientes[0].cantidad, 6)
  assert.deepEqual(receta.alergenos, ['Huevo'])
  assert.equal(receta.consejos.length, 2)
  assert.equal((await (await pedir('/api/consejos?tema=Bienestar')).json()).length, 2)
})

test('Errores y archivos privados', async () => {
  for (const ruta of ['/receta/90','/.env','/server.js','/.git/config']) {
    assert.equal((await pedir(ruta)).status, 404)
  }
  assert.equal((await pedir('/receta/1?raciones=-1')).status, 400)
  assert.doesNotMatch(await (await pedir('/recetas.html?q=%22%3E%3Cscript%3E')).text(), /<script>/)
})

test('Registro, perfil privado, cierre e inicio de sesión', async () => {
  const base = 'http://127.0.0.1:' + servidor.address().port
  const clave = 'Ejemplo-local-123'
  const enviar = (ruta, password = clave, cookie = '') => fetch(base + ruta, {
    method: 'POST', redirect: 'manual', headers: { cookie, origin: base },
    body: new URLSearchParams({ email: 'demo@example.org', password })
  })
  const perfil = cookie => fetch(base + '/profile.html', { headers: { cookie }, redirect: 'manual' })
  assert.equal((await perfil('')).headers.get('location'), '/login.html')
  assert.equal((await enviar('/register', 'corta')).status, 400)
  const alta = await enviar('/register')
  assert.equal(alta.status, 303)
  const cabecera = alta.headers.get('set-cookie')
  assert.match(cabecera, /HttpOnly/)
  const cookie = cabecera.split(';')[0]
  assert.match(await (await perfil(cookie)).text(), /demo@example.org/)
  assert.equal((await enviar('/register')).status, 409)
  assert.equal((await enviar('/logout', clave, cookie)).status, 303)
  assert.equal((await perfil(cookie)).status, 302)
  assert.equal((await enviar('/login', 'clave-incorrecta')).status, 401)
  const acceso = await enviar('/login')
  assert.equal(acceso.status, 303)
  assert.equal((await perfil(acceso.headers.get('set-cookie').split(';')[0])).status, 200)
})


test('Las favoritas son privadas y se conservan al volver a entrar', async () => {
  const clave = 'clave-local-prueba'
  async function entrar(ruta, email) {
    const r = await pedir(ruta, { method: 'POST', body: new URLSearchParams({ email, password: clave }), redirect: 'manual' })
    assert.equal(r.status, 303)
    return r.headers.get('set-cookie').split(';')[0]
  }
  const leer = async cookie => (await pedir('/api/favoritas', { headers: { cookie } })).json()
  const cambiar = (cookie, guardar) => pedir('/api/favoritas', {
    method: 'POST', headers: { cookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: 1, guardar })
  })
  assert.equal((await cambiar('', true)).status, 401)
  const primera = await entrar('/register', 'prueba1@example.org')
  assert.equal((await cambiar(primera, true)).status, 204)
  await cambiar(primera, true)
  assert.deepEqual(await leer(primera), { conectado: true, favoritas: [1] })
  const segunda = await entrar('/register', 'prueba2@example.org')
  assert.deepEqual(await leer(segunda), { conectado: true, favoritas: [] })
  await pedir('/logout', { method: 'POST', headers: { cookie: primera }, redirect: 'manual' })
  assert.equal((await cambiar(primera, false)).status, 401)
  const nueva = await entrar('/login', 'prueba1@example.org')
  assert.deepEqual((await leer(nueva)).favoritas, [1])
  await cambiar(nueva, false)
  assert.deepEqual((await leer(nueva)).favoritas, [])
})

test('La portada muestra las colecciones y las tres recetas destacadas', async () => {
  const portada = await (await pedir('/')).text()
  assert.equal(portada.match(/class="tile"/g).length, 3)
  assert.equal(portada.match(/class="card"/g).length, 3)
  assert.match(portada, /Explorar otras recetas/)
})

test('La tostada mantiene sus cinco fotos en orden al cambiar las raciones', async () => {
  const receta = await (await pedir('/api/recetas/2?raciones=4')).json()
  assert.equal(receta.ingredientes.find(i => i.nombre === 'Tomate').cantidad, 2)
  assert.equal(receta.pasos.length, 5)
  const pagina = await (await pedir('/receta/2?raciones=4')).text()
  const fotos = Array.from(pagina.matchAll(/src="(img\/pasos\/[^"]+)"/g), m => m[1])
  assert.equal(fotos.length, 5)
  for (const [indice, foto] of fotos.entries()) {
    assert.equal(foto, 'img/pasos/paso' + (indice + 1) + 'tostada.png')
    assert.equal((await pedir('/' + foto)).status, 200)
  }
  assert.doesNotMatch(await (await pedir('/receta/1')).text(), /img\/pasos\//)
})

test('Las imágenes y destacadas mantienen el orden aunque Atlas devuelva los datos al revés', () => {
  const inicio = require('./vistas').inicio
  assert.deepEqual(inicio({
    recetas: [...datos.recetas].reverse(),
    etiquetas: [...datos.etiquetas].reverse()
  }), inicio(datos))
})

test('Un correo registrado en las dos versiones mantiene separadas las sesiones y favoritas', async t => {
  const { scryptSync } = require('node:crypto')
  const email = 'compatibilidad@example.org'
  const cuentas = {}
  function documento(clave, id) {
    const sal = 'a'.repeat(64)
    const hash = scryptSync(clave, sal, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }).toString('hex')
    return { _id: email, sal, hash, favoritas: [id] }
  }
  const db = {
    collection(nombre) {
      return {
        findOne(filtro) {
          const usuario = cuentas[nombre]
          if (filtro._id) return usuario?._id === filtro._id ? usuario : null
          const token = filtro.sesiones.$elemMatch.token
          return usuario?.sesiones?.some(s => s.token === token) ? usuario : null
        },
        updateOne(filtro, cambio) {
          const usuario = cuentas[nombre]
          if (cambio.$push) usuario.sesiones = cambio.$push.sesiones.$each
          if (cambio.$pull) usuario.sesiones = usuario.sesiones.filter(s => s.token !== cambio.$pull.sesiones.token)
        }
      }
    }
  }
  const app = require('express')()
  app.use(require('./cuentas')(db, true))
  const prueba = app.listen(0, '127.0.0.1')
  t.after(() => prueba.close())
  await require('node:events').once(prueba, 'listening')
  const base = 'http://127.0.0.1:' + prueba.address().port
  const enviar = (ruta, password, cookie = '') => fetch(base + ruta, {
    method: 'POST', redirect: 'manual', headers: { cookie },
    body: new URLSearchParams({ email: email.toUpperCase(), password })
  })
  const favoritas = async cookie => (await fetch(base + '/api/favoritas', { headers: { cookie } })).json()
  cuentas.usuarios = documento('clave-anterior', 1)
  assert.equal((await enviar('/register', 'clave-distinta')).status, 409)
  cuentas.ESDIB_2027 = documento('clave-actual', 2)
  assert.equal((await enviar('/login', 'clave-distinta')).status, 401)
  const entrar = async clave => {
    const respuesta = await enviar('/login', clave)
    assert.equal(respuesta.status, 303)
    const cabecera = respuesta.headers.get('set-cookie')
    assert.match(cabecera, /^__Host-ors=.*; Secure/)
    return cabecera.split(';')[0]
  }
  const previa = await entrar('clave-anterior')
  const actual = await entrar('clave-actual')
  assert.deepEqual(await favoritas(previa), { conectado: true, favoritas: [1] })
  assert.deepEqual(await favoritas(actual), { conectado: true, favoritas: [2] })
  await enviar('/logout', '', previa)
  assert.equal((await favoritas(previa)).conectado, false)
  assert.equal((await favoritas(actual)).conectado, true)
  assert.deepEqual((await favoritas(await entrar('clave-anterior'))).favoritas, [1])
})
