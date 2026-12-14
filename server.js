const express = require('express')
const fs = require('node:fs')
const path = require('node:path')
const { MongoClient } = require('mongodb')
const ejemplo = require('./datos')
const leerArchivo = require('./archivos')
const pagina = require('./pagina')
const vistas = require('./vistas')

if (fs.existsSync('.env')) process.loadEnvFile()
const uri = process.env.MONGODB_URI
const cliente = uri && new MongoClient(uri, { serverSelectionTimeoutMS: 5000 })
const db = cliente && cliente.db(process.env.MONGODB_DB || 'esdib')

async function cargar() {
  if (!db) {
    if (process.env.NODE_ENV === 'production' || process.env.WEBSITE_SITE_NAME) {
      throw new Error('Falta MONGODB_URI')
    }
    return ejemplo
  }
  const [recetas, consejos, etiquetas] = await Promise.all(
    Object.keys(ejemplo).map(nombre => db.collection(nombre).find({}, { projection: { _id: 0 } }).toArray())
  )
  const tostada = recetas.find(r => r.idReceta === 2 && r.imagen === 'tostada' && r.pasos.length === 2)
  if (tostada) {
    const { imagen, ingredientes, pasos, fotosPasos, descripcion } = ejemplo.recetas.find(r => r.idReceta === 2)
    Object.assign(tostada, { imagen, ingredientes, pasos, fotosPasos, descripcion })
  }
  return { recetas, consejos, etiquetas }
}

async function importar() {
  if (!db) throw new Error('Falta MONGODB_URI')
  const claves = { recetas: 'idReceta', consejos: 'idConsejo', etiquetas: 'nombre' }
  for (const [nombre, clave] of Object.entries(claves)) {
    const coleccion = db.collection(nombre)
    await coleccion.createIndex({ [clave]: 1 }, { unique: true })
    for (const fila of ejemplo[nombre]) {
      await coleccion.updateOne({ [clave]: fila[clave] }, { $setOnInsert: fila }, { upsert: true })
    }
  }
  console.log('Importación terminada')
}

function crearApp(leer = cargar) {
  const app = express()
  app.disable('x-powered-by')
  app.use('/fonts', express.static(path.join(__dirname, 'fonts')))
  app.use('/img', express.static(path.join(__dirname, 'img')))
  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-cache')
    next()
  })
  app.get('/web.js', (req, res) => res.type('js').send(leerArchivo('web.js')))
  app.get('/styles.css', (req, res) => res.type('css').send(leerArchivo('styles.css')))
  app.get('/modern-normalize.css', (req, res) => res.sendFile(path.join(__dirname, 'modern-normalize.css')))
  const produccion = Boolean(process.env.WEBSITE_SITE_NAME || process.env.NODE_ENV === 'production')
  const cuentas = require('./cuentas')(leer === cargar ? db : null, produccion && leer === cargar)
  app.all(['/login.html', '/register.html', '/profile.html', '/login', '/register', '/logout', '/api/favoritas'], cuentas)
  app.get('/sobrenosotros.html', (req, res) => res.send(pagina('sobrenosotros')))
  app.get('/platos/tostadahuevo.html', (req, res) => res.redirect('/receta/2'))

  app.use(async (req, res, next) => {
    res.locals.datos = await leer()
    next()
  })

  app.get(['/', '/index.html'], (req, res) => res.send(pagina('index', vistas.inicio(res.locals.datos))))
  app.get(['/recetas.html', '/api/recetas'], (req, res) => {
    const datos = res.locals.datos
    const lista = vistas.filtrar(datos.recetas, req.query)
    if (req.path.startsWith('/api/')) return res.json(lista)
    res.send(pagina('recetas', vistas.recetasVista(datos, lista, req.query)))
  })
  app.get(['/consejos.html', '/api/consejos'], (req, res) => {
    const datos = res.locals.datos
    const lista = datos.consejos.filter(c => !req.query.tema || c.tema === req.query.tema)
    if (req.path.startsWith('/api/')) return res.json(lista)
    res.send(pagina('consejos', vistas.consejosVista(datos, lista, req.query)))
  })
  app.get(['/receta.html', '/receta/:id', '/api/recetas/:id'], (req, res) => {
    const datos = res.locals.datos
    const receta = datos.recetas.find(r => String(r.idReceta) === (req.params.id ?? req.query.id ?? "1"))
    if (!receta) return res.status(404).send('Receta no encontrada')
    const cantidad = Number(req.query.raciones ?? receta.raciones)
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 100) {
      return res.status(400).send('Elige entre 1 y 100 raciones')
    }
    const detalle = vistas.ajustar(receta, cantidad, datos.consejos)
    if (req.path.startsWith('/api/')) return res.json(detalle)
    let contenido = pagina('receta', vistas.detalle(datos, detalle))
    if (req.params.id) contenido = contenido.replace('<head>', '<head><base href="/">')
    res.send(contenido.replace('<title>Receta', () => '<title>' + vistas.html(receta.titulo)))
  })
  app.use((error, req, res, next) => {
    console.error(error.name)
    res.status(503).send('No se han podido cargar los datos de ORS.')
  })
  return app
}

if (require.main === module) {
  if (process.argv[2] === 'seed') {
    importar().catch(() => {
      console.error('Comprueba la conexión, permisos e identificadores de Atlas.')
      process.exitCode = 1
    }).finally(() => cliente?.close())
  } else {
    const puerto = process.env.PORT || 3031
    crearApp().listen(puerto, () => console.log('ORS en puerto', puerto, db ? 'MongoDB' : 'Sin MongoDB'))
  }
}

module.exports = crearApp
