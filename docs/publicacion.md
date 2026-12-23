# Publicar YDALE con Google

## Estado del proyecto definitivo

El 22 de diciembre de 2026 se completó el corte de Supabase para `utpxfeaxdjshjfefemix`. Las versiones `202610260001`, `202610270001`, `202611110001`, `202612220001` y `202612220002` ya figuran en el historial. Las 70 filas y los ocho binarios se verificaron contra el respaldo, el titular quedó asignado y el bucket es privado.

Para publicar esta versión en Vercel, continuá en la [sección 5](#5-publicar-y-verificar). Los pasos de migración anteriores quedan disponibles para ensayos y recuperación. El frontend anterior con PIN ya perdió el acceso a los datos remotos.

Ejecutá estos pasos únicamente en la ventana de publicación autorizada. Primero ensayá el flujo completo en una copia aislada. Usá **PowerShell 7** en VS Code, desde la raíz de YDALE, con `psql`, `pg_dump` y `pg_restore` de la versión principal de PostgreSQL del servidor o de una posterior.

## 1. Google Cloud, Supabase y Vercel

Para habilitar registro y recuperación por correo, seguí también la [configuración de acceso por correo](acceso-por-correo.md).

El proyecto Supabase es `utpxfeaxdjshjfefemix`. Tomá el origen canónico de producción de **Vercel → Settings → Domains**. Usá HTTPS y el origen sin barra final. El repo sirve la SPA en `/auth/callback`, pero no fija el dominio. Durante el corte, mantené en pausa la publicación automática a producción desde GitHub.

1. En **Google Cloud → Google Auth Platform → Branding**, configurá YDALE, el correo de soporte y el dominio. En **Audience**, elegí **External** para cuentas personales de Google. Empezá en **Testing** con tu correo y una segunda cuenta autorizada para el ensayo aislado. En **Data Access**, usá `openid`, `email` y `profile`.
2. En **Clients → Create client**, elegí **Web application**. En **Authorized JavaScript origins**, agregá el origen canónico. En **Authorized redirect URIs**, agregá exactamente `https://utpxfeaxdjshjfefemix.supabase.co/auth/v1/callback`. Para un proyecto aislado, usá el callback propio de ese Supabase. Google vuelve a Supabase, y Supabase vuelve a YDALE.
3. En **Supabase → Authentication → Sign In / Providers → Google**, habilitá Google y pegá el **Client ID** y el **Client Secret**. Mantené habilitadas el alta de usuarios y la validación de nonce. En **Authentication → URL Configuration**, fijá **Site URL** al origen canónico y permití exactamente `<origen-canónico>/auth/callback`. Admití los callbacks de los previews y orígenes locales que uses en el ensayo, sin comodines para producción. Redirigí los dominios alternativos al canónico antes de iniciar sesión para que el verificador PKCE permanezca en el mismo origen.
4. En Vercel, el build usa `VITE_SUPABASE_URL=https://utpxfeaxdjshjfefemix.supabase.co` y `VITE_SUPABASE_ANON_KEY` con la clave pública **publishable**. El secreto de Google queda en Supabase. Las contraseñas de Postgres y las claves de servicio y Storage quedan en el gestor de secretos. Para desarrollo local, `.env` está ignorado y las variables `SUPABASE_AUTH_EXTERNAL_GOOGLE_*` carecen del prefijo `VITE_`.

[Google Auth Platform](https://developers.google.com/workspace/guides/configure-oauth-consent) · [Google en Supabase Auth](https://supabase.com/docs/guides/auth/social-sign-in/auth-google) · [Redirecciones](https://supabase.com/docs/guides/auth/redirect-urls)

## 2. Confirmar el titular

Consultá el UUID histórico en el SQL Editor. Durante la validación había una cuenta confirmada y una digitación personalizada.

```sql
select d.usuario_id, count(*) as digitaciones, u.email, u.email_confirmed_at
from public.digitaciones_arpegios d join auth.users u on u.id = d.usuario_id
group by d.usuario_id, u.email, u.email_confirmed_at;
```

- **Mismo correo verificado.** Entrá con tu cuenta personal de Google y comprobá que agregó la identidad `google` al mismo UUID. El OAuth se puede completar desde una copia local autorizada del frontend nuevo antes de que YDALE pueda abrir los datos.
- **Correo diferente.** Habilitá temporalmente **Manual Linking** en Supabase. Desde un cliente de operador local separado de YDALE, autenticá la cuenta existente con el SDK (`auth.signInWithPassword` y la clave pública) y llamá a `auth.linkIdentity({ provider: 'google', options: { redirectTo: callbackAutorizado, queryParams: { prompt: 'select_account' } } })`. Completá Google en el mismo navegador. Cerrá esa sesión, volvé a entrar con Google y comprobá el UUID. Retirá la vinculación manual al terminar.
- Si Google devuelve otro UUID, detené la asignación. Conservá ambas cuentas mientras se resuelve la vinculación.

Usá el correo de la **identidad Google** aunque difiera del registrado en `auth.users`. Anotá en privado el UUID, `google_sub` y `google_correo` que acabás de verificar.

```sql
select u.id as uuid, i.provider_id as google_sub, i.identity_data->>'email' as google_correo,
       i.identity_data->>'email_verified' as google_verificado,
       u.email_confirmed_at, u.last_sign_in_at
from auth.users u join auth.identities i on i.user_id = u.id
where i.provider = 'google'
  and u.id in (select usuario_id from public.digitaciones_arpegios);
```

[Vinculación de identidades](https://supabase.com/docs/guides/auth/auth-identity-linking)

## 3. Preparar PowerShell y respaldar

Antes de la ventana, ensayá una restauración completa en otro entorno. Registrá la configuración de Auth y Storage. Supabase no listó backups físicos y PITR estaba deshabilitado durante la validación. El dump de Postgres solamente guarda metadatos de Storage. En cada dispositivo anterior, exportá `ydaaaale_pizarra_v1` y las copias divergentes de digitaciones y `supabase-data`. Guardá cualquier edición abierta y excluí sesiones y tokens de esas exportaciones.

En **Supabase → Connect**, copiá el host de **Session pooler**. En **Database Settings → SSL Configuration**, descargá el certificado. Los comandos piden la contraseña en terminal y verifican el host. Prepará un directorio cifrado fuera del repo.

```powershell
$ydaleRef = 'utpxfeaxdjshjfefemix'
$ydalePooler = (Read-Host 'Host exacto de Session pooler en Connect').Trim()
if ($ydalePooler -notmatch '^[a-z0-9-]+\.pooler\.supabase\.com$') { throw 'Host de Supabase inválido.' }
$ydaleCertificado = (Resolve-Path -LiteralPath (Read-Host 'Ruta al certificado del proyecto')).Path
$ydaleCertUri = [uri]::EscapeDataString($ydaleCertificado.Replace('\', '/'))
$ydaleConexion = "postgresql://postgres.$ydaleRef@$($ydalePooler):5432/postgres?sslmode=verify-full&sslrootcert=$ydaleCertUri"
$ydaleRespaldo = (Resolve-Path -LiteralPath (Read-Host 'Directorio cifrado de respaldo, fuera del repo')).Path
function Confirmar-YdaleComando {
  if ($LASTEXITCODE -ne 0) { throw "Falló el comando anterior ($LASTEXITCODE). Detené la ventana." }
}
npx.cmd --yes supabase@3.7.0 login
Confirmar-YdaleComando
npx.cmd --yes supabase@3.7.0 migration list "--remote=$ydaleRef"
Confirmar-YdaleComando
psql -X -W "--dbname=$ydaleConexion" -v ON_ERROR_STOP=1 -f .\supabase\operaciones\catalogo-legado.sql
Confirmar-YdaleComando
```

Durante la ventana, detené ediciones, importaciones y tareas de operador. La pausa bloquea a los clientes anteriores y sus funciones de escritura. Tomá el respaldo final después de la pausa y antes de cambiar el historial, la propiedad o la privacidad del bucket.

```powershell
psql -X -W "--dbname=$ydaleConexion" -v ON_ERROR_STOP=1 -f .\supabase\operaciones\pausar-legado.sql
Confirmar-YdaleComando
$ydaleDump = Join-Path $ydaleRespaldo 'ydale-pre-multiusuario.dump'
$ydaleAntes = Join-Path $ydaleRespaldo 'inventario-antes.csv'
$ydaleToc = Join-Path $ydaleRespaldo 'contenido-del-dump.txt'
pg_dump -W "--dbname=$ydaleConexion" --format=custom "--file=$ydaleDump"
Confirmar-YdaleComando
pg_restore --list "--file=$ydaleToc" $ydaleDump
Confirmar-YdaleComando
psql -X -W -q --csv -t "--dbname=$ydaleConexion" -v ON_ERROR_STOP=1 -f .\supabase\operaciones\inventario.sql -o $ydaleAntes
Confirmar-YdaleComando
Get-FileHash -LiteralPath $ydaleDump, $ydaleAntes -Algorithm SHA256
```

Comprobá en el listado del dump los datos de `public`, `auth.users`, `auth.identities` y `supabase_migrations`, así como DDL y permisos. Para restaurar a Supabase gestionado, seguí la guía oficial y restaurá los datos de Auth sobre sus esquemas administrados compatibles.

Con `escalas` todavía público, respaldá los archivos desde las rutas del catálogo. Si ya es privado, usá S3 autenticado y generá el mismo manifiesto de ruta, tamaño y SHA-256.

```powershell
$ydaleConsulta = "select coalesce(jsonb_agg(jsonb_build_object('ruta',name,'bytes',metadata->>'size','mime',metadata->>'mimetype') order by name),'[]'::jsonb) from storage.objects where bucket_id='escalas'"
$ydaleJson = psql -X -W -qAt "--dbname=$ydaleConexion" -v ON_ERROR_STOP=1 -c $ydaleConsulta
Confirmar-YdaleComando
$ydaleObjetos = ($ydaleJson -join [Environment]::NewLine) | ConvertFrom-Json
$ydaleIndice = 0
$ydaleArchivos = Join-Path $ydaleRespaldo 'storage-escalas'
New-Item -ItemType Directory -Path $ydaleArchivos -ErrorAction Stop | Out-Null
$ydaleManifiesto = foreach ($ydaleObjeto in $ydaleObjetos) {
  $ydaleIndice++
  $ydaleRutaUrl = (($ydaleObjeto.ruta -split '/') | ForEach-Object { [uri]::EscapeDataString($_) }) -join '/'
  $ydaleNombre = '{0:D4}.bin' -f $ydaleIndice
  $ydaleArchivo = Join-Path $ydaleArchivos $ydaleNombre
  $ydaleUrlObjeto = "https://$ydaleRef.supabase.co/storage/v1/object/public/escalas/$ydaleRutaUrl"
  Invoke-WebRequest -Uri $ydaleUrlObjeto -OutFile $ydaleArchivo -ErrorAction Stop
  $ydaleBytes = (Get-Item -LiteralPath $ydaleArchivo).Length
  if ($ydaleBytes -ne [long]$ydaleObjeto.bytes) { throw 'El tamaño difiere del inventario.' }
  [pscustomobject]@{ ruta=$ydaleObjeto.ruta; archivo=$ydaleNombre; mime=$ydaleObjeto.mime; bytes=$ydaleBytes
    sha256=(Get-FileHash -LiteralPath $ydaleArchivo -Algorithm SHA256).Hash }
}
$ydaleManifiesto | Export-Csv -NoTypeInformation -Encoding utf8 -LiteralPath (Join-Path $ydaleRespaldo 'storage-escalas.csv')
```

La validación encontró **14 temas, 17 escalas, 8 imágenes, 8 archivos, 3 pizarras, 3 setlists, 24 entradas y 1 digitación**. El inventario recién tomado es la referencia del corte. Explicá cualquier diferencia antes de continuar.

[Conexión SSL](https://supabase.com/docs/guides/database/psql) · [Respaldo y restauración](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore) · [Copia por S3](https://supabase.com/docs/guides/self-hosting/copy-from-platform-s3)

## 4. Conciliar el historial y asignar

El historial remoto observado contiene **sólo `202612220001`**, cuyo SQL registrado coincide con el archivo local. `202610260001` reconstruye el esquema inicial ya existente. `202610270001` y `202611110001` se aplicaron manualmente y faltan en el registro. Verificá otra vez las tablas, restricciones, RPC y políticas contra el repo. Registrá las versiones ausentes sólo después de confirmar la equivalencia. `migration repair` corrige el historial sin reejecutar el DDL.

En **Supabase → Storage → escalas**, marcá el bucket existente como **Private** conservando rutas y archivos. Luego ejecutá los comandos. Retirá de la lista cualquier baseline ya registrado. La simulación debe mostrar únicamente `202612220002`.

```powershell
$ydaleVersionesPrevias = @('202610260001', '202610270001', '202611110001')
npx.cmd --yes supabase@3.7.0 migration repair "--remote=$ydaleRef" --status applied $ydaleVersionesPrevias
Confirmar-YdaleComando
npx.cmd --yes supabase@3.7.0 db push "--remote=$ydaleRef" --dry-run --skip-vault
Confirmar-YdaleComando

$ydaleUuid = [guid]::Parse((Read-Host 'UUID histórico confirmado al entrar con Google').Trim())
$ydaleSub = (Read-Host 'provider_id de la identidad Google verificada').Trim()
$ydaleCorreo = (Read-Host 'Correo de la identidad Google verificada').Trim()
$ydaleAsignar = @('-X', '-W', "--dbname=$ydaleConexion", '-v', 'ON_ERROR_STOP=1',
  '-v', "ydale_uuid=$ydaleUuid", '-v', "ydale_sub=$ydaleSub", '-v', "ydale_correo=$ydaleCorreo",
  '-f', '.\supabase\operaciones\asignar-legado.psql')
psql @ydaleAsignar
Confirmar-YdaleComando
```

La asignación verifica la identidad, el dueño de las digitaciones, la privacidad del bucket y las rutas de imágenes. Conserva IDs, vínculos, posiciones, revisiones, contenido y fechas. Se ejecuta por `psql` porque necesita los parámetros del titular. El `db push` sólo simula.

### Comprobar antes de probar escrituras

```powershell
$ydaleDespues = Join-Path $ydaleRespaldo 'inventario-despues.csv'
psql -X -W -q --csv -t "--dbname=$ydaleConexion" -v ON_ERROR_STOP=1 -f .\supabase\operaciones\inventario.sql -o $ydaleDespues
Confirmar-YdaleComando
$ydaleHashAntes = (Get-FileHash -LiteralPath $ydaleAntes -Algorithm SHA256).Hash
$ydaleHashDespues = (Get-FileHash -LiteralPath $ydaleDespues -Algorithm SHA256).Hash
if ($ydaleHashAntes -ne $ydaleHashDespues) {
  Compare-Object (Get-Content -LiteralPath $ydaleAntes) (Get-Content -LiteralPath $ydaleDespues)
  throw 'Los inventarios difieren. No publiques.'
}
psql -X -W "--dbname=$ydaleConexion" -v ON_ERROR_STOP=1 -v "ydale_uuid=$ydaleUuid" -f .\supabase\operaciones\verificar-asignacion.psql
Confirmar-YdaleComando
npx.cmd --yes supabase@3.7.0 migration repair "--remote=$ydaleRef" --status applied 202612220002
Confirmar-YdaleComando
npx.cmd --yes supabase@3.7.0 migration list "--remote=$ydaleRef"
Confirmar-YdaleComando
```

Las huellas comparan cada fila, incluidas fechas, orden y contenido musical. Omiten sólo el propietario nuevo en las tablas a las que se les agrega esa columna. La comprobación separada valida que las filas pertenezcan a tu UUID. Volvé a descargar los archivos por Storage como titular o vía S3 del operador y compará su SHA-256 con `storage-escalas.csv`.

[Migraciones e historial en Supabase](https://supabase.com/docs/guides/deployment/database-migrations)

## 5. Publicar y verificar

1. Probá el build candidato contra Supabase ya migrado usando un callback autorizado. Con tu cuenta, verificá repertorio, pizarras, setlists, imágenes y digitación. Con una segunda cuenta, verificá que esté vacía y que no pueda leer, editar, borrar ni descargar datos de tu cuenta. Repetí sin sesión. Probá escrituras con datos descartables después de comparar los inventarios.
2. Promové el build probado al dominio canónico. Verificá que `/auth/callback` sirva la SPA al abrirlo directamente. Pasá **Google Auth Platform → Audience → Publish app** al estado de publicación previsto después de las pruebas privadas. Confirmá altas, cierre y reapertura en el dominio canónico.
3. Probá el ida y vuelta real con Google en desktop y en la PWA instalada en Android e iOS. Verificá enlace directo, arranque sin red con sesión vigente, repertorio y setlists precargados, borrador, digitaciones, cierre offline y cambio de cuenta. El inicio inicial con Google requiere Internet. El cierre offline limpia la sesión del dispositivo y sus pestañas. La revocación en Supabase necesita conexión.
4. En cada perfil anterior, abrí **Pizarra → Recuperar borrador** con la cuenta titular. Se archiva el original y se crea una pizarra privada si el formato se puede abrir. Conciliá cualquier copia divergente antes de limpiar `supabase-data` o reinstalar.

## 6. Recuperación

- **Fallo antes de confirmar.** `ON_ERROR_STOP` interrumpe la ejecución y Postgres revierte la transacción pendiente. Compará el inventario. Si cancelás el corte, ejecutá `psql -X -W "--dbname=$ydaleConexion" -v ON_ERROR_STOP=1 -f .\supabase\operaciones\reanudar-legado.sql`. Restaurá en Storage el ajuste anterior del bucket si el sitio anterior lo necesita. La reanudación se niega a reabrir el legado si la migración multiusuario ya se confirmó.
- **Fallo de datos después de confirmar.** Mantené la publicación en pausa. Desactivá temporalmente **Enable Data API** en la integración **Data API** de Supabase y detené las tareas de operador. Respaldá el estado posterior para conservar cualquier alta o edición adicional. Restaurá la copia anterior en otro entorno, verificá el manifiesto y conciliá los cambios posteriores por UUID, revisión y SHA-256 antes de promover la recuperación. Reactivá la API cuando la recuperación esté verificada. Conservá ambos respaldos y registrá cualquier ajuste al historial. [Data API de Supabase](https://supabase.com/docs/guides/api/securing-your-api#disable-the-data-api)
- **Fallo sólo del frontend después de confirmar.** Conservá RLS y el bucket privado. Volvé a una compilación comprobada compatible con la sesión multiusuario o mantené la ventana hasta corregirla. El frontend con PIN depende del rol anónimo.
