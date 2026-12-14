const leerArchivo = require('./archivos')

function pagina(nombre, campos = {}) {
  const plantilla = leerArchivo(nombre + '.html')
  return plantilla.replace('<body ', '<body data-server ')
    .replace(/<script defer src="(?:datos|vistas)\.js"><\/script>\s*/g, '')
    .replace(/<(div|p)([^>]*?)id="(\w+)"><\/\1>/g, (original, tipo, attrs, id) =>
      Object.hasOwn(campos, id) ? '<' + tipo + attrs + 'id="' + id + '">' + campos[id] + '</' + tipo + '>' : original)
}

module.exports = pagina

