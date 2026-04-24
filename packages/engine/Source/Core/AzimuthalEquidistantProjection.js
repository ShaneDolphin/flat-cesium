import Cartesian3 from "./Cartesian3.js";
import Cartographic from "./Cartographic.js";
import CesiumMath from "./Math.js";
import defined from "./defined.js";
import DeveloperError from "./DeveloperError.js";
import Ellipsoid from "./Ellipsoid.js";
import FlatEarthConstants from "./FlatEarthConstants.js";

/** @import MapProjection from "./MapProjection.js"; */

/**
 * The north-polar azimuthal equidistant projection used by Gleason's 1892
 * "New Standard Map of the World" — the canonical flat-earth disc.
 *
 * Forward map (latitude phi, longitude lambda) -> (x, y):
 *
 *   rho = R * (PI/2 - phi)
 *   x   =  rho * sin(lambda)
 *   y   = -rho * cos(lambda)
 *
 * R is FlatEarthConstants.DISC_RADIUS_METERS by default. Z is the unmodified
 * geodetic height (altitude) in meters; positive z is "above the firmament".
 *
 * @see MapProjection
 * @see GeographicProjection
 *
 * @implements MapProjection
 */
class AzimuthalEquidistantProjection {
  /**
   * @param {Ellipsoid} [ellipsoid=Ellipsoid.default] The ellipsoid the projection operates on. Retained for
   *        API parity with other MapProjection implementations; the projection itself uses
   *        FlatEarthConstants.DISC_RADIUS_METERS for the disc geometry.
   * @param {number} [discRadius] Optional override for the disc radius in meters.
   */
  constructor(ellipsoid, discRadius) {
    this._ellipsoid = ellipsoid ?? Ellipsoid.default;
    this._discRadius = discRadius ?? FlatEarthConstants.DISC_RADIUS_METERS;
    this._oneOverDiscRadius = 1.0 / this._discRadius;
  }

  /**
   * Gets the {@link Ellipsoid} associated with this projection. The disc
   * geometry does not depend on the ellipsoid; this property exists for
   * MapProjection interface compatibility.
   *
   * @type {Ellipsoid}
   * @readonly
   */
  get ellipsoid() {
    return this._ellipsoid;
  }

  /**
   * The radius of the disc, in meters.
   *
   * @type {number}
   * @readonly
   */
  get discRadius() {
    return this._discRadius;
  }

  /**
   * Projects geographic coordinates onto the flat disc using the north-polar
   * azimuthal equidistant projection.
   *
   * @param {Cartographic} cartographic The coordinates to project (longitude/latitude in radians, height in meters).
   * @param {Cartesian3} [result] An instance into which to copy the result.
   * @returns {Cartesian3} The projected disc-frame coordinates.
   */
  project(cartographic, result) {
    //>>includeStart('debug', pragmas.debug);
    if (!defined(cartographic)) {
      throw new DeveloperError("cartographic is required");
    }
    //>>includeEnd('debug');

    const lambda = cartographic.longitude;
    const phi = cartographic.latitude;
    const rho = this._discRadius * (CesiumMath.PI_OVER_TWO - phi);

    const x = rho * Math.sin(lambda);
    const y = -rho * Math.cos(lambda);
    const z = cartographic.height;

    if (!defined(result)) {
      return new Cartesian3(x, y, z);
    }
    result.x = x;
    result.y = y;
    result.z = z;
    return result;
  }

  /**
   * Inverts the projection from disc coordinates back to geographic
   * (longitude, latitude, height).
   *
   * For (x, y) at the origin, latitude is exactly the north pole and longitude
   * is undefined; the convention here returns longitude = 0 in that case.
   *
   * @param {Cartesian3} cartesian The disc-frame coordinates to unproject.
   * @param {Cartographic} [result] An instance into which to copy the result.
   * @returns {Cartographic} The geographic coordinates.
   */
  unproject(cartesian, result) {
    //>>includeStart('debug', pragmas.debug);
    if (!defined(cartesian)) {
      throw new DeveloperError("cartesian is required");
    }
    //>>includeEnd('debug');

    const x = cartesian.x;
    const y = cartesian.y;
    const rho = Math.sqrt(x * x + y * y);

    const latitude = CesiumMath.PI_OVER_TWO - rho * this._oneOverDiscRadius;
    const longitude = rho === 0 ? 0 : Math.atan2(x, -y);
    const height = cartesian.z;

    if (!defined(result)) {
      return new Cartographic(longitude, latitude, height);
    }
    result.longitude = longitude;
    result.latitude = latitude;
    result.height = height;
    return result;
  }
}

export default AzimuthalEquidistantProjection;
