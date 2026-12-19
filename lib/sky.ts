/**
 * The real sky over Siegen, worked out from the clock.
 *
 * Star positions are J2000 right ascension and declination from the Bright
 * Star Catalogue, turned into altitude and azimuth for Siegen, then projected
 * flat (stereographic) around the middle of the Big Dipper. Up is up in the
 * sky and the dipper turns around the pole once a day, as the real one does.
 * At this latitude it never sets, so it can always be drawn.
 */

const LAT = 50.8748;
const LON = 8.0243;

const RAD = Math.PI / 180;
const DAY = 86_400_000;
const J2000 = Date.UTC(2000, 0, 1, 12);

/** Right ascension in hours, declination in degrees, visual magnitude. */
type Star = readonly [ra: number, dec: number, mag: number];

const DIPPER = {
  alkaid: [13.7923, 49.3133, 1.86],
  mizar: [13.3988, 54.9253, 2.04],
  alioth: [12.9005, 55.9598, 1.77],
  megrez: [12.2571, 57.0325, 3.31],
  phecda: [11.8972, 53.6948, 2.44],
  merak: [11.0307, 56.3825, 2.37],
  dubhe: [11.0621, 61.7511, 1.79],
} as const satisfies Record<string, Star>;

type DipperName = keyof typeof DIPPER;

/** The lines people draw between the seven. */
const LINES: readonly [DipperName, DipperName][] = [
  ["alkaid", "mizar"],
  ["mizar", "alioth"],
  ["alioth", "megrez"],
  ["megrez", "phecda"],
  ["phecda", "merak"],
  ["merak", "dubhe"],
  ["dubhe", "megrez"],
];

/** The other bright northern stars, from Polaris to Arcturus. */
const OTHERS: readonly Star[] = [
  [2.5303, 89.2641, 1.98], [14.8451, 74.1555, 2.08], [15.3455, 71.834, 3.0],
  [15.7343, 77.7945, 4.29], [16.7662, 82.0373, 4.21], [17.5369, 86.5865, 4.35],
  [13.4204, 54.988, 3.99], [8.5044, 60.7182, 3.35], [8.9868, 48.0417, 3.12],
  [9.0604, 47.1567, 3.57], [9.5476, 51.6773, 3.17], [9.8498, 59.0387, 3.78],
  [9.5255, 63.0619, 3.65], [10.2849, 42.9144, 3.45], [10.3722, 41.4995, 3.06],
  [11.1611, 44.4985, 3.0], [11.7675, 47.7794, 3.69], [12.9338, 38.3183, 2.89],
  [12.5624, 41.3575, 4.24], [14.0732, 64.3759, 3.67], [12.5581, 69.7884, 3.85],
  [11.5234, 69.3311, 3.82], [15.4155, 58.966, 3.29], [14.4199, 51.8508, 4.04],
  [14.2731, 46.0884, 4.18], [14.5346, 38.3084, 3.03], [15.0324, 40.3906, 3.49],
  [14.2612, 19.1825, -0.05], [16.3999, 61.5142, 2.74], [16.0315, 58.5653, 4.01],
  [17.1464, 65.7147, 3.17], [17.5072, 52.3014, 2.79], [17.9434, 51.4889, 2.23],
  [19.2093, 67.6617, 3.07], [18.6156, 38.7837, 0.03], [20.6905, 45.2803, 1.25],
  [21.3097, 62.5856, 2.45], [21.4777, 70.5607, 3.23], [23.6558, 77.6323, 3.21],
  [22.1809, 58.2013, 3.39], [22.828, 66.2003, 3.5], [0.6751, 56.5373, 2.24],
  [0.153, 59.1497, 2.28], [0.9451, 60.7167, 2.15], [1.4303, 60.2353, 2.66],
  [1.9066, 63.67, 3.35], [3.4054, 49.8612, 1.79], [3.1361, 40.9556, 2.12],
  [5.2782, 45.998, 0.08], [5.9921, 44.9475, 1.9], [7.5767, 31.8883, 1.58],
  [7.7553, 28.0262, 1.14], [10.1395, 11.9672, 1.4], [11.2351, 20.5237, 2.56],
  [11.8177, 14.5721, 2.14], [10.3329, 19.8415, 2.08],
];

/**
 * Faint background, scattered evenly around the pole from a fixed seed. Only
 * the named stars above are data; these are the dust between them.
 */
const DUST: readonly Star[] = (() => {
  let seed = 8020;
  const next = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const low = Math.sin(5 * RAD);
  return Array.from({ length: 230 }, (): Star => {
    const ra = next() * 24;
    const dec = Math.asin(low + next() * (1 - low)) / RAD;
    return [ra, dec, 4.7 + next() * 1.5];
  });
})();

/** Local sidereal time in hours. */
function sidereal(now: number): number {
  const days = (now - J2000) / DAY;
  const hours = 18.697374558 + 24.06570982441908 * days + LON / 15;
  return ((hours % 24) + 24) % 24;
}

/** Altitude and azimuth in radians. */
function horizontal(ra: number, dec: number, lst: number): [number, number] {
  const hour = (lst - ra) * 15 * RAD;
  const d = dec * RAD;
  const lat = LAT * RAD;
  const alt = Math.asin(
    Math.sin(lat) * Math.sin(d) + Math.cos(lat) * Math.cos(d) * Math.cos(hour)
  );
  const az = Math.atan2(
    -Math.sin(hour) * Math.cos(d),
    Math.cos(lat) * Math.sin(d) - Math.sin(lat) * Math.cos(d) * Math.cos(hour)
  );
  return [alt, az];
}

export type SkyPoint = { x: number; y: number; mag: number };
export type Sky = {
  /** The seven, in the order the lines are drawn. */
  dipper: SkyPoint[];
  lines: { from: SkyPoint; to: SkyPoint }[];
  stars: SkyPoint[];
  dust: SkyPoint[];
};

/** Degrees right and down of the dipper's middle, as seen from Siegen. */
export function skyOverSiegen(now: number): Sky {
  const lst = sidereal(now);
  const bowl = (["alioth", "megrez", "phecda", "merak"] as const).map((name) =>
    horizontal(DIPPER[name][0], DIPPER[name][1], lst)
  );
  const alt0 = bowl.reduce((sum, [alt]) => sum + alt, 0) / bowl.length;
  const az0 = Math.atan2(
    bowl.reduce((sum, [, az]) => sum + Math.sin(az), 0),
    bowl.reduce((sum, [, az]) => sum + Math.cos(az), 0)
  );

  const project = ([ra, dec, mag]: Star): SkyPoint | null => {
    const [alt, az] = horizontal(ra, dec, lst);
    const facing =
      Math.sin(alt0) * Math.sin(alt) +
      Math.cos(alt0) * Math.cos(alt) * Math.cos(az - az0);
    if (facing < 0.1) return null;
    const k = 2 / (1 + facing) / RAD;
    return {
      x: k * Math.cos(alt) * Math.sin(az - az0),
      y: -k * (Math.cos(alt0) * Math.sin(alt) - Math.sin(alt0) * Math.cos(alt) * Math.cos(az - az0)),
      mag,
    };
  };

  const names = Object.keys(DIPPER) as DipperName[];
  const raw = names.map((name) => project(DIPPER[name])!);
  const mid = {
    x: (Math.min(...raw.map((p) => p.x)) + Math.max(...raw.map((p) => p.x))) / 2,
    y: (Math.min(...raw.map((p) => p.y)) + Math.max(...raw.map((p) => p.y))) / 2,
  };
  const round = (value: number) => Math.round(value * 100) / 100;
  const centre = (point: SkyPoint): SkyPoint => ({
    x: round(point.x - mid.x),
    y: round(point.y - mid.y),
    mag: point.mag,
  });
  const place = (stars: readonly Star[]) =>
    stars.map(project).filter((point) => point !== null).map(centre);

  const dipper = raw.map(centre);
  const at = (name: DipperName) => dipper[names.indexOf(name)];
  return {
    dipper,
    lines: LINES.map(([from, to]) => ({ from: at(from), to: at(to) })),
    stars: place(OTHERS),
    dust: place(DUST),
  };
}

/** The sun's altitude over Siegen in degrees, good to a fraction of one. */
export function sunAltitude(now: number): number {
  const days = (now - J2000) / DAY;
  const g = (357.529 + 0.98560028 * days) * RAD;
  const lambda =
    (280.459 + 0.98564736 * days + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const tilt = 23.439 * RAD;
  const ra = Math.atan2(Math.cos(tilt) * Math.sin(lambda), Math.cos(lambda)) / RAD / 15;
  const dec = Math.asin(Math.sin(tilt) * Math.sin(lambda)) / RAD;
  return horizontal(ra, dec, sidereal(now))[0] / RAD;
}
