const fs = require('node:fs')
const { MongoClient } = require('mongodb')
const ejemplo = require('./datos')

if (fs.existsSync('.env')) process.loadEnvFile()

const produccion = Boolean(process.env.WEBSITE_SITE_NAME || process.env.NODE_ENV === 'production')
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
  if (!tostada) return
  if (tostada.imagen !== 'tostada' || tostada.pasos.length !== 2) return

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

async function cerrar() {
  if (cliente) await cliente.close()
}

module.exports = { db, produccion, cargar, importar, cerrar }
