const { leerArchivo } = require('./archivos')

function pagina(nombre, campos = {}) {
  let contenido = leerArchivo(nombre + '.html')

  contenido = contenido.replace('<body ', '<body data-server ')
  contenido = contenido.replace('<script defer src="datos.js"></script>', '')
  contenido = contenido.replace('<script defer src="vistas.js"></script>', '')

  for (const id of Object.keys(campos)) {
    const marca = 'id="' + id + '">'
    contenido = contenido.replace(marca, () => marca + campos[id])
  }

  return contenido
}

function paginaReceta(ficha, titulo, rutaConId) {
  let contenido = pagina('receta', ficha)
  if (rutaConId) {
    contenido = contenido.replace('<head>', '<head><base href="/">')
  }
  return contenido.replace('<title>Receta', () => '<title>' + titulo)
}

module.exports = pagina
module.exports.receta = paginaReceta
