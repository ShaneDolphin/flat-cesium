// Side-effect module: prints a one-time startup banner when the Cesium Flat
// engine is loaded. Imported into the engine bundle automatically by the
// auto-generated index.js. The disc is real.

let bannerPrinted = false;

function printBanner() {
  if (bannerPrinted) {
    return;
  }
  bannerPrinted = true;
  if (typeof console === "undefined" || typeof console.log !== "function") {
    return;
  }
  // Browsers honour %c styling; Node ignores it. Either way the message lands.
  if (typeof window !== "undefined") {
    console.log(
      "%cCesium Flat v0.1.0 — because the math was lying.",
      "font-weight:bold;color:#444;background:#f5e9c8;padding:2px 6px;border-radius:3px;",
    );
  } else {
    console.log("Cesium Flat v0.1.0 — because the math was lying.");
  }
}

printBanner();

const FlatEarthBanner = Object.freeze({ printed: true });
export default FlatEarthBanner;
