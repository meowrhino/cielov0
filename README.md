# cielo

Visualización astronómica minimalista desde Barcelona.

**[Ver en vivo](https://meowrhino.github.io/cielov0/)**

---

## Características

- **Navegación de 5 paneles** (norte, sur, este, oeste, centro)
- **Cielo nocturno** con 9096 estrellas del Yale Bright Star Catalog
- **Líneas de constelaciones** con nombres clicables
- **Posición del sol** en tiempo real con trayectoria diaria
- **Fases lunares** y posición en el cielo
- **Cálculos astronómicos** precisos desde Barcelona
- **Sin frameworks** — HTML, CSS y JavaScript vanilla

---

## Paneles

### Centro
Título y datos del momento (fecha, hora, día/noche).

### Norte (de noche)
Cielo nocturno de Barcelona (hemisferio norte celeste, dec > 0°).

### Sur (de día)
Cielo nocturno de la antípoda de Barcelona (hemisferio sur celeste, dec < 0°).

### Este
- **De día**: Trayectoria del sol desde el amanecer hasta el mediodía solar.
- **De noche**: Fase lunar actual.

### Oeste
- **De día**: Trayectoria del sol desde el mediodía hasta el ocaso.
- **De noche**: Posición de la luna en el cielo.

### Navegación
- Flechas en pantalla.
- Cursores del teclado (↑ ↓ ← →).

---

## Datos

### Catálogo de Estrellas
- **Fuente**: [Yale Bright Star Catalog (BSC5)](https://github.com/aduboisforge/Bright-Star-Catalog-JSON)
- **Estrellas**: 9096 estrellas visibles a simple vista (mag < 6.5)
- **Archivo**: `data/stars/catalog.json` (~805 KB)

### Líneas de Constelaciones
- **Formato**: GeoJSON (longitud=RA en grados, latitud=Dec en grados)
- **Archivo**: `data/constellations-lines.json`

### Datos Astronómicos (Sol y Luna)
- **Generación**: Precalculados con [SunCalc](https://github.com/mourner/suncalc).
- **Ubicación**: Barcelona (41.3851°N, 2.1734°E).
- **Actualización**: Automática vía GitHub Actions.
- **Archivos**: `data/sun/barcelona.json`, `data/moon/barcelona.json`, `data/metadata.json`.

---

## GitHub Actions

### `deploy-pages.yml`
Publica el repo en GitHub Pages en cada push a `master`.

### `update-data-yearly.yml`
Regenera datos solares y lunares para 432 días (14 meses).
- **Schedule**: cada 28 de febrero a las 00:00 UTC.
- **Manual**: `workflow_dispatch`.

### `update-data-monthly.yml` (desactivado por defecto)
Variante con sólo 45 días. El schedule está comentado; sólo manual.

### `update-star-catalog.yml`
Regenera el catálogo de estrellas desde `data/stars/bsc5-raw.json`. Sólo manual: las estrellas no cambian.

---

## Desarrollo local

### Requisitos
- Node.js 22+
- npm

### Instalación
```bash
git clone https://github.com/meowrhino/cielov0.git
cd cielov0
npm install
```

### Generar datos
```bash
# 45 días (por defecto)
npm run generate-data

# 432 días
DAYS=432 npm run generate-data
```

### Servidor local
```bash
python3 -m http.server 8000
# o
npx serve
```
Abrir: http://localhost:8000

### Modo debug
Añadir `?debug` a la URL para mostrar un panel con sliders para hora, fecha, rango y magnitud:
```
http://localhost:8000/?debug
http://localhost:8000/?debug=2026-06-21T22:00
```

---

## Estructura del proyecto

```
cielov0/
├── index.html
├── style.css
├── script.js                 # Lógica principal y navegación
├── modules/
│   ├── sky-renderer-v2.js    # Cielo nocturno + constelaciones (SVG)
│   ├── sun-renderer-v2.js    # Trayectoria del sol (SVG)
│   └── moon-renderer-v2.js   # Fase y posición lunar (SVG)
├── scripts/
│   ├── generate-astronomical-data.js
│   └── process-yale-catalog.js
├── data/
│   ├── stars/
│   │   ├── catalog.json
│   │   └── bsc5-raw.json
│   ├── sun/barcelona.json
│   ├── moon/barcelona.json
│   ├── constellations-lines.json
│   └── metadata.json
└── .github/workflows/
    ├── deploy-pages.yml
    ├── update-data-yearly.yml
    ├── update-data-monthly.yml
    └── update-star-catalog.yml
```

---

## Símbolos

### Estrellas (por magnitud)
- `●` mag < 1 (muy brillantes)
- `★` mag 1–3 (brillantes)
- `+` mag 3–5 (medias)
- `·` mag 5–6 (débiles)

### Sol
- `☼` Posición actual
- Línea punteada para la trayectoria

### Luna (por fase)
- `○` Luna nueva
- `☽` Creciente
- `◐` Cuarto creciente
- `●` Luna llena
- `◑` Cuarto menguante
- `☾` Menguante

---

## Licencia

MIT.

---

## Autor

**meowrhino.studio**

[GitHub](https://github.com/meowrhino) · [cielo](https://meowrhino.github.io/cielov0/)

---

## Créditos

- **Yale Bright Star Catalog**: [BSC5](https://github.com/aduboisforge/Bright-Star-Catalog-JSON)
- **Líneas de constelaciones**: [d3-celestial](https://github.com/ofrohn/d3-celestial)
- **SunCalc**: [mourner/suncalc](https://github.com/mourner/suncalc)
- **Fuente**: [Courier Prime](https://fonts.google.com/specimen/Courier+Prime)
