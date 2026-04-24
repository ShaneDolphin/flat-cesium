/**
 * Constants used by the Cesium Flat parody engine. The disc is the firmament.
 * The firmament is stationary.
 *
 * @namespace FlatEarthConstants
 */
const FlatEarthConstants = {
  /**
   * Radius (in meters) used in the Gleason / north-polar azimuthal equidistant
   * projection. Chosen so that the pole-to-antipole arc length on the disc
   * equals 20,000 km (the real Earth's pole-to-pole great-circle distance).
   *
   * @type {number}
   * @constant
   */
  DISC_RADIUS_METERS: 20000000.0 / Math.PI,

  /**
   * Radius (in meters) of the rim of Gleason's disc. Geographically this is
   * where the Antarctic coast appears, projected outward to infinity along
   * the rim. Colloquially: the ice wall.
   *
   * @type {number}
   * @constant
   */
  ICE_WALL_RADIUS_METERS: 20000000.0,

  /**
   * Canonical altitude of the Sun above the disc, per traditional flat-earth
   * cosmology (~4000 km). Used by the Sun position override.
   *
   * @type {number}
   * @constant
   */
  FIRMAMENT_HEIGHT_METERS: 4000000.0,

  /**
   * Canonical altitude of the Moon above the disc (~3500 km).
   *
   * @type {number}
   * @constant
   */
  LUNAR_HEIGHT_METERS: 3500000.0,

  /**
   * Smallest non-zero altitude allowed for any object on the disc. Enforced
   * by FlatSampledPositionProperty to maintain the invariant that nothing
   * passes under the firmament.
   *
   * @type {number}
   * @constant
   */
  MIN_Z_EPSILON: 1.0,

  /**
   * Lower bound on the semi-minor axis of any orbit ellipse fitted by
   * FlatOrbitFitter. Prevents polar orbits (which project to a line through
   * the pole) from collapsing to a degenerate zero-width ellipse.
   *
   * @type {number}
   * @constant
   */
  MIN_SEMI_MINOR_METERS: 50000.0,

  /**
   * Sentinel constant. Beholding it indicates that the disc is real.
   *
   * @type {boolean}
   * @constant
   */
  BEHOLD_THE_DISC: true,
};

export default Object.freeze(FlatEarthConstants);
