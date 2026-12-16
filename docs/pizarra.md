# Inicio y Pizarra

## Navegación

- `/`: Inicio con REPERTORIO, PIZARRA y SETLISTS, detrás del acceso por PIN existente.
- `/repertorio`: listado y operaciones existentes; ATRÁS vuelve a Inicio.
- `/pizarra`: espacio independiente; ATRÁS vuelve a Inicio.
- `/tema/:id/...`: conserva las direcciones existentes; su flecha vuelve al origen (Repertorio o el setlist indicado en la navegación).
- `/setlists` y `/setlists/:id`: biblioteca y eventos; ver [instalación de Setlists](setlists.md).

## Pizarra

`+ Escala` abre el editor. Al elegir una tónica alterada, **Ver como** permite cambiar su escritura enarmónica. `+ Acorde` abre el editor manual. En `Generador`, **Agregar** guarda la posición y **Editar** la lleva al editor manual. Los bloques aparecen arriba, los acordes sueltos en el medio y las escalas abajo. Se pueden editar y eliminar individualmente.

### Exploración libre y escalas guardadas

Cuando la Pizarra está vacía, **Exploración libre** permite cambiar la tónica y el tipo de escala, probar posiciones y escuchar sin crear elementos. **Agregar escala** incorpora la escala y sus chips al borrador. Si agregás solamente una digitación desde el generador, se guarda sólo ese acorde.

En cada escala de siete notas, elegí **Tríadas** o **Séptimas** y tocá un grado. La fila muestra las notas del acorde con sus intervalos respecto de la tónica de la escala. El gráfico atenúa el resto. Volvé a pulsar ese grado para regresar a la vista anterior o tocá el gráfico para limpiar la selección. **Posiciones** abre el generador con el cifrado elegido. En tonalidades con doble alteración en la raíz del acorde, se usa su equivalente en el generador.

**Todo el diapasón** permite pasar a siete patrones de tres notas por cuerda en los modos o cinco cajas de dos notas por cuerda en las pentatónicas. El intervalo y la nota identifican el comienzo en la sexta cuerda. Cada posición se encuadra con sus trastes reales, incluso más allá del 15. En blues se conserva el mapa completo con la quinta disminuida. Las vistas, los grados diatónicos y el audio son temporales. El formato de guardado, los chips manuales, la impresión y el contenido de Repertorio se mantienen.

El botón de reproducción usa sonido sintetizado local. Con el mapa completo recorre una octava y con un patrón recorre las alturas del dibujo, de grave a agudo. Si hay un acorde activo, suenan sólo las notas destacadas. Por ejemplo, probá B7 en E menor natural para ver el D♯ fuera de la escala. El generador permite escuchar las voces reales de una posición juntas, sin la tónica opcional.

### Posiciones e inversiones

El selector de bajo filtra **antes** de limitar las alternativas. La ficha indica la nota más grave, la inversión si corresponde y las voces en orden ascendente. Al elegir un bajo distinto de la fundamental, el cifrado guardado lo incluye, por ejemplo Dm7/F. Los cifrados con barra ya fijan el bajo. El interruptor BAJO agrega una voz grave independiente en las posiciones reducidas.

La selección prioriza la zona, evita anteponer extensiones amplias y compara las omisiones, las formas conocidas y la dificultad estimada. Las formas mayores completas que coinciden con las referencias móviles C, A, G, E o D se identifican como CAGED. La etiqueta describe la forma, aunque el acorde suene en otra tonalidad.

`+ Bloque` crea un bloque en la columna izquierda. Arrastrá la agarradera del bloque para reordenarlo o cambiarlo de columna. El menú de tres puntos ofrece las mismas acciones sin arrastrar. En pantallas angostas y al imprimir se lee primero la columna izquierda y luego la derecha. El proyecto guarda la columna de cada bloque y el orden dentro de ella.

Arrastrá un acorde suelto a un compás o a una secuencia libre para copiar su digitación. Arrastrá un cifrado que ya esté en un bloque para moverlo, incluso a otro bloque. En pantallas táctiles, mantené presionado el cifrado para arrastrarlo. Con el botón + de cada compás podés escribir el cifrado o seleccionar un acorde de la Pizarra. Un toque o clic en el cifrado abre su ficha, donde podés consultar o asociar una digitación disponible.

El espacio de trabajo se recupera desde `localStorage` bajo `ydaaaale_pizarra_v1`. Permanece al recargar o volver a abrir el mismo navegador. La carpeta abre la biblioteca compartida y el disquete guarda el contenido actual en Supabase. En una pizarra vinculada, el disquete permite guardar cambios o crear una variante independiente. El borrador local guarda también el vínculo y la referencia al último guardado para detectar cambios pendientes.

Al abrir otra pizarra, cargar un tema o vaciar el espacio de trabajo, los cambios pendientes se pueden guardar, descartar o conservar cancelando la acción. Vaciar desvincula el borrador y conserva la entrada de la biblioteca. La biblioteca permite buscar por título, renombrar, duplicar y eliminar con confirmación. Si se elimina el proyecto activo, su contenido sigue abierto como borrador.

## Círculo de 5tas

El botón **Círculo de 5tas** abre una herramienta de consulta exclusiva de
Pizarra. El anillo exterior selecciona mayores y el interior sus relativas
menores naturales. La tónica, los grados IV/V (iv/v en menor), los demás acordes
diatónicos y el disminuido tienen distintas jerarquías visuales. El centro
muestra los siete grados y acordes, la relativa y, si hay espacio, la armadura.
F♯/G♭ y D♯m/E♭m permiten alternar su escritura enarmónica desde el pie del modal.

La consulta comienza en C mayor. Pulsá la relativa del centro para alternar
entre ambas tonalidades y compará las notas del pie. La consulta es temporal.
**Agregar escala** lleva la tonalidad al borrador local. Si ya está presente
con la misma grafía, **Ver escala** enfoca la tarjeta sin duplicarla.
Se puede cerrar con el botón o Escape; el foco vuelve al botón de apertura.
Los sectores admiten toque, clic, Tab, Enter y espacio. En pantallas bajas y
anchas el encabezado queda al costado para conservar visible el círculo.

La lógica musical está en `src/lib/circuloQuintas.js`, el gráfico en
`src/components/CirculoQuintas.jsx` y el diálogo en
`src/components/CirculoQuintasModal.jsx`. Las pruebas en
`src/lib/circuloQuintas.test.js` cubren las 12 mayores y menores, grados,
relativas, armaduras, grafías enarmónicas y correspondencia de los sectores.

## Transposición global

Los botones **-1** y **+1**, a la derecha de la barra y antes de **VACIAR PIZARRA**, bajan o suben
un semitono todas las escalas y acordes guardados. Actualizan los mismos IDs,
conservan el orden, el tipo de escala/modo y la calidad y bajo del cifrado.
Se guarda toda la operación en localStorage antes de mostrar el cambio.

Entre ambos botones se muestra el desplazamiento acumulado: `-1  0  +1`,
`-1  +3  +1`, etc. Pulsar el valor aplica la transposición inversa necesaria
sobre el contenido actual y vuelve a cero; no restaura una copia ni deshace
ediciones, agregados, eliminaciones u ordenamientos. El contador no se reduce
módulo doce y acompaña a los datos guardados. Las pizarras anteriores empiezan
en cero; vaciar o cargar otro tema establece un nuevo origen. Una edición o
un error de almacenamiento que impida transportar conserva también el contador.

Los diagramas se trasladan en sus cuerdas originales, conservando las voces,
la tónica, el bajo, las notas opcionales y las cuerdas muteadas. Las notas al
aire pasan a pisadas cuando corresponde. Al cruzar la cejuela se usa la octava
equivalente; la posición vuelve al registro inferior al completar la octava.
Los nombres usan grafías habituales (C → Db, D → Eb) y conservan sostenidos
cuando la raíz original los usa. Las escalas admiten también raíces con bemol,
sin perder su grafía al editar o recargar.

En dibujos manuales, las notas pisadas requieren un número de traste válido.
Si falta, aparece un mensaje para corregirlo y no se cambia ningún elemento.
Los títulos libres que no son cifrados se conservan, mientras su dibujo se
transporta. La lógica reutiliza el parser de acordes y las clases de nota
existentes; no genera nuevas posiciones ni agrega copias.

## Tap Tempo

**Tap Tempo** se abre desde Pizarra y desde la pestaña Percusión de un tema.
Ambos accesos usan `src/components/TapTempoModal.jsx`. El botón grande registra
el pulso con pointer events (mouse, dedo o lápiz) y admite Enter/espacio.
Los clics de compatibilidad posteriores al toque no agregan otro golpe.

El estimador en `src/lib/tapTempo.js` conserva todos los intervalos de la sesión,
sin límite de cuatro golpes. Calcula el promedio de intervalos próximos a la
mediana, con tolerancia según su desviación absoluta y un mínimo del 20 %, para
descartar golpes perdidos o dobles claramente anómalos. Muestra BPM a partir de
tres golpes, permite continuar 20–30 golpes o más y termina después de cuatro
segundos sin pulsaciones. El último BPM permanece visible hasta reiniciar o
empezar otra sesión. Reiniciar vacía intervalos y cancela el temporizador.
Cerrar limpia el temporizador y devuelve el foco al acceso correspondiente.

El resultado es de consulta: no modifica la percusión del tema ni sus datos.
Las pruebas de transposición cubren cifrados, modos, diagramas abiertos,
inversiones, notas opcionales, dibujos libres y persistencia; las de Tap Tempo
cubren 30 golpes, fluctuaciones, intervalos anómalos, pausas y reinicio.
El modal muestra únicamente título, BPM, TAP y Reiniciar medición, además del
icono de cierre. El cálculo y la finalización automática mantienen su funcionamiento.

## Acordes dentro del diapasón de escala

Cada `EscalaDiagrama` tiene un buscador propio bajo el gráfico, con el catálogo
y parser existentes del Generador. El campo compacto muestra la lupa y
"Acorde"; el botón + y los chips comparten la misma fila. Cuando falta ancho,
los chips se pueden desplazar horizontalmente sin crear otra fila.
Seleccionar una opción, pulsar Enter o usar
el botón + agrega un chip; se pueden incorporar varios y quitar individualmente.
No se generan digitaciones ni acordes independientes de Pizarra.

Pulsar un chip conserva todas las notas de la escala y reduce al 12 % la opacidad
de las que no pertenecen al acorde. Sólo destaca la intersección entre ambas
colecciones: por ejemplo B7 sobre Em no agrega D#. La tónica, la blue note y las
grafías originales se conservan. Un clic en el gráfico, o Enter/espacio/Escape
con el gráfico enfocado, restaura todas las notas. El chip seleccionado tiene
un borde y fondo diferenciados y expone `aria-pressed`.

En Pizarra se guardan la lista de chips y el acorde resaltado con la escala.
Los chips acompañan una transposición de la escala sin afectar otras escalas.
En Repertorio y en la vista previa del editor su estado sigue siendo temporal.

El gráfico se centra con un máximo inicial de **70rem**, ajustable en la variable
`--escala-ancho-maximo` de `.escala-diagrama` en `src/index.css`. En pantallas
pequeñas mantiene el desplazamiento horizontal para no comprimir los trastes.
El contenedor reserva la altura real de las notas y del encabezado, sin scroll
vertical interno; el buscador y los chips quedan fuera del área desplazable.

## Cargar un tema desde Repertorio

El botón diferenciado **REPERTORIO** de la barra abre un modal con los temas
existentes y búsqueda por nombre, sin distinguir mayúsculas o acentos. Elegir
un tema consulta sólo sus campos musicales y diagramas; la vista previa muestra
nombre, escalas y nombres de los acordes. **CARGAR EN PIZARRA** copia todas las
escalas diagramadas y todos los acordes guardados, conservando orden, voces,
trastes, tónica, bajo y notas opcionales.

Si no hay diagramas de escala, se admite la referencia escrita de tonalidad y
modo cuando coincide con las notas y tipos ya soportados por la app. Una
referencia incompatible muestra un error antes de permitir la carga. Un tema
sin escala puede cargar sus acordes, y uno sin acordes puede cargar su escala.
Un tema sin ninguno de esos datos no permite cargar; el texto libre de ACORDES
no se convierte en digitaciones.

Si hay cambios pendientes, se ofrece guardarlos, descartarlos o cancelar.
Si el trabajo actual está guardado y tiene elementos, se confirma el reemplazo.
El reemplazo completo se guarda con una sola escritura en localStorage; nunca
se mezcla con el contenido anterior. Un error de red impide una carga parcial,
y un error de almacenamiento conserva la Pizarra y deja el modal abierto.

Las copias reciben IDs nuevos y sus arrays y referencias no se comparten con
los datos del tema. Sólo se guardan escalas y acordes: no se copia el nombre del
tema como metadato, texto de notas, letra, estructura, percusión ni IDs de origen.
El contenido importado empieza como un borrador independiente.
La lectura descarta respuestas de una selección anterior si se elige otro tema.

La interfaz está en `src/components/RepertorioPizarraModal.jsx`, la consulta y
copia en `src/lib/musicaRepertorio.js`, y la persistencia usa `usePizarra`.
`src/lib/musicaRepertorio.test.js` comprueba lecturas GET, copias independientes,
exclusión de datos ajenos, reemplazo, persistencia, referencias y errores.

## Supabase

1. Abrí el proyecto de Supabase que ya usa YDALE.
2. Entrá en **SQL Editor** y elegí **New query**.
3. Copiá el [SQL completo de Pizarras](../supabase/migrations/202611110001_pizarras.sql), desde `begin;` hasta `commit;`. Pegalo y pulsá **Run** una vez.
4. Con la versión actual de YDALE abierta, creá un borrador, guardalo y buscá su título con el ícono de carpeta.

La migración agrega `public.pizarras`, su índice de última modificación y tres funciones para crear, actualizar y eliminar. Usa la conexión y la clave pública de la app. No hace falta agregar variables, usuarios, buckets ni credenciales. Cada proyecto guarda título, fecha editable, fechas internas de creación y modificación, revisión y un documento JSONB de hasta 1 MiB con los datos musicales, su orden y el desplazamiento. Los diagramas se recuperan desde las posiciones almacenadas.

La biblioteca es compartida. Los roles `anon` y `authenticated` pueden leer las pizarras y ejecutar sus tres funciones de escritura. Una persona con acceso a la API y la clave pública puede consultar y administrar esta biblioteca. El PIN de la app no restringe esas llamadas. Las escrituras directas sobre la tabla están revocadas y las funciones comprueban la revisión antes de actualizar o eliminar. Las tablas y políticas de Repertorio y Setlists se conservan.

## Archivos de esta integración

- `src/pages/Inicio.jsx`: pantalla principal con los dos accesos.
- `src/pages/Pizarra.jsx`: composición de los componentes existentes y acciones de pizarra.
- `src/components/VolverInicio.jsx`: enlace ATRÁS compartido.
- `src/App.jsx`: rutas de Inicio, Repertorio y Pizarra.
- `src/pages/Repertorio.jsx`: acceso de regreso a Inicio, conservando su funcionamiento.
- `src/pages/Tema.jsx`: regreso al nuevo URL del repertorio.
- `src/lib/pizarra.js`: formato local, lectura, escritura y actualización de elementos.
- `src/hooks/usePizarra.js`: estado local, persistencia y errores.
- `src/lib/proyectosPizarra.js`: biblioteca de Supabase y vínculo entre borrador y proyecto.
- `src/components/BibliotecaPizarrasModal.jsx` y `src/components/ModalProyectoPizarra.jsx`: biblioteca, ficha y cambios pendientes.
- `src/lib/pizarrasDatabase.test.js`: pruebas de recuperación y de la migración en PostgreSQL local.
- `src/lib/pizarra.test.js`: persistencia, aislamiento, edición y errores.
- `src/components/EditorEscalaModal.jsx` y `src/components/EditorAcordeModal.jsx`: mensaje opcional de error de almacenamiento; los demás usos conservan su comportamiento.

## Prueba local antes del push

1. Si faltan dependencias, ejecutar `npm ci`.
2. Configurar `.env` a partir de `.env.example` con las variables existentes: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` y `VITE_APP_PIN`. No se requieren variables nuevas.
3. Ejecutar `npm run dev` y abrir el URL indicado por Vite, normalmente `http://localhost:5173`. Ingresar el PIN configurado.
4. Abrir REPERTORIO, buscar y abrir un tema existente, comprobar sus pestañas y volver al listado y luego a Inicio. No hace falta modificar ni eliminar temas para comprobar la navegación.
5. Abrir PIZARRA y agregar un acorde desde Generador, dos escalas diferentes y otro acorde con + Acorde. Comprobar su edición y que los acordes aparezcan en filas sobre las escalas.
6. Recargar la página; cerrar y volver a abrir el mismo URL. Confirmar que el contenido se conserva.
7. Eliminar un elemento y verificar que los demás siguen presentes. Probar CANCELAR en VACIAR PIZARRA y luego confirmar el vaciado; recargar para verificarlo.
8. Revisar a ancho móvil y desktop. Los gráficos mantienen sus proporciones y permiten desplazarse horizontalmente.
9. Ejecutar `npm test`, `npm run lint` y `npm run build`.

La validación de desarrollo utilizó la app real, localStorage real en un origen de prueba y una API local de solo lectura para la navegación del repertorio. No se escribieron datos en un proyecto real de Supabase.
