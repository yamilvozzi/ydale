# Digitaciones personales de arpegios

Abrí un arpegio nuevo o existente y elegí **Personalizar digitaciones**. El selector permite editar una forma CAGED a la vez. Tocá o seleccioná una nota destacada y después una de las alternativas con contorno claro. Cada alternativa conserva la altura y la octava. Las flechas cambian la ventana de trastes y en pantallas angostas se puede desplazar el diapasón horizontalmente.

**Deshacer** retrocede un cambio. **Guardar cambios** pide confirmar el alcance del patrón. **Restablecer digitación original** elimina únicamente la personalización seleccionada, previa confirmación. El punto naranja identifica los patrones guardados en la cuenta.

El editor usa una cuenta de Supabase Auth por correo y contraseña. El PIN sigue dando acceso al resto de YDALE. Las preferencias se guardan por cuenta, calidad y número de patrón. Entrá con la misma cuenta desde los dos dispositivos. En un dispositivo con sesión recuperable, la última copia sincronizada está disponible sin conexión. Guardar y restablecer requieren conexión. Si otra sesión cambia la misma forma mientras la editás, actualizá las digitaciones antes de guardar un borrador nuevo.

## Actualización desde PowerShell

Trabajá desde la raíz de YDALE. Estos comandos usan la CLI de Supabase v3.

```powershell
npx.cmd --yes supabase@3.7.0 login
if (-not (Test-Path -LiteralPath '.\supabase\config.toml')) { npx.cmd --yes supabase@3.7.0 init }
$ydaleProjectRef = Read-Host 'Referencia del proyecto Supabase de YDALE'
npx.cmd --yes supabase@3.7.0 link $ydaleProjectRef
npx.cmd --yes supabase@3.7.0 migration list --remote
npx.cmd --yes supabase@3.7.0 db push --remote --dry-run
```

Si la simulación muestra únicamente `202612220001_digitaciones_arpegios.sql`, aplicá la migración.

```powershell
npx.cmd --yes supabase@3.7.0 db push --remote
```

Si las migraciones anteriores se ejecutaron manualmente y figuran como pendientes, verificá primero que su SQL ya se aplicó en ese proyecto. Solo para las versiones verificadas como aplicadas podés corregir su estado con los comandos correspondientes y repetir la simulación.

```powershell
npx.cmd --yes supabase@3.7.0 migration repair --remote --status applied 202610270001
npx.cmd --yes supabase@3.7.0 migration repair --remote --status applied 202611110001
npx.cmd --yes supabase@3.7.0 db push --remote --dry-run
```

En el panel de Supabase, habilitá el proveedor **Email** si está deshabilitado. En **Authentication → Users**, creá o seleccioná una cuenta confirmada que pueda entrar con correo y contraseña. La aplicación usa el inicio de sesión de Supabase y la administración de cuentas queda en su panel. Publicá el frontend después de aplicar la migración y verificar la cuenta. Usá la URL y la clave pública de Supabase que ya están configuradas en YDALE.

[Migraciones de Supabase](https://supabase.com/docs/guides/deployment/database-migrations) · [Autenticación con contraseña](https://supabase.com/docs/guides/auth/passwords)
