const express = require('express')
const { randomBytes, createHash, scrypt, timingSafeEqual } = require('node:crypto')
const derivar = require('node:util').promisify(scrypt)
const pagina = require('./pagina')
const { html } = require('./vistas')

const huella = token => createHash('sha256').update(token).digest('hex')
const aleatorio = () => randomBytes(32).toString('hex')
const duracion = 2 * 60 * 60 * 1000

async function calcular(clave, sal) {
  return derivar(clave, sal, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 })
}

async function claveCorrecta(usuario, clave) {
  const hash = await calcular(clave, usuario?.sal || aleatorio())
  return Boolean(usuario && /^[a-f0-9]{128}$/.test(usuario.hash)
    && timingSafeEqual(hash, Buffer.from(usuario.hash, 'hex')))
}

module.exports = function cuentas(db, produccion) {
  const rutas = express.Router()
  const usuarios = new Map()
  const sesiones = new Map()
  const intentos = new Map()
  const opciones = { httpOnly: true, secure: produccion, sameSite: 'lax', path: '/' }
  const cookie = produccion ? '__Host-ors' : 'ors'
  const actual = db?.collection('ESDIB_2027')
  const anterior = db?.collection('usuarios')

  function buscarAnterior(correo) {
    return anterior?.findOne({ _id: correo, sal: /^[a-f0-9]{64}$/, hash: /^[a-f0-9]{128}$/ })
  }

  function formulario(registro, mensaje = '') {
    return pagina(registro ? 'register' : 'login', { mensaje })
  }

  rutas.use(async (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    const ahora = Date.now()
    for (const [id, sesion] of sesiones) {
      if (sesion.fin <= ahora) sesiones.delete(id)
    }
    const token = (req.headers.cookie || '').split(/; */).find(c => c.startsWith(cookie + '='))
    req.token = token?.slice(cookie.length + 1)
    req.coleccion = req.token?.startsWith('anterior.') ? anterior : actual
    if (req.token && req.coleccion) {
      const filtro = { sesiones: { $elemMatch: { token: huella(req.token), fin: { $gt: new Date() } } } }
      const cuenta = await req.coleccion.findOne(filtro, { projection: { favoritas: 1 } })
      req.correo = cuenta?._id
      req.favoritas = cuenta?.favoritas
    } else {
      req.correo = sesiones.get(req.token)?.correo
      req.favoritas = usuarios.get(req.correo)?.favoritas
    }
    if (req.method === 'POST' && (req.get('sec-fetch-site') === 'cross-site'
      || (req.get('origin') && req.get('origin') !== (produccion ? 'https://' : 'http://') + req.get('host')))) {
      return res.sendStatus(403)
    }
    next()
  })

  rutas.get(['/login.html', '/register.html'], (req, res) => {
    if (req.correo) return res.redirect('/profile.html')
    res.send(formulario(req.path === '/register.html'))
  })

  rutas.get('/profile.html', (req, res) => {
    if (!req.correo) return res.redirect('/login.html')
    res.send(pagina('profile', { correo: html(req.correo) }))
  })

  rutas.get('/api/favoritas', (req, res) => {
    res.json({ conectado: Boolean(req.correo), favoritas: req.favoritas || [] })
  })

  rutas.post('/api/favoritas', express.json({ limit: '1kb' }), async (req, res) => {
    if (!req.correo) return res.sendStatus(401)
    const { id, guardar } = req.body || {}
    if (!Number.isSafeInteger(id) || id < 1 || typeof guardar !== 'boolean') return res.sendStatus(400)
    if (req.coleccion) {
      const cambio = guardar ? { $addToSet: { favoritas: id } } : { $pull: { favoritas: id } }
      await req.coleccion.updateOne({ _id: req.correo }, cambio)
    } else {
      const favoritas = new Set(req.favoritas)
      if (guardar) favoritas.add(id)
      else favoritas.delete(id)
      usuarios.get(req.correo).favoritas = [...favoritas]
    }
    res.sendStatus(204)
  })

  rutas.post('/logout', async (req, res) => {
    if (req.coleccion && req.correo) {
      await req.coleccion.updateOne({ _id: req.correo }, { $pull: { sesiones: { token: huella(req.token) } } })
    }
    sesiones.delete(req.token)
    res.clearCookie(cookie, opciones)
    res.redirect(303, '/')
  })

  rutas.post(['/login', '/register'], express.urlencoded({ extended: false, limit: '4kb' }), async (req, res) => {
    if (produccion && !db) return res.sendStatus(503)
    const registro = req.path === '/register'
    const error = (estado, texto) => res.status(estado).send(formulario(registro, texto))
    const { email, password } = req.body || {}
    const correo = typeof email === 'string' ? email.trim().toLowerCase() : ''
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) || correo.length > 254
      || typeof password !== 'string' || password.length < 10 || password.length > 128) {
      return error(400, 'Revisa el correo y la longitud de la contraseña.')
    }

    const ahora = Date.now()
    for (const [ip, dato] of intentos) {
      if (dato.fin <= ahora) intentos.delete(ip)
    }
    const limite = intentos.get(req.ip) || { total: 0, fin: ahora + 600000 }
    intentos.set(req.ip, limite)
    if (++limite.total > 12) return error(429, 'Espera diez minutos antes de volver a intentarlo.')

    let coleccion = actual
    if (registro) {
      const sal = aleatorio()
      const hash = (await calcular(password, sal)).toString('hex')
      const usuario = { _id: correo, sal, hash, favoritas: [], sesiones: [] }
      const duplicado = () => error(409, 'El correo ya está registrado. Inicia sesión.')
      if (coleccion) {
        try {
          if (await buscarAnterior(correo)) return duplicado()
          await coleccion.insertOne(usuario)
        } catch (e) {
          if (e.code === 11000) return duplicado()
          throw e
        }
      } else {
        if (usuarios.has(correo)) return duplicado()
        usuarios.set(correo, usuario)
      }
    } else {
      const usuario = coleccion ? await coleccion.findOne({ _id: correo }) : usuarios.get(correo)
      if (!await claveCorrecta(usuario, password)) {
        const previo = await buscarAnterior(correo)
        if (!previo || !await claveCorrecta(previo, password)) {
          return error(401, 'Correo o contraseña incorrectos.')
        }
        coleccion = anterior
      }
      intentos.delete(req.ip)
    }

    sesiones.delete(req.token)
    const token = (coleccion && coleccion === anterior ? 'anterior.' : '') + aleatorio()
    if (coleccion) {
      const sesion = { token: huella(token), fin: new Date(Date.now() + duracion) }
      await coleccion.updateOne({ _id: correo }, {
        $push: { sesiones: { $each: [sesion], $slice: -5 } }
      })
    } else {
      sesiones.set(token, { correo, fin: Date.now() + duracion })
    }
    res.cookie(cookie, token, { ...opciones, maxAge: duracion })
    res.redirect(303, '/profile.html')
  })

  return rutas
}
