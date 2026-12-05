# InstantDB: permisos de `scores`, app de pruebas y migración

## Alcance y estado

- **Borrador para una app de pruebas, no para producción.** No se pegaron ni activaron reglas; no se borraron filas ni perfiles.
- No tengo herramienta para abrir la URL externa `https://www.instantdb.com/docs/permissions` desde este entorno. Por eso no afirmaré que validé esta propuesta contra la documentación oficial vigente ni contra el parser de InstantDB. La estructura de las expresiones abajo sigue las semánticas indicadas para la revisión: en `create`, `data` describe la entidad candidata; en `update`, `newData` describe el resultado y `request.modifiedFields` se usa para rechazar cambios. La aceptación del JSON y la semántica de reenvío idéntico deben probarse en una app aparte antes de considerar su uso.
- `instant_db_config.js` contiene solo el App ID `4285aa0b-07c6-455a-80b0-8790b4310297`; no contiene secreto administrativo. No se modifica para esta prueba.

## Lo que usa el juego

- `sync-queue.js` escribe `name`, `game`, `score`, `timestamp`, `avatar`, `playerId`, `schemaVersion: 1`; el UUID del resultado es el ID de entidad (`db.tx.scores[resultId].update(payload)`).
- El `playerId` se conserva localmente en `oefv-player-id`, pero es anónimo y lo controla el cliente; no es una identidad verificada.
- Tras escribir, la cola vuelve a consultar el resultado y ahora compara ID, juego, score, apodo, avatar, jugador, fecha y versión antes de marcarlo sincronizado.
- Los juegos que actualmente envían resultados son `dirigir`, `ritmo`, `sinfonico`, `rosco` y `escape-salieri`. No se envía actualmente una clave `reconocer`.
- Los duelos usan Rooms (`joinRoom`, presencia y topics), no la colección `scores`.

## Límites que realmente se desprenden del código

- `dirigir`: ronda de 30 s; 20.000 es un límite holgado para esta mecánica finita.
- `sinfonico`: hasta 12 respuestas correctas, como máximo 150 puntos por respuesta según la lógica actual: techo lógico 1.800.
- `rosco`: dificultad fijada en Medio, 9 preguntas y hasta 150 por acierto: techo lógico 1.350.
- `ritmo`: `st.duration = Infinity`, termina por vidas y no tiene límite de duración. No tiene un máximo finito de puntuación definido.
- `escape-salieri`: score crece con distancia, notas y bonus, sin límite de duración ni máximo codificado.

La regla propuesta conserva 20.000 solo en los tres juegos finitos. En Ritmo y Escape usa `9007199254740991` como límite de entero seguro de JavaScript, no como máximo legítimo del juego ni como anti-cheat. Un cliente malicioso aún puede enviar un número falso dentro de los límites. No recomendar aplicar 20.000 a Ritmo o 200.000 a Escape sin aceptar expresamente el riesgo de rechazar partidas largas.

## Reglas propuestas para pegar SOLO en una app de pruebas

Creá/seleccioná una app separada en el panel de InstantDB y pegá allí este documento en **Permissions**. No uses el App ID de producción para la prueba y no cambies `instant_db_config.js`.

```json
{
  "$default": {
    "allow": {
      "view": "false",
      "create": "false",
      "update": "false",
      "delete": "false"
    }
  },
  "scores": {
    "allow": {
      "view": "true",
      "create": "(data.game == 'dirigir' || data.game == 'ritmo' || data.game == 'sinfonico' || data.game == 'rosco' || data.game == 'escape-salieri') && data.score >= 0 && data.score % 1 == 0 && ((data.game == 'dirigir' && data.score <= 20000) || (data.game == 'sinfonico' && data.score <= 20000) || (data.game == 'rosco' && data.score <= 20000) || ((data.game == 'ritmo' || data.game == 'escape-salieri') && data.score <= 9007199254740991)) && data.name != null && size(data.name) >= 1 && size(data.name) <= 16 && data.avatar >= 0 && data.avatar <= 7 && data.avatar % 1 == 0 && data.playerId != null && size(data.playerId) >= 8 && size(data.playerId) <= 80 && data.timestamp >= 1700000000000 && data.timestamp <= 9007199254740991 && data.timestamp % 1 == 0 && data.schemaVersion == 1",
      "update": "size(request.modifiedFields) == 0 && (newData.game == 'dirigir' || newData.game == 'ritmo' || newData.game == 'sinfonico' || newData.game == 'rosco' || newData.game == 'escape-salieri') && newData.score >= 0 && newData.score % 1 == 0 && ((newData.game == 'dirigir' && newData.score <= 20000) || (newData.game == 'sinfonico' && newData.score <= 20000) || (newData.game == 'rosco' && newData.score <= 20000) || ((newData.game == 'ritmo' || newData.game == 'escape-salieri') && newData.score <= 9007199254740991)) && newData.name != null && size(newData.name) >= 1 && size(newData.name) <= 16 && newData.avatar >= 0 && newData.avatar <= 7 && newData.avatar % 1 == 0 && newData.playerId != null && size(newData.playerId) >= 8 && size(newData.playerId) <= 80 && newData.timestamp >= 1700000000000 && newData.timestamp <= 9007199254740991 && newData.timestamp % 1 == 0 && newData.schemaVersion == 1",
      "delete": "false"
    }
  }
}
```

### Lectura correcta y límites de esta propuesta

- **Create usa `data`**: el primer permiso valida que la clave de minijuego está permitida. No se usan `newData` ni bindings de validación compartidos para create. Se evita así reutilizar una variable con significado distinto entre operaciones.
- **Update usa `newData`** para comprobar el estado final de la entidad y `size(request.modifiedFields) == 0` para exigir que el update no haya cambiado ningún campo. Se eligió esto en vez de `data == newData`: una comparación completa de objetos puede depender de cómo InstantDB represente mapas y datos del sistema; la regla no presupone que la igualdad de mapas esté implementada.
- **Idempotencia pendiente de prueba real:** el reintento del mismo UUID y el mismo payload debe producir una operación sin campos modificados. Si InstantDB reporta algún campo en `request.modifiedFields` aun cuando el valor es idéntico, el update será denegado. No cambiar `size(request.modifiedFields) == 0` sin confirmar en el panel cuál es la semántica correcta para no-op updates.
- **Bind:** se omitió deliberadamente. Las validaciones tienen contextos distintos (`data` al crear, `newData` al actualizar); expresiones bind compartidas pueden ocultar el uso de la variable equivocada o ejecutarse en un contexto donde no aplica. Una vez consultada la documentación oficial, se podrían introducir bindings separados si la sintaxis y evaluación están confirmadas.
- **Tipos:** las comparaciones y el operador `%` requieren números; `size(...)` requiere texto. Un tipo incompatible debe hacer fallar la regla y denegar la operación. Las pruebas deben cubrir `null`, string, boolean y valores no finitos además de rangos. El panel debe confirmar que este dialecto acepta estas operaciones.
- **No se puede afirmar whitelist completa de atributos de create con estas expresiones:** se validan todos los campos que el juego envía, pero no se ha añadido una condición de claves exactas porque no se confirmó la función de la documentación oficial para enumerar claves de `data`. En la app de pruebas, intentá un atributo extra. Si lo acepta, no considerar estas reglas una whitelist de esquema; buscar en la documentación la expresión oficial de claves permitidas antes de activar.
- **Vistas/rankings:** `view: true` mantiene la lectura pública que requiere `subscribeQuery({ scores: {} })`.
- **Default deny:** bloquea operaciones de entidades persistentes distintas de `scores`. El código de duelos usa Rooms/presencia/topics, no escrituras de entidades; aun así debe probarse en una app de pruebas. No copiar esta regla a producción sin revisar el resto de colecciones que use la app real.
- **No autentica creadores:** como el cliente actual es anónimo, el permiso create permite a cualquier cliente hacer nuevos resultados que cumplan formato y rango. Esto no impide falsificar puntajes o `playerId`.

## Propuesta pendiente: clasificaciones del Rosco por nivel

El Rosco Musical (v1.8.0) guarda récords por nivel solo en el dispositivo. Para tener ranking online por nivel:

1. En la app de pruebas, agregar a `create` y `update` las claves `rosco-principiante`, `rosco-intermedio`, `rosco-avanzado`, `rosco-experto` y `rosco-infinito` (en la lista de juegos permitidos y con `score <= 20000`, igual que `rosco`).
2. Probar que se aceptan y que `rosco` sigue funcionando igual.
3. Recién entonces cambiar `ROSCO_LEVEL_BOARDS_ONLINE` a `true` en `main.js`.

No activarlo antes: un envío rechazado queda reintentándose para siempre en la cola de sincronización. La clave `rosco` se sigue enviando siempre, así que los récords anteriores no se pierden.

## Pasos para prueba aislada

1. Crear una app de prueba en InstantDB y usar su App ID solo en una copia local/branch de pruebas del juego; no cambiar el App ID de producción.
2. Confirmar en el panel cómo se guardan las reglas y que el JSON se valida sin errores. Si falla una expresión, no probar con una variante permisiva.
3. Crear una entidad de `scores` con el formato exacto de `sync-queue.js`; comprobar create y lectura desde el servidor.
4. Reenviar el mismo UUID con exactamente el mismo payload. Revisar `request.modifiedFields` observado por el permiso/resultado del panel y confirmar que se permite como no-op.
5. Reutilizar el mismo UUID cambiando score, nombre, avatar, playerId, juego, fecha o schemaVersion: debe rechazarse.
6. Probar delete, valores mal tipados, negativos, fraccionarios, juego desconocido, name vacío/largo, avatar fuera de rango, playerId inválido, timestamp inválido y schemaVersion distinta: deben rechazarse.
7. Probar atributo extra en create; si el permiso actual no lo rechaza, no afirmar que solo esos siete campos son aceptados.
8. Hacer offline → cerrar → abrir → online y probar corte/reintento. Una sola entidad por UUID; el cliente solo marca sincronizado si todos los campos coinciden.
9. Unirse a un duelo entre dos clientes. Confirmar presencia y mensajes; esto sirve como comprobación de que el `$default` de datos no interfiere con Rooms.
10. Probar una fila legacy sin `playerId`/`schemaVersion`: debe seguir legible y no debe borrarse ni migrarse por esta prueba. Los registros nuevos deben cumplir el formato actual.

Ninguna de estas pruebas se ejecutó en el panel o con el backend real. No se han activado reglas en producción.

## Riesgos que requieren servidor

- El cliente puede fabricar resultados dentro de límites, atribuir filas nuevas a otro `playerId` o enviar muchas filas con UUID diferentes.
- No hay rate limit ni identidad verificada en la configuración actual. El App ID no es secreto ni prueba de usuario.
- Para garantías reales hacen falta autenticación (vincular propietario a `auth.id`) y un servicio de validación con rate limiting que escriba con credencial administrativa del lado servidor. No existe tal servicio en este proyecto; no simularlo desde navegador.

## Estrategia futura de migración de InstantDB

El cierre de InstantDB en agosto de 2027 es una fecha indicada en el pedido; no se verificó independientemente el anuncio ni su alcance. Preparar la salida con tiempo, manteniendo el juego y las estructuras actuales durante la transición:

1. **Confirmar el anuncio oficial y alcance:** fechas de fin de escrituras/lecturas, exportación disponible, acceso a backups, Rooms, presencia y soporte de clientes.
2. **Inventariar y exportar en forma repetible:** `scores` (con sus IDs y todos los atributos), esquemas/relaciones y cualquier otra entidad; guardar exportaciones verificadas fuera del proveedor. No borrar los datos originales.
3. **Elegir backend destino y validar modelo:** crear tablas para scores, resultados idempotentes y cuentas; conservar UUID de entidad como `resultId`, nombres de campos y game keys para mantener la cola compatible.
4. **Incorporar servicio de escritura antes del corte:** endpoint autenticado/validado con clave privada solo en servidor, validación de juego y límites acordados, idempotencia con `resultId` como unique key, y upsert que solo confirma una coincidencia exacta.
5. **Compatibilidad offline:** conservar IndexedDB y UUID local; introducir una capa de transporte configurable. No regenerar IDs de pendientes durante la migración. Mantener lecturas de ranking/estado de confirmación compatibles.
6. **Rooms/duelos:** migrarlos por separado: decidir si el nuevo backend ofrece presencia/topics o si se adopta un servicio realtime. Probar latencia, reconexión y salas antes de retirar InstantDB.
7. **Migración inicial:** importar primero los puntajes existentes conservando IDs; reconciliar conteos, campos faltantes y rankings; no deduplicar por nombre/puntaje porque son resultados distintos.
8. **Ventana de transición:** ensayar migración en staging, congelar cambios de esquema, hacer backup final, importar delta final y cambiar lecturas/escrituras en una publicación coordinada. Evitar dual-write sin outbox/reconciliación porque puede crear divergencias.
9. **Validación posterior:** comparar conteos y muestras, reenviar UUIDs repetidos, revisar colas pendientes y confirmar ranking/duelos. Mantener InstantDB en solo lectura durante un periodo de rollback si el servicio lo permite.
10. **Retirada:** publicar cliente nuevo, observar errores y pendientes, conservar exportaciones y procedimientos de restauración; retirar el proveedor solo tras confirmar estabilidad y el fin de soporte relevante.
