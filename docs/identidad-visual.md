# Identidad visual y PWA

`public/logo.png` y `public/icon.png` son los originales y no se modifican.
Sólo Inicio muestra `src/components/Logo.jsx`; el acceso por PIN usa el nombre
YDALE en texto. La presentación del logo usa
una ventana de proporción 1,35:1 y ancho adaptable de 176 a 216 px (altura de
aproximadamente 130 a 160 px). `object-fit: cover` recorta el fondo superior e
inferior sin deformar las letras; la posición vertical al 54% conserva el nombre
y su subrayado. El contenedor reserva la proporción antes de descargar la imagen.
Los bordes tienen radios ligeramente asimétricos y un desvanecido de 4–5 px,
con una sombra exterior tenue. El centro conserva los colores de la fuente.

Repertorio, Pizarra y la biblioteca de Setlists usan
`src/components/EncabezadoSeccion.jsx`: título H1 centrado, en mayúsculas,
Varela Round de 20 px, peso normal y color butter. El encabezado comparte el
acceso ATRÁS, 16 px entre éste y el título, 16 px bajo el texto hasta la línea
`border-b border-borde` y 16 px entre el encabezado y el contenido. Las fichas
de canciones y los eventos conservan sus propios encabezados.

Para regenerar los iconos después de actualizar la imagen maestra:

```sh
npm ci
npm run generate:icons
npm run build
```

El generador usa Sharp/Lanczos3 y conserva las proporciones de la fuente:

| Uso | Archivos en public | Tamaños |
| --- | --- | --- |
| PWA estándar | icons/ydale-192.png, icons/ydale-512.png | 192, 512 |
| Android maskable | icons/ydale-maskable-192.png, icons/ydale-maskable-512.png | 192, 512 |
| iPhone | apple-touch-icon.png | 180 |
| iPad | icons/ydale-apple-152.png, icons/ydale-apple-167.png | 152, 167 |
| Favicon PNG | icons/ydale-favicon-16.png, icons/ydale-favicon-32.png | 16, 32 |
| Favicon ICO | favicon.ico | 16, 32, 48 |

Cada tamaño se rasteriza desde el original. Los maskable agregan un fondo opaco
tomado del borde de la fuente y contienen toda la imagen en un cuadrado de lado
56%: sus esquinas quedan dentro del círculo seguro de radio 40% definido por la
[especificación de iconos maskable](https://web.dev/articles/maskable-icon).
El head declara los iconos y metadatos de instalación de
[Safari/iOS](https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/ConfiguringWebApplications/ConfiguringWebApplications.html).
Vite PWA genera el manifest y su enlace; no editar el manifest de dist a mano.

Las cinco pestañas comparten `.pestana-tema`: `aria-current="page"` activa texto
blanco, un degradado teal vertical en el 68% inferior y una línea de 2 px.
Una máscara horizontal desvanece los laterales. Los pseudo-elementos no capturan
eventos ni cubren el texto. `.accion-icono` mantiene un área mínima de 44 × 44 px
con dibujos de 14 × 14 px en repertorio, texto editable, escalas y acordes.

El build requiere las variables públicas de Supabase. Para probarlo en un origen
HTTPS autorizado y revisar el acceso con Google, consultá la [guía multiusuario](multiusuario.md).
El service worker actualiza su caché, incluido el logo original (su tamaño exige
un límite de precaché de 3 MiB por archivo). Si una instalación conserva el icono
anterior, respaldá los datos locales antes de volver a instalarla. Algunos sistemas
conservan el icono del lanzador independientemente de la caché web.
Comprobar la instalación final en un Android y un iPhone físicos.
