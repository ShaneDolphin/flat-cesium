import Cartographic from "./Cartographic.js";
import defined from "./defined.js";
import DeveloperError from "./DeveloperError.js";

/**
 * Adapter around the optional `satellite.js` peer dependency. Propagates a
 * Two-Line Element set across a time window and returns a sequence of
 * Cartographic samples suitable for FlatOrbitFitter.fromSampledPositions.
 *
 * The adapter is loaded lazily so that consumers who do not use TLE data
 * never need to install satellite.js.
 *
 * @namespace TLEPropagator
 */
const TLEPropagator = {
  /**
   * Propagates a TLE and returns Cartographic samples.
   *
   * @param {object} options
   * @param {string} options.line1 First line of the TLE.
   * @param {string} options.line2 Second line of the TLE.
   * @param {Date} options.startTime Window start (UTC).
   * @param {Date} options.endTime Window end (UTC).
   * @param {number} [options.nSamples=128]
   * @returns {Promise<Cartographic[]>}
   */
  async propagate(options) {
    //>>includeStart('debug', pragmas.debug);
    if (
      !defined(options) ||
      !defined(options.line1) ||
      !defined(options.line2)
    ) {
      throw new DeveloperError(
        "TLEPropagator.propagate requires line1 and line2",
      );
    }
    if (!defined(options.startTime) || !defined(options.endTime)) {
      throw new DeveloperError(
        "TLEPropagator.propagate requires startTime and endTime",
      );
    }
    //>>includeEnd('debug');

    let satellite;
    try {
      satellite = await import("satellite.js");
    } catch (err) {
      throw new DeveloperError(
        "satellite.js is not installed. Add it as a dependency to use TLEPropagator: npm install satellite.js",
      );
    }

    const satrec = satellite.twoline2satrec(options.line1, options.line2);
    const startMs = options.startTime.getTime();
    const endMs = options.endTime.getTime();
    const n = options.nSamples ?? 128;
    const dt = (endMs - startMs) / Math.max(n - 1, 1);

    const samples = new Array(n);
    for (let i = 0; i < n; ++i) {
      const t = new Date(startMs + i * dt);
      const positionAndVelocity = satellite.propagate(satrec, t);
      const positionEci = positionAndVelocity.position;
      if (!positionEci || typeof positionEci === "boolean") {
        // Propagation failed for this sample; clamp to a safe value.
        samples[i] = new Cartographic(0, 0, 1);
        continue;
      }
      const gmst = satellite.gstime(t);
      const positionGd = satellite.eciToGeodetic(positionEci, gmst);
      // satellite.js returns longitude/latitude in radians and height in km.
      samples[i] = new Cartographic(
        positionGd.longitude,
        positionGd.latitude,
        positionGd.height * 1000.0,
      );
    }
    return samples;
  },
};

export default TLEPropagator;
