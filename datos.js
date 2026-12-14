const etiquetas = [
  { nombre: 'Recetas fáciles', descripcion: 'Con pocos pasos', icono: 'img/gluten_icono.png' },
  { nombre: 'Recetas saludables', descripcion: 'Ideas con fruta y verdura', icono: 'img/huevos_icono.png' },
  { nombre: 'Para el día a día', descripcion: 'Listas en pocos minutos', icono: 'img/lacteos_icono.png' }
]

function ingrediente(nombre, cantidad, unidad, ...alergenos) {
  return { nombre, cantidad, unidad, alergenos }
}

const descripciones = [
  'La cebolla dorada aporta un toque dulce a esta tortilla de espinacas que se prepara en una sola sartén.',
  'Pan crujiente con aguacate, tomate a la plancha y huevo. Un desayuno que puedes preparar en una sola sartén.',
  'El tomate se cocina con el calabacín para crear una salsa sencilla que se mezcla con la pasta.',
  'Un bol de yogur con plátano, frutos rojos y el toque crujiente de los cereales.',
  'Solo necesitas avena, crema de cacahuete y un rato de nevera. No hace falta encender el horno.',
  'Almendras y nueces en dos porciones para llevar a clase o al trabajo.',
  'La patata da cuerpo a esta crema suave de apio sin necesidad de añadir nata.',
  'Los gajos de naranja y la manzana aportan frescor a la rúcula. Aprovecha el zumo para preparar el aliño.',
  'Tomate, queso feta y piñones sobre una base de espinacas frescas.'
]

function receta(idReceta, titulo, categoria, foto, tiempoMin, colecciones, ingredientes, pasos, consejos, fotosPasos = []) {
  return {
    idReceta, titulo, categoria, imagen: foto,
    tiempoMin, dificultad: 'Fácil', raciones: 2, destacada: [1,2,3].includes(idReceta),
    descripcion: descripciones[idReceta - 1],
    etiquetas: colecciones.map(i => etiquetas[i].nombre), ingredientes, pasos, consejos, fotosPasos
  }
}

const recetas = [
  receta(1, 'Tortilla de espinacas', 'Cenas', 'tortilla', 15, [0,1,2], [
    ingrediente('Huevo', 4, 'ud', 'Huevo'), ingrediente('Espinacas', 100, 'g'),
    ingrediente('Cebolla', 0.5, 'ud'), ingrediente('Aceite de oliva', 1, 'cda')
  ], ['Pica la cebolla y sofríela en el aceite.', 'Añade las espinacas lavadas y saltea.', 'Bate los huevos, incorpóralos y cuaja la tortilla por ambos lados.'], [1,2]),
  receta(2, 'Tostadas con huevo', 'Desayunos', 'img/tostada.jpg', 10, [0,2], [
    ingrediente('Aguacate', 1, 'ud'), ingrediente('Pan de trigo', 2, 'rebanadas', 'Gluten'),
    ingrediente('Tomate', 1, 'ud'), ingrediente('Huevo', 2, 'ud', 'Huevo'),
    ingrediente('Aceite de oliva', 1, 'cda')
  ], [
    'Lava el tomate y córtalo en rodajas. Abre el aguacate, retira el hueso y aplasta la pulpa con un tenedor.',
    'Calienta una sartén a fuego medio. Dora las rebanadas de pan por ambos lados y resérvalas en un plato.',
    'Añade un poco de aceite a la sartén y dora las rodajas de tomate un minuto por cada lado. Retíralas con una espátula.',
    'Vierte el resto del aceite en la sartén. Casca los huevos y cocínalos a la plancha hasta que cuajen.',
    'Unta el aguacate en el pan, coloca encima el tomate y termina con un huevo sobre cada tostada. Sirve al momento.'
  ], [2], [
    'img/pasos/paso1tostada.png', 'img/pasos/paso2tostada.png', 'img/pasos/paso3tostada.png',
    'img/pasos/paso4tostada.png', 'img/pasos/paso5tostada.png'
  ]),
  receta(3, 'Pasta con verduras', 'Comidas', 'img/pasta.jpg', 25, [1], [
    ingrediente('Pasta de trigo', 160, 'g', 'Gluten'), ingrediente('Calabacín', 1, 'ud'), ingrediente('Tomate', 2, 'ud')
  ], ['Cuece la pasta según el envase.', 'Trocea y saltea las verduras.', 'Mezcla con la pasta escurrida.'], [1,4]),
  receta(4, 'Yogur con cereales', 'Desayunos', 'yogur', 5, [0,1,2], [
    ingrediente('Yogur natural', 250, 'g', 'Leche', 'Lactosa'), ingrediente('Copos de trigo', 40, 'g', 'Gluten'), ingrediente('Frutos rojos', 80, 'g'), ingrediente('Plátano', 1, 'ud')
  ], ['Reparte el yogur.', 'Añade los frutos rojos, los copos y el plátano en rodajas.'], [1]),
  receta(5, 'Barritas de cacahuete', 'Snacks', 'barritas', 35, [0], [
    ingrediente('Crema de cacahuete', 60, 'g', 'Cacahuete'), ingrediente('Copos de avena', 60, 'g', 'Gluten')
  ], ['Mezcla y prensa en un molde.', 'Enfría media hora y corta en barras.'], [5]),
  receta(6, 'Mix de frutos secos', 'Snacks', 'nueces', 3, [0,2], [
    ingrediente('Almendras', 30, 'g', 'Frutos secos'), ingrediente('Nueces', 30, 'g', 'Frutos secos')
  ], ['Mezcla las almendras y las nueces.', 'Reparte en dos cuencos.'], [3]),
  receta(7, 'Crema de apio', 'Cenas', 'img/crema.jpg', 30, [1], [
    ingrediente('Apio', 200, 'g', 'Apio'), ingrediente('Patata', 200, 'g'), ingrediente('Agua', 500, 'ml')
  ], ['Lava y corta el apio y pela y trocea la patata.', 'Cuece en agua hasta ablandar y tritura.'], [6]),
  receta(8, 'Ensalada de cítricos', 'Comidas', 'img/ensalada.jpg', 10, [0,1,2], [
    ingrediente('Rúcula', 100, 'g'), ingrediente('Naranja', 1, 'ud'), ingrediente('Manzana', 1, 'ud'),
    ingrediente('Tomates cherry', 100, 'g'), ingrediente('Mozzarella', 80, 'g', 'Leche', 'Lactosa'),
    ingrediente('Maíz', 50, 'g'), ingrediente('Aceite de oliva', 1, 'cda')
  ], ['Lava la rúcula, los tomates y la manzana. Corta los tomates por la mitad y la manzana en láminas.', 'Separa los gajos de la naranja y reserva el zumo que suelte.', 'Mezcla la fruta y las verduras con el maíz y la mozzarella. Aliña con el aceite y el zumo.'], [1,5]),
  receta(9, 'Ensalada con queso feta', 'Cenas', 'img/feta.jpg', 12, [0,1,2], [
    ingrediente('Espinacas', 120, 'g'), ingrediente('Tomates cherry', 150, 'g'),
    ingrediente('Queso feta', 80, 'g', 'Leche', 'Lactosa'), ingrediente('Piñones', 20, 'g'),
    ingrediente('Aceite de oliva', 1, 'cda')
  ], ['Lava y escurre las espinacas y los tomates.', 'Corta los tomates por la mitad y desmenuza el queso.', 'Mezcla todo en un bol y añade los piñones y el aceite.'], [1,5])
]

const consejos = [
  ['Alimentación','Come de temporada','Varía las verduras.','Consulta qué productos están de temporada en tu mercado.', 'gluten'],
  ['Organización','Planifica tu menú semanal','Reserva un rato el domingo.','Apunta las comidas de cada día y revisa la despensa antes de comprar.', 'huevos'],
  ['Bienestar','Bebe agua durante el día','Ten agua a mano.','Lleva una botella reutilizable cuando salgas de casa.', 'lacteos'],
  ['Alimentación','Prepara tápers con antelación','Organiza las raciones.','Etiqueta los recipientes con la fecha y el nombre del plato.', 'apio'],
  ['Organización','Haz la lista de la compra','Agrupa por secciones.','Tacha los ingredientes que ya tengas en casa.', 'cacahuetes'],
  ['Bienestar','Cena ligera y a su hora','Dedica tiempo a la cena.','Elige una receta que puedas preparar con calma.', 'frutoscascara']
].map(([tema,titulo,resumen,contenido,foto], i) => ({
  idConsejo: i + 1, tema, titulo, resumen, contenido, imagen: ['img/feta.jpg','img/pasta.jpg','agua','barritas','nueces','img/crema.jpg'][i]
}))

const catalogo = { recetas, consejos, etiquetas }
if (typeof module !== 'undefined') module.exports = catalogo
