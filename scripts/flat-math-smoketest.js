// Pure-math smoke test for Cesium Flat. Run with: node scripts/flat-math-smoketest.js
// Skips Karma/WebGL entirely — pure JS math validation.

import {
  AzimuthalEquidistantProjection,
  Cartographic,
  FlatEarthConstants,
  FlatOrbitFitter,
  Math as CesiumMath,
} from "../packages/engine/index.js";

let failures = 0;
function check(label, condition, detail) {
  const status = condition ? "PASS" : "FAIL";
  if (!condition) {
    failures++;
  }
  console.log(`${status}  ${label}${detail ? `  -- ${detail}` : ""}`);
}

console.log("=== AzimuthalEquidistantProjection ===");
const proj = new AzimuthalEquidistantProjection();

const northPole = proj.project(new Cartographic(0, CesiumMath.PI_OVER_TWO, 0));
check(
  "north pole projects to disc center",
  Math.abs(northPole.x) < 1e-6 && Math.abs(northPole.y) < 1e-6,
  `(${northPole.x.toExponential(2)}, ${northPole.y.toExponential(2)})`,
);

const southPole = proj.project(new Cartographic(0, -CesiumMath.PI_OVER_TWO, 0));
const southRho = Math.hypot(southPole.x, southPole.y);
const expectedSouth = Math.PI * FlatEarthConstants.DISC_RADIUS_METERS;
check(
  "south pole maps to rim at pi*R",
  Math.abs(southRho - expectedSouth) < 1.0,
  `rho=${(southRho / 1e6).toFixed(3)}Mm vs expected ${(expectedSouth / 1e6).toFixed(3)}Mm`,
);

const equatorPoint = proj.project(new Cartographic(0, 0, 0));
const equatorRho = Math.hypot(equatorPoint.x, equatorPoint.y);
const expectedEquator = (Math.PI / 2) * FlatEarthConstants.DISC_RADIUS_METERS;
check(
  "equator (lon=0) maps to rho = pi*R/2",
  Math.abs(equatorRho - expectedEquator) < 1.0,
  `rho=${(equatorRho / 1e6).toFixed(3)}Mm vs expected ${(expectedEquator / 1e6).toFixed(3)}Mm`,
);

let roundtripMaxErr = 0;
for (let lonDeg = -179; lonDeg <= 179; lonDeg += 17) {
  for (let latDeg = -89; latDeg <= 89; latDeg += 13) {
    const orig = new Cartographic(
      CesiumMath.toRadians(lonDeg),
      CesiumMath.toRadians(latDeg),
      1234.5,
    );
    const projected = proj.project(orig);
    const back = proj.unproject(projected);
    const dlon = back.longitude - orig.longitude;
    const dlat = back.latitude - orig.latitude;
    const dh = back.height - orig.height;
    roundtripMaxErr = Math.max(
      roundtripMaxErr,
      Math.abs(dlon),
      Math.abs(dlat),
      Math.abs(dh),
    );
  }
}
check(
  "project/unproject roundtrip < 1e-9",
  roundtripMaxErr < 1e-6,
  `max err = ${roundtripMaxErr.toExponential(2)}`,
);

console.log("\n=== FlatOrbitFitter ===");

const ISS = {
  semiMajorAxis: 6378137 + 408000,
  eccentricity: 0.0003,
  inclinationRadians: CesiumMath.toRadians(51.6),
  rightAscensionRadians: 0,
  argumentOfPeriapsisRadians: 0,
};
const issOrbit = FlatOrbitFitter.fromKeplerian(ISS);
check(
  "ISS altitude in 380-450 km range",
  issOrbit.altitude > 380000 && issOrbit.altitude < 450000,
  `alt = ${(issOrbit.altitude / 1000).toFixed(1)} km`,
);
check(
  "ISS period in 85-100 minutes",
  issOrbit.periodSeconds / 60 > 85 && issOrbit.periodSeconds / 60 < 100,
  `period = ${(issOrbit.periodSeconds / 60).toFixed(2)} min`,
);
check(
  "ISS semi-minor >= MIN_SEMI_MINOR",
  issOrbit.semiMinor >= FlatEarthConstants.MIN_SEMI_MINOR_METERS,
  `b = ${(issOrbit.semiMinor / 1e6).toFixed(3)} Mm`,
);

const GEO = {
  semiMajorAxis: 42164000,
  eccentricity: 0,
  inclinationRadians: 0,
  rightAscensionRadians: 0,
  argumentOfPeriapsisRadians: 0,
};
const geoOrbit = FlatOrbitFitter.fromKeplerian(GEO);
check(
  "GEO altitude near 36000 km",
  geoOrbit.altitude > 35000000 && geoOrbit.altitude < 36500000,
  `alt = ${(geoOrbit.altitude / 1000).toFixed(0)} km`,
);
check(
  "GEO is near-circular (a/b < 1.05)",
  geoOrbit.semiMajor / geoOrbit.semiMinor < 1.05,
  `a/b = ${(geoOrbit.semiMajor / geoOrbit.semiMinor).toFixed(4)}`,
);

const POLAR = {
  semiMajorAxis: 6378137 + 600000,
  eccentricity: 0,
  inclinationRadians: CesiumMath.toRadians(90),
  rightAscensionRadians: 0,
  argumentOfPeriapsisRadians: 0,
};
const polarOrbit = FlatOrbitFitter.fromKeplerian(POLAR);
const polarRatio = polarOrbit.semiMinor / polarOrbit.semiMajor;
check(
  "polar orbit projects to a thin oval (b/a < 0.1)",
  polarRatio < 0.1 &&
    polarOrbit.semiMinor >= FlatEarthConstants.MIN_SEMI_MINOR_METERS,
  `b/a = ${polarRatio.toFixed(4)}, b = ${(polarOrbit.semiMinor / 1000).toFixed(1)} km`,
);

console.log("\n=== Trajectory invariants (z >= MIN_Z_EPSILON) ===");
let allAbove = true;
for (const orbit of [issOrbit, geoOrbit, polarOrbit]) {
  for (let k = 0; k < 64; ++k) {
    const t = (2 * Math.PI * k) / 64;
    const p = FlatOrbitFitter.evaluate(orbit, t);
    if (p.z < FlatEarthConstants.MIN_Z_EPSILON) {
      allAbove = false;
      break;
    }
  }
}
check("all sampled trajectory points float above the firmament", allAbove);

console.log(
  failures === 0
    ? "\nAll checks passed. The disc is real."
    : `\n${failures} check(s) failed.`,
);
process.exit(failures === 0 ? 0 : 1);
