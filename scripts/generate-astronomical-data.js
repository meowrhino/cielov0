import SunCalc from 'suncalc';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// NOTA: Este script asume que el proceso corre en la timezone de Barcelona
// (Europe/Madrid). En CI usar `env: TZ: Europe/Madrid` en el workflow; en
// local exportar TZ antes de ejecutar. Si corre en UTC los `hourlyData`
// quedarán desplazados respecto a la hora del navegador en Barcelona.

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatLocalDate(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function formatLocalHM(date) {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

const DEFAULT_DAYS = 45;

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parseStartDate(value) {
  if (!value) return null;
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

const BARCELONA = {
  lat: 41.3851,
  lon: 2.1734,
  name: 'Barcelona'
};

const azimuthToDegrees = (rad) => ((rad * 180 / Math.PI + 180) % 360);
const altitudeToDegrees = (rad) => (rad * 180 / Math.PI);

function generateSunData(location, startDate, days) {
  const data = [];

  for (let i = 0; i < days; i++) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + i);

    const times = SunCalc.getTimes(date, location.lat, location.lon);
    const sunPos = SunCalc.getPosition(times.solarNoon, location.lat, location.lon);
    const sunrisePos = SunCalc.getPosition(times.sunrise, location.lat, location.lon);
    const sunsetPos = SunCalc.getPosition(times.sunset, location.lat, location.lon);

    data.push({
      date: formatLocalDate(date),
      sunrise: times.sunrise ? formatLocalHM(times.sunrise) : null,
      sunset: times.sunset ? formatLocalHM(times.sunset) : null,
      solarNoon: times.solarNoon ? formatLocalHM(times.solarNoon) : null,
      azimuthSunrise: Math.round(azimuthToDegrees(sunrisePos.azimuth)),
      azimuthSunset: Math.round(azimuthToDegrees(sunsetPos.azimuth)),
      azimuthNoon: Math.round(azimuthToDegrees(sunPos.azimuth)),
      altitudeNoon: Math.round(altitudeToDegrees(sunPos.altitude)),
      hourlyData: generateHourlyData(date, location)
    });
  }

  return data;
}

function generateHourlyData(date, location) {
  const hourlyData = [];

  for (let hour = 0; hour < 24; hour++) {
    const hourDate = new Date(date);
    hourDate.setHours(hour, 0, 0, 0);

    const pos = SunCalc.getPosition(hourDate, location.lat, location.lon);

    hourlyData.push({
      hour,
      azimuth: Math.round(azimuthToDegrees(pos.azimuth)),
      altitude: Math.round(altitudeToDegrees(pos.altitude)),
      isVisible: pos.altitude > 0
    });
  }

  return hourlyData;
}

function generateMoonData(location, startDate, days) {
  const data = [];

  for (let i = 0; i < days; i++) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + i);
    date.setHours(12, 0, 0, 0); // Mediodía local

    const moonIllumination = SunCalc.getMoonIllumination(date);
    const moonPos = SunCalc.getMoonPosition(date, location.lat, location.lon);
    const moonTimes = SunCalc.getMoonTimes(date, location.lat, location.lon);

    const phase = moonIllumination.phase;
    let phaseName = '';
    if (phase < 0.05 || phase > 0.95) phaseName = 'nueva';
    else if (phase < 0.20) phaseName = 'creciente';
    else if (phase < 0.30) phaseName = 'cuarto creciente';
    else if (phase < 0.45) phaseName = 'gibosa creciente';
    else if (phase < 0.55) phaseName = 'llena';
    else if (phase < 0.70) phaseName = 'gibosa menguante';
    else if (phase < 0.80) phaseName = 'cuarto menguante';
    else phaseName = 'menguante';

    data.push({
      date: formatLocalDate(date),
      phase: Math.round(phase * 100) / 100,
      phaseName,
      illumination: Math.round(moonIllumination.fraction * 100),
      azimuth: Math.round(azimuthToDegrees(moonPos.azimuth)),
      altitude: Math.round(altitudeToDegrees(moonPos.altitude)),
      moonrise: moonTimes.rise ? formatLocalHM(moonTimes.rise) : null,
      moonset: moonTimes.set ? formatLocalHM(moonTimes.set) : null,
      hourlyData: generateMoonHourlyData(date, location)
    });
  }

  return data;
}

function generateMoonHourlyData(date, location) {
  const hourlyData = [];

  for (let hour = 0; hour < 24; hour++) {
    const hourDate = new Date(date);
    hourDate.setHours(hour, 0, 0, 0);

    const pos = SunCalc.getMoonPosition(hourDate, location.lat, location.lon);

    hourlyData.push({
      hour,
      azimuth: Math.round(azimuthToDegrees(pos.azimuth)),
      altitude: Math.round(altitudeToDegrees(pos.altitude)),
      isVisible: pos.altitude > 0
    });
  }

  return hourlyData;
}

async function main() {
  console.log('Generando datos astronómicos para Barcelona...');

  const startDate = parseStartDate(process.env.START_DATE) || new Date();
  const daysToGenerate = parsePositiveInt(process.env.DAYS || process.env.DAYS_TO_GENERATE, DEFAULT_DAYS);

  // Normalizar startDate a las 00:00 locales para evitar offsets fraccionarios
  startDate.setHours(0, 0, 0, 0);

  console.log('Generando datos solares...');
  const sunData = generateSunData(BARCELONA, startDate, daysToGenerate);

  console.log('Generando datos lunares...');
  const moonData = generateMoonData(BARCELONA, startDate, daysToGenerate);

  const dataDir = path.join(__dirname, '..', 'data');
  const sunDir = path.join(dataDir, 'sun');
  const moonDir = path.join(dataDir, 'moon');

  [sunDir, moonDir].forEach(dir => {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  });

  console.log('Guardando archivos JSON...');
  fs.writeFileSync(path.join(sunDir, 'barcelona.json'), JSON.stringify(sunData, null, 2));
  fs.writeFileSync(path.join(moonDir, 'barcelona.json'), JSON.stringify(moonData, null, 2));

  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + daysToGenerate - 1);

  const metadata = {
    generatedAt: new Date().toISOString(),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    location: BARCELONA,
    daysGenerated: daysToGenerate,
    startDate: formatLocalDate(startDate),
    endDate: formatLocalDate(endDate)
  };

  fs.writeFileSync(path.join(dataDir, 'metadata.json'), JSON.stringify(metadata, null, 2));

  console.log('✓ Datos generados:');
  console.log(`  - ${sunData.length} días solares`);
  console.log(`  - ${moonData.length} días lunares`);
  console.log(`  - rango: ${metadata.startDate} → ${metadata.endDate}`);
  console.log(`  - timezone: ${metadata.timezone}`);
}

main().catch(err => {
  console.error('Error generando datos:', err);
  process.exit(1);
});
