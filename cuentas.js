const express = require('express')
const pagina = require('./pagina')
const { html } = require('./vistas')
const { crearSesiones, crearUsuario, claveCorrecta } = require('./sesiones')

function cuentas(db, produccion) {
  const rutas = express.Router()
  const actual = db?.collection('ESDIB_2027')
  const anterior = db?.collection('usuarios')
  const usuariosLocales = new Map()
  const sesion = crearSesiones(actual, anterior, usuariosLocales, produccion)
  const leerFormulario = express.urlencoded({ extended: false, limit: '4kb' })
  const formulario = [sesion.comprobar, leerFormulario, sesion.validarFormulario]

  async function buscarUsuario(correo) {
    if (!db) return usuariosLocales.get(correo)
    return actual.findOne({ _id: correo })
  }

  function buscarAnterior(correo) {
    if (!anterior) return null
    return anterior.findOne({
      _id: correo,
      sal: /^[a-f0-9]{64}$/,
      hash: /^[a-f0-9]{128}$/
    })
  }

  async function registrar(usuario) {
    const correo = usuario._id
    if (!db) {
      if (usuariosLocales.has(correo)) return false
      usuariosLocales.set(correo, usuario)
      return true
    }

    if (await buscarAnterior(correo)) return false
    try {
      await actual.insertOne(usuario)
      return true
    } catch (error) {
      if (error.code === 11000) return false
      throw error
    }
  }

  rutas.get('/register.html', sesion.comprobar, (req, res) => {
    if (req.usuario) return res.redirect('/profile.html')
    res.send(pagina('register'))
  })

  rutas.post('/register', formulario, async (req, res) => {
    const usuario = await crearUsuario(req.correo, req.body.password)
    const registrado = await registrar(usuario)
    if (!registrado) {
      const mensaje = 'El correo ya está registrado. Inicia sesión.'
      return res.status(409).send(pagina('register', { mensaje }))
    }

    await sesion.iniciar(req, res, actual)
  })

  rutas.get('/login.html', sesion.comprobar, (req, res) => {
    if (req.usuario) return res.redirect('/profile.html')
    res.send(pagina('login'))
  })

  rutas.post('/login', formulario, async (req, res) => {
    const clave = req.body.password
    const usuario = await buscarUsuario(req.correo)
    if (await claveCorrecta(usuario, clave)) {
      return sesion.iniciar(req, res, actual)
    }

    const antiguo = await buscarAnterior(req.correo)
    if (antiguo && await claveCorrecta(antiguo, clave)) {
      return sesion.iniciar(req, res, anterior)
    }

    const mensaje = 'Correo o contraseña incorrectos.'
    res.status(401).send(pagina('login', { mensaje }))
  })

  rutas.get('/profile.html', sesion.comprobar, (req, res) => {
    if (!req.usuario) return res.redirect('/login.html')
    const correo = html(req.usuario._id)
    res.send(pagina('profile', { correo }))
  })

  rutas.post('/logout', sesion.comprobar, sesion.cerrar)

  rutas.get('/api/favoritas', sesion.comprobar, (req, res) => {
    const conectado = Boolean(req.usuario)
    const favoritas = req.usuario?.favoritas || []
    res.json({ conectado, favoritas })
  })

  rutas.post('/api/favoritas', sesion.comprobar, express.json({ limit: '1kb' }), async (req, res) => {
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
