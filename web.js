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
try {
  favoritas = new Set(JSON.parse(localStorage.getItem('ors-favoritas') || '[]'))
} catch {}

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

actualizar()
document.querySelectorAll('.like').forEach(boton => {
  boton.addEventListener('click', () => {
    const id = boton.dataset.id
    if (favoritas.has(id)) favoritas.delete(id)
    else favoritas.add(id)
    try { localStorage.setItem('ors-favoritas', JSON.stringify([...favoritas])) } catch {}
    actualizar()
  })
})
