import BoundingSphere from "../Core/BoundingSphere.js";
import Cartesian3 from "../Core/Cartesian3.js";
import ComponentDatatype from "../Core/ComponentDatatype.js";
import defined from "../Core/defined.js";
import FlatEarthConstants from "../Core/FlatEarthConstants.js";
import Geometry from "../Core/Geometry.js";
import GeometryAttribute from "../Core/GeometryAttribute.js";
import GeometryAttributes from "../Core/GeometryAttributes.js";
import GeometryInstance from "../Core/GeometryInstance.js";
import IndexDatatype from "../Core/IndexDatatype.js";
import PrimitiveType from "../Core/PrimitiveType.js";
import VertexFormat from "../Core/VertexFormat.js";
import Material from "./Material.js";
import MaterialAppearance from "./MaterialAppearance.js";
import Primitive from "./Primitive.js";

/**
 * Builds a triangle-fan disc geometry centered on the origin in the z=0 plane.
 *
 * @param {number} radius
 * @param {number} segments
 * @param {{x:number,y:number}} textureCenter UV coordinates of the disc center within the texture (0-1).
 * @param {{x:number,y:number}} textureRadius UV radius (per axis) of the disc within the texture (0-1).
 * @returns {Geometry}
 * @private
 */
function createDiscGeometry(radius, segments, textureCenter, textureRadius) {
  const vertexCount = segments + 1; // center + ring
  const positions = new Float64Array(vertexCount * 3);
  const sts = new Float32Array(vertexCount * 2);

  const cu = textureCenter.x;
  const cv = textureCenter.y;
  const ru = textureRadius.x;
  const rv = textureRadius.y;

  positions[0] = 0;
  positions[1] = 0;
  positions[2] = 0;
  sts[0] = cu;
  sts[1] = cv;

  for (let i = 0; i < segments; ++i) {
    const theta = (2.0 * Math.PI * i) / segments;
    const cx = Math.cos(theta);
    const sy = Math.sin(theta);
    const x = radius * cx;
    const y = radius * sy;
    const idx = (i + 1) * 3;
    positions[idx] = x;
    positions[idx + 1] = y;
    positions[idx + 2] = 0;
    sts[(i + 1) * 2] = cu + ru * cx;
    sts[(i + 1) * 2 + 1] = cv - rv * sy;
  }

  // Indices: triangle fan, but expanded to a triangle list so we can use TRIANGLES.
  const indexCount = segments * 3;
  const indices = IndexDatatype.createTypedArray(vertexCount, indexCount);
  for (let i = 0; i < segments; ++i) {
    const next = ((i + 1) % segments) + 1;
    indices[i * 3] = 0;
    indices[i * 3 + 1] = i + 1;
    indices[i * 3 + 2] = next;
  }

  const attributes = new GeometryAttributes();
  attributes.position = new GeometryAttribute({
    componentDatatype: ComponentDatatype.DOUBLE,
    componentsPerAttribute: 3,
    values: positions,
  });
  attributes.st = new GeometryAttribute({
    componentDatatype: ComponentDatatype.FLOAT,
    componentsPerAttribute: 2,
    values: sts,
  });

  return new Geometry({
    attributes,
    indices,
    primitiveType: PrimitiveType.TRIANGLES,
    boundingSphere: new BoundingSphere(new Cartesian3(0, 0, 0), radius),
  });
}

/**
 * Renders Gleason's flat disc as a single textured primitive in the z=0 plane.
 *
 * Designed to be added directly to a Cesium Scene's primitive collection
 * (typically with the standard Globe disabled). Picking against this primitive
 * yields a Cartesian3 in disc-frame coordinates; pair with
 * AzimuthalEquidistantProjection.unproject to recover (latitude, longitude).
 *
 * @example
 * const viewer = new Viewer("container", { globe: false });
 * viewer.scene.primitives.add(new FlatDiscPrimitive({
 *   imageUrl: "/assets/gleason_world_map.png"
 * }));
 *
 * @alias FlatDiscPrimitive
 * @constructor
 *
 * @param {object} [options]
 * @param {string} [options.imageUrl] Texture URL for the disc surface.
 * @param {number} [options.radius] Disc radius in meters; defaults to FlatEarthConstants.ICE_WALL_RADIUS_METERS.
 * @param {number} [options.segments=256] Number of perimeter segments (higher = smoother rim).
 * @param {{x:number,y:number}} [options.textureCenter={x:0.5,y:0.5}] UV coordinate of the disc center inside the texture. Use this when the source image is not a perfect square or the disc is offset.
 * @param {{x:number,y:number}} [options.textureRadius={x:0.5,y:0.5}] UV radius of the disc inside the texture (per axis). Allows rectangular textures.
 * @param {boolean} [options.show=true]
 */
function FlatDiscPrimitive(options) {
  options = options ?? {};
  this._radius = options.radius ?? FlatEarthConstants.ICE_WALL_RADIUS_METERS;
  this._segments = options.segments ?? 256;
  this._imageUrl = options.imageUrl;
  this._textureCenter = options.textureCenter ?? { x: 0.5, y: 0.5 };
  this._textureRadius = options.textureRadius ?? { x: 0.5, y: 0.5 };

  this.show = options.show ?? true;

  const geometry = createDiscGeometry(
    this._radius,
    this._segments,
    this._textureCenter,
    this._textureRadius,
  );
  const instance = new GeometryInstance({ geometry });

  // If no imageUrl is provided, render the disc with a plain off-white color so
  // the user sees something even before they wire up Gleason's map.
  const material = defined(this._imageUrl)
    ? new Material({
        fabric: {
          type: "Image",
          uniforms: { image: this._imageUrl },
        },
      })
    : Material.fromType(Material.ColorType, {
        color: { red: 0.94, green: 0.91, blue: 0.84, alpha: 1.0 },
      });

  this._primitive = new Primitive({
    geometryInstances: instance,
    appearance: new MaterialAppearance({
      material,
      flat: true,
      translucent: false,
      closed: false,
      materialSupport: MaterialAppearance.MaterialSupport.TEXTURED,
      vertexFormat: VertexFormat.POSITION_AND_ST,
    }),
    asynchronous: false,
  });
}

Object.defineProperties(FlatDiscPrimitive.prototype, {
  /**
   * Disc radius (meters).
   * @memberof FlatDiscPrimitive.prototype
   * @type {number}
   * @readonly
   */
  radius: {
    get() {
      return this._radius;
    },
  },
});

/**
 * Lifecycle hook called by Cesium each frame.
 * @param {object} frameState
 */
FlatDiscPrimitive.prototype.update = function (frameState) {
  if (!this.show) {
    return;
  }
  this._primitive.update(frameState);
};

/**
 * Returns true if this primitive has been destroyed.
 * @returns {boolean}
 */
FlatDiscPrimitive.prototype.isDestroyed = function () {
  return false;
};

/**
 * Releases GPU resources.
 */
FlatDiscPrimitive.prototype.destroy = function () {
  this._primitive = this._primitive && this._primitive.destroy();
};

export default FlatDiscPrimitive;
