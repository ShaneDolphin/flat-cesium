import AzimuthalEquidistantProjection from "../Core/AzimuthalEquidistantProjection.js";
import defined from "../Core/defined.js";
import CzmlDataSource from "./CzmlDataSource.js";
import FlatSampledPositionProperty from "./FlatSampledPositionProperty.js";

/**
 * A CzmlDataSource that automatically wraps each entity's position property
 * with a FlatSampledPositionProperty after loading. The result: any standard
 * CZML satellite ephemeris is rendered above Gleason's flat disc, with
 * trajectories projected through the azimuthal-equidistant map.
 *
 * @example
 * const ds = new FlatCzmlDataSource("My Satellites");
 * ds.load("/path/to/orbits.czml").then(() => viewer.dataSources.add(ds));
 *
 * @alias FlatCzmlDataSource
 * @constructor
 * @param {string} [name] Optional name for the data source.
 * @param {AzimuthalEquidistantProjection} [projection]
 */
function FlatCzmlDataSource(name, projection) {
  CzmlDataSource.call(this, name);
  this._flatProjection = projection ?? new AzimuthalEquidistantProjection();
}

FlatCzmlDataSource.prototype = Object.create(CzmlDataSource.prototype);
FlatCzmlDataSource.prototype.constructor = FlatCzmlDataSource;

const originalLoad = CzmlDataSource.prototype.load;
const originalProcess = CzmlDataSource.prototype.process;

function wrapEntities(dataSource) {
  const entities = dataSource.entities.values;
  const projection = dataSource._flatProjection;
  for (let i = 0; i < entities.length; ++i) {
    const entity = entities[i];
    if (
      defined(entity.position) &&
      !(entity.position instanceof FlatSampledPositionProperty)
    ) {
      entity.position = new FlatSampledPositionProperty({
        parent: entity.position,
        projection,
      });
    }
  }
}

FlatCzmlDataSource.prototype.load = function (czml, options) {
  return originalLoad.call(this, czml, options).then((ds) => {
    wrapEntities(ds);
    return ds;
  });
};

FlatCzmlDataSource.prototype.process = function (czml, options) {
  return originalProcess.call(this, czml, options).then((ds) => {
    wrapEntities(ds);
    return ds;
  });
};

export default FlatCzmlDataSource;
