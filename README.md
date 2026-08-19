# PoC Módulo 3 — Pronóstico Meteorológico SENAMHI

Prototipo funcional de panel de pronóstico meteorológico por Dirección Zonal (DZ) del SENAMHI Perú, usando datos reales de 269 estaciones.

## Funcionalidades

- **14 DZ reales** con 269 estaciones del SENAMHI (datos de `Estaciones.json`)
- **Vista pública con menú interno**: `publico.html` con pestañas **Pronóstico** (mapa Leaflet/OSM con las estaciones publicadas: máx/mín, ícono y condición por día al hacer clic) y **Avisos** (sección base a personalizar), con espacio reservado para futuros elementos alrededor del mapa
- **Iconos oficiales SENAMHI**: las condiciones meteorológicas usan los iconos originales de la institución (carpeta `iconos_senamhi/`, descargados de `senamhi.gob.pe`) en el mapa público y en la tabla del pronosticador
- **Tabla de pronóstico dinámica**: agregar/quitar estaciones, editar temperaturas, condición, check e ícono por día
- **5 botones por estación**: Cercanas (cross-DZ con Haversine), Cambiar estación, Detalles (coordenadas, altitud, tipo), Limpiar pronóstico, Quitar
- **Panel modal con gráfica**: clic en estación cercana → canvas con temperaturas máx/mín y precipitación de 7 días + tabla de datos simulados
- **Simulación inteligente**: datos generados según altitud, región (Amazonía/Andes) y tipo de estación (hidrológica, convencional, automática)
- **Dark mode**: detección automática del sistema + toggle manual
- **Sidebar responsivo**: colapsable en móvil con overlay
- **Notificaciones toast**: feedback para todas las acciones

## Cómo ejecutar

Abrir `intpronostico.html` directamente en el navegador (no requiere servidor).

**Publicar un pronóstico**: desde la vista del pronosticador, editar las estaciones/días y presionar **Guardar** (persiste en `localStorage` bajo la clave `pronostico_publicados`, una por cada DZ, sin sobrescribir las demás). El dropdown de DZ marca con **✔** las que ya tienen pronóstico guardado y, al cambiar de DZ, se carga el pronóstico guardado de esa DZ si existe. Luego abrir `publico.html` (o el botón **Ver público**) para ver en el mapa las estaciones de **todas** las DZ publicadas. Ambas páginas comparten `localStorage` porque se abren desde la misma carpeta (mismo origen en `file://`).

## Estructura

| Archivo | Descripción |
|---------|-------------|
| `intpronostico.html` | App del pronosticador (HTML+CSS+JS vanilla, carga `catalogo_data.js`) |
| `publico.html` | Vista pública de solo lectura: mapa Leaflet/OSM con las estaciones de todas las DZ publicadas (lee `localStorage` clave `pronostico_publicados`, con fallback a `pronostico_dz`) |
| `Estaciones.json` | Datos crudos de 269 estaciones (fuente: SENAMHI) |
| `generar_catalogo.js` | Script Node.js que parsea el JSON, convierte DMS→decimal, normaliza coordenadas/ids y agrupa por DZ |
| `catalogo_data.js` | Catálogo procesado como JS (generado por `generar_catalogo.js`) |
| `iconos_senamhi/` | Iconos meteorológicos oficiales de SENAMHI (PNG, 43 condiciones) |

> Para regenerar el catálogo tras editar `Estaciones.json`: `node generar_catalogo.js`.

## Stack

- **HTML5 + CSS3 + Vanilla JavaScript** (sin frameworks)
- **Tailwind CSS** (CDN) para estilos
- **Canvas API** para gráficas del panel de estación
- **Leaflet + OpenStreetMap** (CDN) para el mapa público
- **Material Symbols** para iconografía
- **Google Fonts**: Work Sans, JetBrains Mono

## DZ incluidas

| DZ | Departamentos |
|----|---------------|
| SEDE CENTRAL | Lima |
| DZ 01 | Piura, Tumbes |
| DZ 02 | Cajamarca, Amazonas, Lambayeque |
| DZ 03 | La Libertad, Cajamarca |
| DZ 04 | Áncash, Lima |
| DZ 05 | Ica, Ayacucho, Huancavelica |
| DZ 06 | Arequipa |
| DZ 07 | Tacna, Moquegua |
| DZ 08 | Loreto |
| DZ 09 | San Martín |
| DZ 10 | Huánuco, Ucayali |
| DZ 11 | Junín, Pasco, Ayacucho, Huancavelica |
| DZ 12 | Cusco, Apurímac, Madre de Dios |
| DZ 13 | Puno |

## Tipos de estación

| Código | Descripción |
|--------|-------------|
| CO | Convencional |
| EMA | Automática |
| MAP | Agrícola Principal |
| CP | Convencional Principal |
| PE | Pluviométrica Especial |
| PLU | Pluviométrica |
| A | Automática |
| C | Convencional |
| CO - EMA / CO-EMA | Convencional / EMA |
| C-CO | Convencional |
| C-MAP | Convencional / MAP |
| EAMA | Agrometeorológica Automática |
