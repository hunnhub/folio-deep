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
