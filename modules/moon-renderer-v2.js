/**
 * Módulo de renderizado de la luna V2
 * Usa posicionamiento absoluto y SVG para visualización fluida
 */

/**
 * Renderiza la posición de la luna en el cielo
 */
export function renderMoonPosition(moonData, currentTime, container) {
  if (!moonData || !container) {
    console.error('No se puede renderizar posición lunar: faltan datos o contenedor');
    return;
  }

  const hourDecimal = currentTime.getHours() + currentTime.getMinutes() / 60;
  const hourData = interpolateMoonPos(moonData.hourlyData, hourDecimal);
  
  // Limpiar contenedor
  container.innerHTML = '';
  container.style.position = 'relative';
  container.style.width = '100%';
  container.style.height = '100%';
  container.style.overflow = 'hidden';

  // Crear SVG para la trayectoria
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.style.position = 'absolute';
  svg.style.top = '0';
  svg.style.left = '0';
  svg.style.width = '100%';
  svg.style.height = '100%';
  svg.style.pointerEvents = 'none';
  svg.style.zIndex = '1';
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  container.appendChild(svg);

  // Dibujar trayectoria de la luna durante la noche
  drawMoonPath(svg, moonData);

  // Dibujar luna actual si hay datos y está visible
  if (hourData && hourData.isVisible && hourData.altitude > 0) {
    drawCurrentMoon(container, hourData.azimuth, hourData.altitude, moonData.phase);
  }

  // Añadir información
  const info = document.createElement('div');
  info.className = 'moon-info';
  info.style.position = 'absolute';
  info.style.bottom = '2rem';
  info.style.left = '50%';
  info.style.transform = 'translateX(-50%)';
  info.style.fontSize = 'clamp(0.7rem, 1.5vw, 0.9rem)';
  info.style.color = 'var(--btn-color)';
  info.style.textAlign = 'center';
  info.style.zIndex = '3';
  info.style.pointerEvents = 'none';
  info.style.whiteSpace = 'pre-line';

  const phaseName = moonData.phaseName || getMoonPhaseName(moonData.phase);

  if (hourData && hourData.altitude > 0 && hourData.isVisible) {
    info.textContent = [
      `azimut: ${hourData.azimuth.toFixed(1)}° · altitud: ${hourData.altitude.toFixed(1)}°`,
      phaseName
    ].join('\n');
  } else {
    info.textContent = [
      `luna bajo el horizonte`,
      phaseName
    ].join('\n');
  }

  container.appendChild(info);
}

/**
 * Renderiza la fase lunar
 */
export function renderMoonPhase(moonData, container) {
  if (!moonData || !container) {
    console.error('No se puede renderizar fase lunar: faltan datos o contenedor');
    return;
  }

  // Limpiar contenedor
  container.innerHTML = '';
  container.style.position = 'relative';
  container.style.width = '100%';
  container.style.height = '100%';
  container.style.display = 'flex';
  container.style.flexDirection = 'column';
  container.style.justifyContent = 'center';
  container.style.alignItems = 'center';
  container.style.gap = '2rem';
  
  // Crear visualización de la fase lunar
  const phaseContainer = document.createElement('div');
  phaseContainer.style.position = 'relative';
  phaseContainer.style.width = 'clamp(8rem, 20vw, 12rem)';
  phaseContainer.style.height = 'clamp(8rem, 20vw, 12rem)';
  
  // Crear SVG para la luna
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.style.width = '100%';
  svg.style.height = '100%';
  
  // Círculo exterior (luna completa)
  const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  circle.setAttribute('cx', '50');
  circle.setAttribute('cy', '50');
  circle.setAttribute('r', '45');
  circle.setAttribute('fill', 'var(--text-color)');
  circle.setAttribute('opacity', '0.2');
  svg.appendChild(circle);
  
  // Fase iluminada
  drawMoonPhase(svg, moonData.phase);
  
  phaseContainer.appendChild(svg);
  container.appendChild(phaseContainer);
  
  // Información de la fase
  const info = document.createElement('div');
  info.className = 'moon-phase-info';
  info.style.fontSize = 'clamp(0.8rem, 2vw, 1.2rem)';
  info.style.color = 'var(--text-color)';
  info.style.textAlign = 'center';
  info.style.whiteSpace = 'pre-line';
  
  const phaseName = moonData.phaseName || getMoonPhaseName(moonData.phase);
  // Usar el campo `illumination` ya calculado (fracción iluminada visible),
  // no la `phase` (ciclo 0→1) que no equivale a porcentaje iluminado.
  const illumination = typeof moonData.illumination === 'number'
    ? moonData.illumination
    : Math.round((1 - Math.cos(moonData.phase * 2 * Math.PI)) * 50);

  info.textContent = [
    phaseName,
    `${illumination}% iluminada`
  ].join('\n');
  
  container.appendChild(info);
  
  // Información adicional
  const details = document.createElement('div');
  details.style.fontSize = 'clamp(0.7rem, 1.5vw, 0.9rem)';
  details.style.color = 'var(--btn-color)';
  details.style.textAlign = 'center';
  details.style.whiteSpace = 'pre-line';
  
  details.textContent = [
    `salida: ${moonData.moonrise || 'n/a'}`,
    `puesta: ${moonData.moonset || 'n/a'}`
  ].join('\n');
  
  container.appendChild(details);
}

// === FUNCIONES AUXILIARES ===

/**
 * Interpola la posición de la luna a una hora decimal arbitraria.
 */
function interpolateMoonPos(hourlyData, hourDecimal) {
  if (!hourlyData || hourlyData.length === 0) return null;
  const baseHour = Math.floor(hourDecimal);
  const nextHour = (baseHour + 1) % 24;
  const current = hourlyData.find(e => e.hour === baseHour);
  const next = hourlyData.find(e => e.hour === nextHour);
  if (!current) return null;
  if (!next) {
    return {
      azimuth: current.azimuth,
      altitude: current.altitude,
      isVisible: current.altitude > 0
    };
  }
  const fraction = hourDecimal - baseHour;
  // Interpolación angular con wrap-around
  const delta = ((next.azimuth - current.azimuth + 540) % 360) - 180;
  const azimuth = (current.azimuth + delta * fraction + 360) % 360;
  const altitude = current.altitude + (next.altitude - current.altitude) * fraction;
  return { azimuth, altitude, isVisible: altitude > 0 };
}

/**
 * Proyección equidistante azimutal adaptativa (misma que sky-renderer-v2)
 */
function azimuthalProject(azimuth, altitude) {
  const azRad = azimuth * Math.PI / 180;
  const r = (90 - altitude) / 90;
  const scale = 72;
  const x = 50 + r * Math.sin(azRad) * scale;
  const y = 50 - r * Math.cos(azRad) * scale;
  return { x, y };
}

/**
 * Dibuja la trayectoria de la luna durante la noche
 */
function drawMoonPath(svg, moonData) {
  const points = [];

  for (const hourData of moonData.hourlyData) {
    if (!hourData.isVisible || hourData.altitude < 0) continue;

    const pt = azimuthalProject(hourData.azimuth, hourData.altitude);
    points.push(pt);
  }

  if (points.length < 2) return;

  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');

  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    // Evitar líneas enormes por wrap-around
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    if (Math.sqrt(dx * dx + dy * dy) > 60) {
      d += ` M ${points[i].x} ${points[i].y}`;
    } else {
      d += ` L ${points[i].x} ${points[i].y}`;
    }
  }

  path.setAttribute('d', d);
  path.setAttribute('stroke', 'var(--text-color)');
  path.setAttribute('stroke-width', '0.3');
  path.setAttribute('stroke-dasharray', '1 1.5');
  path.setAttribute('fill', 'none');
  path.setAttribute('opacity', '0.3');

  svg.appendChild(path);
}

/**
 * Dibuja la luna en su posición actual
 */
function drawCurrentMoon(container, azimuth, altitude, phase) {
  const { x, y } = azimuthalProject(azimuth, altitude);

  const moon = document.createElement('span');
  moon.textContent = getMoonSymbol(phase);
  moon.style.position = 'absolute';
  moon.style.left = `${x}%`;
  moon.style.top = `${y}%`;
  moon.style.fontSize = 'clamp(1.2rem, 3vw, 2rem)';
  moon.style.color = 'var(--text-color)';
  moon.style.transform = 'translate(-50%, -50%)';
  moon.style.zIndex = '3';
  moon.style.pointerEvents = 'none';
  moon.style.textShadow = '0 0 10px currentColor';

  container.appendChild(moon);
}

/**
 * Dibuja la parte iluminada de la luna en el SVG.
 * Convención SunCalc: phase 0/1 = luna nueva, 0.5 = luna llena.
 * Hemisferio norte: creciente ilumina lado derecho, menguante el izquierdo.
 */
function drawMoonPhase(svg, phase) {
  if (phase < 0.01 || phase > 0.99) return; // luna nueva, todo en sombra

  const cx = 50, cy = 50, r = 45;

  if (phase > 0.49 && phase < 0.51) {
    // Luna llena - disco completo iluminado
    const full = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    full.setAttribute('cx', cx);
    full.setAttribute('cy', cy);
    full.setAttribute('r', r);
    full.setAttribute('fill', 'var(--text-color)');
    svg.appendChild(full);
    return;
  }

  // Elipse terminadora: rx = r·|cos(2π·phase)|.
  // - phase 0/1: rx=r (terminador en el borde, nada iluminado)
  // - phase 0.25/0.75: rx=0 (terminador recto, medio disco iluminado)
  // - phase 0.5: rx=r (terminador en el borde opuesto, todo iluminado)
  const cosAngle = Math.cos(phase * 2 * Math.PI);
  const rx = Math.abs(cosAngle) * r;
  const waxing = phase < 0.5;

  // Semicírculo del lado iluminado: top → bottom.
  // - waxing: curva hacia la derecha (sweep=1)
  // - waning: curva hacia la izquierda (sweep=0)
  const sweep1 = waxing ? 1 : 0;

  // Arco terminador: bottom → top.
  // - Crescent (cosAngle > 0): terminador en el lado iluminado, mismo sentido
  //   que el semicírculo (cubre poca área).
  // - Gibbous (cosAngle < 0): terminador en el lado oscuro, sentido opuesto
  //   al semicírculo (cubre mucha área).
  const sweep2 = (waxing !== (cosAngle > 0)) ? 1 : 0;

  const d = `M ${cx} ${cy - r} A ${r} ${r} 0 0 ${sweep1} ${cx} ${cy + r} A ${rx} ${r} 0 0 ${sweep2} ${cx} ${cy - r} Z`;

  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', d);
  path.setAttribute('fill', 'var(--text-color)');
  svg.appendChild(path);
}

/**
 * Obtiene el símbolo ASCII de la luna según su fase.
 * 0 / 1 = luna nueva (sin luz, círculo vacío).
 * 0.5 = luna llena (toda luz, círculo lleno).
 */
// Rangos alineados con los que usa scripts/generate-astronomical-data.js
// para el campo `phaseName`, de modo que símbolo y nombre sean coherentes.
function getMoonSymbol(phase) {
  if (phase < 0.05 || phase > 0.95) return '○'; // nueva
  if (phase < 0.20) return '☽'; // creciente
  if (phase < 0.45) return '◐'; // cuarto creciente + gibosa creciente
  if (phase < 0.55) return '●'; // llena
  if (phase < 0.80) return '◑'; // cuarto menguante + gibosa menguante
  return '☾';                    // menguante
}

function getMoonPhaseName(phase) {
  if (phase < 0.05 || phase > 0.95) return 'luna nueva';
  if (phase < 0.20) return 'luna creciente';
  if (phase < 0.30) return 'cuarto creciente';
  if (phase < 0.45) return 'gibosa creciente';
  if (phase < 0.55) return 'luna llena';
  if (phase < 0.70) return 'gibosa menguante';
  if (phase < 0.80) return 'cuarto menguante';
  return 'luna menguante';
}
