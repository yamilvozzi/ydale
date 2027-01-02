# Evolución de YDALE hacia una aplicación multiinstrumento

**Estado de implementación.** Etapa 5B implementada localmente, pendiente de publicación y validación instrumental. Etapa 3B integrada en `main` (`d469404`). Las etapas 1A, 1B y 2A se integraron en `d107616`. La auditoría técnica describe la revisión inicial `716c596`. Etapa 2B completada con cinco idiomas disponibles. 4A y 4B integradas en `main` (`3b58736`). Prototipo de la etapa 5 integrado en `main` (`56a1b6a`), pendiente de validación con trompetistas. Pre-6A integrada en `main` (`e2db585`). Ajustes de generadores y diagramas integrados en `main` (`44e1673`). Correcciones de acordes implementadas localmente. 6A continúa diferida.

## Cómo usar este plan

Al iniciar una etapa, comprobar el último cambio registrado, revisar las dependencias y marcarla en curso. Al cerrarla, actualizar la tabla, los riesgos y las decisiones afectadas. Agregar al historial la fecha, la revisión, las pruebas, los límites conocidos y cómo volver atrás. Conservar la razón de las decisiones reemplazadas. No incluir credenciales ni datos de músicos.

- **Verificado** indica evidencia en el código, las pruebas locales o una lectura pública identificada. Las migraciones describen el esquema del repositorio.
- **Documentado** indica antecedentes operativos del equipo sin una nueva inspección del servicio privado.
- **Decidido** recoge el alcance pedido por producto. **Propuesto** requiere aprobación antes de desarrollarse. **Abierto** requiere resolver una alternativa o validar una necesidad.

Accesos directos a [auditoría](#auditoría-técnica), [arquitectura](#arquitectura-propuesta), [identidad](#identidad-e-infraestructura), [colaboración](#proyectos-y-colaboración), [desarrollo](#flujo-de-desarrollo-y-pruebas), [pruebas](#pruebas-y-riesgos) y [seguimiento](#registro-de-decisiones).

## Hoja de ruta propuesta

Complejidad relativa según cantidad de capas afectadas, riesgo para los datos y validación necesaria. Baja implica un cambio localizado, media atraviesa varias vistas, alta exige compatibilidad entre capas y muy alta cambia los límites de acceso o propiedad. Son estimaciones de alcance, sin fechas comprometidas.

| Etapa y estado | Depende de | Complejidad | Trabajo pendiente y condición de cierre |
|---|---|---|---|
| 0 · Auditoría completada | Revisión indicada | Media | Mapa de dependencias, evidencia pública y límites de verificación registrados aquí. |
| 1A · Implementada | 0 | Media | Perfil opcional por cuenta, registro de instrumentos, catálogos y demo con datos ficticios. Pendiente comprobar la sincronización entre dispositivos con Supabase de pruebas. |
| 1B · Implementada | 1A | Media | Inicio con proyecto, nombre, engranaje, tres accesos y cierre de sesión. Solo guitarra y afinación estándar disponibles. |
| 2A · Implementada | 1A, 1B | Alta | Español e inglés con i18next y react-i18next. Se probaron ambos idiomas y ambos sistemas de notación, incluidos los tres formatos de impresión. Pendiente revisión lingüística con músicos. |
| 2B · Implementada | 2A | Media | Disponibles español, inglés, portugués de Brasil, francés e italiano. |
| 3A · Implementada | 1A | Alta | Núcleo musical independiente, contratos públicos conservados y 4.659 casos de paridad con la revisión anterior. |
| 3B · Implementada | 3A | Alta | Adaptador de guitarra, contexto inicial e histórico, representación compartida y compatibilidad v1 comprobada. Aprobar el almacenamiento de contextos explícitos antes de habilitar variantes. |
| 4A · Implementada localmente | 3B, terminología inicial de 2A | Alta | Bajo de cuatro cuerdas. Validar registro, posiciones, patrones, selector y PDF con bajistas. |
| 4B · Implementada localmente | 4A | Media | Bajo de cinco. Validar quinta cuerda y coexistencia de ambas variantes sin mezclar preferencias. |
| 5 · Prototipo local | 3B, 4A y 4B | Alta | Prototipo de trompeta en Si♭ sujeto a validación. Cerrar solo con lectura escrita y de concierto verificadas por músicos en pantalla y PDF. |
| 5B · Prototipo local | 5 | Alta | Saxofón tenor en Si♭. Verificar la migración en Supabase de prueba y validar llaves, comodidad y lectura con saxofonistas. |
| Pre-6A · Implementada | 5 | Media | Consolidar perfil, contexto local por cuenta y coherencia visual en escritorio y móvil. |
| 6A · Diferida | Nombre aprobado, inventario de 0 y alternativa de bienvenida elegida | Media | Evaluar la renovación de marca en el origen vigente y la bienvenida pública con accesos para iniciar sesión y registrarse. Comprobar accesos, instalación y actualización. |
| 6B · Opcional | 6A, continuidad de datos locales ensayada | Alta | Cambiar el dominio solo si aporta valor. Verificar ambos orígenes y ensayar reversión. |
| 7A · Diferida | 3B, modelo de propiedad aprobado | Alta | Separar espacios personales, proyectos y arreglos. Probar que todo el legado siga siendo privado. |
| 7B · Diferida | 7A, permisos y revocación validados | Muy alta | Invitaciones, lectura y edición, versiones, avisos y adjuntos por etapas. Cerrar con pruebas de aislamiento y concurrencia. |

Preparar las claves de traducción antes de añadir Configuración evita volver a escribirla. Validar español e inglés primero permite ajustar los catálogos antes de ampliarlos. La extracción musical puede avanzar mientras se revisan traducciones. Conviene entrevistar a instrumentistas de viento desde 1A para contrastar el modelo de 3A con un instrumento sin cuerdas. El bajo permite probar primero cuánto se comparte entre instrumentos con trastes. Definir hoy qué pertenece a cada persona reduce el costo de incorporar proyectos después. La colaboración y el cambio de dominio tienen riesgos independientes y merecen ventanas separadas.

## Auditoría técnica

### Aplicación y recorridos verificados

La [configuración del paquete](../package.json) describe una SPA React 19, Vite 8, React Router 7 y Tailwind 4, con Lucide, dnd-kit y el cliente de Supabase. [main.jsx](../src/main.jsx) registra la PWA y monta el enrutador, Acceso y el proveedor de digitaciones antes de [App.jsx](../src/App.jsx). Las páginas combinan componentes, hooks y funciones de `src/lib`. Hay consultas directas desde la interfaz además de repositorios. Conviene aislar esas consultas a medida que cambie cada flujo.

| Área | Qué funciona independientemente del instrumento | Acoplamiento y punto de cambio |
|---|---|---|
| [Inicio](../src/pages/Inicio.jsx) | Tres enlaces y cierre de sesión | Logo fijo e icono de guitarra para Repertorio. Sin perfil configurable en esta pantalla. |
| [Repertorio](../src/pages/Repertorio.jsx) y [Tema](../src/pages/Tema.jsx) | Listado, autoría artística, navegación, letra, estructura, texto de percusión | La pestaña Acordes mantiene la ruta histórica `notas`. Escala y Acordes usan gráficos de guitarra. Conservar rutas y enlaces desde setlists. |
| [Estructura](../src/lib/estructura.js) y [anclas](../src/lib/anclasEstructura.js) | Bloques, repeticiones, posiciones en la letra y cifrados literales. El selector permite insertar sin diagrama | `tema.letra` y la letra dentro de los bloques pueden diferir. Conservar ambas. Las anclas antiguas con `acordeId` se resuelven si existe su diagrama. No deducir nombres perdidos. |
| [Pizarra](../src/pages/Pizarra.jsx) y [modelo](../src/lib/pizarra.js) | Biblioteca, borrador, orden, bloques y desplazamiento de tonalidad | Escala, arpegio, acorde y bloque pasan por normalizadores específicos. [Importar desde Repertorio](../src/lib/musicaRepertorio.js) copia escalas, arpegios y acordes con nuevos ID, sin sincronización posterior ni copia de la estructura. |
| [Setlists](../src/lib/setlists.js) y [navegación](../src/lib/navegacionTema.js) | Evento, fecha, lugar, orden y acceso a temas por ID | La pertenencia al mismo usuario está en SQL. Mantener una sola secuencia de temas al cambiar de instrumento. |
| [Tap Tempo](../src/lib/tapTempo.js) | Estima BPM por pulsaciones desde Pizarra y Percusión | No se encontró reproducción, sintetizador, muestras ni salida MIDI en el código revisado. Los números MIDI del generador ordenan alturas. El esquema base carece de BPM estructurado. |

**Antecedente aportado por el usuario.** YDALE tuvo reproducción musical y se retiró deliberadamente por su baja calidad sonora. La reproducción queda fuera de la hoja de ruta actual.

### Motor musical verificado

| Archivos de partida | Parte reutilizable | Dependencia que conviene separar |
|---|---|---|
| [escalas.js](../src/lib/escalas.js), [circuloQuintas.js](../src/lib/circuloQuintas.js) | Clases de altura, diez tipos de escala, intervalos, grados, grafía diatónica y tonalidades | El mismo módulo de escalas define afinación de primera a sexta E–B–G–D–A–E, 15 trastes, vista completa de 22, puntos y etiquetas en español. Las claves cromáticas del mapa y los nombres mostrados pueden diferir. |
| [formulasAcordes.js](../src/lib/formulasAcordes.js), [generadorAcordes.js](../src/lib/generadorAcordes.js), [catalogoAcordes.js](../src/lib/catalogoAcordes.js) | Fórmulas, análisis de raíz, calidad y bajo, grafía, catálogo y búsqueda | `interpretarAcorde` vive junto a la búsqueda por grupos de cuerdas, zonas, extensión, dedos, inversiones y voces opcionales. Separar la composición completa de la selección de voces tocables. |
| [arpegios.js](../src/lib/arpegios.js), [referenciaArpegio.js](../src/lib/referenciaArpegio.js), [resaltadoEscala.js](../src/lib/resaltadoEscala.js) | Cuatro tríadas, cinco calidades de séptima, grados y escala de referencia | El arpegio importa el analizador del generador. Devolver primero notas y funciones armónicas. Calcular después marcadores y ventanas. |
| [caged.js](../src/lib/caged.js), [escalas CAGED](../src/lib/cagedEscalas.js), [arpegios CAGED](../src/lib/cagedArpegios.js), [digitaciones](../src/lib/digitacionesArpegio.js) | Selección de una o varias formas, alternativas y preferencias, como conceptos | Las plantillas de seis filas en Do, los anclajes y las repeticiones por octava son de guitarra. Las filas van de grave a aguda, al revés del orden visual. La validación compara alturas concretas de la forma original. |
| [transposicion.js](../src/lib/transposicion.js), [grafiasTransposicion.js](../src/lib/grafiasTransposicion.js) | Desplazamiento de notas, raíz y bajo, conservación de sufijos libres y grafías | `transponerDiagrama` mantiene cuerdas y puede desplazar una octava para no cruzar la cejuela. No sirve como conversión de altura escrita a sonora. |
| [Diapason](../src/components/Diapason.jsx), [AcordeDiagrama](../src/components/AcordeDiagrama.jsx), [editor de arpegios](../src/components/DiapasonEditableArpegio.jsx) | Interacción, selección y orden de tarjetas | La afinación, las coordenadas, las marcas de aire y silencio y el dibujo manual requieren un adaptador de cuerdas. Revisar también editores, miniaturas y ventanas de trastes. |

**Dos dependencias menos visibles.** Las listas de notas naturales y el cálculo de alteraciones se repiten en escalas y generador. Además, `arpegios → generadorAcordes → notasConAcordes → arpegios` forma un ciclo de importación. Extraer primero el analizador y sus fórmulas permite cortarlo conservando las firmas públicas. Verificar el origen de los grados, que en las fórmulas empieza en cero y en los marcadores visibles empieza en uno.

### Impresión verificada

[impresionPDF.js](../src/lib/impresionPDF.js) abre HTML en una ventana nueva y delega al navegador la impresión A4. Setlists genera una lista con marca. Pizarra imprime el título si existe. Repertorio conserva título, artista y [selector de secciones](../src/components/ModalExportarPDF.jsx). [useVistasDiapasones](../src/hooks/useVistasDiapasones.js) mantiene estados por ID en memoria. [vistaGraficoDiapason.js](../src/lib/vistaGraficoDiapason.js) comparte la decisión de qué nota destacar, pero el SVG de impresión vuelve a calcular geometría con `AFINACION`, `y(5)` y alturas fijas.

**Propuesta.** Mantener la impresión nativa. Al exportar, capturar la vista de cada elemento con su instrumento, afinación, grafía, patrones, notas/grados, intervalos, referencia y digitación. Usar los mismos datos musicales y posiciones en pantalla y PDF, con estilos separados. Derivar dimensiones del adaptador. Conservar centrado, proporciones, tonos pastel, aureola, contornos y numeración del navegador. Evitar que un cambio de instrumento reutilice la vista de otro con el mismo ID.

### Datos, acceso y persistencia verificados en el repositorio

Leer las [cinco migraciones](../supabase/migrations) cronológicamente. Las políticas públicas de la base inicial fueron reemplazadas por [multiusuario](../supabase/migrations/202612220002_multiusuario.sql). Hoy el modelo del repositorio separa propietarios mediante `usuario_id`, `auth.uid()`, permisos, RLS y claves foráneas compuestas. Hay varias cuentas privadas, sin membresías de banda.

| Datos | Formato y garantía actual | Consecuencia para la evolución |
|---|---|---|
| [temas, escalas e imágenes](../supabase/migrations/202610260001_esquema_base.sql) | UUID, campos de texto y `updated_at` por disparador. Escalas ordenadas con tipos acotados y tónicas naturales o sostenidos. Imágenes históricas por ruta en el bucket privado `escalas`, con escrituras restringidas por la migración final. | La interfaz admite grafías con bemoles que la columna de tónica no admite literalmente. Separar grafía y clave persistida. No reutilizar ese bucket para fotos o partituras. |
| [notasConAcordes.js](../src/lib/notasConAcordes.js) y [estructura.js](../src/lib/estructura.js) | Texto histórico o JSON dentro de texto. Notas v1 agrupa texto, diagramas, arpegios y bloques de acordes por referencia. Estructura v1 contiene sus propios bloques y anclas. | El lector de notas reconoce la forma sin exigir versión y reconstruye seis filas. Puede descartar campos futuros. Estructura rechaza versiones incompatibles. Diferenciar los bloques de diagramas de los bloques de letra. |
| [Pizarras](../supabase/migrations/202611110001_pizarras.sql) y [repositorio](../src/lib/proyectosPizarra.js) | JSONB v1 con elementos, máximo 1 MiB, revisión entera y escrituras por RPC. El borrador local puede incluir la base y la revisión de una pizarra guardada. | Tanto SQL como el lector exigen v1. Una nueva versión requiere compatibilidad explícita. Revisar también duplicación, importación y recuperación de borradores. |
| [Setlists](../supabase/migrations/202610270001_setlists.sql) | `setlists` y `setlist_songs` con posición única por lista, revisión y RPC. El esquema final enlaza lista y canción por propietario. Borrar un tema elimina sus entradas por cascada. | Cambiar solo las políticas de lectura resulta insuficiente para compartir. Revisar las bajas y el orden antes de permitir editores. |
| [Digitaciones de arpegio](../supabase/migrations/202612220001_digitaciones_arpegios.sql) | Clave usuario, calidad y patrón 1–5. Revisión UUID. SQL valida seis filas, alturas al aire 40/45/50/55/59/64, intervalos y límites. | Una preferencia de bajo colisionaría con la clave actual y fallaría la validación. Mantener intacta esa vía de guitarra durante la transición. |

[actualizarTema.js](../src/lib/actualizarTema.js) admite comparar `updated_at` de manera opcional. `guardarNotasTema` lo usa al fijar referencias históricas afectadas por cambios de diagramas. El guardado habitual de estructura no exige revisión. [ordenTarjetas.js](../src/lib/ordenTarjetas.js) reenvía tónica y tipo al reordenar escalas. Dos ediciones concurrentes pueden pisarse incluso dentro de una misma cuenta.

[Acceso](../src/components/Acceso.jsx), [accesoCorreo.js](../src/lib/accesoCorreo.js) y [supabaseClient.js](../src/lib/supabaseClient.js) separan autenticación y cliente de datos. Google usa PKCE. El callback procesa código o `token_hash` con tipo admitido para correo y recuperación. La URL se deriva del origen. La cuenta activa delimita el cliente y las copias locales.

| Capa local | Evidencia y límites |
|---|---|
| Aplicación instalada | [vite.config.js](../vite.config.js) usa Workbox, precaché estática y actualización automática. `main.jsx` comprueba actualizaciones al recuperar visibilidad. [sw-cuentas.js](../public/sw-cuentas.js) responde a una comprobación de compatibilidad. |
| Sesión y navegación | `localStorage` usa `ydale:auth:v1:` más URL de Supabase, con estado de recuperación. `sessionStorage` guarda el regreso tras el acceso. El cambio de cuenta debe desmontar preferencias y vistas anteriores. |
| Lectura sin red | [cacheCuenta.js](../src/lib/cacheCuenta.js) usa CacheStorage por URL y usuario para cuatro tablas y dos RPC de lectura, hasta 100 entradas por caché. Recurre a copias ante problemas de red. No hay una cola general de escrituras pendientes. |
| Trabajo personal | [usePizarra.js](../src/hooks/usePizarra.js) aplica el espacio de cuenta a `ydaaaale_pizarra_v1`. [RecuperarPizarra](../src/components/RecuperarPizarra.jsx) contempla el original sin prefijo para el titular histórico. [PreferenciasDigitacionesProvider](../src/context/PreferenciasDigitacionesProvider.jsx) lee también la clave anterior de digitaciones. Una copia local puede ser la única versión reciente. |

## Arquitectura propuesta

### Separar las decisiones musicales de su representación

Mantener la aplicación y los módulos actuales como punto de entrada. Extraer funciones puras dentro del mismo repositorio, sin introducir servicios ni paquetes independientes por anticipado. El flujo propuesto es **contenido musical → contexto de interpretación → representación del instrumento → pantalla o impresión**.

| Responsabilidad | Contrato propuesto | Qué queda fuera |
|---|---|---|
| Teoría | Nota con clase cromática y grafía diatónica, altura con octava cuando se conoce, intervalo con grado y semitonos, escala, fórmula, cifrado con bajo opcional y transposición. | React, idioma, trastes, válvulas, preferencias y acceso a datos. |
| Interpretación | Resolver el instrumento y la afinación del contenido guardado, junto con registro, tonalidad efectiva y lectura escrita o de concierto. Para contenido nuevo, tomar las preferencias del perfil como punto de partida. Identificar las indicaciones libres. | Cambiar la tonalidad guardada por activar otro instrumento. |
| Instrumento | Declarar capacidades y generar posiciones, alternativas y restricciones propias. Informar si un recurso queda fuera del registro o carece de representación. | Imponer CAGED, polifonía o un diapasón a todos. |
| Presentación | Obtener etiquetas con idioma y notación. Elegir componentes, geometría, controles y salida PDF según las capacidades. | Guardar etiquetas traducidas como identificadores de dominio. |
| Persistencia | Leer versiones conocidas, conservar originales y controlar revisiones por recurso. Separar preferencias privadas de contenido compartible. | Inferir el instrumento de un dibujo histórico a partir del perfil activo. |

**Ejemplo de aceptación.** Una armonía de concierto B♭maj7 conserva raíz, tercera, quinta y séptima. Guitarra puede ofrecer inversiones, bajo puede mostrar posiciones para cada grado y la vista escrita para trompeta en Si♭ puede mostrar Cmaj7 como referencia armónica. Alternar vistas no crea un arreglo, no exige que la trompeta ejecute el acorde simultáneamente y no cambia el texto original ni las anclas.

**Tres operaciones distintas.** Transponer una canción o pizarra cambia el contenido por petición expresa. Elegir grafía o cifrado afecta la lectura. Convertir entre escrito y concierto aplica el intervalo del instrumento una sola vez. Para trompeta en Si♭, Do4 escrito suena Si♭3 y Do4 de concierto se escribe Re4. Conservar dirección, grado diatónico y octava, incluso al cruzar Do. [Referencia de transposición de Texas A&M](https://odp.library.tamu.edu/stepstomusictheory/chapter/transposing-instruments/). En guitarra y bajo distinguir también octava escrita de altura real cuando se incorpore lectura con registro. No añadir octava inventada a una raíz de acorde.

### Etapa 3A implementada

El [núcleo musical](../src/lib/teoria) solo importa módulos de esa carpeta. Usa identificadores internos de notas de A a G con alteraciones, independientes del idioma y de la notación que elija el usuario.

- [Notas e intervalos](../src/lib/teoria/notas.js) distingue clase cromática, grafía y altura con octava. La transposición cromática conserva el criterio histórico para los cifrados. Para alturas escritas y de concierto, `transponerAltura` recibe pasos diatónicos y semitonos con signo. Por ejemplo, un paso y dos semitonos descendentes llevan Do4 a Si♭3. El intervalo de cada instrumento se definirá en su etapa.
- [Escalas y tonalidades](../src/lib/teoria/escalas.js) comparte la composición diatónica con el círculo de quintas. [Acordes y arpegios](../src/lib/teoria/acordes.js) usa las [fórmulas comunes](../src/lib/teoria/formulas.js). Un bajo externo a la fórmula se conserva con inversión nula. La posición fundamental corresponde a la inversión cero.
- [Análisis del cifrado](../src/lib/analisisAcordes.js) admite entrada americana y latina y adapta los grados musicales, numerados desde uno, al contrato histórico del generador, que cuenta desde cero. La API anterior sigue disponible. Los arpegios se componen directamente desde la teoría, lo que elimina la dependencia circular con la creación de diagramas y la lectura de notas.

**Paridad con la revisión anterior.** Antes de la extracción se capturaron resultados de `77f4c84` en una referencia temporal. La comparación estructural cubrió 21 grafías de tónica, 10 escalas, 31 fórmulas, 9 familias de arpegios, tonalidades mayores y menores con sus sectores, bajos, inversiones, desplazamientos de −12 a +12 semitonos y una selección de posiciones de guitarra. Coincidieron los 4.659 casos. Las [pruebas permanentes](../src/lib/teoria.test.js) cubren además los cruces de octava, las alteraciones dobles, los grados compuestos y la compatibilidad de los adaptadores.

### Etapa 3B · Representación instrumental implementada

El [registro](../src/lib/instrumentos/registro.js) identifica instrumentos, afinaciones y capacidades. En 3B sólo estaba habilitada la guitarra estándar. El [adaptador de guitarra](../src/lib/instrumentos/guitarra/adaptador.js) reúne posiciones, grupos y zonas, editor, ventanas, transposición física, plantillas CAGED y digitaciones. Los módulos previos conservan sus rutas como delegados. El núcleo de teoría permanece independiente. Una futura representación sin diapasón podrá definir sus propias operaciones y limitar la polifonía y los controles disponibles.

El [diapasón](../src/lib/instrumentos/diapason.js) deriva alturas reales, registro, filas, trastes y referencias de la configuración física. En guitarra, la primera cuerda visual es Mi4 y la primera fila de digitaciones es Mi2. Se preservan las vistas de 15 y 22 trastes y las ventanas manuales. React y el PDF comparten las [celdas de acordes](../src/lib/instrumentos/representacion.js), los marcadores, la selección de patrones y las referencias. Cada medio conserva sus estilos y medidas.

**Contexto y compatibilidad.** Al crear se resuelve la elección explícita, luego el contexto heredado compatible y por último el perfil y los valores de fábrica. El generador y el editor nuevo fijan esa elección al abrirse. La lectura de v1 siempre usa guitarra estándar, incluso si cambia el perfil. En 3B el contexto explícito sólo existía en memoria y el resolver rechaza combinaciones desconocidas. Escalas y arpegios v1 mantienen sus fórmulas y su representación histórica. Las digitaciones personalizadas siguen siendo preferencias de guitarra por calidad y patrón. Abrir o imprimir no reescribe contenido.

**Propuesta de 3B adoptada en 4A.** Antes de guardar una segunda variante, definir un formato versionado separado de v1 para arreglos y elementos con identificadores estables de instrumento y afinación efectiva. Una canción o pizarra podrá tener varios contextos. Copiar el contexto del original al duplicar o importar. Aislar claves de caché, vistas y digitaciones por instrumento, afinación y familia de patrones. Mantener las tablas y validaciones de guitarra y probar lectores antiguos, rechazo de versiones desconocidas, permisos y reversión en un entorno aislado. En 3B no se implementó este formato ni se modificó SQL.

**Requisitos del bajo de cuatro cuerdas.** Definir registro real Mi1–La1–Re2–Sol2, orden visual, trastes, referencias, alcance de mano, patrones propios y alternativas de igual altura. Validar con bajistas qué voces simultáneas ofrecer. Condicionar los selectores y editores a las capacidades disponibles. Verificar transposición, digitaciones, dimensiones y legibilidad en pantalla e impresión y coexistencia con guitarra antes de habilitar el selector.

**Paridad con `25b5604`.** La comparación local temporal coincidió en 150 mapas de escalas, 135 de arpegios, 180 búsquedas de posiciones, 180 conversiones al editor, 720 transposiciones, 45 casos de edición de digitaciones, 36 renderizados React y 32 documentos HTML/SVG de impresión. Se incluyeron ambos idiomas y cifrados, selección múltiple, grados, referencias y digitación personalizada. Se ensayó lectura cruzada de Repertorio y Pizarra v1 en ambos sentidos. Las [pruebas permanentes](../src/lib/instrumentos.test.js) cubren contexto, alturas, edición y conservación del contenido. La comparación fue estructural, sin verificar impresión física ni capturas de navegador.

### Etapa 4A · Bajo eléctrico de cuatro cuerdas

**Implementación local sobre `c92c888`.** El [adaptador de bajo](../src/lib/instrumentos/bajo/adaptador.js) comparte teoría, diapasón, edición, transposición y presentación para pantalla y PDF con guitarra. Afinación estándar Mi1–La1–Re2–Sol2, Sol arriba en pantalla y Mi primero en las filas guardadas de digitación. Se eligieron 20 trastes (Mi1 a Si3) y una vista abreviada de 15. Se conservan los cinco idiomas y ambos cifrados.

- Configuración guarda principal y secundarios. Inicio muestra un selector con ambos configurados. Desde Pre-6A se recupera el último instrumento válido del navegador. En la creación se puede elegir otro instrumento sin cambiar el perfil. Cada representación conserva el suyo, incluso en canciones y pizarras mixtas.
- Escalas, modos y arpegios usan tres posiciones combinables por octava, con inicios en 0, 4 y 8 para Do, cuatro trastes y una extensión. Las digitaciones de arpegios permiten mover notas a otra cuerda conservando la altura. CAGED queda reservado a guitarra.
- En 4A, el generador proponía tríadas en La–Re–Sol desde el traste 5, con separación de al menos tres semitonos entre voces y diferencia de hasta dos trastes antes del 8 y tres desde el 8. Admitía inversiones con bajo de la tríada. Las séptimas se trabajaban como arpegios o dibujos manuales hasta los ajustes posteriores a Pre-6A. El transporte físico busca conservar el registro, admite desplazamientos de octava y rechaza posiciones sin espacio.

**Compatibilidad.** Sin contexto se interpreta guitarra estándar. Cada diagrama nuevo declara `contexto` con `instrumento` y `afinacion`. Las escalas tienen una columna opcional. Al guardar contenido con contexto se usa Pizarra v2 (mismo límite de 1 MiB) o el documento completo `temas.arreglo_v2`, que prevalece sobre la copia histórica de `notas`. Abrir o imprimir no convierte el legado. Los borradores y la caché por cuenta usan claves v2 con lectura de respaldo de las anteriores. Las preferencias de bajo se guardan en `digitaciones_bajo4` por usuario, instrumento, afinación, versión de patrón, calidad y posición. Se mantiene la tabla de guitarra.

**Publicación y recuperación.** La [migración transaccional](../supabase/migrations/202612300001_bajo4.sql) requiere el esquema hasta `202612220002_multiusuario.sql`. El cliente nuevo requiere esas columnas y la tabla nueva desde el inicio.

1. Ensayar primero en Supabase de prueba con dos cuentas, datos v1 y v2 y clientes de ambas versiones. Validar lecturas, escrituras, recuentos, RLS y recepción de `X-Client-Info: ydale-v2` por REST y RPC. La cabecera distingue versiones. La autorización sigue dependiendo de la cuenta. Los clientes anteriores pueden mostrar notas desactualizadas, no ven escalas con contexto ni pizarras v2 y se bloquean cambios sobre canciones promovidas. Revisar también operaciones administrativas y eliminaciones en cascada sin cabecera.
2. Con autorización expresa, detener escrituras y cerrar clientes antiguos, incluidas PWA sin conexión. Respaldar y comprobar la restauración de la base y de los borradores y preferencias locales de cada navegador. Aplicar la migración antes de publicar el cliente, actualizar las PWA y verificar documentos antiguos y nuevos.
3. Antes de las primeras escrituras v2 se puede volver al cliente previo manteniendo el esquema ampliado. Después, detener escrituras, preservar los cambios posteriores y las claves locales de ambas versiones, restaurar la copia en un entorno aislado y reconciliar los cambios con un lector v2. Evitar eliminar columnas o restaurar sobre datos recientes.

**Verificación local.** Las [pruebas de bajo](../src/lib/bajos.test.js) cubren 84 posiciones, 17 grafías de tónica, 10 escalas, 9 familias de arpegios, tríadas, transporte, borradores mixtos e impresión en cinco idiomas y dos notaciones. En PGlite se ensayaron migración, legado, restricciones, aislamiento y clientes anteriores. En Chromium con datos simulados se comprobó el perfil, la edición de digitaciones, la recarga, las vistas de escritorio y móvil emulado y la generación de PDF de Pizarra y Repertorio.

**Pendiente antes de publicar.** Probar en teléfono físico y con un bajista real la extensión en primeros trastes, cruces de cuerda, desplazamientos entre posiciones, cobertura de 20 trastes, comodidad y claridad de las tríadas e inversiones y legibilidad impresa. Validar la sincronización remota.

### Etapa 4B · Bajo eléctrico de cinco cuerdas

**Modelo compartido.** Los [dos modelos](../src/lib/instrumentos/bajo/modelo.js) usan el mismo adaptador. `bajo5` incorpora Si0 debajo de Mi1–La1–Re2–Sol2. El diapasón de 20 trastes cubre Si0–Si3 y mantiene Sol arriba. La quinta cuerda añade cinco alturas graves exclusivas y alternativas de igual altura desde Mi1 (quinta cuerda, traste 5). Las tres posiciones se calculan a partir de las alturas de las cinco cuerdas. En 4B, las tríadas automáticas seguían en La–Re–Sol para evitar voces cerradas en el registro más grave. El editor manual admite las cinco cuerdas. No se habilitan afinaciones alternativas.

**Selección y datos.** Guitarra, bajo de cuatro y bajo de cinco pueden ser principales o secundarios. El selector de Inicio permite alternar entre los configurados. Cada elemento conserva instrumento y afinación al editarlo, transportarlo o imprimirlo. Se mantienen documentos v2, lectura v1 y caché por cuenta. La clave de digitación distingue ambas variantes incluso con la misma calidad y posición.

**Publicación.** La [migración incremental de 4B](../supabase/migrations/202612300002_bajo5.sql) es necesaria porque 4A restringía los identificadores aceptados y la cantidad de filas. Se conservan la tabla histórica `digitaciones_bajo4`, su clave, los permisos y las filas existentes. La validación distingue cuatro o cinco filas ordenadas de grave a aguda. La aplicación comprueba además que se conservan las alturas de la plantilla.

Seguir el procedimiento de respaldo y recuperación de 4A. Ensayar en Supabase de prueba primero la migración de 4A si falta y después la de 4B. Aplicarlas en ese orden con autorización antes de publicar el cliente. Retirar clientes anteriores, incluidas las PWA, antes de crear contenido de cinco cuerdas. El cliente de 4A comparte la cabecera v2 y desconoce `bajo5`. Después de guardar datos nuevos, una reversión requiere conservar esos documentos, perfiles y digitaciones y reconciliarlos con un lector compatible. No se ejecutó SQL en producción.

**Resultados.** 233 pruebas superadas, lint y compilación correctos. Se probaron las 105 posiciones de cinco cuerdas y las 84 de cuatro, 17 grafías de tónica, 10 escalas, 9 familias de arpegios, edición, transporte, preferencias y documentos mixtos. Se verificó la impresión en cinco idiomas con ambas notaciones. PGlite comprobó la conservación de datos de 4A, restricciones, coexistencia e aislamiento por cuenta. En Chromium con datos simulados se probaron los tres instrumentos, edición, recarga, escritorio y móvil emulado y PDF de Pizarra y Repertorio.

**Pendientes.** Validar en teléfono físico y con un bajista el acceso a Si grave, los cruces entre Si y Mi, la comodidad de las extensiones, las tríadas y la legibilidad de cinco filas en papel. Para viento, separar altura escrita y de concierto, validar registro y digitaciones alternativas con músicos y condicionar los controles a la monofonía y al tipo de representación. Los campos de cuerdas, trastes y posiciones del bajo son específicos del diapasón.

### Etapa 5 · Prototipo de trompeta en Si♭

**Alcance.** El [adaptador](../src/lib/instrumentos/trompeta.js) declara tres pistones y ejecución monofónica. La [tabla de Yamaha](https://www.yamaha.com/en/musical_instrument_guide/common/images/trumpet/fingering.pdf) sirve de referencia para 31 alturas escritas de Fa♯3 a Do6 (Mi3–Si♭5 de concierto), sus digitaciones convencionales y las alternativas indicadas. El parcial H se obtiene a partir de la altura escrita y del descenso nominal de los pistones (2, 1 y 3 semitonos). Se utilizan los parciales 2, 3, 4, 5, 6 y 8. El modelo omite el séptimo natural, pedales, correcciones de afinación y registros extendidos. Ver también la [explicación de la serie armónica de Bob Gillis](https://bobgillis.wordpress.com/2012/08/24/bb-trumpet-fingering-chart-and-overtone-series/).

**Uso.** Seleccionar la trompeta en Configuración, Inicio o al crear una escala o arpegio. Se introduce la tónica de concierto. Volver a pulsar una tónica alterada alterna la grafía. La vista escrita sube una segunda mayor diatónica desde el original, con cambio de octava cuando corresponde. Si♭3 de concierto se lee Do4 escrito. El transporte explícito del documento sigue siendo una operación separada. Las letras, los cifrados de Estructura y los títulos originales permanecen en su tonalidad.

La [vista común](../src/lib/vistaTrompeta.js) genera una octava completa, hacia abajo si la subida rebasa Do6. Cada columna indica nota, octava, intervalo, tres pistones en orden vertical y parcial. El botón ↻ recorre las alternativas. Registro, lectura, nota o grado principal y alternativa son controles de vista por tarjeta. Se imprimen según la selección activa y desde Pre-6A se recuperan localmente al recargar. El prototipo consultaba tríadas y séptimas como arpegios. Los ajustes posteriores a Pre-6A ampliaron la consulta al catálogo del generador. Se omiten el generador de posiciones simultáneas, los patrones de cuerdas y el editor de digitaciones de diapasón. Se mantienen disponibles los elementos de otros instrumentos.

**Persistencia y publicación.** El contexto `{"instrumento":"trompetaBb","afinacion":"Bb"}` usa el formato v2 de 4A. Se mantienen las tablas de preferencias de cuerdas. La [migración de la etapa 5](../supabase/migrations/202612300003_trompeta.sql) amplía las restricciones de contexto y tónica de `escalas`. Admite las cinco grafías con bemol únicamente en trompeta. La prueba aislada detectó que la restricción original rechazaba Si♭. No se reescriben filas ni se modifican permisos o políticas.

Comprobar qué migraciones de 4A y 4B ya están instaladas. Ensayar en Supabase de prueba, respaldar y ejecutar las pendientes en orden, incluida la de trompeta, antes del cliente nuevo y con autorización explícita. Actualizar las PWA antiguas antes de crear elementos de trompeta. Los clientes anteriores que usan v2 desconocen este contexto. Si existen escrituras nuevas, detenerlas y preservar los documentos, perfiles y borradores para recuperar con un lector compatible siguiendo el procedimiento de 4A. No revertir las restricciones sobre filas incompatibles.

**Resultados locales.** 237 pruebas correctas, lint y compilación correctos con el aviso de tamaño de Vite. Las [pruebas de trompeta](../src/lib/trompeta.test.js) cubren parciales, octavas, conversión reversible, 17 grafías, 10 escalas, 9 familias de arpegios, documentos mixtos y ambos PDF con cinco idiomas y dos notaciones. PGlite verificó las restricciones y la conservación del legado. En la demo aislada de Chromium se probaron los cuatro instrumentos, creación y reapertura, vistas de escritorio y móvil emulado, lectura escrita y generación de ambos PDF.

**Validación pendiente.** Probar con trompetistas el registro cómodo, las digitaciones alternativas, la utilidad de mostrar H y la claridad de los recorridos descendentes. Revisar la lectura escrita frente al cifrado de concierto en ensayo, móvil físico y papel. Evaluar más adelante una vista lateral de pistones. Esta primera versión no incluye pentagrama, audio ni técnica de respiración o articulación.

### Etapa 5B · Saxofón tenor en Si♭

El [adaptador del tenor](../src/lib/instrumentos/saxoTenor.js) comparte con la trompeta los [recorridos monofónicos y las referencias armónicas](../src/lib/instrumentos/viento.js). La música sigue en alturas de concierto. Al escribir la parte se suman ocho pasos diatónicos y catorce semitonos. Do4 escrito suena Si♭2, una octava por debajo de la trompeta. El registro escrito Si♭3–Fa6 corresponde a La♭2–Mi♭5. El recorrido invierte la dirección si excedería el límite superior. El acorde muestra una nota por grado en un registro de consulta, mientras el arpegio ordena los sonidos y cierra la octava.

Se consultaron [Yamaha](https://www.yamaha.com/en/musical_instrument_guide/saxophone/play/play002.html) y las tablas de [primera](https://www.wfg.woodwind.org/sax/sax_bas_1.html) y [segunda octava](https://www.wfg.woodwind.org/sax/sax_bas_2.html) de Woodwind Fingering Guide. La [geometría original](../src/lib/llavesSaxo.js) muestra únicamente las llaves accionadas por el músico. Se comparte entre pantalla y papel. Incluye alternativas de Fa♯ cromático, Si♭ Bis, lateral y 1+1, Do lateral y Fa6 frontal. La llave de octava interviene desde Re5. El Fa♯6 queda pendiente de confirmar el modelo y su mecanismo. Se excluyen altissimo y multifónicos.

**Compatibilidad y publicación**

- El contexto es `{"instrumento":"saxoTenorBb","afinacion":"Bb"}`. Continúan los documentos v1 y v2. Los controles de lectura, registro, grados y alternativa por altura escrita son locales por cuenta y elemento. El borrador local escribe en `:pizarra:v3` y, en ausencia de esa copia, sigue leyendo v2 y la clave histórica. Guardar trabajos pendientes antes de alternar versiones para evitar copias divergentes.
- Antes de publicar, respaldar y verificar las migraciones hasta 202612300003. Ensayar [202612300004_saxo_tenor.sql](../supabase/migrations/202612300004_saxo_tenor.sql) en Supabase de prueba con dos cuentas y confirmar el paso de `X-Client-Info: ydale-v3` por PostgREST. Aplicarla con autorización **antes** de distribuir el cliente v3. La cabecera identifica compatibilidad, la autorización sigue dependiendo de las políticas de cuenta.
- La migración amplía las restricciones de escala, admite v2 y v3 y bloquea cambios y borrados de registros con saxo desde clientes anteriores, incluidas las RPC de pizarras. Puede bloquear la edición completa de una canción en un cliente antiguo. Actualizar también las PWA abiertas. La protección de documentos no cubre cambios de perfil realizados por aplicaciones antiguas.
- Para revertir, detener escrituras, respaldar nuevamente y mantener las protecciones SQL si hay documentos de saxo. Recuperar esos documentos con un cliente compatible. Antes de restaurar las restricciones anteriores comprobar que no queden contextos de saxo en escalas, arreglos ni pizarras. Conservar los borradores locales v3. No convertir ni borrar datos automáticamente.

**Resultados locales y pendientes**

250 pruebas correctas, lint y compilación. PGlite aislado verificó restricciones y rechazo de escrituras antiguas. Se probaron registros y grafías, reapertura, lectura, cinco idiomas, ambas notaciones y PDF de Repertorio y Pizarra. Se revisaron escritorio y móvil emulado en Chromium. Pendientes la impresión física y la validación con saxofonistas de la disposición de palma, meñiques, Bis, orden de alternativas, afinación y claridad de la llave de octava. Evaluar una consulta directa por nota escrita o real y octava. Requiere un selector de altura absoluta y una presentación propia para evitar confundirla con la raíz de un acorde.

### Pre-6A · Consolidación funcional y visual

**Implementación local sobre `56a1b6a`.** Se conserva el perfil de Supabase Auth, los documentos v1 y v2 y las preferencias de digitación sincronizadas de guitarra y bajo. Esta etapa no requiere migraciones, cambios de infraestructura ni una actualización de los datos musicales.

| Alcance | Qué se recuerda | Recuperación |
|---|---|---|
| Cuenta | Nombre, proyecto, idioma, notación, principal, secundarios y afinaciones | El perfil de Auth prevalece sobre el idioma de la pantalla de acceso. El cliente espera la sesión inicial en línea y aplica el idioma y el cifrado antes de mostrar el espacio personal. |
| Cuenta y navegador | Último instrumento activo | Se recupera si sigue configurado y el principal coincide. Si cambia el principal o se retira el activo, se usa el principal vigente. No se reinterpretan elementos existentes. |
| Documento y tarjeta | Notas o grados, intervalos, patrones, grafía, referencia de escala, resaltado local, lectura de trompeta, registro y alternativas por altura | Las vistas locales se separan por cuenta, canción, pizarra guardada o borrador e identificador del elemento. La tarjeta y el PDF consultan la misma vista. |

El [almacenamiento local](../src/lib/espacioTrabajo.js) utiliza el espacio de la cuenta y las claves versionadas `activo:v1` y `vistas:v1`. Abrir un documento no escribe los valores predeterminados. Guardar como nueva copia la vista actual y permite cambiarla por separado. Los editores de escalas y arpegios mantienen los cambios de visualización en memoria hasta confirmar. Cancelar descarta la vista previa. Cambiar la tónica, el tipo o la calidad invalida las selecciones incompatibles. Las vistas sobreviven al cierre de sesión en el mismo navegador. Borrar los datos del sitio o cambiar de origen no transfiere estas preferencias. Si se bloquea el almacenamiento local, los cambios de vista se mantienen en memoria mientras el documento siga abierto.

**Interfaz.** Inicio agrupa selector, Configuración y Cerrar sesión en una barra propia, con etiquetas visibles en escritorio e iconos con nombres accesibles en móvil. Se conservaron logo, colores de marca y Varela Round. Se compartieron estilos de campos, foco, controles activos y acciones secundarias. Se ajustaron los iconos, la distribución de formularios y los controles de instrumentos sin cambiar las reglas musicales.

**Verificación.** 58 pruebas dirigidas superadas, incluidas las [pruebas de contexto local](../src/lib/espacioTrabajo.test.js), cinco idiomas, ambas notaciones, compatibilidad instrumental y PDF. Lint y compilación correctos. Continúa el aviso de Vite por tamaño del paquete principal. En Chromium con datos simulados se probaron recarga, salida y reingreso, cambio de cuenta, navegación, registro y digitaciones de trompeta, patrones de guitarra y bajo, edición, cancelación y reapertura de dos pizarras independientes. Se revisaron anchos de 360, 390 y 1280 píxeles.

**Pendiente.** Verificar en un teléfono físico y con dos dispositivos reales la sincronización del perfil en Supabase de prueba. El último instrumento y las vistas se mantienen por navegador. Si se cambia el dominio en 6B, incluir estas claves en el ensayo de continuidad local. La identidad pública y la bienvenida siguen pendientes de 6A.

### Ajustes posteriores a Pre-6A

El [generador de bajo](../src/lib/instrumentos/bajo/acordes.js) busca dos, tres o cuatro voces sobre ambos bajos. Prioriza las fórmulas completas, conserva los grados que definen la calidad y respeta el bajo indicado. Puede omitir la quinta justa en una díada de tríada y usar, por ejemplo, tercera y séptima sin fundamental como referencia de un acorde de séptima. Conserva la suspensión y las quintas alteradas. El cifrado indica el bajo efectivo de una inversión. La lista de voces y los grados omitidos se ven durante la búsqueda. Cuando hay omisiones se vuelven a calcular a partir del diagrama guardado para la tarjeta y el PDF.

La búsqueda restringe la apertura a dos trastes antes del octavo y a tres desde el octavo. Incluye las cuerdas al aire en ese cálculo. Exige al menos cinco semitonos entre voces cuando la inferior está por debajo de Mi2, y dos en el resto del registro. Los filtros permiten usar todas las cuerdas o un grupo contiguo. Desde las correcciones de acordes, la tónica individual permite guardar y editar un diagrama de una voz. Estas reglas son conservadoras. Debe validarse con bajistas la comodidad por instrumento, en especial la separación de voces graves y las posiciones con cuerdas intermedias silenciadas.

Repertorio y Pizarra comparten el selector de cuatro instrumentos. Inicialmente muestra el activo. La trompeta consulta las fórmulas del catálogo en el generador. Desde las correcciones de acordes, este guarda referencias armónicas y los arpegios se crean en su propia herramienta. Las tarjetas y los PDF distinguen el título musical y el instrumento. Los pistones presionados usan teal y las opciones muestran la dirección y el tipo de lectura con texto. La leyenda de pistones y las referencias de escala activadas se mantienen. Los arpegios extendidos de trompeta requieren un cliente actualizado para conservar su calidad al editar.

### Correcciones de acordes previas a 6A

El generador guarda los acordes de trompeta como referencias armónicas en la colección de acordes v2. Guarda el cifrado de concierto, incluido el bajo si corresponde, junto con el contexto de trompeta. La representación calcula cada digitación de forma independiente, sin dirección ni secuencia. La lectura escrita y las alternativas activas se recuperan como preferencias locales y se aplican también al PDF. Los arpegios existentes conservan su tipo y sus datos.

La referencia es una variante del formato v2 existente. Usa la identidad y el cifrado del acorde y prescinde de los campos propios del diapasón. El cliente actualizado lee los documentos anteriores. La restricción SQL ya admite el arreglo v2 y las pizarras v2. Los clientes anteriores esperan un diapasón para todos los acordes y pueden fallar al abrir un documento con una referencia de trompeta. Actualizar las pestañas y las PWA antes de guardar estas referencias y conservar los documentos v2 si fuera necesario recuperar una versión.

La tónica individual de ambos bajos se guarda como un diagrama de cuerda con una sola nota. El título utiliza el nombre de la fundamental y la tarjeta y el PDF indican «Una voz». La edición usa el editor de cuerdas habitual. Las omisiones se muestran en el generador y pueden consultarse en las tarjetas guardadas con «Ver voces». El control de digitación alternativa de trompeta ocupa menos altura visual y mantiene un área pulsable de 44 px.

Pasaron 48 pruebas dirigidas, lint y compilación. En la demo de Chromium se verificaron el guardado, la edición, la recarga, la lectura escrita y ambos PDF en escritorio y móvil emulado. Continúa el aviso de tamaño de Vite.

### Revisión integral de calidad previa a 6A

**Correcciones**

- El buscador compartido da prioridad al cifrado exacto. Antes, Enter podía elegir C/Eb al escribir C/E o Do/Mi. Las demás sugerencias siguen disponibles. El resaltado de la lista coincide con la opción anunciada por el lector de pantalla.
- La guitarra utiliza la grafía del acorde en el editor, la tarjeta y los PDF. Por ejemplo, al guardar Eb se conservan las etiquetas Eb y Bb de la propuesta. Se mantienen las alturas y coordenadas. Los nombres libres sin análisis conservan la representación cromática habitual.
- Con trompeta activa, «Acorde» abre el generador de referencias armónicas y «Arpegio» abre el editor de arpegios. En Estructura se evita insertar una traducción de «Sin nombre» como cifrado. El contador de bloques usa los cinco idiomas y los ejemplos de cifrado respetan la notación elegida.
- Tema y Escala usan el diálogo común, con foco contenido, cierre por Escape, recuperación del foco y bloqueo durante el guardado. El formulario de tema vincula cada etiqueta con su campo y permite desplazarse en pantallas bajas.

**Refinamientos**

- Los buscadores y menús comparten estilos de panel, selección y foco. En escritorio compatible, CSS permite redondear el desplegable nativo y distinguir la selección con color y marca. Se conserva la presentación del sistema en táctiles y navegadores sin soporte. Las sugerencias de datalist siguen dependiendo del navegador.
- La barra de Pizarra usa dos columnas hasta 368 px. Los selectores de séptimas y modos se redistribuyen en pantallas estrechas. El editor manual reserva ancho táctil por traste y limita el desplazamiento al gráfico.
- Se distinguen cuerdas, trastes y cejuela por grosor y contraste. Se ampliaron los marcadores compactos de acordes, se despejó la cruz de cuerda silenciada y se hizo más visible la referencia fuera del patrón. El borde discontinuo de la nota opcional coincide con la convención del PDF.

**Comprobaciones y límites**

Pasaron las 246 pruebas automatizadas, lint y compilación. La suite cubre los cuatro instrumentos, transposición, patrones, digitaciones, preferencias, documentos, cinco idiomas, ambas notaciones y exportaciones. Se comprobó la prioridad de las 1.092 entradas del catálogo y se añadió una regresión de grafía para guitarra en ambos PDF. Vite mantiene el aviso de tamaño del paquete principal.

En Chromium con datos simulados se comprobaron navegación, foco, teclado, cambio de instrumento, guardado y recuperación de vistas, edición de bajo y generación de PDF de Pizarra y Repertorio. Se muestrearon anchos de 320 a 1280 px con los cinco idiomas, sin desbordes de página en los casos probados. El desplazamiento interno del diapasón largo es intencional. No se modificaron formatos, infraestructura ni datos de producción.

**Propuestas pendientes**

- Validar la lectura a distancia, la selección táctil y el teclado virtual en tablet y teléfono físicos. Probar los selectores con Safari, Firefox y lectores de pantalla. Confirmar sincronización entre dispositivos en un entorno de prueba.
- Validar con bajistas la comodidad de las posiciones graves y las omisiones de voces. Contrastar con trompetistas los registros y digitaciones alternativas antes de cambiar su orden o sus reglas.
- Para 6A, partir de los estilos de campos, paneles, botones y diálogos compartidos. Mantener separadas las convenciones de impresión sobre blanco. Evaluar la carga diferida de herramientas pesadas por separado si las mediciones de inicio lo justifican. 6A y 6B siguen pendientes.

### Afinaciones alternativas · Trabajo futuro

Probar primero opciones habituales como Drop D y Mi♭ estándar en guitarra, Drop D en bajo de cuatro cuerdas y Si♭ estándar en bajo de cinco. Confirmar alcance y registro con instrumentistas antes de habilitarlas.

| Nivel | Regla |
|---|---|
| Cuenta | Preferencia predeterminada por instrumento. Usar la afinación de fábrica cuando falte una preferencia válida. |
| Canción | Excepción opcional por instrumento, aplicable solo al crear elementos dentro de la canción. |
| Creación | La elección explícita prevalece sobre la excepción de canción y la preferencia de cuenta. |
| Elemento guardado | Leer siempre su afinación efectiva. Conservarla al editar, copiar, transportar y exportar. El legado sin contexto mantiene guitarra estándar. |

Los cambios de preferencia no reescriben diagramas ni digitaciones. Si se ofrece reafinar un elemento, crear una copia y confirmar explícitamente las posiciones resultantes. Validar patrones CAGED por afinación. Mostrar solo patrones comprobados y mantener las digitaciones personalizadas separadas por instrumento, afinación y versión. Generador, editor, transporte y PDF deben usar las alturas reales de cada cuerda y compartir la representación. Probar alturas, notas al aire, inversiones, patrones, compatibilidad y exportación en ambos cifrados.

Definir cómo guardar las excepciones de canción y validar los identificadores admitidos por las restricciones de escalas y digitaciones. Ensayar en una base aislada la convivencia de documentos v1 y v2, la protección frente a clientes anteriores, los permisos y la reversión. Para estos ajustes se reutilizan los formatos actuales y las afinaciones disponibles.

### Instrumentos y afinaciones

| Instrumento | Primera propuesta de alcance | Validación necesaria |
|---|---|---|
| Guitarra | Adaptador que reproduce afinación y orden actuales, CAGED, grupos de cuerdas, inversiones, bajos, notas opcionales, ventanas manuales y digitaciones personalizadas. | Comparación con los resultados actuales en todas las calidades. Mantener dibujos libres aunque no se puedan analizar. |
| Bajo de cuatro | Perfil inicial Mi1–La1–Re2–Sol2 de grave a aguda. Compartir cálculo de altura por cuerda y traste. Priorizar raíces, intervalos, escalas y arpegios. | Probar posiciones cómodas, cambios de mano, saltos y patrones con bajistas. Validar las tríadas compactas disponibles. |
| Bajo de cinco | Si0–Mi1–La1–Re2–Sol2. Se conserva el contexto por elemento. | Validar alcance de la mano, cambios de cuerda y lectura del registro grave. |
| Trompeta | Prototipo en Si♭, con vista melódica, registro, combinaciones de pistones y alternativas por altura. La armonía sirve de referencia. | Entrevistar con el prototipo. Validar tonalidad escrita, registro cómodo, digitaciones alternativas, articulación, respiración y utilidad real de un pentagrama frente a otros apoyos. |
| Próximos instrumentos | Registrar un nuevo perfil con capacidades y representaciones opcionales. | Probar que teoría, canción y setlist se puedan usar sin implementar posiciones de cuerda. |

**Investigación de viento pendiente.** Invitar a músicos con distintos niveles y contextos de ensayo. Observar cómo leen una misma canción, cómo reciben una tonalidad del grupo y qué anotan para tocar. Comparar ejemplos de lectura de concierto y transpuesta en papel y móvil. Registrar errores, tareas logradas y vocabulario. Acordar con ellos los requisitos mínimos antes de ampliar las herramientas. Validar luego el prototipo con material propio o autorizado. La documentación teórica no reemplaza esta prueba.

**Instrumento principal.** Determina qué herramientas y representaciones se ofrecen por defecto. Los instrumentos secundarios amplían las opciones disponibles. El modelo debe admitir en el futuro varios instrumentos en una misma canción o pizarra, con instrumento explícito por arreglo o elemento cuando corresponda. La elección del perfil se usa para iniciar el trabajo. Al abrir contenido guardado, su instrumento determina cómo se muestra y edita.

**Afinación predeterminada por instrumento.** En Repertorio y Pizarra, al crear contenido musical con afinación, una elección explícita tiene prioridad. Si el elemento se crea dentro de una canción o arreglo con afinación propia para ese instrumento, usarla como valor inicial. En los demás casos, usar la preferencia de ese instrumento o su configuración de fábrica. Cada canción, arreglo o elemento puede tener su propia afinación.

Guardar la afinación efectiva con el contenido que la usa. Cambiar la preferencia del instrumento se aplica únicamente a nuevas creaciones. En importaciones y duplicaciones, conservar la afinación del original. Cambiar explícitamente la de un elemento existente puede requerir revisar el diagrama u ofrecer un recálculo en una copia. Mostrar únicamente los patrones válidos para esa afinación, incluido CAGED cuando corresponda.

### Compatibilidad y transición

1. Capturar ejemplos sintéticos de cada formato antes de extraer teoría. Mantener las exportaciones actuales como delegados y comparar los resultados para las doce clases, alteraciones, acordes con bajo y sufijos libres. Separar el analizador antes del generador.
2. Interpretar los dibujos históricos sin instrumento ni afinación explícitos con la guitarra y la afinación histórica, con independencia del perfil actual. La letra, los cifrados literales y las fórmulas pueden seguir siendo comunes. Conservar las notas libres con su alcance original.
3. Construir lectores por versión con pruebas de lectura, edición y relectura. Una versión desconocida debe conservar su original y bloquear la escritura incompatible. Evitar reserializar al abrir, cambiar idioma, imprimir o cambiar de instrumento. Comparar ID, orden, referencias, instrumento, afinación, grafía, trastes, anclas, repeticiones y desplazamiento.
4. Antes de escribir un formato nuevo, elegir entre datos separados de arreglo y documentos versionados. Preferir guardar los nuevos arreglos por separado del campo de notas que clientes anteriores reescriben. Para pizarras revisar el límite y la restricción v1 en SQL. No esconder campos imprescindibles en v1. Conservar las digitaciones actuales y diseñar una clave futura por cuenta, instrumento, afinación, versión de patrón y variante.
5. Ensayar en copia aislada los clientes antiguos, incluidos dispositivos sin red. Habilitar primero lectura compatible y protección de escritura en servidor. Después habilitar creación en un grupo de prueba. Una actualización automática de la PWA no garantiza que desaparezcan los clientes antiguos.
6. Antes de cualquier futura migración autorizada, verificar restauración de base, archivos privados y borradores locales por separado. Comparar inventarios y vínculos antes y después. Si falla, detener nuevas escrituras del formato afectado, conservar las posteriores al corte y volver a una versión capaz de leerlas. Probar la recuperación antes de retirar el lector anterior.

## Inicio, acceso, preferencias e idiomas

**Decidido.** Conservar Repertorio, Pizarra Musical y Setlists. Retirar progresivamente la identidad fija de la banda. Contemplar un engranaje para Configuración, sin definir aún distribución, colores ni diseño final.

La configuración inicial prioriza el nombre del usuario, el nombre del proyecto musical, el instrumento principal y los secundarios, el idioma y el sistema de notación. La foto personal y el tema visual quedan para más adelante.

**Propuesta de propiedad.**

| Alcance | Preferencias o datos | Comportamiento inicial |
|---|---|---|
| Persona | Nombre visible, idioma, notación, instrumento principal e instrumentos secundarios | Perfil opcional por UUID con acceso privado. Usar español, americano y guitarra para cuentas sin configuración. El instrumento principal orienta las herramientas y representaciones iniciales. |
| Espacio personal o proyecto | Nombre de banda o proyecto y logo opcional | Mostrar el nombre y el logo si existen. Distinguir el logo de proyecto de la marca de la aplicación. Empezar con un único espacio implícito. |
| Sesión | Instrumento activo y vista escrita o de concierto | Selector rápido en Inicio con dos o más instrumentos configurados. Pre-6A conserva la selección por cuenta y navegador. Respetar el instrumento de cada elemento guardado. |
| Instrumento | Afinación predeterminada por instrumento y preferencias de digitación y patrones | Usar la afinación predeterminada para iniciar nuevas creaciones en Repertorio y Pizarra. |
| Canción, arreglo o elemento | Afinación propia y, cuando corresponda, instrumento, digitaciones y patrones | Conservar la configuración guardada aunque cambien las preferencias del perfil. Avisar antes de abandonar un borrador incompatible. |

Las preferencias se guardan con `auth.updateUser` en `user_metadata.perfilMusical` de Supabase Auth. El cliente lee la sesión de la cuenta y actualiza el perfil al recibir cambios de usuario. Son datos de presentación que el usuario puede editar. Las decisiones de acceso siguen dependiendo de la identidad autenticada y RLS. Se preservan los demás metadatos del usuario. El guardado requiere conexión y mantiene el formulario abierto ante un error. Esta etapa utiliza el esquema existente. [Perfil](../src/lib/perfil.js) · [Configuración](../src/components/Configuracion.jsx) · [Acceso](../src/components/Acceso.jsx).

El nombre del proyecto reemplaza al logo en Inicio cuando se completa. El nombre personal es opcional. El modelo incluye instrumentos secundarios y afinaciones por instrumento. La guitarra y ambas variantes de bajo ofrecen únicamente su afinación estándar. Cada afinación alternativa requiere un adaptador validado.

### Bienvenida pública

Contemplar una bienvenida con la futura identidad de la aplicación y accesos directos para **Iniciar sesión** y **Registrarse**. Queda abierto si conviene una pantalla independiente o integrar la bienvenida con la autenticación. Comparar ambas opciones en escritorio y teléfono según la facilidad para encontrar esas dos acciones y la cantidad de pasos para completarlas. Los retornos de autenticación, la confirmación de correo y la recuperación deben seguir llegando al flujo correspondiente. Con sesión activa, el acceso habitual lleva al espacio personal.

### Internacionalización

Configuración ofrece español (`es`, inicial y de respaldo), inglés (`en`), portugués de Brasil (`pt-BR`), francés (`fr`) e italiano (`it-IT`). La preferencia se guarda por cuenta en `user_metadata.perfilMusical.idioma`, independientemente de la notación. Las fechas de las pizarras, los setlists y sus exportaciones usan Intl con la región del idioma. Los ordinales de intervalos se resuelven con i18next. El último idioma de acceso se recuerda en el dispositivo para mostrar la autenticación antes de conocer la cuenta. Tras iniciar sesión prevalece el idioma del perfil, con español para cuentas sin preferencias. Los catálogos JSON se agrupan por idioma y módulo en [src/i18n](../src/i18n). Para incorporar otro idioma, agregar sus catálogos y registrarlo en [la configuración central](../src/i18n/index.js). Queda pendiente revisar la terminología con músicos de cada idioma.

- Inventariar navegación, botones, modales, ayudas, nombres accesibles, validaciones, mensajes de red, autenticación y errores de RPC. Traducir códigos conocidos en los límites de la aplicación. Revisar aparte los correos de Supabase.
- Extraer etiquetas de escalas, bloques y arpegios. [musicaRepertorio.js](../src/lib/musicaRepertorio.js) también compara etiquetas españolas para interpretar referencias históricas. Mantener esos alias al traducir. Sustituir comparaciones internas como `modo === 'Grados'` por valores estables mediante una capa compatible.
- Separar idioma, sistema de notas y elección ♭/♯. Por ejemplo, una interfaz en francés puede mostrar C♯m/G♯ y una inglesa Do♯m/Sol♯. Convertir raíz y bajo reconocidos, conservar calidad y grafía original. No reemplazar letras dentro de palabras, letras de canciones, nombres de usuario o anotaciones libres. Validar entradas latinas además de la presentación.
- Mantener un glosario revisado por músicos de cada idioma. Distinguir bajo como instrumento, voz grave y nota tras la barra. Revisar equivalencias de B/Si, sostenido, bemol, grado, inversión, digitación y nombres modales. Acordar qué sufijos permanecen convencionales.
- Revisar `lang` de HTML, fechas `es-AR`, búsquedas, segmentación por grafemas y ancho de anclas. Probar etiquetas largas, plurales y cortes en los tres PDF. Las preferencias de lectura no deben traducir el contenido escrito por los usuarios.

La [capa de notación](../src/lib/notacion.js) reconoce raíces y bajos en ambos sistemas en campos musicales. Los identificadores de escala, modo, patrón, ruta y estructura conservan los valores históricos. La vista y el PDF convierten los símbolos reconocidos, incluidas inversiones y alteraciones. Las anotaciones libres y los cifrados que no se reconocen se conservan literalmente. Las nuevas entradas musicales reconocidas se normalizan al formato americano compatible con el motor actual.

## Proyectos y colaboración

**Propuesta conceptual diferida.** Un usuario puede tener un espacio personal y pertenecer a varios proyectos. Una pizarra guardada denominada «proyecto» en el código actual sigue siendo un documento. Evitar usar su ID como identidad de banda.

| Entidad futura | Datos y visibilidad |
|---|---|
| Espacio y membresía | Tipo personal o compartido, nombre, logo, usuario, rol y estado. Cada espacio personal nace privado. |
| Canción y setlist | Letra, estructura, armonía, tonalidad de concierto, tempo opcional, orden y datos del evento. Referencias acotadas al mismo espacio. |
| Arreglo | Canción, versión, instrumento, afinación, digitaciones, diagramas y anotaciones de una parte. Puede haber dos partes distintas del mismo instrumento. |
| Capa personal | Preferencias, vista activa, anotaciones y material privado del músico. Mostrar por defecto la parte elegida y permitir consultar otras autorizadas. |
| Adjuntos | Partitura PDF o imagen, autor, versión, canción o arreglo, ruta privada, tamaño y permisos. Evaluar MusicXML como archivo intercambiable si hay demanda. Un visor y descarga pueden bastar. |

**Ejemplo.** El grupo modifica la forma de una canción una sola vez. El guitarrista ve sus inversiones, el bajista sus posiciones y la trompetista su parte escrita. Si cambia la tonalidad común, marcar las partes que requieren revisión. Conservar la versión anterior y evitar regenerar automáticamente las digitaciones manuales.

1. **Acceso.** Proponer propietario que gestiona miembros y bajas, editor que modifica material autorizado y lector sin escritura. Invitaciones de uso único, con vencimiento, aceptación autenticada y revocación. Definir transferencia del último propietario. Una cuenta nueva o una invitación pendiente no hereda repertorios.
2. **Aislamiento.** Evaluar membresía vigente y rol en cada operación de base y Storage, incluidas funciones RPC, búsquedas, copias y exportaciones. Mantener claves compuestas por espacio y revisar funciones con privilegios elevados. Los filtros de interfaz solo organizan la vista. [RLS de Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security) y [acceso a archivos](https://supabase.com/docs/guides/storage/security/access-control).
3. **Edición.** Extender el control de revisión a canción, estructura y arreglo. Guardar cambio, autor autenticado, fecha y versión previa en una operación atómica. Ante conflicto, conservar borrador y ofrecer comparar, recargar o duplicar. No fusionar por posición dos cambios de letra y anclas sin revisión. Restaurar creando una versión nueva.
4. **Avisos.** Empezar con historial y avisos internos optativos por proyecto después de confirmar la escritura. Excluir contenido privado. Evaluar actualización en vivo solo si los ensayos la justifican.
5. **Revocación.** Separar cachés por usuario y espacio. Revalidar permisos al reconectar y retirar copias al salir del proyecto. Resolver antes del piloto si se admite acceso compartido sin red y por cuánto tiempo. Las copias descargadas o impresas no pueden retirarse a distancia.
6. **Adjuntos.** Validar tipo, tamaño, cuota, permiso de distribución, conservación de versiones y borrado. Usar acceso autenticado o enlaces temporales según el caso. Excluir inicialmente edición de partituras, reconocimiento óptico y sincronización automática de partes.

**Transición futura.** Ensayar asignar a cada titular un espacio personal sin cambiar los ID de temas ni de setlists. Mantener privados los documentos ambiguos. Compartir o copiar solo mediante una acción explícita que indique qué partes se incluyen. Definir antes qué ocurre con arreglos, versiones y adjuntos al abandonar o eliminar un proyecto.

## Identidad e infraestructura

**Decidido.** Conservar el repositorio, el proyecto de Vercel, el proyecto de Supabase, las cuentas y los identificadores internos. La identidad pública y la conveniencia de un dominio propio se evaluarán más adelante. La propuesta para esa etapa es ensayar primero la renovación de marca en el origen actual y evaluar un dominio propio sobre el mismo alojamiento.

### Inventario y evidencia

El 30 de diciembre de 2026 se consultaron únicamente recursos web públicos, sin iniciar sesión. [Inicio publicado](https://ydale.vercel.app/) y [ruta de retorno](https://ydale.vercel.app/auth/callback) respondieron HTTP 200, servidor Vercel y título «Y daaaale!». El [manifest público](https://ydale.vercel.app/manifest.webmanifest) respondió 200 con nombre YDALE. El JavaScript enlazado por Inicio, `/assets/index-CW_Qe8em.js`, contenía la referencia de Supabase documentada y el prefijo de caché por cuenta. Esto verifica un origen operativo y la configuración incluida en ese cliente. No acredita la revisión exacta desplegada, el éxito de un login ni el estado remoto de las políticas.

| Capa | Situación al corte | Acción propuesta |
|---|---|---|
| Nombre público | [index.html](../index.html), [Logo](../src/components/Logo.jsx), Acceso, PantallaAcceso, ejemplo de NuevoTemaModal, descarga de RecuperarPizarra, errores e impresión de Setlists | Centralizar marca y revisar textos accesibles, títulos, mensajes y archivos descargados. Mantener independiente el nombre del proyecto musical. |
| Identidad gráfica | `public/logo.png` y `public/icon.png` son originales distintos. [generate-icons.mjs](../scripts/generate-icons.mjs) deriva los iconos desde el segundo. | Conservar originales recuperables, regenerar favicon, Apple, normales y adaptables. Revisar tamaños y recortes. [Identidad visual](identidad-visual.md) menciona el antiguo PIN y debe interpretarse como antecedente. |
| PWA | Manifest en Vite con nombre y nombre corto YDALE, descripción de banda, idioma es, `id`, `scope` y `start_url` en `/`. Metadatos Apple en HTML. | Mantener ID y ámbito al renovar marca en el mismo origen. Verificar actualización real de iconos y nombre en instalaciones antiguas. [Identificador del manifest](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/id). |
| Dominio y hosting | `ydale.vercel.app` operativo. [vercel.json](../vercel.json) reescribe rutas de SPA a HTML. | Confirmar en Vercel nombre interno, equipo, dominio principal, alias, rama, variables y despliegue automático. El subdominio por sí solo no prueba el nombre del proyecto. Conservar el proyecto. |
| GitHub y paquete | Remoto Git local `origin` apunta a [yamilvozzi/ydale](https://github.com/yamilvozzi/ydale). El paquete se llama `ydaaaale`. La integración privada de GitHub con Vercel quedó pendiente de verificación. | Conservar ambos. Al preparar las pruebas de rama, verificar la integración y la rama que publica a producción. |
| Supabase | Proyecto remoto identificado como `utpxfeaxdjshjfefemix` en cliente publicado y [publicación](publicacion.md). [config.jsonc](../supabase/config.jsonc) usa `YDALE` para desarrollo local. [.env.example](../.env.example) describe variables de cliente. | Mantener proyecto, URL, usuarios, UUID, Storage y RPC. El registro de publicación documenta corte del 22/12/2026, cinco migraciones y bucket privado. No volver a ejecutar ese procedimiento para cambiar de marca. |
| Google OAuth | Flujo del cliente y callback documentado hacia `https://utpxfeaxdjshjfefemix.supabase.co/auth/v1/callback`. | Conservar cliente y callback de Google a Supabase mientras ese servicio no cambie. Revisar marca, soporte, dominios y orígenes autorizados del cliente en Google. [Google y Supabase](https://supabase.com/docs/guides/auth/social-login/auth-google). |
| Confirmación y recuperación | Supabase vuelve a `/auth/callback` de la aplicación. [Acceso por correo](acceso-por-correo.md) describe confirmación, reenvío, SMTP y plantillas. La configuración local tiene confirmación desactivada. | Verificar ajustes reales de producción, remitente, enlaces y plantillas. Registrar cada URL exacta de retorno en Supabase y comprobar Site URL. [Redirecciones de Auth](https://supabase.com/docs/guides/auth/redirect-urls). |
| Claves y cachés | Prefijos internos `ydale:`, `ydale-digitaciones:`, `ydaaaale_pizarra_v1`, mensaje del worker, rutas sintéticas de caché y RPC `ydale_*`. | Excluir del cambio visual. No hacer reemplazo global. [El almacenamiento local depende del origen](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage). |

### Cambio reversible propuesto

1. **Antes de publicar.** Confirmar en los paneles privados los puntos no verificados de la tabla. Registrar configuración y versión recuperable fuera del repositorio, sin secretos en este plan. Inventariar dispositivos, instalaciones y borradores. Preparar un ensayo con cuentas descartables y datos sintéticos.
2. **Marca en el mismo dominio.** Cambiar textos y recursos públicos por una única versión reversible. Probar actualización de PWA, arranque sin red, acceso, cierre y PDF. Si falla, restaurar la compilación anterior compatible con cuentas y comprobar la renovación del worker.
3. **Antes de cambiar de origen.** Garantizar que cada borrador pueda guardarse o exportarse y recuperarse en el nuevo origen, incluidas copias divergentes. Verificar digitaciones sincronizadas. Evitar copiar tokens o sesiones. No pedir desinstalación ni limpieza de caché mientras quede trabajo local sin recuperar.
4. **Convivencia limitada.** Añadir el dominio al mismo proyecto, verificar DNS, HTTPS y rutas profundas. Mantener ambos retornos exactos durante la transición. Probar Google, correo y recuperación desde el origen que inició cada flujo. Elegir el origen canónico antes de iniciar PKCE y evitar redirigir un intercambio a mitad de camino. Probar también enlaces enviados antes del cambio.
5. **Corte y reversión.** Ajustar Site URL y enlaces públicos tras las pruebas. Prever nuevo inicio de sesión y posible reinstalación con el nuevo origen. Conservar temporalmente una vía de acceso al origen anterior para rescatar trabajo. Ante errores de acceso, falta de datos o pérdida de borradores, restituir origen y configuración previos, manteniendo la misma base. Retirar retornos y alias antiguos solo después de comprobar recuperación y vencimiento de enlaces.

## Flujo de desarrollo y pruebas

El desarrollo habitual continúa directamente en `main`. Usar respaldos adicionales y ramas temporales solo cuando lo justifiquen la complejidad o el riesgo del cambio. Conservar `desarrollo-perfil` hasta comprobar el funcionamiento de la nueva versión publicada.

La etiqueta anotada `estable-antes-perfil-716c596` identifica el código estable anterior a la integración. Para inspeccionarlo sin alterar el trabajo actual, usar `git show estable-antes-perfil-716c596`. La etiqueta cubre el código versionado. Los respaldos de datos y archivos se gestionan por separado cuando corresponda.

La demo se inicia desde la raíz con `npm run demo`. El comando compila la versión actual, muestra las direcciones de acceso y sirve únicamente los archivos generados. Para incorporar cambios posteriores, detener con Ctrl+C y volver a ejecutar el comando.

Abrir `http://localhost:4175/` en la PC o la dirección Network que imprime Vite en un teléfono conectado a la misma red. Mantener la PC encendida. La IP depende de la red. El teléfono necesita conectividad al puerto 4175. Para cambios rápidos con un entorno real de pruebas sigue disponible `npm run dev` con las variables de ese entorno.

La [demo](../scripts/probar.mjs) usa [datos simulados](../scripts/simulador.js) almacenados en cada navegador. Incluye la canción Ensayo y un setlist. Tras cerrar sesión, usar el botón de acceso Demo. Usar solo información ficticia. La demo sirve para revisar la interfaz, las preferencias, la notación y la impresión. El intercambio real de credenciales, las políticas remotas y la sincronización entre equipos requieren un entorno aislado de Supabase. Para verificar Google y la PWA en el teléfono, queda pendiente disponer de una URL HTTPS estable de vista previa en Vercel con sus propios callbacks y variables de prueba.

## Pruebas y riesgos

**Verificación de esta auditoría.** De 34 archivos de pruebas en `src/lib`, se ejecutaron los 30 que no son `*Database.test.js` mediante Node. Pasaron 203 pruebas, sin fallos ni omisiones dentro de esa selección. Las cuatro suites de PGlite que ejecutan migraciones se revisaron sin correrlas. No se generó una compilación, no se probaron cuentas reales ni se hicieron cambios en servicios. La comprobación pública fue de lectura. Los casos siguientes son criterios para entregas futuras.

| Prioridad y riesgo | Prueba de aceptación y señal para detener la etapa |
|---|---|
| Crítica · pérdida de datos al guardar | Abrir texto plano, notas v1, estructura con anclas viejas y nuevas, pizarra v1, bloques, referencias faltantes y una versión desconocida. Editar un solo campo y comparar el resto. Detener si desaparecen campos, cambian ID o se escribe sobre una versión incompatible. |
| Crítica · acceso cruzado | En entorno aislado y autorizado, probar dos cuentas, anónimo, invitado pendiente, lector, editor y miembro revocado. Cubrir consultas, RPC, Storage, caché, exportación, pestañas y cambio de cuenta. Cualquier filtración bloquea la entrega. |
| Alta · regresión musical | Comparar las doce tónicas, modos, tríadas, séptimas, extensiones, inversiones, bajos, notas al aire, opcionales, CAGED simple y múltiple y digitaciones editadas. Probar transposición y retorno, grafías, octavas y extremos de rango. Verificar que no se invierta el orden de filas. |
| Alta · cambios retroactivos de perfil | Crear contenido en Repertorio y Pizarra y cambiar la afinación predeterminada de un instrumento. Verificar que la nueva preferencia afecte solo a los elementos nuevos y que los existentes conserven la representación y afinación al editar, duplicar, importar e imprimir. Cambiar el instrumento principal y comprobar que cambia el acceso inicial a herramientas, mientras los arreglos o elementos guardados conservan su instrumento. |
| Alta · pérdida de trabajo local o de acceso | Ensayar actualización y reversión de PWA en escritorio, Android e iOS. Simular falta de conexión, sesión vencida, retorno desde Google, reenvío, recuperación y cambio de dominio con borrador sin sincronizar. No retirar el origen anterior si queda trabajo inaccesible. |
| Alta · edición simultánea | Dos sesiones editan estructura, escalas, arreglos y orden de setlist desde la misma revisión. La segunda debe conservar su borrador y conocer el conflicto. Comprobar también borrado de un tema incluido en varias listas. |
| Alta · instrumento inadecuado | Probar bajo de cuatro y cinco con muestras revisadas por bajistas. Para trompeta, validar transposición de ida y vuelta, alternativas y registro con músicos reales. No publicar por mera equivalencia matemática. |
| Media · legibilidad y traducción | Probar los cinco idiomas disponibles con ambas notaciones. Cubrir teclado, móvil, nombres largos, acentos y selección de una sílaba. Verificar que guardar después de cambiar idioma preserve los identificadores y textos originales. |
| Media · pasos innecesarios en el acceso | Comparar bienvenida independiente e integrada. En escritorio y teléfono, comprobar el inicio de sesión, el registro, la confirmación, la recuperación y el acceso con sesión activa. |
| Media · PDF divergente | Comparar pantalla y salida impresa con dos gráficos configurados de forma distinta, varias páginas, orientaciones admitidas, Pizarra con y sin nombre, secciones de Repertorio y setlist largo. Revisar cortes, contraste en grises, centrado y etiquetas. |

**Base de pruebas existente.** Partir de [escalas](../src/lib/escalas.test.js), [generador](../src/lib/generadorAcordes.test.js), [digitaciones](../src/lib/digitacionesArpegio.test.js), [transposición](../src/lib/transposicion.test.js), [anclas](../src/lib/anclasEstructura.test.js), [PDF](../src/lib/impresionPDF.test.js), [caché](../src/lib/cacheCuenta.test.js) y [multiusuario](../src/lib/multiusuarioDatabase.test.js). Complementar pruebas de funciones y HTML con recorridos de navegador y capturas de impresión. En futuras entregas autorizadas, ejecutar lint, pruebas completas y compilación en un entorno aislado. Registrar resultados por versión.

## Registro de decisiones

| ID | Estado al 30/12/2026 | Decisión o alternativa y motivo |
|---|---|---|
| D01 | Decidido | Conservar los tres accesos y las funciones actuales de guitarra. El inicio podrá identificar al músico y a su proyecto. |
| D02 | Decidido | Compartir la teoría musical y modelar las particularidades de cada instrumento. La afinación predeterminada de cada instrumento inicializa nuevos elementos de Repertorio y Pizarra. Cada canción, arreglo o elemento puede fijar una propia y conservarla ante cambios del perfil. |
| D03 | Decidido | Separar idioma y notación. Tras validar español e inglés se incorporaron portugués de Brasil, francés e italiano. Validar el prototipo de viento con músicos antes de publicarlo. |
| D04 | Decidido | Preservar cuentas, datos e integraciones. Colaboración diferida. |
| D05 | Decidido | Mantener la reproducción musical fuera del plan actual. Se eliminó deliberadamente por su baja calidad sonora. |
| D06 | Decidido | El instrumento principal determina las herramientas y representaciones predeterminadas. El modelo debe admitir en el futuro varios instrumentos en una misma canción o pizarra, al margen del instrumento principal del usuario. |
| D07 | Decidido | Priorizar nombre del usuario y del proyecto, instrumento principal y secundarios, idioma y notación. Postergar foto personal y tema visual. |
| D08 | Decidido | Contemplar bienvenida pública con la futura identidad y accesos para iniciar sesión y registrarse. La ubicación de la bienvenida sigue abierta. |
| D09 | Decidido | Conservar repositorio, proyecto de Vercel, proyecto de Supabase e identificadores internos. Evaluar identidad pública y dominio más adelante. |
| D10 | Actualizado | Trabajar directamente en `main` para simplificar el desarrollo individual. Reservar respaldos y ramas temporales para cambios cuya complejidad o riesgo lo justifique. Mantener disponible la demo aislada. |
| D11 | Implementado | Perfil opcional en metadatos de Supabase Auth. El acceso conserva los mecanismos existentes y la bienvenida pública queda diferida. |
| D12 | Implementado | Catálogos de español, inglés, portugués de Brasil, francés e italiano con i18next y react-i18next, fechas por región y notación independiente de la interfaz. |
| P01 | Implementado en 3A | Se extrajo el análisis musical y se comprobó la paridad de guitarra antes de abordar la representación en 3B. |
| P02 | Propuesto | Mantener privados los datos históricos y separar arreglos nuevos de los documentos v1 expuestos a clientes anteriores. |
| P03 | Propuesto | Renovar primero la marca en la infraestructura actual. Evaluar dominio por separado para conservar la recuperación local. |

### Pendientes de decisión

- [ ] **1A · Desarrollo** Verificar la integración privada de Vercel y la rama de producción antes de habilitar una vista previa HTTPS. Comprobar el acceso desde un teléfono físico.
- [ ] **1A–1B · Perfil** Verificar el mismo perfil en dos dispositivos y el aislamiento entre dos cuentas en Supabase de pruebas. Evaluar el logo de proyecto más adelante.
- [ ] **2A** Revisar terminología y traducciones con músicos, especialmente cifrados libres y abreviaturas. Validar correos y callbacks en el entorno de pruebas.
- [ ] **2B** Validar el glosario musical con hablantes de los nuevos idiomas.
- [x] **3B** Separar representación y digitaciones de guitarra, mantener v1 y comprobar paridad.
- [x] **4A** Incorporar bajo de cuatro cuerdas, selector, contextos y preferencias independientes.
- [x] **4B** Incorporar el bajo estándar de cinco cuerdas con digitaciones independientes.
- [ ] **Publicación de 4A y 4B** Completar el ensayo de Supabase, los respaldos y las validaciones con bajista y teléfono físico.
- [ ] **Contenido** Acordar qué documento es la fuente de letra cuando difieren Letra y Estructura. Mantener la compatibilidad al separar armonía, texto y arreglos.
- [ ] **4–5** Validar configuraciones de bajo, patrones y alcance de acordes. Documentar entrevistas y validar registro, lectura y alternativas con trompetistas.
- [x] **Ajustes posteriores a Pre-6A** Ampliar el generador de bajo, compartir selector y unificar tarjetas, trompeta y PDF.
- [ ] **Afinaciones alternativas** Definir y probar su implementación en una tarea independiente.
- [x] **Pre-6A** Consolidar el contexto local y los estilos compartidos. Validar la persistencia y la distribución con datos simulados.
- [x] **5** Implementar el prototipo en Si♭ de tres pistones y probar la migración localmente.
- [ ] **Publicación de 5** Ensayar la migración en Supabase de prueba y completar la validación instrumental.
- [ ] **6A** Elegir entre bienvenida pública independiente e integrada con autenticación. Definir el nombre y la imagen públicos y revisar inicio de sesión, registro, confirmación y recuperación en el flujo elegido.
- [ ] **6B** Evaluar la necesidad de un dominio propio. Si se aprueba, definir la ventana de coexistencia y confirmar la configuración de Vercel, Supabase y Google antes del cambio.
- [ ] **7** Decidir propiedad y salida de miembros, archivo o eliminación, tiempo de conservación, trabajo sin red, alcance de los avisos y permisos para adjuntos.

### Historial de seguimiento

| Fecha | Etapa y revisión | Resultado y evidencia | Próximo paso |
|---|---|---|---|
| 2026-12-30 | 0 · `716c596` | Auditoría inicial, 203 pruebas locales y comprobación de recursos públicos. Único cambio documental. Sin cambios operativos que revertir. | Revisar 1A y preparar ejemplos de compatibilidad antes de implementar. |
| 2026-12-30 | Planificación · actualización de producto | Se registraron las decisiones sobre audio, afinaciones, instrumentos, perfil, idiomas, bienvenida, infraestructura y desarrollo. | Resolver los pendientes de 1A y usar las decisiones registradas como base para las próximas etapas. |
| 2026-12-30 | 1A, 1B y 2A · `desarrollo-perfil` | 215 pruebas superadas, lint y compilación correctos. Chromium en escritorio y tamaño móvil, demo aislada, cuatro combinaciones de idioma y notación, impresión real de Repertorio a PDF y comprobaciones del HTML de los tres exportadores. Vite advierte sobre el tamaño del paquete principal. | Validar sincronización y acceso en un entorno remoto de prueba, probar un teléfono físico y revisar terminología antes de ampliar los idiomas. |
| 2026-12-30 | Integración en `main` · `d107616` | Avance directo desde `716c596`, protegido por la etiqueta `estable-antes-perfil-716c596`. Compilación correcta y prueba aislada con una cuenta sin perfil y metadatos previos. El guardado solo envía `perfilMusical` a Auth y utiliza el esquema existente. | Comprobar el acceso, el perfil y los datos musicales tras publicar antes de retirar la rama temporal. |
| 2026-12-30 | 3A · base `77f4c84` | 4.659 casos coincidentes, 218 pruebas superadas, lint y compilación correctos. Persiste el aviso de tamaño del paquete principal. | Iniciar 3B en otra sesión. Para revertir 3A, restaurar los módulos de la revisión base y retirar los archivos añadidos por esta etapa. |

| 2026-12-30 | 3B · base `25b5604` | 1.478 comparaciones coincidentes, 222 pruebas superadas, lint y compilación correctos. Continúa el aviso de tamaño de Vite. | Aprobar el almacenamiento de contextos y validar el bajo en 4A. La reversión sólo requiere recuperar el código de la base, sin migrar datos. |
| 2026-12-30 | 2B · Portugués de Brasil y francés | 653 claves por idioma con variables verificadas. Pruebas de los tres exportadores con ambos cifrados, fechas y textos originales. Compilación correcta con el aviso de tamaño de Vite. | En la demo local se comprobó el cambio de idioma al recargar y la distribución en Chromium con vistas móvil y de escritorio. |
| 2026-12-30 | 2B · Italiano (`it-IT`) | Cinco idiomas disponibles en Configuración. Se verificaron las 653 claves y sus variables, la lectura del perfil, las fechas y los tres exportadores PDF con ambas notaciones. | Se conserva la preferencia por cuenta, independiente de la notación musical. |
| 2026-12-30 | 4A · base `c92c888` | 228 pruebas superadas, lint y compilación correctos con aviso de tamaño de Vite. SQL y demo aislados. | Validar con bajista y ensayar la migración en Supabase antes de publicar. |
| 2026-12-30 | 4B · sobre 4A local | 233 pruebas superadas, lint y compilación correctos. Persiste el aviso de tamaño de Vite. | Validar las dos migraciones en Supabase de prueba y el registro grave con bajista. |
| 2026-12-30 | 5 · base `3b58736` | Prototipo de trompeta en Si♭. 237 pruebas, lint, compilación y PDF correctos. | Validar con trompetistas y ensayar SQL en Supabase de prueba. |
| 2026-12-30 | Pre-6A · base `56a1b6a` | 58 pruebas dirigidas, lint, compilación y demo de escritorio y móvil emulado correctos. | Validar sincronización remota y teléfono físico antes de avanzar con la identidad. |
| 2026-12-30 | Ajustes posteriores a Pre-6A · base `e2db585` | 242 pruebas, lint y compilación. Prueba local de los cuatro instrumentos y PDF en Repertorio y Pizarra. | Validar las nuevas posiciones con bajistas y abordar las afinaciones en una tarea independiente. |
| 2026-12-30 | Correcciones de acordes · base `44e1673` | Referencias de trompeta, diagramas de una voz, 48 pruebas dirigidas, lint, compilación y PDF correctos. | Actualizar los clientes al incorporar referencias v2. |
| 2026-12-31 | Revisión integral previa a 6A · base `a070e6e` | 246 pruebas, lint, compilación, demo y PDF correctos. | Validación física y musical pendiente. |

**Documentación relacionada.** [Estructura](estructura.md) · [Pizarra](pizarra.md) · [Setlists](setlists.md) · [Digitaciones](digitaciones-arpegios.md) · [Multiusuario](multiusuario.md) · [Publicación](publicacion.md).
