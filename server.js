const express = require('express')
const baseDatos = require('./baseDatos')
const archivos = require('./archivos')
const cuentas = require('./cuentas')
const pagina = require('./pagina')
const vistas = require('./vistas')

function crearApp(leerDatos = baseDatos.cargar) {
  const app = express()
  app.set('json spaces', 2)
  app.disable('x-powered-by')
  archivos.servirArchivos(app)

  if (leerDatos === baseDatos.cargar) {
    app.use(cuentas(baseDatos.db, baseDatos.produccion))
  } else {
    app.use(cuentas(null, false))
  }

  app.get(['/', '/index.html'], async (req, res) => {
    const datos = await leerDatos()
    const portada = vistas.inicio(datos)
    res.send(pagina('index', portada))
  })

  app.get('/sobrenosotros.html', (req, res) => {
    res.send(pagina('sobrenosotros'))
  })

  app.get(['/recetas.html', '/api/recetas'], async (req, res) => {
    const datos = await leerDatos()
    const recetas = vistas.filtrar(datos.recetas, req.query)

    if (req.path.startsWith('/api/')) return res.json(recetas)

    const listado = vistas.recetasVista(datos, recetas, req.query)
    res.send(pagina('recetas', listado))
  })

  app.get(['/receta.html', '/receta/:id', '/api/recetas/:id'], async (req, res) => {
    const datos = await leerDatos()
    const id = req.params.id ?? req.query.id ?? '1'
    const receta = vistas.buscarReceta(datos.recetas, id)
    if (!receta) return res.status(404).send('Receta no encontrada')

    const cantidad = Number(req.query.raciones ?? receta.raciones)
    if (!vistas.racionesValidas(cantidad)) {
      return res.status(400).send('Elige entre 1 y 100 raciones')
    }

    const ajustada = vistas.ajustar(receta, cantidad, datos.consejos)
    if (req.path.startsWith('/api/')) return res.json(ajustada)

    const ficha = vistas.detalle(datos, ajustada)
    res.send(pagina.receta(ficha, vistas.html(receta.titulo), req.params.id))
  })

  app.get('/platos/tostadahuevo.html', (req, res) => {
    res.redirect('/receta/2')
  })

  app.get(['/consejos.html', '/api/consejos'], async (req, res) => {
    const datos = await leerDatos()
    const consejos = vistas.filtrarConsejos(datos.consejos, req.query.tema)
    if (req.path.startsWith('/api/')) return res.json(consejos)

    const listado = vistas.consejosVista(datos, consejos, req.query)
    res.send(pagina('consejos', listado))
  })

  app.use((error, req, res, next) => {
    console.error(error.name)
    res.status(503).send('No se han podido cargar los datos de ORS.')
  })

  return app
}

if (require.main === module) {
  if (process.argv[2] === 'seed') {
    baseDatos.importar().catch(() => {
      console.error('Comprueba la conexión, permisos e identificadores de Atlas.')
      process.exitCode = 1
    }).finally(baseDatos.cerrar)
  } else {
    const puerto = process.env.PORT || 3031
    const app = crearApp()
    app.listen(puerto, () => console.log('ORS en puerto', puerto))
  }
}

module.exports = crearApp
