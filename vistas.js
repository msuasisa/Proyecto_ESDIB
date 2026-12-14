function html(valor) {
  return String(valor ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

const unir = lista => lista.join('')
const unicos = lista => [...new Set(lista)]
const normalizar = texto => String(texto).toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
const alergenos = r => unicos(r.ingredientes.flatMap(i => i.alergenos || []))
const enlace = r => 'receta.html?id=' + Number(r.idReceta)

function filtrar(recetas, { q = '', categoria, etiqueta, sin }) {
  const texto = normalizar(q).trim()
  return recetas.filter(r => {
    const campos = [r.titulo, r.descripcion, ...r.ingredientes.map(i => i.nombre)]
    return campos.some(c => normalizar(c).includes(texto))
      && (!categoria || r.categoria === categoria)
      && (!etiqueta || r.etiquetas.includes(etiqueta))
      && (!sin || !alergenos(r).includes(sin))
  })
}

function ajustar(receta, raciones, consejos) {
  const ingredientes = receta.ingredientes.map(i => ({
    ...i, cantidad: i.cantidad == null ? null : Number((i.cantidad * raciones / receta.raciones).toFixed(2))
  }))
  return {
    ...receta, ingredientes, raciones, alergenos: alergenos(receta),
    consejos: consejos.filter(c => receta.consejos.includes(c.idConsejo))
  }
}

const reloj = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
const corazon = '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M20.5 5.5a5.4 5.4 0 0 0-7.6 0L12 6.4l-.9-.9a5.4 5.4 0 0 0-7.6 7.7L12 21l8.5-7.8a5.5 5.5 0 0 0 0-7.7Z"/></svg>'
const nivel = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15a5 5 0 0 1 1-10 6 6 0 0 1 10 0 5 5 0 0 1 1 10v6H6zM6 17h12"/></svg>'

function foto(ruta) {
  const fotos = ['tortilla','tostada','yogur','barritas','nueces','agua']
  if (fotos.includes(ruta)) return '<span class="foto ' + ruta + '"></span>'
  return '<img class="foto" src="' + html(ruta || 'img/feta.jpg') + '" alt="">'
}

function guardar(r) {
  return `<button type="button" class="like" data-id="${Number(r.idReceta)}" aria-label="Guardar ${html(r.titulo)} en favoritas" aria-pressed="false">${corazon}</button>`
}

function ficha(r) {
  return `<span class="meta">${reloj} ${html(r.tiempoMin)} min <i></i> ${nivel} ${html(r.dificultad)}</span>`
}

function tarjeta(r) {
  return `<article class="card" data-receta="${Number(r.idReceta)}">
    <a href="${enlace(r)}">
      <div class="picture">${foto(r.imagen)}</div>
      <div class="caption">
        <h3>${html(r.titulo)}</h3>${ficha(r)}
      </div>
    </a>${guardar(r)}
  </article>`
}

const fotosColecciones = new Map([
  ['Recetas fáciles', 'yogur'],
  ['Recetas saludables', 'img/ensalada.jpg'],
  ['Para el día a día', 'img/crema.jpg']
])

function coleccion(etiqueta) {
  const filtro = encodeURIComponent(etiqueta.nombre)
  return `<a class="tile" href="recetas.html?etiqueta=${filtro}">
    <div class="picture">${foto(fotosColecciones.get(etiqueta.nombre) || etiqueta.icono)}</div>
    <h3>${html(etiqueta.nombre)}</h3>
    <p>${html(etiqueta.descripcion)}</p>
  </a>`
}

function inicio({ recetas, etiquetas }) {
  const r = recetas.find(r => r.idReceta === 9) || recetas[0]
  const destacadas = recetas.filter(receta => receta.destacada).sort((a, b) => a.idReceta - b.idReceta)
  const orden = [...fotosColecciones.keys()]
  const ordenadas = [...etiquetas].sort((a, b) => orden.indexOf(a.nombre) - orden.indexOf(b.nombre))
  return {
    portada: !r ? '' : `<a class="picture" href="${enlace(r)}" aria-label="Ver ${html(r.titulo)}">${foto(r.imagen)}</a>`,
    destacadas: destacadas.map(tarjeta).join(''),
    colecciones: ordenadas.map(coleccion).join('')
  }
}

function filtros(query, clave, valores) {
  return '<div class="filters">' + unir(['', ...unicos(valores)].map(valor => {
    const params = new URLSearchParams(query)
    if (valor) params.set(clave, valor)
    else params.delete(clave)
    const actual = (query[clave] || '') === valor ? ' aria-current="true"' : ''
    return `<a href="?${html(params)}"${actual}>${html(valor || 'Todas')}</a>`
  })) + '</div>'
}

function selector(query, clave, titulo, valores) {
  return `<select name="${clave}" aria-label="${titulo}"><option value="">${titulo}</option>` +
    unir(unicos(valores).map(v => `<option ${v === query[clave] ? 'selected' : ''}>${html(v)}</option>`)) + '</select>'
}

function recetasVista(datos, lista, q) {
  const hidden = ['categoria','q','favoritas'].filter(k => q[k]).map(k =>
    `<input type="hidden" name="${k}" value="${html(q[k])}">`).join('')
  return { listado: `<div class="controls">
    ${filtros(q, 'categoria', ['Desayunos','Comidas','Cenas','Snacks', ...datos.recetas.map(r => r.categoria)])}
    <form>${hidden}
      ${selector(q, 'etiqueta', 'Colección', datos.etiquetas.map(e => e.nombre))}
      ${selector(q, 'sin', 'Excluir alérgeno', datos.recetas.flatMap(alergenos))}
      <button class="button">Aplicar</button>
    </form></div>
    <p class="results"><span id="cantidad">${lista.length} ${lista.length === 1 ? 'receta' : 'recetas'}</span> <a href="recetas.html">Quitar filtros</a></p>
    <div class="grid">${unir(lista.map(tarjeta))}</div>
    <p class="empty" ${lista.length ? 'hidden' : ''}>No hay recetas con esos filtros.</p>` }
}

function consejo(c) {
  return `<article class="card"><div class="picture">${foto(c.imagen)}</div>
    <div class="caption"><span class="kicker">${html(c.tema)}</span><h3>${html(c.titulo)}</h3>
    <p>${html(c.resumen)}</p><details><summary>Leer más</summary><p>${html(c.contenido)}</p></details></div></article>`
}

function consejosVista(datos, lista, query) {
  return { temas: filtros(query, 'tema', datos.consejos.map(c => c.tema))
    + '<div class="grid">' + unir(lista.map(consejo)) + '</div>' }
}

function paso(texto, indice, fotos) {
  const imagen = fotos?.[indice]
  return `<li>
    <label><input type="checkbox" aria-label="Completar paso ${indice + 1}"><span>${html(texto)}</span></label>
    ${imagen ? `<img src="${html(imagen)}" alt="" loading="lazy">` : ''}
  </li>`
}

function consejosReceta(consejos) {
  if (!consejos.length) return ''
  return `<section class="tips">
    <div class="picture">${foto(consejos[0].imagen)}</div>
    <div><h2>Consejos</h2>${unir(consejos.map(c => '<p>' + html(c.contenido) + '</p>'))}</div>
  </section>`
}

function detalle(datos, r) {
  const n = r.raciones
  const otras = datos.recetas.filter(x => x.categoria === r.categoria && x.idReceta !== r.idReceta)
  const variar = (num, signo) => num < 1 || num > 100 ? '' : `<a href="${enlace(r)}&amp;raciones=${num}#cocinar" aria-label="${num > n ? 'Añadir' : 'Quitar'} una ración">${signo}</a>`
  return { detalle: `<nav class="crumb band"><a href="recetas.html">← Recetas</a> › ${html(r.titulo)}</nav>
    <section class="about">
      <div class="picture">${foto(r.imagen)}${guardar(r)}</div>
      <div><h1>${html(r.titulo)}</h1>${ficha(r)}
      <p>${html(r.descripcion)}</p><small>${html(r.etiquetas.join(' · '))}</small></div>
    </section>
    <section id="cocinar">
      <aside><h2>Ingredientes</h2>
      <div class="portions">${variar(n-1,'−')} ${n} ${n === 1 ? 'ración' : 'raciones'} ${variar(n+1,'+')}</div>
      <ul>${unir(r.ingredientes.map(i => '<li>' + html(i.nombre) + ' · ' + (i.cantidad == null ? 'al gusto' : html(i.cantidad + ' ' + i.unidad)) + '</li>'))}</ul>
      <small>Alérgenos declarados · ${html(r.alergenos.join(', ') || 'Sin datos')}</small></aside>
      <div><h2>Pasos</h2><ol>${unir(r.pasos.map((p,i) => paso(p, i, r.fotosPasos)))}</ol></div>
    </section>
    ${consejosReceta(r.consejos)}
    ${otras.length ? '<details class="related"><summary>Más recetas de ' + html(r.categoria.toLowerCase()) + '</summary><div class="grid">' + unir(otras.map(tarjeta)) + '</div></details>' : ''}` }
}

if (typeof module !== 'undefined') module.exports = { html, inicio, recetasVista, consejosVista, detalle, filtrar, ajustar }
