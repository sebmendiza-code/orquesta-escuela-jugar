# Modo offline y sincronización — Orquesta Escuela

## Almacenamiento
- **localStorage** (sin cambios, fuente principal): `oefv-name`, `oefv-profile` (animal, instrumento, compositor), `oefv-total` (puntos/premios), `oefv-best` (récords), `oefv-player-id`, preferencias y misiones. Respaldo `oefv-progress-snapshot-v1`.
- **IndexedDB `oefv-offline`**:
  - `results`: cola de resultados `{resultId (UUID), playerId, game, score, name, avatar, finishedAt, status, attempts, nextAttemptAt, lastError, schemaVersion}`.
  - `kv`: copia adicional `progress-snapshot` del progreso (no reemplaza a localStorage).
- Si IndexedDB falla, la cola usa `oefv-sync-queue-fallback` en localStorage. Si ambos fallan, se muestra una advertencia y no se informa “guardado”.
- `oefv-ranking-cache`: último ranking público confirmado, para verlo sin conexión.
- Ninguna actualización del service worker borra localStorage ni IndexedDB.

## Estados de un resultado
`pending` → `syncing` → `synced`, o `error` (recuperable, con reintento de 5 s a 10 min). Si la app se cierra mientras un resultado está en `syncing`, al abrirla vuelve a `pending`. Ningún resultado se borra por errores de red.

## Sincronización
1. Se comprueba que el **servidor** responde con `db.queryOnce` (no alcanza con `navigator.onLine`).
2. Se envía `db.tx.scores[resultId].update(...)`.
3. Se vuelve a leer la fila desde el servidor. Recién entonces se marca `synced`.
4. Solo se hace un envío a la vez (bandera interna y Web Locks entre pestañas).

## Idempotencia (servidor)
El `resultId` es el **id de la entidad** en InstantDB. Reenviar el mismo resultado actualiza la misma fila (upsert por clave primaria), así que el servidor guarda una sola fila aunque llegue varias veces.

### Falta configurar en el servidor (InstantDB → Permissions)
Ahora cualquier cliente con el App ID puede modificar o borrar filas de `scores`. Para que el ranking sea confiable hay que:
- Permitir `create` en `scores` y bloquear `update`/`delete` de filas ajenas (por ejemplo `"update": "false"`, `"delete": "false"`). Ojo: con `update` bloqueado, un reenvío de un id que ya existe es rechazado. La cola lo detecta porque la fila ya está y la marca `synced`.
- Validar rangos de puntaje por juego (no se puede verificar en el cliente).
- Sin cuentas verificadas, `playerId` es un perfil anónimo de este dispositivo: no garantiza identidad ni permite unir perfiles de distintos dispositivos.

## Offline
`sw.js` precarga todo el código y los 155 recursos reales de `assets/`. Si falta algún archivo esencial, la instalación falla y el juego **no** anuncia “listo sin conexión”. Las tipografías de Google y la librería de InstantDB (esm.sh) se guardan en `oefv-ext-v1` la primera vez que se cargan con conexión.

Al agregar recursos: sumalos a `ASSETS` en `sw.js` y subí `APP_VERSION`.
