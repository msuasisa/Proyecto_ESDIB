const etiquetas = [
  {
    "nombre": "Recetas fáciles",
    "descripcion": "Con pocos pasos",
    "icono": "img/gluten_icono.png"
  },
  {
    "nombre": "Recetas saludables",
    "descripcion": "Ideas con fruta y verdura",
    "icono": "img/huevos_icono.png"
  },
  {
    "nombre": "Para el día a día",
    "descripcion": "Listas en pocos minutos",
    "icono": "img/lacteos_icono.png"
  }
]

const recetas = [
  {
    "idReceta": 1,
    "titulo": "Tortilla de espinacas",
    "categoria": "Cenas",
    "imagen": "tortilla",
    "tiempoMin": 15,
    "dificultad": "Fácil",
    "raciones": 2,
    "destacada": true,
    "descripcion": "La cebolla dorada aporta un toque dulce a esta tortilla de espinacas que se prepara en una sola sartén.",
    "etiquetas": ["Recetas fáciles", "Recetas saludables", "Para el día a día"],
    "ingredientes": [
      { "nombre": "Huevo", "cantidad": 4, "unidad": "ud", "alergenos": ["Huevo"] },
      { "nombre": "Espinacas", "cantidad": 100, "unidad": "g", "alergenos": [] },
      { "nombre": "Cebolla", "cantidad": 0.5, "unidad": "ud", "alergenos": [] },
      { "nombre": "Aceite de oliva", "cantidad": 1, "unidad": "cda", "alergenos": [] }
    ],
    "pasos": [
      "Pica la cebolla y sofríela en el aceite.",
      "Añade las espinacas lavadas y saltea.",
      "Bate los huevos, incorpóralos y cuaja la tortilla por ambos lados."
    ],
    "consejos": [1, 2],
    "fotosPasos": []
  },
  {
    "idReceta": 2,
    "titulo": "Tostadas con huevo",
    "categoria": "Desayunos",
    "imagen": "img/tostada.jpg",
    "tiempoMin": 10,
    "dificultad": "Fácil",
    "raciones": 2,
    "destacada": true,
    "descripcion": "Pan crujiente con aguacate, tomate a la plancha y huevo. Un desayuno que puedes preparar en una sola sartén.",
    "etiquetas": ["Recetas fáciles", "Para el día a día"],
    "ingredientes": [
      { "nombre": "Aguacate", "cantidad": 1, "unidad": "ud", "alergenos": [] },
      { "nombre": "Pan de trigo", "cantidad": 2, "unidad": "rebanadas", "alergenos": ["Gluten"] },
      { "nombre": "Tomate", "cantidad": 1, "unidad": "ud", "alergenos": [] },
      { "nombre": "Huevo", "cantidad": 2, "unidad": "ud", "alergenos": ["Huevo"] },
      { "nombre": "Aceite de oliva", "cantidad": 1, "unidad": "cda", "alergenos": [] }
    ],
    "pasos": [
      "Lava el tomate y córtalo en rodajas. Abre el aguacate, retira el hueso y aplasta la pulpa con un tenedor.",
      "Calienta una sartén a fuego medio. Dora las rebanadas de pan por ambos lados y resérvalas en un plato.",
      "Añade un poco de aceite a la sartén y dora las rodajas de tomate un minuto por cada lado. Retíralas con una espátula.",
      "Vierte el resto del aceite en la sartén. Casca los huevos y cocínalos a la plancha hasta que cuajen.",
      "Unta el aguacate en el pan, coloca encima el tomate y termina con un huevo sobre cada tostada. Sirve al momento."
    ],
    "consejos": [2],
    "fotosPasos": [
      "img/pasos/paso1tostada.png",
      "img/pasos/paso2tostada.png",
      "img/pasos/paso3tostada.png",
      "img/pasos/paso4tostada.png",
      "img/pasos/paso5tostada.png"
    ]
  },
  {
    "idReceta": 3,
    "titulo": "Pasta con verduras",
    "categoria": "Comidas",
    "imagen": "img/pasta.jpg",
    "tiempoMin": 25,
    "dificultad": "Fácil",
    "raciones": 2,
    "destacada": true,
    "descripcion": "El tomate se cocina con el calabacín para crear una salsa sencilla que se mezcla con la pasta.",
    "etiquetas": ["Recetas saludables"],
    "ingredientes": [
      { "nombre": "Pasta de trigo", "cantidad": 160, "unidad": "g", "alergenos": ["Gluten"] },
      { "nombre": "Calabacín", "cantidad": 1, "unidad": "ud", "alergenos": [] },
      { "nombre": "Tomate", "cantidad": 2, "unidad": "ud", "alergenos": [] }
    ],
    "pasos": [
      "Cuece la pasta según el envase.",
      "Trocea y saltea las verduras.",
      "Mezcla con la pasta escurrida."
    ],
    "consejos": [1, 4],
    "fotosPasos": []
  },
  {
    "idReceta": 4,
    "titulo": "Yogur con cereales",
    "categoria": "Desayunos",
    "imagen": "yogur",
    "tiempoMin": 5,
    "dificultad": "Fácil",
    "raciones": 2,
    "destacada": false,
    "descripcion": "Un bol de yogur con plátano, frutos rojos y el toque crujiente de los cereales.",
    "etiquetas": ["Recetas fáciles", "Recetas saludables", "Para el día a día"],
    "ingredientes": [
      { "nombre": "Yogur natural", "cantidad": 250, "unidad": "g", "alergenos": ["Leche", "Lactosa"] },
      { "nombre": "Copos de trigo", "cantidad": 40, "unidad": "g", "alergenos": ["Gluten"] },
      { "nombre": "Frutos rojos", "cantidad": 80, "unidad": "g", "alergenos": [] },
      { "nombre": "Plátano", "cantidad": 1, "unidad": "ud", "alergenos": [] }
    ],
    "pasos": [
      "Reparte el yogur.",
      "Añade los frutos rojos, los copos y el plátano en rodajas."
    ],
    "consejos": [1],
    "fotosPasos": []
  },
  {
    "idReceta": 5,
    "titulo": "Barritas de cacahuete",
    "categoria": "Snacks",
    "imagen": "barritas",
    "tiempoMin": 35,
    "dificultad": "Fácil",
    "raciones": 2,
    "destacada": false,
    "descripcion": "Solo necesitas avena, crema de cacahuete y un rato de nevera. No hace falta encender el horno.",
    "etiquetas": ["Recetas fáciles"],
    "ingredientes": [
      { "nombre": "Crema de cacahuete", "cantidad": 60, "unidad": "g", "alergenos": ["Cacahuete"] },
      { "nombre": "Copos de avena", "cantidad": 60, "unidad": "g", "alergenos": ["Gluten"] }
    ],
    "pasos": [
      "Mezcla y prensa en un molde.",
      "Enfría media hora y corta en barras."
    ],
    "consejos": [5],
    "fotosPasos": []
  },
  {
    "idReceta": 6,
    "titulo": "Mix de frutos secos",
    "categoria": "Snacks",
    "imagen": "nueces",
    "tiempoMin": 3,
    "dificultad": "Fácil",
    "raciones": 2,
    "destacada": false,
    "descripcion": "Almendras y nueces en dos porciones para llevar a clase o al trabajo.",
    "etiquetas": ["Recetas fáciles", "Para el día a día"],
    "ingredientes": [
      { "nombre": "Almendras", "cantidad": 30, "unidad": "g", "alergenos": ["Frutos secos"] },
      { "nombre": "Nueces", "cantidad": 30, "unidad": "g", "alergenos": ["Frutos secos"] }
    ],
    "pasos": [
      "Mezcla las almendras y las nueces.",
      "Reparte en dos cuencos."
    ],
    "consejos": [3],
    "fotosPasos": []
  },
  {
    "idReceta": 7,
    "titulo": "Crema de apio",
    "categoria": "Cenas",
    "imagen": "img/crema.jpg",
    "tiempoMin": 30,
    "dificultad": "Fácil",
    "raciones": 2,
    "destacada": false,
    "descripcion": "La patata da cuerpo a esta crema suave de apio sin necesidad de añadir nata.",
    "etiquetas": ["Recetas saludables"],
    "ingredientes": [
      { "nombre": "Apio", "cantidad": 200, "unidad": "g", "alergenos": ["Apio"] },
      { "nombre": "Patata", "cantidad": 200, "unidad": "g", "alergenos": [] },
      { "nombre": "Agua", "cantidad": 500, "unidad": "ml", "alergenos": [] }
    ],
    "pasos": [
      "Lava y corta el apio y pela y trocea la patata.",
      "Cuece en agua hasta ablandar y tritura."
    ],
    "consejos": [6],
    "fotosPasos": []
  },
  {
    "idReceta": 8,
    "titulo": "Ensalada de cítricos",
    "categoria": "Comidas",
    "imagen": "img/ensalada.jpg",
    "tiempoMin": 10,
    "dificultad": "Fácil",
    "raciones": 2,
    "destacada": false,
    "descripcion": "Los gajos de naranja y la manzana aportan frescor a la rúcula. Aprovecha el zumo para preparar el aliño.",
    "etiquetas": ["Recetas fáciles", "Recetas saludables", "Para el día a día"],
    "ingredientes": [
      { "nombre": "Rúcula", "cantidad": 100, "unidad": "g", "alergenos": [] },
      { "nombre": "Naranja", "cantidad": 1, "unidad": "ud", "alergenos": [] },
      { "nombre": "Manzana", "cantidad": 1, "unidad": "ud", "alergenos": [] },
      { "nombre": "Tomates cherry", "cantidad": 100, "unidad": "g", "alergenos": [] },
      { "nombre": "Mozzarella", "cantidad": 80, "unidad": "g", "alergenos": ["Leche", "Lactosa"] },
      { "nombre": "Maíz", "cantidad": 50, "unidad": "g", "alergenos": [] },
      { "nombre": "Aceite de oliva", "cantidad": 1, "unidad": "cda", "alergenos": [] }
    ],
    "pasos": [
      "Lava la rúcula, los tomates y la manzana. Corta los tomates por la mitad y la manzana en láminas.",
      "Separa los gajos de la naranja y reserva el zumo que suelte.",
      "Mezcla la fruta y las verduras con el maíz y la mozzarella. Aliña con el aceite y el zumo."
    ],
    "consejos": [1, 5],
    "fotosPasos": []
  },
  {
    "idReceta": 9,
    "titulo": "Ensalada con queso feta",
    "categoria": "Cenas",
    "imagen": "img/feta.jpg",
    "tiempoMin": 12,
    "dificultad": "Fácil",
    "raciones": 2,
    "destacada": false,
    "descripcion": "Tomate, queso feta y piñones sobre una base de espinacas frescas.",
    "etiquetas": ["Recetas fáciles", "Recetas saludables", "Para el día a día"],
    "ingredientes": [
      { "nombre": "Espinacas", "cantidad": 120, "unidad": "g", "alergenos": [] },
      { "nombre": "Tomates cherry", "cantidad": 150, "unidad": "g", "alergenos": [] },
      { "nombre": "Queso feta", "cantidad": 80, "unidad": "g", "alergenos": ["Leche", "Lactosa"] },
      { "nombre": "Piñones", "cantidad": 20, "unidad": "g", "alergenos": [] },
      { "nombre": "Aceite de oliva", "cantidad": 1, "unidad": "cda", "alergenos": [] }
    ],
    "pasos": [
      "Lava y escurre las espinacas y los tomates.",
      "Corta los tomates por la mitad y desmenuza el queso.",
      "Mezcla todo en un bol y añade los piñones y el aceite."
    ],
    "consejos": [1, 5],
    "fotosPasos": []
  }
]

const consejos = [
  {
    "idConsejo": 1,
    "tema": "Alimentación",
    "titulo": "Come de temporada",
    "resumen": "Varía las verduras.",
    "contenido": "Consulta qué productos están de temporada en tu mercado.",
    "imagen": "img/feta.jpg"
  },
  {
    "idConsejo": 2,
    "tema": "Organización",
    "titulo": "Planifica tu menú semanal",
    "resumen": "Reserva un rato el domingo.",
    "contenido": "Apunta las comidas de cada día y revisa la despensa antes de comprar.",
    "imagen": "img/pasta.jpg"
  },
  {
    "idConsejo": 3,
    "tema": "Bienestar",
    "titulo": "Bebe agua durante el día",
    "resumen": "Ten agua a mano.",
    "contenido": "Lleva una botella reutilizable cuando salgas de casa.",
    "imagen": "agua"
  },
  {
    "idConsejo": 4,
    "tema": "Alimentación",
    "titulo": "Prepara tápers con antelación",
    "resumen": "Organiza las raciones.",
    "contenido": "Etiqueta los recipientes con la fecha y el nombre del plato.",
    "imagen": "barritas"
  },
  {
    "idConsejo": 5,
    "tema": "Organización",
    "titulo": "Haz la lista de la compra",
    "resumen": "Agrupa por secciones.",
    "contenido": "Tacha los ingredientes que ya tengas en casa.",
    "imagen": "nueces"
  },
  {
    "idConsejo": 6,
    "tema": "Bienestar",
    "titulo": "Cena ligera y a su hora",
    "resumen": "Dedica tiempo a la cena.",
    "contenido": "Elige una receta que puedas preparar con calma.",
    "imagen": "img/crema.jpg"
  }
]

const catalogo = { recetas, consejos, etiquetas }
if (typeof module !== 'undefined') module.exports = catalogo
