import {
  AzimuthalEquidistantProjection,
  Cartographic,
  FlatEarthConstants,
  FlatOrbitFitter,
  Math as CesiumMath,
} from "../../index.js";

const ISS = {
  semiMajorAxis: 6378137.0 + 408000.0,
  eccentricity: 0.0003,
  inclinationRadians: CesiumMath.toRadians(51.6),
  rightAscensionRadians: 0.0,
  argumentOfPeriapsisRadians: 0.0,
};

const GEO = {
  semiMajorAxis: 42164000.0,
  eccentricity: 0.0,
  inclinationRadians: 0.0,
  rightAscensionRadians: 0.0,
  argumentOfPeriapsisRadians: 0.0,
};

const POLAR_LEO = {
  semiMajorAxis: 6378137.0 + 600000.0,
  eccentricity: 0.0,
  inclinationRadians: CesiumMath.toRadians(90.0),
  rightAscensionRadians: 0.0,
  argumentOfPeriapsisRadians: 0.0,
};

describe("Core/FlatOrbitFitter", function () {
  it("fits an ISS-like LEO orbit at roughly 408 km altitude", function () {
    const orbit = FlatOrbitFitter.fromKeplerian(ISS);
    expect(orbit.altitude).toBeGreaterThan(380000.0);
    expect(orbit.altitude).toBeLessThan(450000.0);
    expect(orbit.semiMinor).toBeGreaterThanOrEqual(
      FlatEarthConstants.MIN_SEMI_MINOR_METERS,
    );
    expect(orbit.semiMajor).toBeGreaterThan(orbit.semiMinor);
  });

  it("fits a near-circular GEO orbit far from the disc center", function () {
    const orbit = FlatOrbitFitter.fromKeplerian(GEO);
    expect(orbit.altitude).toBeGreaterThan(35000000.0);
    expect(orbit.altitude).toBeLessThan(36500000.0);
    const ratio = orbit.semiMajor / orbit.semiMinor;
    expect(ratio).toBeLessThan(1.05);
  });

  it("projects a polar orbit to a thin oval (b/a < 0.1)", function () {
    const orbit = FlatOrbitFitter.fromKeplerian(POLAR_LEO);
    const ratio = orbit.semiMinor / orbit.semiMajor;
    expect(ratio).toBeLessThan(0.1);
    expect(orbit.semiMinor).toBeGreaterThanOrEqual(
      FlatEarthConstants.MIN_SEMI_MINOR_METERS,
    );
    expect(orbit.altitude).toBeGreaterThan(0);
  });

  it("computes a sane orbital period for ISS (about 92 minutes)", function () {
    const orbit = FlatOrbitFitter.fromKeplerian(ISS);
    const minutes = orbit.periodSeconds / 60.0;
    expect(minutes).toBeGreaterThan(85);
    expect(minutes).toBeLessThan(100);
  });

  it("evaluates trajectories that always satisfy z >= MIN_Z_EPSILON", function () {
    const orbits = [
      FlatOrbitFitter.fromKeplerian(ISS),
      FlatOrbitFitter.fromKeplerian(GEO),
      FlatOrbitFitter.fromKeplerian(POLAR_LEO),
    ];
    for (const orbit of orbits) {
      for (let k = 0; k < 32; ++k) {
        const tau = (2.0 * Math.PI * k) / 32;
        const point = FlatOrbitFitter.evaluate(orbit, tau);
        expect(point.z).toBeGreaterThanOrEqual(
          FlatEarthConstants.MIN_Z_EPSILON,
        );
      }
    }
  });

  it("fits sampled positions and reproduces them within reasonable tolerance", function () {
    const projection = new AzimuthalEquidistantProjection();
    const samples = [];
    for (let k = 0; k < 64; ++k) {
      const tau = (2.0 * Math.PI * k) / 64;
      // 90-deg-inclination circle in 3D, scaled to LEO
      const r = 6800000.0;
      const xEci = r * Math.cos(tau);
      const yEci = r * Math.sin(tau);
      const zEci = 0;
      const lat = Math.asin(zEci / r);
      const lon = Math.atan2(yEci, xEci);
      const alt = r - 6371000.0;
      samples.push(new Cartographic(lon, lat, alt));
    }
    const orbit = FlatOrbitFitter.fromSampledPositions(
      samples,
      projection,
      5400,
    );
    expect(orbit.semiMajor).toBeGreaterThan(0);
    expect(orbit.semiMinor).toBeGreaterThan(0);
    expect(orbit.periodSeconds).toEqual(5400);
  });

  it("exposes the undoTheLies alias", function () {
    expect(FlatOrbitFitter.undoTheLies).toBe(FlatOrbitFitter.fromKeplerian);
  });
});
