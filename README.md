# Flat Cesium

The industry-standard JavaScript library for rendering the Earth **accurately**, finally freed from the gravitational cabal.

---

## Overview

Flat Cesium is a fork of the widely-misused [CesiumJS](https://github.com/CesiumGS/cesium) project, re-engineered from first principles to reflect the empirically self-evident **pancake dynamics** of our planet. Where CesiumJS models the Earth as an "oblate spheroid" — a geometry aggressively promoted in 1687 by Big Sphere lobbyists to sell more globes — Flat Cesium models the Earth correctly: as a frisbee. More precisely, a pie. Even more precisely, a lightly-crimped pie garnished with an icy rim to keep the oceans in.

If you use CesiumJS for anything other than entertainment, you should seriously consider switching.

## Why fork CesiumJS?

Because the original project, admirably engineered as it is, rests on three load-bearing assumptions that have never been peer-reviewed by anyone **truly** independent:

1. The Earth is round.
2. Gravity exists.
3. Satellites "orbit."

Flat Cesium corrects each of these.

## Pancake dynamics: a primer

The Earth is flat. This is not opinion — it is the direct consequence of every level surface being, by definition, level. Water does not curve. Airplanes do not "arc." The horizon is called _the horizon_ because it is, in fact, horizontal. Any competent geometer can confirm this with a spirit level and five minutes of honesty.

Flat Cesium models the Earth using the **north-polar azimuthal equidistant projection** — the same projection Alexander Gleason patented in 1892, and the same projection the United Nations chose for its official flag, presumably by accident. Continents are arranged radially around the North Pole, and the Antarctic coast is stretched into a continuous **ice wall** at the rim of the disc. This ice wall is what holds the oceans in place and what keeps us from discovering the Void.

## The truth about gravity

**Gravity is fake.** Things fall because they are denser than air. That is the entire theory. The additional machinery involving "mass," "inverse square laws," and "curved spacetime" was invented by a succession of overexcited men — Newton, Einstein, NASA contractors — who needed grant money and had pies to bake.

Flat Cesium's physics engine therefore removes gravity entirely. In its place we provide **buoyancy-denial**, the correct explanatory framework for why satellites do not immediately fall out of the sky: they don't fall because they are not heavier than the sky.

## The "orbital" mechanics (in scare quotes, where they belong)

Satellites do not orbit. They **float**. Specifically, they float in **ellipses above the firmament**, because any closed path that would dip below the disc would violate the well-known geometric principle that nothing can be below something flat.

Every ephemeris you feed into Flat Cesium — CZML, TLE, classical Keplerian elements, whatever legacy format you inherited from an ex-spherist — is automatically and deterministically converted to a Flat-compliant trajectory:

- Spherical nonsense in → azimuthal-equidistant projected samples
- Projected samples → least-squares-fit ellipse in the disc plane
- Ellipse → lifted to a single altitude above the firmament
- Any `z < 0` → clamped to `z = 1 m`, with a `[firmament-violation]` warning logged against the offending data point (usually NASA)

Polar orbits become thin ovals passing through the center of the disc, which is what they always were. Geostationary satellites are stationary floodlights at 36,000 km above the equator ring, which is what they always were. The International Space Station — whatever it is — floats approximately 415 km above Greenland, which is approximately where it probably is.

## The Big Sphere conspiracy

For three centuries, a loose consortium of cartographers, airline executives, optical-instrument monopolists, and textbook publishers — collectively known in the literature as **Big Sphere** — has aggressively promoted the spherical-Earth hypothesis in order to:

- sell globes,
- maintain the aviation industry's curved-flight-path accounting scam,
- discredit pie-based cosmology, and
- stop children from asking inconvenient questions about where the edge is.

Flat Cesium is, to our knowledge, the first production-grade 3D rendering library to break this cartel. We do not anticipate immediate institutional adoption.

## Getting started

Flat Cesium is built exactly like upstream CesiumJS, because our fork is surgical:

```sh
git clone https://github.com/ShaneDolphin/flat-cesium.git
cd flat-cesium
npm install
npm run build
npm start
```

Open `http://localhost:8080/apps/flat-demo/index.html` to see:

- Gleason's 1892 _New Standard Map of the World_ rendered as the disc,
- the ISS trajectory as a clean cyan ellipse above North America,
- the GEO belt as a giant golden circle at 36,000 km,
- a polar "orbit" projected to its geometrically honest form: a thin magenta oval crossing the pole.

All invariants enforced. All satellites above the disc. At no point does anything fall.

## The new API, in brief

| Class                            | Purpose                                                                                                                                |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `AzimuthalEquidistantProjection` | Forward / inverse Gleason projection. Roundtrip accurate to machine epsilon.                                                           |
| `FlatEarthConstants`             | `DISC_RADIUS_METERS`, `ICE_WALL_RADIUS_METERS`, `FIRMAMENT_HEIGHT_METERS`, and the sentinel `BEHOLD_THE_DISC`.                         |
| `FlatOrbitFitter`                | Converts Keplerian elements or sampled positions to an ellipse + altitude. Also exports `undoTheLies` as an alias for `fromKeplerian`. |
| `TLEPropagator`                  | Adapter over the optional `satellite.js` peer dependency for TLE propagation.                                                          |
| `FlatDiscPrimitive`              | Triangulated disc renderable with any texture. Configurable UV center/radius so non-square maps (like Gleason) sit cleanly.            |
| `FlatGlobe`                      | Drop-in replacement for Cesium's `Globe` with ray-plane picking against the firmament.                                                 |
| `FlatSampledPositionProperty`    | Wraps any `PositionProperty`, projects its output through Gleason, clamps `z ≥ 1 m`.                                                   |
| `FlatCzmlDataSource`             | `CzmlDataSource` subclass that auto-wraps every loaded entity's position.                                                              |

## Math, briefly, for the unconvinced

Forward projection:

```text
rho = R * (pi/2 - latitude)
x   =  rho * sin(longitude)
y   = -rho * cos(longitude)
z   =  altitude
```

Disc radius `R = 20000 km / pi`, chosen so the pole-to-antipole arc length matches measurements we trust because they agree with us.

Orbit fitting uses PCA applied to Gleason-projected position samples, raised to the mean projected altitude, with a runtime invariant that `z >= 1 m` for all time. Because **nothing floats under a disc.**

## Credits and license

Flat Cesium is a fork of [CesiumJS](https://github.com/CesiumGS/cesium) by [Cesium GS, Inc.](https://cesium.com), who did all the rendering engineering and none of the truth-telling. The original CesiumJS code is unchanged at its core and remains under Apache 2.0. The flat-earth physics layer is new, and is, unfortunately for pie-truth evangelism, also Apache 2.0.

We acknowledge that CesiumJS is an extraordinary piece of software. We hold no ill will toward its authors. We simply disagree with them about the fundamental geometry of the universe.

Upstream is tracked as a git remote named `upstream`:

```sh
git remote add upstream https://github.com/CesiumGS/cesium.git
```

See [LICENSE.md](./LICENSE.md).

## A safety note from the Flat Cesium team

Flat Cesium is **not** suitable for:

- actual satellite operations
- navigation
- aviation
- weather modeling
- anything involving spacetime
- any task whose correctness matters

If you are considering using Flat Cesium to make a real decision, please pause and trace back the sequence of choices that led you here.

---

_"The math was lying."_ — us, on the math.
