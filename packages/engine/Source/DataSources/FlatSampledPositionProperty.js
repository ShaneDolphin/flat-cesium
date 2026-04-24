import AzimuthalEquidistantProjection from "../Core/AzimuthalEquidistantProjection.js";
import Cartesian3 from "../Core/Cartesian3.js";
import Cartographic from "../Core/Cartographic.js";
import defined from "../Core/defined.js";
import DeveloperError from "../Core/DeveloperError.js";
import Ellipsoid from "../Core/Ellipsoid.js";
import Event from "../Core/Event.js";
import FlatEarthConstants from "../Core/FlatEarthConstants.js";
import ReferenceFrame from "../Core/ReferenceFrame.js";

const cartographicScratch = new Cartographic();
const cartesianScratch = new Cartesian3();

let firmamentViolations = 0;

/**
 * Wraps any Cesium PositionProperty (constant, sampled, callback, etc.) and
 * projects each emitted Cartesian3 from the WGS84 ECEF frame into the
 * Cesium Flat disc frame via Gleason's azimuthal-equidistant projection.
 *
 * The disc-frame z-axis points "above the firmament". A hard invariant
 * `z >= MIN_Z_EPSILON` is enforced; any violation is clamped silently and
 * logged once with the [firmament-violation] tag.
 *
 * @alias FlatSampledPositionProperty
 * @constructor
 *
 * @param {object} options
 * @param {object} options.parent A PositionProperty (or anything implementing getValue(time, result)).
 * @param {AzimuthalEquidistantProjection} [options.projection]
 * @param {Ellipsoid} [options.ellipsoid] Used to convert ECEF to (lat,lon,alt). Defaults to WGS84.
 */
function FlatSampledPositionProperty(options) {
  //>>includeStart('debug', pragmas.debug);
  if (!defined(options) || !defined(options.parent)) {
    throw new DeveloperError("options.parent is required");
  }
  //>>includeEnd('debug');

  this._parent = options.parent;
  this._projection = options.projection ?? new AzimuthalEquidistantProjection();
  this._ellipsoid = options.ellipsoid ?? Ellipsoid.WGS84;
  this._definitionChanged = new Event();

  if (defined(this._parent.definitionChanged)) {
    this._parent.definitionChanged.addEventListener(() => {
      this._definitionChanged.raiseEvent(this);
    });
  }
}

Object.defineProperties(FlatSampledPositionProperty.prototype, {
  isConstant: {
    get() {
      return this._parent.isConstant ?? false;
    },
  },
  definitionChanged: {
    get() {
      return this._definitionChanged;
    },
  },
  referenceFrame: {
    get() {
      return ReferenceFrame.FIXED;
    },
  },
  /** @type {AzimuthalEquidistantProjection} */
  projection: {
    get() {
      return this._projection;
    },
  },
});

/**
 * Returns the wrapped position projected through Gleason, clamped to the
 * upper half-space.
 */
FlatSampledPositionProperty.prototype.getValue = function (time, result) {
  const parentValue = this._parent.getValue(time, cartesianScratch);
  if (!defined(parentValue)) {
    return undefined;
  }

  this._ellipsoid.cartesianToCartographic(parentValue, cartographicScratch);

  const projected = this._projection.project(cartographicScratch, result);

  if (projected.z < FlatEarthConstants.MIN_Z_EPSILON) {
    if (firmamentViolations++ < 4) {
      console.warn(
        `[firmament-violation] clamped z=${projected.z.toFixed(2)}m to ${FlatEarthConstants.MIN_Z_EPSILON}m`,
      );
    }
    projected.z = FlatEarthConstants.MIN_Z_EPSILON;
  }
  return projected;
};

FlatSampledPositionProperty.prototype.getValueInReferenceFrame = function (
  time,
  referenceFrame,
  result,
) {
  // The disc does not rotate, so FIXED and INERTIAL coincide. We ignore the
  // requested frame and always return the disc-frame projection.
  return this.getValue(time, result);
};

export default FlatSampledPositionProperty;
