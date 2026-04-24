import AzimuthalEquidistantProjection from "../Core/AzimuthalEquidistantProjection.js";
import Cartesian3 from "../Core/Cartesian3.js";
import defined from "../Core/defined.js";
import FlatDiscPrimitive from "./FlatDiscPrimitive.js";

/**
 * Stand-in for Cesium's Globe when running the parody flat-earth pipeline.
 *
 * FlatGlobe owns a single FlatDiscPrimitive and provides ray-plane picking
 * against the z=0 plane. It is meant to be added to a Scene's primitive
 * collection in lieu of the standard `Globe`. The standard Globe should be
 * disabled by passing `{ globe: false }` to the Viewer.
 *
 * @example
 * const viewer = new Viewer("container", { globe: false });
 * viewer.scene.primitives.add(new FlatGlobe({
 *   imageUrl: "/assets/gleason_world_map.png"
 * }));
 *
 * @alias FlatGlobe
 * @constructor
 * @param {object} [options] Forwarded to FlatDiscPrimitive.
 */
function FlatGlobe(options) {
  this._disc = new FlatDiscPrimitive(options);
  this._projection = new AzimuthalEquidistantProjection();
  this.show = true;
}

Object.defineProperties(FlatGlobe.prototype, {
  /**
   * The underlying disc primitive.
   * @memberof FlatGlobe.prototype
   * @type {FlatDiscPrimitive}
   * @readonly
   */
  disc: {
    get() {
      return this._disc;
    },
  },
  /**
   * The azimuthal-equidistant projection used to convert disc coordinates
   * back to (longitude, latitude) for picking.
   * @memberof FlatGlobe.prototype
   * @type {AzimuthalEquidistantProjection}
   * @readonly
   */
  projection: {
    get() {
      return this._projection;
    },
  },
});

/**
 * Intersects a ray with the firmament (z=0 plane) and returns the disc-frame
 * intersection point, or undefined if the ray is parallel to the disc or the
 * intersection lies outside the disc rim.
 *
 * @param {{origin:Cartesian3, direction:Cartesian3}} ray
 * @param {Cartesian3} [result]
 * @returns {Cartesian3|undefined}
 */
FlatGlobe.prototype.pick = function (ray, result) {
  if (!defined(ray) || !defined(ray.direction)) {
    return undefined;
  }
  const dz = ray.direction.z;
  if (Math.abs(dz) < 1e-12) {
    return undefined;
  }
  const t = -ray.origin.z / dz;
  if (t < 0) {
    return undefined;
  }
  const x = ray.origin.x + t * ray.direction.x;
  const y = ray.origin.y + t * ray.direction.y;
  if (x * x + y * y > this._disc.radius * this._disc.radius) {
    return undefined;
  }
  if (defined(result)) {
    result.x = x;
    result.y = y;
    result.z = 0;
    return result;
  }
  return new Cartesian3(x, y, 0);
};

/**
 * Lifecycle hook called by Cesium each frame.
 * @param {object} frameState
 */
FlatGlobe.prototype.update = function (frameState) {
  if (!this.show) {
    return;
  }
  this._disc.update(frameState);
};

FlatGlobe.prototype.isDestroyed = function () {
  return false;
};

FlatGlobe.prototype.destroy = function () {
  this._disc = this._disc && this._disc.destroy();
};

export default FlatGlobe;
