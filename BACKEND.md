# Operación Recetas Saludables · Grupo 7

Desde la carpeta que contiene package.json, con Node.js 22 o 24, ejecuta `npm ci` y después `npm start`. Abre http://127.0.0.1:3031 para ver la web. Express sirve las páginas con el catálogo y gestiona las cuentas. También puedes abrir index.html directamente o desde Live Server. En esa vista los archivos externos datos.js, vistas.js y web.js cargan el catálogo de ejemplo. Mi cuenta abre Express en el puerto 3031. Las favoritas se guardan por navegador y origen, así que las listas de Live Server y Express son independientes. Para comprobar el proyecto usa `npm test`.

## Demo para la reunión

Sin MONGODB_URI en local se usa datos.js. Busca «espinacas» en Recetas, abre la tortilla y pasa de dos a tres raciones. Los cuatro huevos pasan a seis. En Consejos selecciona Organización y abre Leer más. Los textos, iconos y alérgenos son ejemplos pendientes de revisión.

## MongoDB Atlas

Copia .env.example como .env y rellena MONGODB_URI con la cadena de conexión de Atlas, incluida la clave del usuario de base de datos codificada para URL. Usa una base nueva llamada ors o indica otra en MONGODB_DB. Permite en Atlas la IP de la máquina que conecta. Mantén .env fuera de Git.

Para cargar los ejemplos, usa una cuenta con escritura y ejecuta `npm run seed` una vez. Crea índices únicos e inserta los identificadores ausentes sin reemplazar registros existentes. Para ejecutar la web permite leer el catálogo y leer e insertar documentos en usuarios. Reinicia con `npm start` y comprueba /api/recetas. Si hay una URI y falla la conexión, la web devuelve 503.

El esquema del informe se adapta a tres colecciones. recetas guarda los ingredientes con sus alérgenos, los pasos en orden, la categoría, los nombres de etiquetas y los identificadores de consejos. consejos incluye el tema. etiquetas contiene el nombre, icono y descripción. Sigue la estructura de datos.js y usa números para los identificadores. La aplicación lee las tres colecciones en cada petición dinámica, pensado para este catálogo pequeño.

## Azure App Service

Despliega el contenido de esta carpeta con package.json en la raíz y Node.js 24 en Linux. Instala las dependencias durante el despliegue. Configura MONGODB_URI, MONGODB_DB y NODE_ENV=production en las variables de entorno de la aplicación. Permite las IP de salida de la aplicación en Atlas. Usa `npm start` como inicio y deja que Azure asigne PORT. Comprueba /api/recetas y /receta/1 si has importado la demo.

## API de lectura

- GET /api/recetas?q=huevo&categoria=Cenas
- GET /api/recetas?etiqueta=Recetas%20f%C3%A1ciles&sin=Gluten
- GET /api/recetas/1?raciones=3
- GET /api/consejos?tema=Bienestar

## Estilos

modern-normalize v3.0.1 se distribuye bajo licencia MIT. https://github.com/sindresorhus/modern-normalize

## Cuentas

En el menú abre Mi cuenta y elige Crear una cuenta. El registro inicia sesión y abre el perfil. El acceso a las recetas y los consejos sigue siendo público. Para salir usa Cerrar sesión.

En la demo usa datos ficticios. Al reiniciar se pierden las cuentas locales. Con Atlas se guardan en usuarios con el correo normalizado como _id, una sal y un hash scrypt. Las sesiones duran dos horas y viven en memoria en una única instancia. Un reinicio cierra las sesiones. Para producción activa HTTPS en Azure y configura los permisos de usuarios indicados arriba.

## Material visual

Las fotos de ensaladas, pasta y crema proceden del libro de estilo de ORS. La lámina cocina.png contiene seis imágenes generadas para ilustrar el catálogo. Las fuentes Outfit y Quicksand se incluyen con sus licencias en fonts.
