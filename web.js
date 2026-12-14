const page = document.body.dataset.page
const params = Object.fromEntries(new URLSearchParams(location.search))
const servidor = document.body.hasAttribute('data-server')

function vistaLocal() {
  if (['login','register','profile'].includes(page)) {
    location.replace('http://127.0.0.1:3031/' + page + '.html')
    return
  }
  document.querySelectorAll('.login').forEach(a => a.href = 'http://127.0.0.1:3031/profile.html')
  let campos = {}
  if (page === 'index') campos = inicio(catalogo)
  if (page === 'recetas') campos = recetasVista(catalogo, filtrar(recetas, params), params)
  if (page === 'consejos') campos = consejosVista(catalogo, consejos.filter(c => !params.tema || c.tema === params.tema), params)
  if (page === 'receta') {
    const receta = recetas.find(r => String(r.idReceta) === (params.id || '1'))
    if (receta) {
      const n = Number(params.raciones)
      const cantidad = Number.isInteger(n) && n > 0 && n <= 100 ? n : receta.raciones
      campos = detalle(catalogo, ajustar(receta, cantidad, consejos))
      document.title = receta.titulo + ' · Operación RS'
    } else {
      campos.detalle = '<p>Receta no encontrada. <a href="recetas.html">Volver al catálogo</a></p>'
    }
  }
  for (const [id, contenido] of Object.entries(campos)) {
    document.getElementById(id).innerHTML = contenido
  }
}

if (!servidor) vistaLocal()

if (page === 'recetas') {
  const form = document.querySelector('.search')
  form.elements.q.value = params.q || ''
  for (const key of ['categoria','etiqueta','sin','favoritas']) {
    if (!params[key]) continue
    const input = document.createElement('input')
    input.type = 'hidden'
    input.name = key
    input.value = params[key]
    form.append(input)
  }
  if (params.favoritas) {
    document.querySelector('h1').textContent = 'Mis favoritas'
    document.querySelector('.pagehead p').textContent = 'Recetas guardadas en este navegador.'
  }
}

let favoritas = new Set()
let conectado = false

async function cargarFavoritas() {
  if (servidor) {
    const respuesta = await fetch('/api/favoritas')
    if (!respuesta.ok) throw new Error()
    const cuenta = await respuesta.json()
    conectado = cuenta.conectado
    favoritas = new Set(cuenta.favoritas.map(String))
  }
  if (!conectado) {
    try { favoritas = new Set(JSON.parse(localStorage.getItem('ors-favoritas') || '[]')) } catch {}
  }
  if (page === 'recetas' && params.favoritas && conectado) {
    document.querySelector('.pagehead p').textContent = 'Recetas guardadas en tu cuenta.'
  }
  actualizar()
}

function actualizar() {
  document.querySelectorAll('.like').forEach(boton => {
    const guardada = favoritas.has(boton.dataset.id)
    boton.setAttribute('aria-pressed', guardada)
    boton.title = guardada ? 'Quitar de favoritas' : 'Guardar en favoritas'
  })
  if (page !== 'recetas' || !params.favoritas) return
  let total = 0
  document.querySelectorAll('[data-receta]').forEach(card => {
    card.hidden = !favoritas.has(card.dataset.receta)
    if (!card.hidden) total++
  })
  document.querySelector('#cantidad').textContent = total + (total === 1 ? ' receta' : ' recetas')
  const aviso = document.querySelector('.empty')
  aviso.hidden = total > 0
  if (!favoritas.size) aviso.textContent = 'Pulsa el corazón de una receta para guardarla aquí.'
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

async function cambiarFavorita(boton) {
  const id = boton.dataset.id
  const guardar = !favoritas.has(id)
  boton.disabled = true
  try {
    if (conectado) {
      const respuesta = await fetch('/api/favoritas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: Number(id), guardar })
      })
      if (!respuesta.ok) throw new Error()
    }
    const nuevas = new Set(favoritas)
    if (guardar) nuevas.add(id)
    else nuevas.delete(id)
    if (!conectado) localStorage.setItem('ors-favoritas', JSON.stringify([...nuevas]))
    favoritas = nuevas
    actualizar()
    document.getElementById('error-favoritas')?.remove()
  } catch {
    avisar('No se pudo guardar el cambio. Recarga la página y comprueba tu sesión.')
  } finally {
    boton.disabled = false
  }
}

const botones = document.querySelectorAll('.like')
if (botones.length || params.favoritas) {
  botones.forEach(boton => {
    boton.disabled = true
    boton.addEventListener('click', () => cambiarFavorita(boton))
  })
  cargarFavoritas()
    .then(() => botones.forEach(boton => boton.disabled = false))
    .catch(() => avisar('No se han podido cargar tus favoritas. Recarga la página.'))
}
