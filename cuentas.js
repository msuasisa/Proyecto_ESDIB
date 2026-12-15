const express = require('express')
const crypto = require('node:crypto')
const scrypt = require('node:util').promisify(crypto.scrypt)
const pagina = require('./pagina')
const { html } = require('./vistas')

const dosHoras = 2 * 60 * 60 * 1000
const diezMinutos = 10 * 60 * 1000

function aleatorio() {
  return crypto.randomBytes(32).toString('hex')
}

function huella(token) {
  return crypto.createHash('sha256').update(token).digest('hex')
}

function calcularClave(clave, sal) {
  const opciones = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }
  return scrypt(clave, sal, 64, opciones)
}

async function claveCorrecta(usuario, clave) {
  const sal = usuario?.sal || aleatorio()
  const calculada = await calcularClave(clave, sal)
  if (!usuario || !/^[a-f0-9]{128}$/.test(usuario.hash)) return false

  const guardada = Buffer.from(usuario.hash, 'hex')
  return crypto.timingSafeEqual(calculada, guardada)
}

function leerCookie(req, nombre) {
  const cookies = req.headers.cookie || ''
  const inicio = nombre + '='
  for (const parte of cookies.split(';')) {
    const cookie = parte.trim()
    if (cookie.startsWith(inicio)) return cookie.slice(inicio.length)
  }
  return ''
}

function cuentas(db, produccion) {
  const rutas = express.Router()
  const actual = db?.collection('ESDIB_2027')
  const anterior = db?.collection('usuarios')
  const usuariosLocales = new Map()
  const sesionesLocales = new Map()
  const intentos = new Map()

  const cookie = produccion ? '__Host-ors' : 'ors'
  const opciones = { httpOnly: true, secure: produccion, sameSite: 'lax', path: '/' }
  const formulario = express.urlencoded({ extended: false, limit: '4kb' })

  function buscarAnterior(correo) {
    if (!anterior) return null
    return anterior.findOne({
      _id: correo,
      sal: /^[a-f0-9]{64}$/,
      hash: /^[a-f0-9]{128}$/
    })
  }

  function mismoOrigen(req) {
    if (req.get('sec-fetch-site') === 'cross-site') return false
    const origen = req.get('origin')
    const protocolo = produccion ? 'https://' : 'http://'
    return !origen || origen === protocolo + req.get('host')
  }

  function limpiarCaducados(lista) {
    const ahora = Date.now()
    for (const [id, dato] of lista) {
      if (dato.fin <= ahora) lista.delete(id)
    }
  }

  function demasiadosIntentos(ip) {
    limpiarCaducados(intentos)
    if (!intentos.has(ip)) {
      intentos.set(ip, { total: 0, fin: Date.now() + diezMinutos })
    }
    const registro = intentos.get(ip)
    registro.total++
    return registro.total > 12
  }

  function validarFormulario(req, res, next) {
    if (produccion && !db) return res.sendStatus(503)

    const nombre = req.path === '/register' ? 'register' : 'login'
    const { email, password } = req.body || {}
    const correo = typeof email === 'string' ? email.trim().toLowerCase() : ''
    const correoValido = correo.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)
    const claveValida = typeof password === 'string' && password.length >= 10 && password.length <= 128

    if (!correoValido || !claveValida) {
      const mensaje = 'Revisa el correo y la longitud de la contraseña.'
      return res.status(400).send(pagina(nombre, { mensaje }))
    }
    if (demasiadosIntentos(req.ip)) {
      const mensaje = 'Espera diez minutos antes de volver a intentarlo.'
      return res.status(429).send(pagina(nombre, { mensaje }))
    }
    req.correo = correo
    next()
  }

  async function buscarSesion(token, coleccion) {
    if (!token) return null
    if (!coleccion) {
      const correo = sesionesLocales.get(token)?.correo
      return usuariosLocales.get(correo)
    }

    const sesion = { token: huella(token), fin: { $gt: new Date() } }
    const filtro = { sesiones: { $elemMatch: sesion } }
    return coleccion.findOne(filtro, { projection: { favoritas: 1 } })
  }

  async function iniciarSesion(req, res, coleccion) {
    const correo = req.correo
    const fin = Date.now() + dosHoras
    let token = aleatorio()
    if (coleccion && coleccion === anterior) token = 'anterior.' + token

    if (coleccion) {
      const sesion = { token: huella(token), fin: new Date(fin) }
      const ultimasCinco = { $each: [sesion], $slice: -5 }
      await coleccion.updateOne({ _id: correo }, { $push: { sesiones: ultimasCinco } })
    } else {
      sesionesLocales.delete(req.token)
      sesionesLocales.set(token, { correo, fin })
    }

    res.cookie(cookie, token, { ...opciones, maxAge: dosHoras })
    res.redirect(303, '/profile.html')
  }

  rutas.use(async (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    if (req.method === 'POST' && !mismoOrigen(req)) return res.sendStatus(403)

    limpiarCaducados(sesionesLocales)
    req.token = leerCookie(req, cookie)
    req.coleccion = req.token.startsWith('anterior.') ? anterior : actual
    req.usuario = await buscarSesion(req.token, req.coleccion)
    next()
  })

  rutas.get(['/login.html', '/register.html'], (req, res) => {
    if (req.usuario) return res.redirect('/profile.html')
    const nombre = req.path === '/register.html' ? 'register' : 'login'
    res.send(pagina(nombre))
  })

  rutas.get('/profile.html', (req, res) => {
    if (!req.usuario) return res.redirect('/login.html')
    res.send(pagina('profile', { correo: html(req.usuario._id) }))
  })

  function correoRepetido(res) {
    const mensaje = 'El correo ya está registrado. Inicia sesión.'
    return res.status(409).send(pagina('register', { mensaje }))
  }

  rutas.post('/register', formulario, validarFormulario, async (req, res) => {
    const correo = req.correo
    const sal = aleatorio()
    const clave = await calcularClave(req.body.password, sal)
    const usuario = {
      _id: correo,
      sal,
      hash: clave.toString('hex'),
      favoritas: [],
      sesiones: []
    }

    if (actual) {
      if (await buscarAnterior(correo)) return correoRepetido(res)
      try {
        await actual.insertOne(usuario)
      } catch (error) {
        if (error.code === 11000) return correoRepetido(res)
        throw error
      }
    } else {
      if (usuariosLocales.has(correo)) return correoRepetido(res)
      usuariosLocales.set(correo, usuario)
    }

    await iniciarSesion(req, res, actual)
  })

  rutas.post('/login', formulario, validarFormulario, async (req, res) => {
    const correo = req.correo
    const clave = req.body.password
    let usuario
    let coleccion = actual

    if (actual) usuario = await actual.findOne({ _id: correo })
    else usuario = usuariosLocales.get(correo)

    if (!await claveCorrecta(usuario, clave)) {
      const previo = await buscarAnterior(correo)
      if (!previo || !await claveCorrecta(previo, clave)) {
        const mensaje = 'Correo o contraseña incorrectos.'
        return res.status(401).send(pagina('login', { mensaje }))
      }
      coleccion = anterior
    }

    intentos.delete(req.ip)
    await iniciarSesion(req, res, coleccion)
  })

  rutas.post('/logout', async (req, res) => {
    if (req.usuario && req.coleccion) {
      const sesion = { token: huella(req.token) }
      await req.coleccion.updateOne({ _id: req.usuario._id }, { $pull: { sesiones: sesion } })
    }
    sesionesLocales.delete(req.token)
    res.clearCookie(cookie, opciones)
    res.redirect(303, '/')
  })

  rutas.get('/api/favoritas', (req, res) => {
    const conectado = Boolean(req.usuario)
    const favoritas = req.usuario?.favoritas || []
    res.json({ conectado, favoritas })
  })

  rutas.post('/api/favoritas', express.json({ limit: '1kb' }), async (req, res) => {
    if (!req.usuario) return res.sendStatus(401)

    const { id, guardar } = req.body || {}
    if (!Number.isSafeInteger(id) || id < 1 || typeof guardar !== 'boolean') {
      return res.sendStatus(400)
    }

    if (req.coleccion) {
      const filtro = { _id: req.usuario._id }
      if (guardar) {
        await req.coleccion.updateOne(filtro, { $addToSet: { favoritas: id } })
      } else {
        await req.coleccion.updateOne(filtro, { $pull: { favoritas: id } })
      }
    } else {
      const favoritas = req.usuario.favoritas
      if (guardar && !favoritas.includes(id)) favoritas.push(id)
      if (!guardar) req.usuario.favoritas = favoritas.filter(numero => numero !== id)
    }
    res.sendStatus(204)
  })

  return rutas
}

module.exports = cuentas
