const fs = require('node:fs')
const path = require('node:path')

function pagina(nombre, campos = {}) {
  const archivo = path.join(__dirname, nombre + '.html')
  const plantilla = fs.readFileSync(archivo, 'utf8')
  return plantilla.replace('<body ', '<body data-server ')
    .replace(/<script defer src="(?:datos|vistas)\.js"><\/script>\s*/g, '')
    .replace(/<(div|p)([^>]*?)id="(\w+)"><\/\1>/g, (original, tipo, attrs, id) =>
      Object.hasOwn(campos, id) ? '<' + tipo + attrs + 'id="' + id + '">' + campos[id] + '</' + tipo + '>' : original)
}

module.exports = pagina

