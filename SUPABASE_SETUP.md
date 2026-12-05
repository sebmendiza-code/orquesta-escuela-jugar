# Preparación opcional de Supabase

## Estado

El cliente de Supabase y los adaptadores nuevos siguen sin importarse desde `main.js`; InstantDB continúa activo para rankings, cola de puntajes y duelos. El usuario informa que las dos pruebas reales de Auth/perfil se completaron correctamente. `SUPABASE_DEV_TEST_ENABLED` permanece en `false`. Esta fase prepara lectura de rankings y reconciliación de perfil, pero no modifica datos ni activa un cambio de backend.

No hay archivos SQL de Supabase en el proyecto; por eso no se pudieron inspeccionar las políticas RLS, grants, triggers ni restricciones que están configurados en el servidor.

## Configurar URL y publishable key

1. En Supabase, abrir **Project Settings → API** (el nombre de la sección puede variar con la consola).
2. Copiar la **Project URL** y la **publishable key** del proyecto.
3. Pegarlas en `supabase_config.js`:

```js
export const SUPABASE_URL = 'https://TU-PROJECT-REF.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_TU_CLAVE_PUBLICA';
```

La publishable key está diseñada para el navegador y no es un secreto. No usar `service_role`, claves secretas ni credenciales administrativas. En este proyecto sin bundler no hay `process.env`; el archivo de configuración es la forma explícita de configuración. Los nombres de tabla/campos predeterminados son `players`, `id`, `name`, `avatar`; ajustarlos en ese mismo archivo si el esquema real difiere. La clave de tabla/campos solo debe contener identificadores SQL simples.

## API preparada

`supabase-client.js` exporta:

- `getSupabaseClient()` — importa Supabase JS de forma lazy y crea el cliente una sola vez.
- `ensureAnonymousSession()` — recupera la sesión persistida o llama a `auth.signInAnonymously()` si todavía no existe. Se habilitan `persistSession` y `autoRefreshToken`; no se crea una sesión al importar el módulo.
- `getPlayerProfile()` — consulta únicamente `public.players` para `id = auth.uid()`.
- `updatePlayerProfile({ name, avatar })` — valida el apodo (1–16 caracteres) y el índice de avatar local (0–6), y actualiza solo nombre y avatar de la fila propia.
- `supabase-ranking-adapter.js`: `fetchSupabaseRanking({ game, limit })` lee `scores` y consulta los perfiles visibles; solo hace `SELECT` y devuelve filas en el formato adaptable al ranking actual. No está importado ni activo en el juego.
- `supabase-profile-adapter.js`: `getSupabaseProfileContext()` devuelve el perfil online junto con una instantánea local sin escribir en `localStorage`; `updateSupabaseDisplayProfileFromLocal({ confirmed: true })` es una operación explícita que solo publica apodo/avatar al servidor y preserva preferencias locales.

Supabase Auth persiste su sesión en el almacenamiento del cliente (Supabase usa su propio espacio de claves); no se fusionan perfiles al importar los módulos. La preferencia local queda primero en la propuesta de visualización y cualquier publicación del perfil local requiere una llamada explícita.

## Requisitos que deben comprobarse en Supabase

- Anonymous sign-ins habilitado en Auth.
- El trigger de `auth.users` crea `public.players.id = auth.uid()` y los campos `name`/`avatar` que espera la configuración.
- RLS activa en `players`, con `SELECT` y `UPDATE` solo para la fila propia (`auth.uid() = id`). La condición del update debe comprobar también el nuevo ID (por ejemplo `WITH CHECK (auth.uid() = id)`).
- Limitar permisos de columna de la base para `UPDATE` a `name` y `avatar` si no se quiere que un cliente autenticado cambie otros campos mediante una llamada directa. RLS por sí sola filtra filas; no debe tomarse como whitelist de columnas.
- Añadir restricciones/validaciones de servidor para longitud y formato del nombre, avatar permitido y cualquier política de contenido. Las validaciones JavaScript del módulo son ergonomía, no seguridad.
- El adaptador preparado solo consulta `public.scores`; no hay escritura Supabase de puntajes desde el navegador. La cola activa todavía envía a InstantDB. Toda futura escritura Supabase debe pasar por el validador del servidor.

## Revisión de seguridad del cliente y RLS

- No se encontró SQL de Supabase con políticas o grants en los archivos del proyecto. La documentación previa describe requisitos, no demuestra qué está activo en el proyecto remoto.
- `supabase-client.js` filtra las lecturas y actualizaciones de `players` por el ID de la sesión y solo envía cambios de `name` y `avatar`. Esas restricciones del cliente no protegen la base contra llamadas REST directas o código modificado.
- Para `players`, comprobar en Supabase que RLS esté habilitada; que la política de actualización limite tanto `USING` como `WITH CHECK` a `auth.uid() = id`; y que los grants no permitan actualizar columnas distintas de `name` y `avatar`. Denegar al cliente `INSERT` y `DELETE` si la fila debe nacer únicamente del trigger. La política de lectura debe coincidir con la privacidad elegida; si los rankings necesitan perfiles públicos, exponer solo los campos necesarios mediante un diseño deliberado.
- Para `scores`, no conceder al cliente `INSERT`, `UPDATE` ni `DELETE` ni crear políticas que permitan esas operaciones. Permitir `SELECT` solo según los requisitos del ranking. La escritura futura debe ir a un servicio/RPC validado en servidor, nunca con una clave secreta en el navegador.
- Esto es una revisión estática del cliente y los archivos disponibles; no confirma ni niega la configuración RLS efectiva del proyecto remoto.

## Integración gradual

`main.js` no importa `supabase-client.js` ni los adaptadores nuevos: InstantDB sigue siendo el backend activo para ranking, sincronización y Rooms/duelos; el juego no inicia Auth Supabase por sí solo. El adaptador de ranking y el puente de perfil están preparados para integración posterior, pero no cambian las consultas o escrituras actuales. No se reemplaza InstantDB ni se tocan Rooms/duelos en esta fase.

## Prueba manual aislada (solo desarrollo)

`tools/supabase-smoke-test.html` no forma parte de las pantallas ni del menú del juego. Ya no tiene botón en la interfaz: para usarla, abrir manualmente `tools/supabase-smoke-test.html` en la vista previa de desarrollo. La prueba cambia deliberadamente el perfil de la cuenta usada a `MusicoPrueba` / avatar `2`; no usar contra producción. No toca `scores` ni InstantDB.

El usuario informa que la prueba inicial y la comprobación tras recargar fueron exitosas. La bandera está actualmente en `false`, así que los controles de prueba permanecen bloqueados. Si se vuelve a probar en el futuro, hacerlo solo en staging, volver a activar la bandera temporalmente y dejarla en `false` al terminar.

La página no muestra tokens ni claves y oculta parcialmente el ID de usuario. El resultado de Auth/perfil es informado por el usuario; las pruebas de RLS y escritura de puntajes siguen pendientes.

## Pruebas pendientes

Las siguientes verificaciones requieren un proyecto de staging aislado y llamadas reales con cuentas de prueba; no se han ejecutado en esta revisión. No usar producción ni datos reales: si una política está mal configurada, el intento podría escribir antes de que se detecte.

1. Con dos cuentas anónimas de prueba A y B, comprobar que A no puede leer ni actualizar el perfil de B y verificar con B que no cambió. No usar perfiles existentes ni producción.
2. Intentar cambiar `id` o columnas protegidas (`created_at`, campos internos, etc.) desde una llamada directa como A; confirmar rechazo por grants/RLS y que la fila quede intacta.
3. Confirmar que el cliente no puede insertar ni eliminar filas de `players` si esas operaciones están reservadas al trigger.
4. Intentar `INSERT`, `UPDATE` y `DELETE` directos en `scores` con una sesión de navegador autenticada; confirmar que grants/RLS los deniegan y que no aparece/modifica/desaparece ninguna fila.
5. Confirmar que la lectura del ranking solo devuelve los campos y filas previstos. No habilitar escrituras de puntajes en el cliente.
6. Revisar los grants y políticas efectivos en el SQL Editor o panel de Supabase, incluyendo RLS activada en ambas tablas.
7. Cuando se integre Supabase más adelante, probar privacidad, persistencia y errores en Android/WebView; esta preparación aún no integra Supabase con el juego.

## Informe de preparación

- Preparados: `supabase-client.js`, `supabase-ranking-adapter.js`, `supabase-profile-adapter.js`, `SUPABASE_SCORE_FUNCTION_DESIGN.md` y documentación de preparación.
- `SUPABASE_DEV_TEST_ENABLED` permanece en `false`; no se ejecutó la prueba ni se modificaron perfiles.
- Sin cambios: `main.js`, `instant_db_config.js`, `sync-queue.js`, `sw.js`, minijuegos, duelos y diseño. InstantDB sigue activo. No se publicó.
- El adaptador de ranking es solo lectura; no se habilitó ninguna escritura de `scores` en el navegador. La Edge Function está diseñada/documentada, no implementada ni desplegada. Nunca incluir claves secretas o `service_role` en el cliente.
