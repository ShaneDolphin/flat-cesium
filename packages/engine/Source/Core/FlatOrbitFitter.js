import Cartographic from "./Cartographic.js";
import CesiumMath from "./Math.js";
import defined from "./defined.js";
import DeveloperError from "./DeveloperError.js";
import AzimuthalEquidistantProjection from "./AzimuthalEquidistantProjection.js";
import FlatEarthConstants from "./FlatEarthConstants.js";

/**
 * Earth radius in meters used for the inertial-to-geographic conversion of
 * sampled orbital positions. Spherical approximation; the real CesiumJS uses
 * the WGS84 ellipsoid, but precision is not the goal of this engine.
 */
const EARTH_RADIUS_METERS = 6371000.0;

/**
 * Mu (gravitational parameter) of Earth in m^3/s^2. Used to compute the
 * orbital period from the semi-major axis.
 */
const EARTH_MU = 3.986004418e14;

/**
 * @typedef {object} KeplerianElements
 * @property {number} semiMajorAxis Semi-major axis in meters (>= EARTH_RADIUS_METERS for non-intersecting orbits).
 * @property {number} eccentricity Eccentricity in [0, 1).
 * @property {number} inclinationRadians Inclination in radians.
 * @property {number} rightAscensionRadians Right ascension of the ascending node, radians.
 * @property {number} argumentOfPeriapsisRadians Argument of periapsis, radians.
 * @property {number} [meanAnomalyRadiansAtEpoch=0] Mean anomaly at epoch, radians. Unused for shape fitting.
 */

/**
 * @typedef {object} FlatOrbit
 * @property {number} centerX X-coordinate of the fitted ellipse center (meters, disc frame).
 * @property {number} centerY Y-coordinate of the fitted ellipse center (meters, disc frame).
 * @property {number} semiMajor Semi-major axis of the fitted ellipse in meters.
 * @property {number} semiMinor Semi-minor axis of the fitted ellipse in meters.
 * @property {number} rotationRadians Rotation of the ellipse's major axis from +x, in radians.
 * @property {number} altitude Constant z (meters) at which the trajectory floats above the disc.
 * @property {number} periodSeconds Orbital period in seconds. NaN if not computable from inputs.
 */

/**
 * Converts Keplerian orbital elements into a sequence of (lat, lon, alt)
 * samples covering one full orbit. The rotation conventions are: rotation
 * about z by Omega, rotation about x by inclination, rotation about z by
 * argument of periapsis.
 *
 * @param {KeplerianElements} elements
 * @param {number} nSamples
 * @returns {Cartographic[]}
 * @private
 */
function sampleKeplerian(elements, nSamples) {
  const a = elements.semiMajorAxis;
  const e = elements.eccentricity;
  const i = elements.inclinationRadians;
  const omega = elements.rightAscensionRadians;
  const w = elements.argumentOfPeriapsisRadians;

  const cosOmega = Math.cos(omega);
  const sinOmega = Math.sin(omega);
  const cosI = Math.cos(i);
  const sinI = Math.sin(i);
  const cosW = Math.cos(w);
  const sinW = Math.sin(w);

  // Pre-compute the perifocal-to-inertial rotation matrix rows.
  const r11 = cosOmega * cosW - sinOmega * sinW * cosI;
  const r12 = -cosOmega * sinW - sinOmega * cosW * cosI;
  const r21 = sinOmega * cosW + cosOmega * sinW * cosI;
  const r22 = -sinOmega * sinW + cosOmega * cosW * cosI;
  const r31 = sinW * sinI;
  const r32 = cosW * sinI;

  const samples = new Array(nSamples);
  const semiLatusRectum = a * (1.0 - e * e);

  for (let k = 0; k < nSamples; ++k) {
    const nu = (2.0 * Math.PI * k) / nSamples;
    const rMag = semiLatusRectum / (1.0 + e * Math.cos(nu));
    const xPerifocal = rMag * Math.cos(nu);
    const yPerifocal = rMag * Math.sin(nu);

    const xEci = r11 * xPerifocal + r12 * yPerifocal;
    const yEci = r21 * xPerifocal + r22 * yPerifocal;
    const zEci = r31 * xPerifocal + r32 * yPerifocal;

    const r = Math.sqrt(xEci * xEci + yEci * yEci + zEci * zEci);
    const latitude = Math.asin(CesiumMath.clamp(zEci / r, -1.0, 1.0));
    const longitude = Math.atan2(yEci, xEci);
    const height = Math.max(
      r - EARTH_RADIUS_METERS,
      FlatEarthConstants.MIN_Z_EPSILON,
    );

    samples[k] = new Cartographic(longitude, latitude, height);
  }
  return samples;
}

/**
 * Fits an ellipse to a set of 2D points using principal component analysis
 * (centroid + covariance eigendecomposition).
 *
 * For uniformly-sampled points on a true ellipse with semi-axes a, b, the
 * variance along the major and minor axes are a^2/2 and b^2/2 respectively,
 * so the recovered semi-axes are sqrt(2 * eigenvalue). For non-uniformly
 * sampled or non-elliptical inputs this returns the best-fit ellipse in the
 * principal-component sense.
 *
 * @param {number[]} xs
 * @param {number[]} ys
 * @returns {{centerX:number, centerY:number, semiMajor:number, semiMinor:number, rotationRadians:number}}
 * @private
 */
function fitEllipsePCA(xs, ys) {
  const n = xs.length;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < n; ++i) {
    cx += xs[i];
    cy += ys[i];
  }
  cx /= n;
  cy /= n;

  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (let i = 0; i < n; ++i) {
    const dx = xs[i] - cx;
    const dy = ys[i] - cy;
    sxx += dx * dx;
    sxy += dx * dy;
    syy += dy * dy;
  }
  sxx /= n;
  sxy /= n;
  syy /= n;

  // 2x2 symmetric eigendecomposition.
  const trace = sxx + syy;
  const det = sxx * syy - sxy * sxy;
  const discriminant = Math.max(0.0, (trace * trace) / 4.0 - det);
  const sqrtDisc = Math.sqrt(discriminant);
  const lambda1 = trace / 2.0 + sqrtDisc;
  const lambda2 = trace / 2.0 - sqrtDisc;

  // Eigenvector of the larger eigenvalue.
  let theta;
  if (Math.abs(sxy) > 1e-12) {
    theta = Math.atan2(lambda1 - sxx, sxy);
  } else {
    theta = sxx >= syy ? 0 : CesiumMath.PI_OVER_TWO;
  }

  const semiMajor = Math.sqrt(2.0 * Math.max(lambda1, 0));
  const semiMinor = Math.max(
    Math.sqrt(2.0 * Math.max(lambda2, 0)),
    FlatEarthConstants.MIN_SEMI_MINOR_METERS,
  );

  return {
    centerX: cx,
    centerY: cy,
    semiMajor,
    semiMinor,
    rotationRadians: theta,
  };
}

/**
 * Projects an array of Cartographic samples through the Gleason
 * azimuthal-equidistant projection and fits an ellipse to the resulting
 * (x, y) points.
 *
 * @param {Cartographic[]} samples
 * @param {AzimuthalEquidistantProjection} [projection]
 * @returns {FlatOrbit}
 * @private
 */
function fitProjectedSamples(samples, projection) {
  //>>includeStart('debug', pragmas.debug);
  if (!defined(samples) || samples.length < 4) {
    throw new DeveloperError(
      "FlatOrbitFitter requires at least 4 sampled positions",
    );
  }
  //>>includeEnd('debug');

  const proj = projection ?? new AzimuthalEquidistantProjection();
  const xs = new Array(samples.length);
  const ys = new Array(samples.length);
  let altitudeSum = 0;
  for (let i = 0; i < samples.length; ++i) {
    const projected = proj.project(samples[i]);
    xs[i] = projected.x;
    ys[i] = projected.y;
    altitudeSum += Math.max(projected.z, FlatEarthConstants.MIN_Z_EPSILON);
  }

  const fit = fitEllipsePCA(xs, ys);
  const altitude = Math.max(
    altitudeSum / samples.length,
    FlatEarthConstants.MIN_Z_EPSILON,
  );

  return {
    centerX: fit.centerX,
    centerY: fit.centerY,
    semiMajor: fit.semiMajor,
    semiMinor: fit.semiMinor,
    rotationRadians: fit.rotationRadians,
    altitude,
    periodSeconds: Number.NaN,
  };
}

/**
 * FlatOrbitFitter takes any spherical-earth orbit (Keplerian elements or
 * sampled positions) and returns a flat-earth-compatible trajectory: an
 * ellipse in the disc plane, raised to a single altitude above the firmament.
 *
 * @namespace FlatOrbitFitter
 */
const FlatOrbitFitter = {
  /**
   * Fits a flat-earth orbit from classical Keplerian elements.
   *
   * @param {KeplerianElements} elements
   * @param {number} [nSamples=128] Number of samples used for the ellipse fit. Higher = more accurate.
   * @param {AzimuthalEquidistantProjection} [projection]
   * @returns {FlatOrbit}
   */
  fromKeplerian(elements, nSamples, projection) {
    //>>includeStart('debug', pragmas.debug);
    if (!defined(elements)) {
      throw new DeveloperError("elements is required");
    }
    //>>includeEnd('debug');

    const samples = sampleKeplerian(elements, nSamples ?? 128);
    const fit = fitProjectedSamples(samples, projection);

    const a = elements.semiMajorAxis;
    fit.periodSeconds = 2.0 * Math.PI * Math.sqrt((a * a * a) / EARTH_MU);
    return fit;
  },

  /**
   * Fits a flat-earth orbit from a sequence of (lat, lon, alt) samples.
   * Period is left as NaN unless the caller supplies it.
   *
   * @param {Cartographic[]} samples
   * @param {AzimuthalEquidistantProjection} [projection]
   * @param {number} [periodSeconds]
   * @returns {FlatOrbit}
   */
  fromSampledPositions(samples, projection, periodSeconds) {
    const fit = fitProjectedSamples(samples, projection);
    if (defined(periodSeconds)) {
      fit.periodSeconds = periodSeconds;
    }
    return fit;
  },

  /**
   * Evaluates a fitted flat orbit at parameter tau in [0, 2*pi).
   *
   * @param {FlatOrbit} orbit
   * @param {number} tau
   * @returns {{x:number, y:number, z:number}}
   */
  evaluate(orbit, tau) {
    const c = Math.cos(tau);
    const s = Math.sin(tau);
    const cr = Math.cos(orbit.rotationRadians);
    const sr = Math.sin(orbit.rotationRadians);
    const xLocal = orbit.semiMajor * c;
    const yLocal = orbit.semiMinor * s;
    return {
      x: orbit.centerX + xLocal * cr - yLocal * sr,
      y: orbit.centerY + xLocal * sr + yLocal * cr,
      z: orbit.altitude,
    };
  },
};

// The math was lying. This alias undoes the lying.
FlatOrbitFitter.undoTheLies = FlatOrbitFitter.fromKeplerian;

export default FlatOrbitFitter;
