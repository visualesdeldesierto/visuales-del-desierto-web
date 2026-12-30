# Portales — Portal 01

Experiencia WebAR oculta de Visuales del Desierto.

## Acceso

La entrada lleva la firma «Obed León x Visuales Del Desierto Presenta» y la versión blanca vertical del logotipo. Manual práctico 2023: violeta #9600FF, azul #009FE3, gris #3C3C3B y blanco #FFFFFF. Título en Roboto Mono Bold e instrucciones en Roboto. La imagen de inicio es una copia ligera del primer fotograma de la obra.

- Ruta prevista: `https://visualesdeldesierto.com/portales`
- No agregar enlaces desde portada, navegación ni pie de página.
- No incluir la ruta en `sitemap.xml`.
- El QR físico es el punto de descubrimiento.
- `noindex`, `nofollow`, `noarchive` y `nosnippet` están definidos en HTML, Vercel y `_headers`.

## Experimento de fotogramas

Rama `experiment/portales-fotogramas`, base `81a5c93`. La referencia anterior era el cactus. El QR de esa rama apunta a otra vista previa. Para esta prueba usa el dominio HTTPS del despliegue experimental con ruta `/portales`. En Vercel, elige Share y copia el enlace de esta rama. Inserta /portales antes del signo de interrogación si el enlace abre la portada. Comprueba en una ventana privada y genera el QR temporal localmente con la URL completa. Guarda el acceso compartido fuera de Git. Para una futura instalación el QR corresponde a la ruta del dominio propio.

### Auditoría

Se conservan MindAR 1.2.5 y A-Frame 1.2.0. El código anterior asociaba un único índice fijo a un plano adelantado 0.01 unidades, descargaba el video al detectar y conservaba su tiempo al perderlo. El sistema de MindAR comunica el inicio por arReady. Su método start inicia tareas en segundo plano. La interfaz espera arReady y usa arError para fallos de cámara.

Portal 01 usa el primer fotograma de Video1.mp4 y la copia web existente de 960 × 540 sin audio. La lámina mide 1920 × 1080. El compilador reimportó un objetivo con 3,892 rasgos de coincidencia y 70 puntos de seguimiento. Se requiere validar la impresión real. El marcador es la imagen completa. Mantén el QR y el marco fuera de ella.

### Incorporar obras

1. Elige una toma con detalle repartido, contraste local y rasgos distintos en cada zona. Si el inicio está negro o desenfocado, corta la copia de distribución en el fotograma elegido y usa ese mismo punto para la lámina. Conserva el maestro. Para un inicio a 4 segundos y una obra 16:9, ejecuta desde la raíz con nombres nuevos.

```sh
ffmpeg -i "maestro.mp4" -ss 4 -an -vf "scale=960:540,fps=30" -c:v libx264 -pix_fmt yuv420p -crf 23 -movflags +faststart portales/assets/video/portal-02-v1.mp4
ffmpeg -i "maestro.mp4" -ss 4 -frames:v 1 portales/assets/targets/portal-02-v1.png
```

2. Para otro formato adapta la escala al aspecto original. Usa píxel cuadrado y la misma orientación, recorte y proporción en PNG y MP4. Comprueba el primer cuadro decodificado. Evita filtros o textos añadidos exclusivamente a la lámina. Usa nombres versionados por la caché de siete días.
3. En [obras.json](../portales/obras.json) añade al final una copia del primer objeto. Cambia id (único, letras minúsculas, guiones y números), titulo, imagen y video con rutas absolutas desde /portales/. Ancho y alto son píxeles del PNG. Cambia targets a /portales/assets/targets/fotogramas-v2.mind. Cada índice corresponde a su posición desde cero. Recompila el conjunto entero al cambiar las imágenes o su orden.
4. Con Node 22+, Chrome y la distribución de MindAR, ejecuta los siguientes comandos en un entorno de herramientas local. También puedes pasar la ruta del directorio dist existente como argumento al script y usar Playwright instalado localmente.

```sh
npm install --no-save --package-lock=false --ignore-scripts playwright mind-ar@1.2.5
node scripts/compilar-portales.cjs
node --test tests/*.test.cjs
```

El compilador sirve archivos en loopback, compara la geometría y el error absoluto medio RGB a 320 px de ancho (umbral orientativo de 6 sobre 255), compila en orden y reimporta el paquete antes de escribirlo. Si se interrumpe, termina el proceso y usa un nombre de salida libre. Sube al experimento el JSON, el nuevo .mind, los PNG y los MP4 juntos. Compara el encuadre en una vista previa HTTPS.

### Escena y reproducción

El catálogo alimenta una escena y una sola obra visible a la vez. El primer video solicita precarga completa y los siguientes solicitan metadatos. El navegador decide cuánto almacenar. El plano centrado en el origen tiene ancho 1 y altura alto/ancho. El nodo efectos de cada ancla admite entidades A-Frame con coordenadas fuera de ±0.5 en X. Usa eventos de detección y pérdida del ancla y detén las animaciones al ocultar la pestaña.

Un QR para la exposición abre /portales. Al cargar el catálogo, MindAR solicita la cámara trasera una sola vez por sesión. El visitante permite la cámara y apunta a cada obra en la misma pestaña. La interfaz solo muestra Activar cámara cuando el navegador exige un gesto. Si falla el permiso, ofrece instrucciones y reintento.

El reconocimiento confirmado inicia el bucle en línea silenciado desde cero. MindAR filtra la pose con sus valores predeterminados y tolera cinco fallos consecutivos. La pérdida confirmada oculta y pausa. Al recuperar la obra comienza otra vez. El control de visibilidad cada 200 ms cubre eventos omitidos. Si el navegador bloquea la reproducción se puede tocar la pantalla.

### Validación digital

Se usó Chrome con una señal sintética de 640 × 480 a partir del PNG a 576 × 324 centrado sobre gris. MindAR reconoció la obra, se retiró la imagen hasta perder el seguimiento y se volvió a presentar. Se observó reproducción, pausa y vuelta al comienzo con la textura del MP4 en el plano. Las pruebas de dos índices usan dobles de prueba. Quedan pendientes la óptica de teléfonos reales y la prueba física.

### Prueba de montaje

Muestra el PNG completo a tamaño proporcional. Para 50 × 30 cm exteriores, una abertura de 48 × 27 cm deja 1 cm lateral y 1.5 cm arriba y abajo. Imprime a escala, sin estirar y con acabado mate. Comprueba las cuatro esquinas al iniciar, de frente y a ±30 grados. Registra desplazamiento en milímetros, tiempo de detección, vibración y pérdidas a 0.6, 1 y 1.5 m en luz directa y sombra. Repite en Safari de iPhone y Chrome de Android con red móvil, permiso denegado, cambio de pestaña, pérdida durante la carga y regreso tras cinco segundos. Para varias obras cambia de lámina en la misma sesión y confirma título, reinicio y silencio. Registra modelo, navegador y resultados antes de autorizar producción.
