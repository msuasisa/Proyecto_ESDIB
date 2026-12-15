const express = require('express')
const fs = require('node:fs')
const path = require('node:path')
const { MongoClient } = require('mongodb')
const ejemplo = require('./datos')
const leerArchivo = require('./archivos')
const pagina = require('./pagina')
const vistas = require('./vistas')
const cuentas = require('./cuentas')

if (fs.existsSync('.env')) process.loadEnvFile()

const produccion = Boolean(process.env.WEBSITE_SITE_NAME || process.env.NODE_ENV === 'production')
const puerto = process.env.PORT || 3031
let cliente = null
let db = null

if (process.env.MONGODB_URI) {
  cliente = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
  db = cliente.db(process.env.MONGODB_DB || 'esdib')
}

function leerColeccion(nombre) {
  return db.collection(nombre).find({}, { projection: { _id: 0 } }).toArray()
}

function completarTostada(recetas) {
  const tostada = recetas.find(receta => receta.idReceta === 2)
  if (!tostada || tostada.imagen !== 'tostada' || tostada.pasos.length !== 2) return

  const nueva = ejemplo.recetas.find(receta => receta.idReceta === 2)
  tostada.imagen = nueva.imagen
  tostada.ingredientes = nueva.ingredientes
  tostada.pasos = nueva.pasos
  tostada.fotosPasos = nueva.fotosPasos
  tostada.descripcion = nueva.descripcion
}

async function cargar() {
  if (!db) {
    if (produccion) throw new Error('Falta MONGODB_URI')
    return ejemplo
  }

  const [recetas, consejos, etiquetas] = await Promise.all([
    leerColeccion('recetas'),
    leerColeccion('consejos'),
    leerColeccion('etiquetas')
  ])

  completarTostada(recetas)
  return { recetas, consejos, etiquetas }
}

async function importarColeccion(nombre, clave) {
  const coleccion = db.collection(nombre)
  await coleccion.createIndex({ [clave]: 1 }, { unique: true })

  for (const documento of ejemplo[nombre]) {
    const filtro = { [clave]: documento[clave] }
    await coleccion.updateOne(filtro, { $setOnInsert: documento }, { upsert: true })
  }
}

async function importar() {
  if (!db) throw new Error('Falta MONGODB_URI')
  await importarColeccion('recetas', 'idReceta')
  await importarColeccion('consejos', 'idConsejo')
  await importarColeccion('etiquetas', 'nombre')
  console.log('Importación terminada')
}

function servirArchivos(app) {
  app.use('/fonts', express.static(path.join(__dirname, 'fonts')))
  app.use('/img', express.static(path.join(__dirname, 'img')))

  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-cache')
    next()
  })

  app.get('/web.js', (req, res) => {
    res.type('js').send(leerArchivo('web.js'))
  })

  app.get('/styles.css', (req, res) => {
    res.type('css').send(leerArchivo('styles.css'))
  })

  app.get('/modern-normalize.css', (req, res) => {
    res.sendFile(path.join(__dirname, 'modern-normalize.css'))
  })
}

function crearApp(leer = cargar) {
  const app = express()
  app.set('json spaces', 2)
  app.disable('x-powered-by')
  servirArchivos(app)

  const enPruebas = leer !== cargar
  const rutasCuenta = ['/login.html', '/register.html', '/profile.html', '/login', '/register', '/logout', '/api/favoritas']
  if (enPruebas) {
    app.all(rutasCuenta, cuentas(null, false))
  } else {
    app.all(rutasCuenta, cuentas(db, produccion))
  }

  app.get('/sobrenosotros.html', (req, res) => {
    res.send(pagina('sobrenosotros'))
  })

  app.get('/platos/tostadahuevo.html', (req, res) => {
    res.redirect('/receta/2')
  })

  app.get(['/', '/index.html'], async (req, res) => {
    const datos = await leer()
    res.send(pagina('index', vistas.inicio(datos)))
  })

  app.get(['/recetas.html', '/api/recetas'], async (req, res) => {
    const datos = await leer()
    const lista = vistas.filtrar(datos.recetas, req.query)
    if (req.path.startsWith('/api/')) return res.json(lista)

    const campos = vistas.recetasVista(datos, lista, req.query)
    res.send(pagina('recetas', campos))
  })

  app.get(['/consejos.html', '/api/consejos'], async (req, res) => {
    const datos = await leer()
    const lista = vistas.filtrarConsejos(datos.consejos, req.query.tema)
    if (req.path.startsWith('/api/')) return res.json(lista)

    const campos = vistas.consejosVista(datos, lista, req.query)
    res.send(pagina('consejos', campos))
  })

  app.get(['/receta.html', '/receta/:id', '/api/recetas/:id'], async (req, res) => {
    const datos = await leer()
    const id = req.params.id ?? req.query.id ?? '1'
    const receta = vistas.buscarReceta(datos.recetas, id)
    if (!receta) return res.status(404).send('Receta no encontrada')

    const raciones = Number(req.query.raciones ?? receta.raciones)
    if (!vistas.racionesValidas(raciones)) {
      return res.status(400).send('Elige entre 1 y 100 raciones')
    }

    const resultado = vistas.ajustar(receta, raciones, datos.consejos)
    if (req.path.startsWith('/api/')) return res.json(resultado)

    const campos = vistas.detalle(datos, resultado)
    let contenido = pagina('receta', campos)
    if (req.params.id) {
      contenido = contenido.replace('<head>', '<head><base href="/">')
    }
    const titulo = vistas.html(receta.titulo)
    contenido = contenido.replace('<title>Receta', () => '<title>' + titulo)
    res.send(contenido)
  })

  app.use((error, req, res, next) => {
    console.error(error.name)
    res.status(503).send('No se han podido cargar los datos de ORS.')
  })

  return app
}

async function iniciar() {
  if (process.argv[2] === 'seed') {
    try {
      await importar()
    } catch {
      console.error('Comprueba la conexión, permisos e identificadores de Atlas.')
      process.exitCode = 1
    } finally {
      if (cliente) await cliente.close()
    }
    return
  }

  const app = crearApp()
  app.listen(puerto, () => {
    console.log('ORS en puerto', puerto, db ? 'MongoDB' : 'Sin MongoDB')
  })
}

if (require.main === module) iniciar()

module.exports = crearApp
