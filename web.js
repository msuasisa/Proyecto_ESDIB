const paginaActual = document.body.dataset.page
const parametros = Object.fromEntries(new URLSearchParams(location.search))
const servidor = document.body.hasAttribute('data-server')
const verFavoritas = paginaActual === 'recetas' && Boolean(parametros.favoritas)
let favoritas = []
let conectado = false

function recetaLocal() {
  const receta = buscarReceta(recetas, parametros.id || '1')
  if (!receta) {
    return { detalle: '<p>Receta no encontrada. <a href="recetas.html">Volver al catálogo</a></p>' }
  }

  let cantidad = Number(parametros.raciones)
  if (!racionesValidas(cantidad)) cantidad = receta.raciones

  document.title = receta.titulo + ' · Operación RS'
  const resultado = ajustar(receta, cantidad, consejos)
  return detalle(catalogo, resultado)
}

function vistaLocal() {
  const direccion = 'http://127.0.0.1:3031/'
  if (['login', 'register', 'profile'].includes(paginaActual)) {
    location.replace(direccion + paginaActual + '.html')
    return
  }

  for (const enlace of document.querySelectorAll('.login')) {
    enlace.href = direccion + 'profile.html'
  }

  let campos = {}
  if (paginaActual === 'index') {
    campos = inicio(catalogo)
  } else if (paginaActual === 'recetas') {
    const lista = filtrar(recetas, parametros)
    campos = recetasVista(catalogo, lista, parametros)
  } else if (paginaActual === 'consejos') {
    const lista = filtrarConsejos(consejos, parametros.tema)
    campos = consejosVista(catalogo, lista, parametros)
  } else if (paginaActual === 'receta') {
    campos = recetaLocal()
  }

  for (const id of Object.keys(campos)) {
    document.getElementById(id).innerHTML = campos[id]
  }
}

function prepararBuscador() {
  const formulario = document.querySelector('.search')
  formulario.elements.q.value = parametros.q || ''

  for (const nombre of ['categoria', 'etiqueta', 'sin', 'favoritas']) {
    if (!parametros[nombre]) continue

    const campo = document.createElement('input')
    campo.type = 'hidden'
    campo.name = nombre
    campo.value = parametros[nombre]
    formulario.append(campo)
  }

  if (verFavoritas) document.querySelector('h1').textContent = 'Mis favoritas'
}

function favoritasDelNavegador() {
  try {
    const guardadas = localStorage.getItem('ors-favoritas')
    const lista = JSON.parse(guardadas)
    if (!Array.isArray(lista)) return []
    return lista.map(String)
  } catch {
    return []
  }
}

async function cargarFavoritas() {
  if (!servidor) return favoritasDelNavegador()

  const respuesta = await fetch('/api/favoritas')
  if (!respuesta.ok) throw new Error()

  const cuenta = await respuesta.json()
  conectado = cuenta.conectado
  if (conectado) return cuenta.favoritas.map(String)

  return favoritasDelNavegador()
}

function actualizarCorazones() {
  for (const boton of document.querySelectorAll('.like')) {
    const guardada = favoritas.includes(boton.dataset.id)
    boton.setAttribute('aria-pressed', guardada)
    boton.title = guardada ? 'Quitar de favoritas' : 'Guardar en favoritas'
  }
  if (verFavoritas) mostrarMisFavoritas()
}

function mostrarMisFavoritas() {
  const descripcion = document.querySelector('.pagehead p')
  if (conectado) descripcion.textContent = 'Recetas guardadas en tu cuenta.'
  else descripcion.textContent = 'Recetas guardadas en este navegador.'

  let total = 0
  for (const tarjeta of document.querySelectorAll('[data-receta]')) {
    tarjeta.hidden = !favoritas.includes(tarjeta.dataset.receta)
    if (!tarjeta.hidden) total++
  }

  document.querySelector('#cantidad').textContent = total === 1 ? '1 receta' : total + ' recetas'
  const aviso = document.querySelector('.empty')
  aviso.hidden = total > 0
  if (favoritas.length === 0) {
    aviso.textContent = 'Pulsa el corazón de una receta para guardarla aquí.'
  }
}

function avisar(mensaje) {
  let aviso = document.getElementById('error-favoritas')
  if (!aviso) {
    aviso = document.createElement('p')
    aviso.id = 'error-favoritas'
    aviso.setAttribute('role', 'alert')
    document.querySelector('main').prepend(aviso)
  }
  aviso.textContent = mensaje
}

async function guardarEnCuenta(id, guardar) {
  const respuesta = await fetch('/api/favoritas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: Number(id), guardar })
  })
  if (!respuesta.ok) throw new Error()
}

async function cambiarFavorita(boton) {
  const id = boton.dataset.id
  const guardar = !favoritas.includes(id)
  boton.disabled = true

  try {
    if (conectado) await guardarEnCuenta(id, guardar)

    let lista
    if (guardar) lista = favoritas.concat(id)
    else lista = favoritas.filter(numero => numero !== id)

    if (!conectado) localStorage.setItem('ors-favoritas', JSON.stringify(lista))
    favoritas = lista
    actualizarCorazones()
    const aviso = document.getElementById('error-favoritas')
    if (aviso) aviso.remove()
  } catch {
    avisar('No se pudo guardar el cambio. Recarga la página y comprueba tu sesión.')
  } finally {
    boton.disabled = false
  }
}

async function prepararFavoritas() {
  const botones = document.querySelectorAll('.like')
  if (!botones.length && !verFavoritas) return
  for (const boton of botones) boton.disabled = true

  try {
    favoritas = await cargarFavoritas()
    actualizarCorazones()
    for (const boton of botones) {
      boton.disabled = false
      boton.addEventListener('click', () => cambiarFavorita(boton))
    }
  } catch {
    avisar('No se han podido cargar tus favoritas. Recarga la página.')
  }
}

if (!servidor) vistaLocal()
if (paginaActual === 'recetas') prepararBuscador()
prepararFavoritas()
