# Preparación Android y publicación en Google Play

## Estado de este proyecto

El juego ahora incluye metadatos PWA, icono, modo independiente y un service worker que guarda la aplicación local al cargarla. Esto permite instalarlo desde un navegador compatible y sirve de base para empaquetarlo como **Trusted Web Activity (TWA)**.

El repositorio todavía no contiene un proyecto Android firmado ni un AAB: una TWA necesita una URL HTTPS pública y un dominio bajo control del publicador. Sin esos datos no se pueden crear correctamente el `applicationId`, Digital Asset Links ni la firma final. No guardes claves privadas en este repositorio.

## Pasos para generar el AAB

1. Publicá todos los archivos de este proyecto en una URL HTTPS estable. Conservá las rutas relativas y asegurate de servir `manifest.webmanifest`, `sw.js`, `app-icon.svg`, `main.js` y la carpeta `assets/` (incluidos los PNG de `assets/icons/`) desde el mismo origen.
2. Comprobá desde un teléfono Android que la URL carga el juego, permite instalarlo y funciona en orientación vertical. Abrí también los enlaces externos y revisá el comportamiento sin conexión después de haber cargado el juego una vez.
3. Instalá Java 17, Android Studio/Android SDK y Bubblewrap en una máquina de publicación:

   ```sh
   npm install -g @bubblewrap/cli
   bubblewrap init --manifest=https://TU-DOMINIO/manifest.webmanifest
   ```

   Durante la inicialización elegí un `applicationId` definitivo de tipo dominio inverso (por ejemplo, `ar.gob...`) y configurá la firma de lanzamiento. El `applicationId` no debe cambiar después de publicar.
4. Desde el proyecto Android que genera Bubblewrap, ejecutá:

   ```sh
   bubblewrap build
   ```

   Bubblewrap prepara el paquete Android y el AAB de lanzamiento. Verificá su salida y probalo en un dispositivo antes de cargarlo en Play Console.
5. Publicá el archivo `assetlinks.json` que Bubblewrap genere/configure en `https://TU-DOMINIO/.well-known/assetlinks.json`, con el `applicationId` y la huella SHA-256 del certificado de firma de producción. Sin este enlace, Android abrirá parte del sitio fuera de la TWA.
6. En Play Console completá clasificación de contenido, público objetivo, ficha de tienda, política de privacidad, seguridad de datos y los requisitos de pruebas/cuenta vigentes.

## Revisión de privacidad pendiente antes de publicar

El código actual guarda el perfil y el nombre elegido en `localStorage`. Además, cuando InstantDB está disponible, el ranking puede enviar el nombre de jugador, juego, puntaje, fecha/hora, avatar e instrumento. La importación de InstantDB es opcional y el juego continúa offline si falla, pero la función online sigue existiendo.

Antes de declarar la app lista para menores, decidí si se conservará el ranking online. Si se conserva, actualizá la política de privacidad y las declaraciones de Play Console con los datos y proveedores reales, y revisá los requisitos de Families/consentimiento aplicables al público objetivo. Los enlaces a Google Maps, Instagram, Facebook y YouTube también deben cumplir las reglas de enlaces externos y parental gate que correspondan. No declares que la app no recopila datos mientras el ranking online siga enviando esos campos.

## Fase 3 — Lista de preparación de producción

### Iconos PNG
Los tres PNG ya están incorporados en `assets/icons/` y enlazados en `manifest.webmanifest` con rutas relativas `./assets/icons/...`. El icono `icon-maskable-512.png` está declarado con `purpose: "maskable"`; `app-icon.svg` se conserva como respaldo. Antes de publicar, comprobá que el hosting sirva esas rutas desde el mismo origen que el manifiesto. Si se reemplazan los PNG, mantené los mismos nombres o actualizá las rutas del manifiesto.

### Scripts solo de desarrollo
En `index.html`, eliminar el bloque entre `ROSEBUD-DEV-ONLY:START` y `ROSEBUD-DEV-ONLY:END` (ChatManager, ProgressLogger, OGP) **solo en la copia que se publica para Android**. No son necesarios para jugar.

### Versión y actualizaciones
Antes de cada publicación, cambiá `APP_VERSION` en `sw.js`. Los teléfonos descargan la versión nueva en segundo plano y muestran "Hay una nueva versión · Actualizar" únicamente en pantallas sin partida (menú, perfil, ranking, premios, ajustes, misiones, clase, guía). La actualización borra solo cachés de archivos, nunca el progreso (localStorage).

### Orientación
El manifiesto usa `"orientation": "any"`: el juego decide la orientación por escena con `screen.orientation.lock()` (vertical en menús; horizontal en Escape de Salieri y créditos). En Bubblewrap, conservar `orientation: any` (o `default`). `screen.orientation.lock()` puede ser rechazado por Chrome si la app no está en pantalla completa; en ese caso el juego ya muestra su aviso de "girá el teléfono". Debe verificarse en un Android real dentro de la TWA.

## Notas técnicas

- No se añadieron permisos Android de cámara, micrófono, ubicación ni contactos.
- El service worker solo almacena recursos del mismo origen; los servicios externos (Google Fonts, InstantDB y redes sociales) requieren conexión.
- El progreso local depende del almacenamiento del navegador y permanece en el dispositivo/origen de la app.
- Para publicar se requiere una cuenta de desarrollador y claves de firma gestionadas de forma segura fuera del proyecto.
