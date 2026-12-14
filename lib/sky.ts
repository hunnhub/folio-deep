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
];
