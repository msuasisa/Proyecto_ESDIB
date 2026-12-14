const fs = require('node:fs')
const path = require('node:path')

const publicacion = new Map()

function leerArchivo(nombre) {
  return publicacion.get(nombre) ?? fs.readFileSync(path.join(__dirname, nombre), 'utf8')
}

if (process.env.WEBSITE_SITE_NAME || process.env.NODE_ENV === 'production') {
  const paginas = fs.readdirSync(__dirname).filter(nombre => nombre.endsWith('.html'))
  for (const nombre of [...paginas, 'styles.css', 'web.js']) {
    publicacion.set(nombre, leerArchivo(nombre))
  }
}

module.exports = leerArchivo
