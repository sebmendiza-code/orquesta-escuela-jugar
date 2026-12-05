# Diseño propuesto: Edge Function `submit-score`

## Estado

Diseño solamente. No hay función implementada ni desplegada, y no se habilitan escrituras de `scores` desde el navegador. InstantDB continúa siendo el backend activo de resultados y duelos.

## Contrato HTTP propuesto

`POST /functions/v1/submit-score`

Requiere el JWT de la sesión Supabase en `Authorization: Bearer ...`. Cuerpo mínimo:

```json
{
  "resultId": "UUID generado una sola vez y conservado en la cola offline",
  "game": "dirigir",
  "score": 1200
}
```

El cliente no envía una identidad confiable. La función valida el JWT con Supabase Auth y obtiene `player_id` del usuario autenticado (`auth.uid()`); ignora cualquier `playerId`, apodo, avatar o fecha que un cliente pudiera agregar al cuerpo. `created_at` lo asigna el servidor.

## Escritura e idempotencia

La tabla existente `public.scores` tiene `id uuid`, `player_id uuid`, `game text`, `score bigint` y `created_at timestamptz`. El `resultId` de la cola se conservaría como `scores.id`, que debe ser clave primaria o tener una restricción `UNIQUE`.

1. Validar identidad, formato, juego permitido y puntaje.
2. Intentar insertar una fila con `id = resultId`, `player_id = auth.uid()`, `game` y `score`; no hacer un upsert que sobrescriba una fila existente.
3. Si ya existe el UUID, leer la fila: si jugador, juego y puntaje son exactamente iguales, responder éxito idempotente; si algún dato difiere o pertenece a otra identidad, responder conflicto y no modificarla.
4. Responder con resultado guardado/ya procesado solo después de la confirmación de base de datos. La cola marca `synced` en ese momento; ante error recuperable conserva el registro y reintenta con el mismo UUID.

La inserción y comprobación deben manejarse de forma atómica ante peticiones concurrentes (por ejemplo, una operación SQL/RPC transaccional llamada exclusivamente por la función). No se deben otorgar a `anon` ni `authenticated` grants o políticas de `INSERT`, `UPDATE` o `DELETE` sobre `scores`. La función usa su secreto de servidor en el entorno de Supabase; nunca se incluye en HTML, JavaScript cliente o import maps.

## Validación y límites

- Permitir solo las claves de juego actuales: `dirigir`, `ritmo`, `sinfonico`, `rosco`, `escape-salieri`.
- Rechazar UUID inválido, tipos inesperados, puntaje negativo, fraccionario, no finito o fuera del rango entero seguro de JavaScript.
- Definir límites de negocio por juego contra las reglas actuales antes de imponerlos. La auditoría existente indica que Ritmo y Escape no tienen un máximo finito codificado; no inventar un tope que rechace partidas legítimas ni modificar la jugabilidad para acomodarlo.
- Aplicar límites de tamaño de petición, frecuencia por jugador/IP y registro de errores. La identidad anónima y un límite numérico no prueban que el cliente haya jugado ni que su puntaje sea genuino.
- Para reducir puntajes inventados se necesitará validación de partida del lado servidor (por ejemplo, sesión de partida/challenge y eventos verificables). La función descrita es la puerta segura de escritura, pero la validación anti-trampas completa requiere ese diseño adicional.

## Lectura del ranking

El adaptador cliente consulta `scores` solo con `SELECT`. Para mostrar apodo/avatar, necesita lectura de los campos públicos correspondientes de `players`, o una vista/RPC pública de solo lectura que exponga únicamente los campos permitidos. No se deben abrir columnas privadas por conveniencia. Las políticas RLS y grants actuales deben auditarse antes de activar esa lectura.

La tabla actual solo tiene `created_at` (hora de recepción). Si se requiere conservar la hora local de finalización de un resultado offline, diseñar y aprobar una columna aditiva `finished_at`; no reinterpretar ni cambiar `created_at` silenciosamente.

## Pruebas antes de despliegue

En un proyecto de staging aislado: JWT inválido/ausente, usuario anónimo válido, juegos desconocidos, puntajes negativos/fraccionarios/overflow, UUID repetido con payload exacto, UUID repetido con payload diferente, colisión entre usuarios, peticiones simultáneas, rate limit, sesión offline y reintento, y confirmación de que la UI no marca sincronizado antes de recibir la confirmación. Además, probar que llamadas directas del navegador a `INSERT`, `UPDATE` y `DELETE` en `scores` sean denegadas por Postgres/RLS.
