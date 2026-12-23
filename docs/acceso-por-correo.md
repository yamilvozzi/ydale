# Activar correo y contraseña en YDALE

El acceso por correo usa el mismo proyecto y la misma sesión de Supabase Auth que Google. Conservá el proveedor Google y los usuarios actuales. Si ya entrás con Google, podés seguir usando ese acceso. Para restablecer una contraseña, usá el correo registrado en la cuenta.

## Configuración de Supabase

1. En **Authentication → Sign In / Providers**, habilitá **Email**, el registro de usuarios y **Confirm email**. Configurá el mínimo del servidor en ocho caracteres o más. El formulario sigue admitiendo contraseñas existentes más cortas al iniciar sesión.
2. En **Authentication → URL Configuration**, conservá el Site URL y autorizá el callback exacto de YDALE, `https://ydale.vercel.app/auth/callback`. Para desarrollo, permití el origen que uses, por ejemplo `http://localhost:5173/auth/callback`. `localhost` y `127.0.0.1` se configuran por separado.
3. Configurá **Custom SMTP** en Authentication. El remitente debe estar verificado por el proveedor de correo. Cargá el host, puerto, usuario y contraseña en Supabase. El servicio de correo predeterminado de Supabase sólo admite destinatarios del equipo del proyecto, por lo que el SMTP propio es necesario para altas abiertas a cualquier dirección. El proveedor de correo de la persona que se registra puede ser cualquiera.
4. Verificá envíos de **Confirm signup**, **Resend confirmation** y **Reset password** en un entorno de prueba. Guardá los secretos en Supabase o en variables de entorno privadas. El frontend usa la URL y la clave pública habituales.

## Enlaces de correo

Los enlaces predeterminados con `{{ .ConfirmationURL }}` usan PKCE. En ese modo, abrilos en el navegador y origen donde se hizo la solicitud. Si querés permitir la confirmación y la recuperación desde otro navegador o desde la PWA instalada, editá estos dos modelos en **Authentication → Email Templates**:

```html
<!-- Confirm signup -->
<a href="{{ .RedirectTo }}#token_hash={{ .TokenHash }}&amp;type=email">Confirmar correo</a>

<!-- Reset password -->
<a href="{{ .RedirectTo }}#token_hash={{ .TokenHash }}&amp;type=recovery">Recuperar contraseña</a>
```

El fragmento mantiene el token fuera de la URL que recibe el servidor web. YDALE verifica el token con Supabase cuando se pulsa el botón de la página. Conservá sólo destinos autorizados y desactivá el seguimiento de clics del proveedor SMTP para que preserve el enlace.

En un stack Supabase local, configurá `auth.email.enable_confirmations = true` y consultá los mensajes en el buzón local de pruebas. No se necesitan migraciones de datos ni cambios de RLS.

[Contraseñas en Supabase](https://supabase.com/docs/guides/auth/passwords) · [SMTP personalizado](https://supabase.com/docs/guides/auth/auth-smtp) · [Modelos de correo](https://supabase.com/docs/guides/auth/auth-email-templates)
