const express = require('express')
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

module.exports = { leerArchivo, servirArchivos }
