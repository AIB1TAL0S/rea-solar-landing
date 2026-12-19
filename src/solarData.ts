export interface LayerKey {
  t: number;
  o: number;
  s: number;
  x: number;
  y: number;
}

export interface TagSpec {
  id: string;
  text: string;
  k: number;
  u: number;
  v: number;
  inT: number;
  outT: number;
}

export const IMG_AR = 1280 / 720;
export const T_END = 10;
export const TOTAL_C0_FRAMES = 192;

export const STILLS: string[] = [
  '/assets/hero-first-frame.png',
  '/assets/hero-last-frame.png',
  '/src/assets/images/solar_panel_macro_1797710116027.jpg',
  '/src/assets/images/home_battery_garage_1797710115432.jpg',
  '/src/assets/images/dusk_home_1797710118562.jpg',
  '/src/assets/images/night_finale_1797710118002.jpg',
];

export const LAYER_KEYS: LayerKey[][] = [
  // k0: Hero high wide view
  [
    { t: 0, o: 1, s: 1, x: 0, y: 0 },
    { t: 1.0, o: 1, s: 1.0, x: 0, y: 0 },
    { t: 1.4, o: 0, s: 1.12, x: 0, y: 0 },
  ],
  // k1: Close view (matches c0 frame 192)
  [
    { t: 2.6, o: 0, s: 1.0, x: 0, y: 0 },
    { t: 3.0, o: 1, s: 1.0, x: 0, y: 0 },
    { t: 3.9, o: 1, s: 1.06, x: 0, y: -0.02 },
    { t: 4.7, o: 0, s: 1.2, x: 0, y: -0.05 },
  ],
  // k2: Solar panel macro
  [
    { t: 4.4, o: 0, s: 1.15, x: 0, y: 0 },
    { t: 4.7, o: 1, s: 1.1, x: 0, y: 0 },
    { t: 5.7, o: 1, s: 1.0, x: 0, y: 0 },
    { t: 6.1, o: 0, s: 1.1, x: 0, y: 0 },
  ],
  // k3: Wall battery in garage
  [
    { t: 5.8, o: 0, s: 1.1, x: 0, y: 0 },
    { t: 6.1, o: 1, s: 1.08, x: 0, y: 0 },
    { t: 6.9, o: 1, s: 1.02, x: 0, y: 0 },
    { t: 7.4, o: 0, s: 1.1, x: 0, y: 0 },
  ],
  // k4: Dusk home
  [
    { t: 7.2, o: 0, s: 1.12, x: 0, y: 0 },
    { t: 7.5, o: 1, s: 1.08, x: 0, y: 0 },
    { t: 8.4, o: 1, s: 1.0, x: 0, y: 0 },
    { t: 9.0, o: 0, s: 1.05, x: 0, y: 0 },
  ],
  // k5: Night finale
  [
    { t: 8.8, o: 0, s: 1.1, x: 0, y: 0 },
    { t: 9.3, o: 1, s: 1.04, x: 0, y: 0 },
    { t: 10, o: 1, s: 1.0, x: 0, y: 0 },
  ],
];

// Coordinates calibrated directly to the generated stills
export const SCENE_TAGS: TagSpec[] = [
  { id: 'typex', text: 'TYPE X PANELS', k: 1, u: 0.54, v: 0.36, inT: 2.95, outT: 3.55 },
  { id: 'micro', text: 'MICROINVERTERS', k: 1, u: 0.34, v: 0.36, inT: 3.05, outT: 3.55 },
  { id: 'mon', text: 'PANEL-LEVEL MONITORING', k: 1, u: 0.72, v: 0.41, inT: 3.15, outT: 3.55 },
  { id: 'gen', text: 'GENERATING IN REAL TIME', k: 2, u: 0.48, v: 0.46, inT: 4.62, outT: 5.55 },
  { id: 'pbx', text: 'POWERBANK X', k: 3, u: 0.68, v: 0.34, inT: 6.02, outT: 6.85 },
  { id: 'elv', text: 'EXTRA-LOW-VOLTAGE', k: 3, u: 0.78, v: 0.79, inT: 6.1, outT: 6.85 },
  { id: 'own', text: 'RUNNING ON YOUR OWN SUN', k: 4, u: 0.55, v: 0.44, inT: 7.42, outT: 8.25 },
];

// Night finale (k5) solar roof outline points calibrated to night_finale_1797710118002.jpg
export const NIGHT_ROOF_POINTS: Array<[number, number]> = [
  [0.502, 0.542],
  [0.628, 0.388],
  [0.948, 0.348],
  [0.795, 0.542],
];

export const NAV_CHAPTERS = [
  { id: 'panels', label: 'Solar Panels', targetT: 3.25 },
  { id: 'battery', label: 'Battery Storage', targetT: 6.45 },
  { id: 'residential', label: 'Residential', targetT: 7.9 },
  { id: 'commercial', label: 'Commercial', targetT: 4.95 },
  { id: 'about', label: 'About', targetT: 9.85 },
];

export const DASH_TARGETS = [2.2, 4.2, 6.4, 7.9, 9.85];
export const DOT_TARGETS = [0, 6.4, 9.85];

export const QUICK_SPECS = [
  { title: '6.6 kW Solar Array', detail: 'High-efficiency black monocrystalline grid', targetT: 3.25 },
  { title: 'Enphase Microinverters', detail: 'Independent panel-level AC conversion', targetT: 3.25 },
  { title: 'Dew & Flare Resilience', detail: 'Low-light golden-hour capture cells', targetT: 4.95 },
  { title: 'Powerbank X Battery', detail: 'Wall-mounted extra-low-voltage storage', targetT: 6.45 },
  { title: 'Evening Grid Independence', detail: 'Zero grid import after sunset', targetT: 9.85 },
];
