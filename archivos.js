const fs = require('node:fs')
const path = require('node:path')

const produccion = process.env.WEBSITE_SITE_NAME || process.env.NODE_ENV === 'production'
const archivos = {}

function leerArchivo(nombre) {
  if (Object.hasOwn(archivos, nombre)) return archivos[nombre]
  return fs.readFileSync(path.join(__dirname, nombre), 'utf8')
}

if (produccion) {
  for (const nombre of fs.readdirSync(__dirname)) {
    if (nombre.endsWith('.html') || nombre === 'styles.css' || nombre === 'web.js') {
      archivos[nombre] = leerArchivo(nombre)
    }
  }
}

module.exports = leerArchivo
