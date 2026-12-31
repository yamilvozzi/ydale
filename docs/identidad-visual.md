# Ostinato · Guía de identidad y diseño

Esta guía recoge decisiones visuales en exploración. El nombre, el logotipo, las paletas y la tipografía pueden cambiar. La evolución de la arquitectura se registra por separado en [el plan de migración](plan-migracion-multiinstrumento.md).

## A quién acompaña

Ostinato es un espacio de trabajo musical personal, multiinstrumento y potencialmente colaborativo. Está pensado para músicos independientes, estudiantes, pequeñas bandas, talleres y ensambles. Debe ayudar a aprender, experimentar, componer y organizar música, desde la práctica en casa hasta una clase, un ensayo o una presentación en vivo.

La personalidad es contemporánea, creativa, sobria y cercana. El rigor se expresa en la precisión de un intervalo, la legibilidad de un acorde o la certeza de qué se va a guardar. El lenguaje evita el tono académico y la solemnidad.

## Dirección visual

Combinar el ritmo del diseño editorial contemporáneo con la precisión de un instrumento digital. Dar prioridad a la música y comprobar que se pueda leer a cierta distancia. Usar jerarquías tipográficas, espacio negativo, líneas finas y composiciones equilibradas. Reservar los contenedores para agrupar información o delimitar una acción.

Manrope se sirve localmente. Los textos usan peso 400, los controles 500 y los títulos y selecciones 600. Respetar las fuentes monoespaciadas donde la posición de los acordes depende del ancho de los caracteres.

En esta segunda prueba, Questrial 400 se reserva para el logotipo y el título principal de Inicio. Se sirve localmente con su licencia OFL en `src/fonts/questrial`. El nombre público sigue en `src/marca.js`. En `src/index.css`, `.marca-logo` compone Ostinato en minúsculas y `.titulo-inicio` conserva las mayúsculas y minúsculas del proyecto. Si existe un proyecto, ocupa el lugar de la marca. El nombre de la persona sigue debajo cuando está configurado. Conservar los iconos actuales durante esta prueba. Más adelante se evaluarán bocetos, trazos manuales y construcción geométrica como referencias para una iconografía propia.

## Personalidad y color

| Módulo | Uso y criterio | Base · texto · acento claros | Base · texto · acento oscuros |
| --- | --- | --- | --- |
| Global | Acceso, carga, Inicio y Configuración. Fondo neutro para situarse. | #F6F2E9 · #37342F · #AAA391 | #232220 · #F1EDE5 · #B9B3A5 |
| Repertorio | Biblioteca musical. Orden, clasificación y lectura rápida de cada canción. | #EAE6D9 · #3B493D · #A6AD98 | #242D27 · #E6E6D8 · #94A68C |
| Pizarra | Taller creativo. Mayor libertad para experimentar, comparar y estudiar. | #DAE8E6 · #174C50 · #6BA7A3 | #172F32 · #DFECE8 · #6BA7A3 |
| Setlists | Preparación y ejecución. Reconocer el orden de un vistazo y navegar con rapidez en vivo. | #EFE1D5 · #694431 · #BD987C | #352923 · #F0E1D5 · #CE9D7F |

La prueba usa blanco hueso y grafito cálido como neutros globales. Los tres módulos conservan sus seis combinaciones. En Inicio cada tarjeta anticipa el color del módulo con una línea superior, superficie teñida, icono y flecha. Configuración y Cerrar sesión comparten iconos con texto y un separador fino. El selector de instrumento sigue dependiendo del perfil.

El objetivo de contraste para texto normal es 4,5:1. Para comprobarlo, calcular la luminancia sRGB de las mezclas finales en ambos modos. En esta iteración, sobre la base y la superficie de tarjeta o modal, el mínimo para texto secundario es 5,5:1. La variable `--lectura` aclara ligeramente la letra de las canciones y el texto de los modales en oscuro. Los divisores de grupo usan `--separador`. Los estados deshabilitados y las notas de referencia atenuadas se evalúan por separado.

## Cómo ajustar la exploración

1. En src/paletas.css, cambiar las tres variables de la combinación deseada (--base, --tinta y --acento). data-modo selecciona claro u oscuro. data-modulo identifica la sección. App asigna la ruta de canción a Repertorio. Los enlaces de Inicio declaran su propio módulo y heredan el modo.
2. Ajustar las mezclas comunes para superficies, bordes, texto secundario, acción principal y realce. Los nombres heredados de Tailwind como butter y teal funcionan como alias de interfaz. Las reglas de componentes y distribución están en src/index.css.
3. Mantener separadas las señales musicales. La tónica sigue siendo naranja, los grados conservan lila, verde y amarillo, los pistones presionados siguen en teal y los bloques de estructura mantienen sus colores. Combinar contraste con contorno, posición, texto o estado seleccionado. Conservar los avisos y acciones destructivas reconocibles entre módulos.
4. Revisar ambos modos en teléfono y escritorio, en particular los formularios, el foco de teclado, las selecciones y los gráficos. Los PDF tienen sus propios estilos para papel blanco y conservan la misma composición.

## Preferencia y límites

Configuración guarda el modo en perfilMusical.apariencia al confirmar. Los perfiles sin valor válido usan oscuro. Una copia del último modo en ydale:apariencia-acceso permite pintar la pantalla inicial antes de recuperar la cuenta. Si cambia de usuario, prevalece su perfil. Sin almacenamiento local, el arranque vuelve a oscuro hasta recuperar la preferencia. El color de arranque de una PWA instalada puede depender del sistema y del manifest.

La siguiente evaluación debe comprobar la lectura en un atril, la identificación por módulo sin depender únicamente del color y la rapidez para transponer o exportar con una mano. Validar también el contraste a plena luz y en escenarios oscuros antes de fijar las paletas.

## Referencias de componentes y PWA

Repertorio, Pizarra y Setlists comparten `EncabezadoSeccion`. Dos laterales iguales mantienen el título de 20 px centrado entre Atrás y las acciones. Canciones y eventos reservan espacio para artista, fecha o lugar. Los botones de icono mantienen al menos 44 × 44 px.

En Pizarra, Abrir, Guardar y Exportar PDF preceden al separador y a Vaciar, que conserva su confirmación. Sin contenido, Exportar queda deshabilitado. En teléfonos las acciones pasan a una línea propia. La barra musical reúne creación, consulta y transposición en una fila desde 62 rem, con separadores verticales. En anchos menores se reorganiza por grupos. Las ocho herramientas habilitadas usan la misma tinta y el mismo peso 500.

Repertorio reutiliza los componentes de `HerramientasMusicales` para Escala, Arpegio, Bloque, Acorde, Generador y Tap Tempo según corresponda al instrumento y la pestaña. Letra y Estructura conservan el lápiz. La pestaña activa usa `aria-current`, peso 600 y una línea de 3 px en el color de realce del módulo.

La nota musical provisional se genera desde el SVG de scripts/generate-icons.mjs con Sharp. Para actualizar los iconos después de modificar el SVG, usá estos comandos.

```sh
npm ci
npm run generate:icons
npm run build
```

| Uso | Archivos en public | Tamaños |
| --- | --- | --- |
| PWA estándar | icons/ydale-192.png, icons/ydale-512.png | 192, 512 |
| Android maskable | icons/ydale-maskable-192.png, icons/ydale-maskable-512.png | 192, 512 |
| iPhone | apple-touch-icon.png | 180 |
| iPad | icons/ydale-apple-152.png, icons/ydale-apple-167.png | 152, 167 |
| Favicon PNG | icons/ydale-favicon-16.png, icons/ydale-favicon-32.png | 16, 32 |
| Favicon ICO | favicon.ico | 16, 32, 48 |

Mantener la nota dentro del [círculo seguro de Android](https://web.dev/articles/maskable-icon). El head declara los iconos y metadatos de instalación de
[Safari/iOS](https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/ConfiguringWebApplications/ConfiguringWebApplications.html).
Vite PWA genera el manifest y su enlace; no editar el manifest de dist a mano.

El build requiere las variables públicas de Supabase. Para probarlo en un origen
HTTPS autorizado y revisar el acceso con Google, consultá la [guía multiusuario](multiusuario.md).
Si una instalación conserva el icono
anterior, respaldá los datos locales antes de volver a instalarla. Algunos sistemas
conservan el icono del lanzador independientemente de la caché web.
Comprobar la instalación final en un Android y un iPhone físicos.
