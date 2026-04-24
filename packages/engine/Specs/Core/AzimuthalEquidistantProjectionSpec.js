import {
  AzimuthalEquidistantProjection,
  Cartesian3,
  Cartographic,
  FlatEarthConstants,
  Math as CesiumMath,
} from "../../index.js";

describe("Core/AzimuthalEquidistantProjection", function () {
  it("places the north pole at the origin of the disc", function () {
    const projection = new AzimuthalEquidistantProjection();
    const result = projection.project(
      new Cartographic(0.0, CesiumMath.PI_OVER_TWO, 0.0),
    );
    expect(result.x).toEqualEpsilon(0, CesiumMath.EPSILON9);
    expect(result.y).toEqualEpsilon(0, CesiumMath.EPSILON9);
    expect(result.z).toEqual(0.0);
  });

  it("places the south pole on the rim at distance pi*R", function () {
    const projection = new AzimuthalEquidistantProjection();
    const result = projection.project(
      new Cartographic(0.0, -CesiumMath.PI_OVER_TWO, 0.0),
    );
    const rho = Math.sqrt(result.x * result.x + result.y * result.y);
    expect(rho).toEqualEpsilon(
      Math.PI * FlatEarthConstants.DISC_RADIUS_METERS,
      1.0,
    );
  });

  it("places the equator on a circle of radius pi*R/2", function () {
    const projection = new AzimuthalEquidistantProjection();
    const expected = (Math.PI / 2) * FlatEarthConstants.DISC_RADIUS_METERS;
    for (let lonDeg = -180; lonDeg < 180; lonDeg += 30) {
      const lon = CesiumMath.toRadians(lonDeg);
      const result = projection.project(new Cartographic(lon, 0.0, 0.0));
      const rho = Math.sqrt(result.x * result.x + result.y * result.y);
      expect(rho).toEqualEpsilon(expected, 1.0);
    }
  });

  it("preserves height as z", function () {
    const projection = new AzimuthalEquidistantProjection();
    const result = projection.project(new Cartographic(0.0, 0.0, 408000.0));
    expect(result.z).toEqual(408000.0);
  });

  it("roundtrips project/unproject within tight tolerance", function () {
    const projection = new AzimuthalEquidistantProjection();
    const tmp = new Cartesian3();
    const back = new Cartographic();
    for (let lonDeg = -179; lonDeg <= 179; lonDeg += 17) {
      for (let latDeg = -89; latDeg <= 89; latDeg += 13) {
        const original = new Cartographic(
          CesiumMath.toRadians(lonDeg),
          CesiumMath.toRadians(latDeg),
          1234.5,
        );
        projection.project(original, tmp);
        projection.unproject(tmp, back);
        expect(back.longitude).toEqualEpsilon(
          original.longitude,
          CesiumMath.EPSILON9,
        );
        expect(back.latitude).toEqualEpsilon(
          original.latitude,
          CesiumMath.EPSILON9,
        );
        expect(back.height).toEqualEpsilon(
          original.height,
          CesiumMath.EPSILON6,
        );
      }
    }
  });

  it("uses a custom disc radius when supplied", function () {
    const projection = new AzimuthalEquidistantProjection(undefined, 1.0);
    const result = projection.project(
      new Cartographic(0.0, CesiumMath.PI_OVER_TWO - 1.0, 0.0),
    );
    const rho = Math.sqrt(result.x * result.x + result.y * result.y);
    expect(rho).toEqualEpsilon(1.0, CesiumMath.EPSILON9);
  });
});
