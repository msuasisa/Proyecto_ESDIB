const crypto = require('node:crypto')
const scrypt = require('node:util').promisify(crypto.scrypt)
const pagina = require('./pagina')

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
  let sal = aleatorio()
  if (usuario && usuario.sal) sal = usuario.sal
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

async function crearUsuario(correo, contraseña) {
  const sal = aleatorio()
  const clave = await calcularClave(contraseña, sal)
  return {
    _id: correo,
    sal,
    hash: clave.toString('hex'),
    favoritas: [],
    sesiones: []
  }
}

function crearSesiones(actual, anterior, usuariosLocales, produccion) {
  const sesionesLocales = new Map()
  const intentos = new Map()

  const cookie = produccion ? '__Host-ors' : 'ors'
  const opciones = { httpOnly: true, secure: produccion, sameSite: 'lax', path: '/' }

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
    if (produccion && !actual) return res.sendStatus(503)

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
      const sesion = sesionesLocales.get(token)
      if (!sesion) return null
      return usuariosLocales.get(sesion.correo)
    }

    const sesion = { token: huella(token), fin: { $gt: new Date() } }
    const filtro = { sesiones: { $elemMatch: sesion } }
    return coleccion.findOne(filtro, { projection: { favoritas: 1 } })
  }

  async function iniciar(req, res, coleccion) {
    if (req.path === '/login') intentos.delete(req.ip)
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

  async function comprobar(req, res, next) {
    res.set('Cache-Control', 'no-store')
    if (req.method === 'POST' && !mismoOrigen(req)) return res.sendStatus(403)

    limpiarCaducados(sesionesLocales)
    req.token = leerCookie(req, cookie)
    req.coleccion = actual
    if (req.token.startsWith('anterior.')) req.coleccion = anterior
    req.usuario = await buscarSesion(req.token, req.coleccion)
    next()
  }

  async function cerrar(req, res) {
    if (req.usuario && req.coleccion) {
      const sesion = { token: huella(req.token) }
      await req.coleccion.updateOne({ _id: req.usuario._id }, { $pull: { sesiones: sesion } })
    }
    sesionesLocales.delete(req.token)
    res.clearCookie(cookie, opciones)
    res.redirect(303, '/')
  }

  return { comprobar, validarFormulario, iniciar, cerrar }
}

module.exports = { crearSesiones, crearUsuario, claveCorrecta }
