function html(valor) {
  if (valor == null) return ''
  return String(valor)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function normalizar(texto) {
  const minusculas = String(texto).toLowerCase()
  return minusculas.normalize('NFD').replace(/\p{M}/gu, '')
}

function buscarReceta(recetas, id) {
  for (const receta of recetas) {
    if (String(receta.idReceta) === id) return receta
  }
  return null
}

function contieneTexto(receta, texto) {
  if (normalizar(receta.titulo).includes(texto)) return true
  if (normalizar(receta.descripcion).includes(texto)) return true

  for (const ingrediente of receta.ingredientes) {
    if (normalizar(ingrediente.nombre).includes(texto)) return true
  }
  return false
}

function alergenos(receta) {
  const lista = []
  for (const ingrediente of receta.ingredientes) {
    for (const nombre of ingrediente.alergenos || []) {
      if (!lista.includes(nombre)) lista.push(nombre)
    }
  }
  return lista
}

function filtrar(recetas, filtros) {
  const texto = normalizar(filtros.q || '').trim()
  const resultado = []

  for (const receta of recetas) {
    if (texto && !contieneTexto(receta, texto)) continue
    if (filtros.categoria && receta.categoria !== filtros.categoria) continue
    if (filtros.etiqueta && !receta.etiquetas.includes(filtros.etiqueta)) continue
    if (filtros.sin && alergenos(receta).includes(filtros.sin)) continue
    resultado.push(receta)
  }
  return resultado
}

function filtrarConsejos(consejos, tema) {
  if (!tema) return consejos
  return consejos.filter(consejo => consejo.tema === tema)
}

function racionesValidas(cantidad) {
  return Number.isInteger(cantidad) && cantidad >= 1 && cantidad <= 100
}

function ajustar(receta, raciones, consejos) {
  const copia = structuredClone(receta)
  copia.raciones = raciones
  copia.alergenos = alergenos(receta)

  for (const ingrediente of copia.ingredientes) {
    if (ingrediente.cantidad == null) continue
    const cantidad = ingrediente.cantidad * raciones / receta.raciones
    ingrediente.cantidad = Number(cantidad.toFixed(2))
  }

  copia.consejos = []
  for (const consejo of consejos) {
    if (receta.consejos.includes(consejo.idConsejo)) {
      copia.consejos.push(consejo)
    }
  }
  return copia
}

function enlace(receta) {
  return 'receta.html?id=' + Number(receta.idReceta)
}

const reloj = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
const corazon = '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M20.5 5.5a5.4 5.4 0 0 0-7.6 0L12 6.4l-.9-.9a5.4 5.4 0 0 0-7.6 7.7L12 21l8.5-7.8a5.5 5.5 0 0 0 0-7.7Z"/></svg>'
const nivel = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15a5 5 0 0 1 1-10 6 6 0 0 1 10 0 5 5 0 0 1 1 10v6H6zM6 17h12"/></svg>'

function foto(ruta) {
  const fotos = ['tortilla','tostada','yogur','barritas','nueces','agua']
  if (fotos.includes(ruta)) return '<span class="foto ' + ruta + '"></span>'
  return '<img class="foto" src="' + html(ruta || 'img/feta.jpg') + '" alt="">'
}

function guardar(receta) {
  return `<button type="button" class="like" data-id="${Number(receta.idReceta)}" aria-label="Guardar ${html(receta.titulo)} en favoritas" aria-pressed="false">${corazon}</button>`
}

function ficha(receta) {
  return `<span class="meta">${reloj} ${html(receta.tiempoMin)} min <i></i> ${nivel} ${html(receta.dificultad)}</span>`
}

function tarjeta(receta) {
  return `<article class="card" data-receta="${Number(receta.idReceta)}">
    <a href="${enlace(receta)}">
      <div class="picture">${foto(receta.imagen)}</div>
      <div class="caption">
        <h3>${html(receta.titulo)}</h3>${ficha(receta)}
      </div>
    </a>${guardar(receta)}
  </article>`
}

const fotosColecciones = {
  'Recetas fáciles': 'yogur',
  'Recetas saludables': 'img/ensalada.jpg',
  'Para el día a día': 'img/crema.jpg'
}

function coleccion(etiqueta) {
  const filtro = encodeURIComponent(etiqueta.nombre)
  const imagen = fotosColecciones[etiqueta.nombre] || etiqueta.icono
  return `<a class="tile" href="recetas.html?etiqueta=${filtro}">
    <div class="picture">${foto(imagen)}</div>
    <h3>${html(etiqueta.nombre)}</h3>
    <p>${html(etiqueta.descripcion)}</p>
  </a>`
}

function tarjetas(recetas) {
  let contenido = ''
  for (const receta of recetas) {
    contenido += tarjeta(receta)
  }
  return contenido
}

function inicio(datos) {
  const principal = buscarReceta(datos.recetas, '9') || datos.recetas[0]
  let portada = ''
  if (principal) {
    portada = `<a class="picture" href="${enlace(principal)}" aria-label="Ver ${html(principal.titulo)}">${foto(principal.imagen)}</a>`
  }

  const destacadas = datos.recetas.filter(receta => receta.destacada)
  destacadas.sort((a, b) => a.idReceta - b.idReceta)

  const orden = Object.keys(fotosColecciones)
  const etiquetas = datos.etiquetas.slice()
  etiquetas.sort((a, b) => orden.indexOf(a.nombre) - orden.indexOf(b.nombre))

  return {
    portada,
    destacadas: tarjetas(destacadas),
    colecciones: etiquetas.map(coleccion).join('')
  }
}

function filtros(parametros, campo, valores) {
  let enlaces = ''
  const opciones = new Set([''].concat(valores))

  for (const valor of opciones) {
    const url = new URLSearchParams(parametros)
    if (valor) url.set(campo, valor)
    else url.delete(campo)

    let activo = ''
    if ((parametros[campo] || '') === valor) activo = ' aria-current="true"'
    enlaces += `<a href="?${html(url)}"${activo}>${html(valor || 'Todas')}</a>`
  }
  return `<div class="filters">${enlaces}</div>`
}

function selector(parametros, campo, titulo, valores) {
  let opciones = `<option value="">${titulo}</option>`
  for (const valor of new Set(valores)) {
    const seleccionado = valor === parametros[campo] ? 'selected' : ''
    opciones += `<option ${seleccionado}>${html(valor)}</option>`
  }
  return `<select name="${campo}" aria-label="${titulo}">${opciones}</select>`
}

function recetasVista(datos, lista, parametros) {
  const categorias = ['Desayunos', 'Comidas', 'Cenas', 'Snacks']
  const excluir = []
  for (const receta of datos.recetas) {
    categorias.push(receta.categoria)
    for (const nombre of alergenos(receta)) excluir.push(nombre)
  }
  const etiquetas = []
  for (const etiqueta of datos.etiquetas) etiquetas.push(etiqueta.nombre)

  let campos = ''
  for (const nombre of ['categoria', 'q', 'favoritas']) {
    if (parametros[nombre]) {
      campos += `<input type="hidden" name="${nombre}" value="${html(parametros[nombre])}">`
    }
  }

  const total = lista.length
  const cantidad = total === 1 ? '1 receta' : total + ' recetas'
  const listado = `<div class="controls">
    ${filtros(parametros, 'categoria', categorias)}
    <form>${campos}
      ${selector(parametros, 'etiqueta', 'Colección', etiquetas)}
      ${selector(parametros, 'sin', 'Excluir alérgeno', excluir)}
      <button class="button">Aplicar</button>
    </form></div>
    <p class="results"><span id="cantidad">${cantidad}</span> <a href="recetas.html">Quitar filtros</a></p>
    <div class="grid">${tarjetas(lista)}</div>
    <p class="empty" ${total ? 'hidden' : ''}>No hay recetas con esos filtros.</p>`

  return { listado }
}

function consejo(dato) {
  return `<article class="card"><div class="picture">${foto(dato.imagen)}</div>
    <div class="caption"><span class="kicker">${html(dato.tema)}</span><h3>${html(dato.titulo)}</h3>
    <p>${html(dato.resumen)}</p><details><summary>Leer más</summary><p>${html(dato.contenido)}</p></details></div></article>`
}

function consejosVista(datos, lista, parametros) {
  const categorias = datos.consejos.map(dato => dato.tema)
  const botones = filtros(parametros, 'tema', categorias)
  let contenido = ''
  for (const dato of lista) contenido += consejo(dato)
  return { temas: botones + `<div class="grid">${contenido}</div>` }
}

function pasosReceta(receta) {
  const fotos = receta.fotosPasos || []
  let pasos = ''
  for (let i = 0; i < receta.pasos.length; i++) {
    let imagen = ''
    if (fotos[i]) imagen = `<img src="${html(fotos[i])}" alt="" loading="lazy">`

    pasos += `<li>
      <label><input type="checkbox" aria-label="Completar paso ${i + 1}"><span>${html(receta.pasos[i])}</span></label>
      ${imagen}
    </li>`
  }
  return pasos
}

function consejosReceta(consejos) {
  if (!consejos.length) return ''

  let textos = ''
  for (const consejo of consejos) {
    textos += `<p>${html(consejo.contenido)}</p>`
  }

  return `<section class="tips">
    <div class="picture">${foto(consejos[0].imagen)}</div>
    <div><h2>Consejos</h2>${textos}</div>
  </section>`
}

function botonRaciones(receta, cantidad, signo, accion) {
  if (!racionesValidas(cantidad)) return ''
  const url = enlace(receta) + '&amp;raciones=' + cantidad + '#cocinar'
  return `<a href="${url}" aria-label="${accion} una ración">${signo}</a>`
}

function ingredientesReceta(receta) {
  let lista = ''
  for (const ingrediente of receta.ingredientes) {
    let medida = 'al gusto'
    if (ingrediente.cantidad != null) {
      medida = ingrediente.cantidad + ' ' + ingrediente.unidad
    }
    lista += `<li>${html(ingrediente.nombre)} · ${html(medida)}</li>`
  }
  return lista
}

function otrasRecetas(recetas, receta) {
  const otras = []
  for (const otra of recetas) {
    if (otra.categoria !== receta.categoria) continue
    if (otra.idReceta !== receta.idReceta) otras.push(otra)
  }
  if (!otras.length) return ''

  const categoria = html(receta.categoria.toLowerCase())
  return `<details class="related">
    <summary>Más recetas de ${categoria}</summary>
    <div class="grid">${tarjetas(otras)}</div>
  </details>`
}

function detalle(datos, receta) {
  const cantidad = receta.raciones
  const menos = botonRaciones(receta, cantidad - 1, '−', 'Quitar')
  const mas = botonRaciones(receta, cantidad + 1, '+', 'Añadir')
  const texto = cantidad === 1 ? '1 ración' : cantidad + ' raciones'
  const titulo = html(receta.titulo)
  const declarados = receta.alergenos.join(', ') || 'Sin datos'

  const contenido = `<nav class="crumb band"><a href="recetas.html">← Recetas</a> › ${titulo}</nav>
    <section class="about">
      <div class="picture">${foto(receta.imagen)}${guardar(receta)}</div>
      <div><h1>${titulo}</h1>${ficha(receta)}
      <p>${html(receta.descripcion)}</p><small>${html(receta.etiquetas.join(' · '))}</small></div>
    </section>
    <section id="cocinar">
      <aside><h2>Ingredientes</h2>
      <div class="portions">${menos} ${texto} ${mas}</div>
      <ul>${ingredientesReceta(receta)}</ul>
      <small>Alérgenos declarados · ${html(declarados)}</small></aside>
      <div><h2>Pasos</h2><ol>${pasosReceta(receta)}</ol></div>
    </section>
    ${consejosReceta(receta.consejos)}
    ${otrasRecetas(datos.recetas, receta)}`

  return { detalle: contenido }
}

if (typeof module !== 'undefined') {
  module.exports = {
    html, inicio, recetasVista, consejosVista, detalle,
    buscarReceta, filtrar, filtrarConsejos, ajustar, racionesValidas
  }
}
