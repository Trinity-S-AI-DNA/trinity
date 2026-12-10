// Gold dust theme: nn-relu Triptych / Lesson chart.
// Law: specs/theme/dust_theme_factory.t27
// Geometry: public/widgets/nn-relu/tv.svg (acts on one 16:9 shelf).
// Factory morphs stardust cloud -> this SVG (any theme = any drawing).

const nnReluTheme = {
  id: "nn-relu",
  svgSelector:
    "svg.nn-tv, svg.nn-dust, svg.dk-svg, svg.ig-triptych-svg, .ls-chart > svg",
  wordSelector: ".pgl-clip, .dust-word, .nn-ask",
  // Wide board; contain-bake fills the live shell without a cropped strip.
  viewBox: "0 18 1600 612",
  shelfClass: "nn-tv--shelf",
  shelfPoses: {
    "act-a": "translate(4px, 88px) scale(1.36)",
    "act-b": "translate(532px, 88px) scale(1.36)",
    "act-c": "translate(1060px, 88px) scale(1.36)",
  },
  // Rest pose on the shared origin — never bake mid-spike / mid-swing.
  restPoseClasses: ["a-gate", "c-gate", "a-spike", "a-shadow", "b-hinge"],
  colors: {
    // Lunar silver + warm gold — soft light for dust bake (not chalk-white).
    silver: "#d5deea",
    text: "#eef3f9",
    gold: "#e4b15a",
  },
  canvasLong: 1600,
  plateParticle: {
    character: "●",
    fontSize: 40,
    fontFamily: "Inter, system-ui, sans-serif",
    particleSize: 0.0034,
    particleColor: "#e8eef6",
    sampling: 3,
    tilt: false,
    cloud: 1.05,
    // Galaxy = exponential-disk spiral + clumpy haze (feel from RT/ISM lit.).
    cloudShape: "galaxy",
    cloudArms: 3,
    cloudTwist: 3.12,
    cloudFill: 1.42,
    cloudFillAspect: 16 / 9,
    cloudDrift: 0.00068,
    gather: true,
    // FIRST PAINT — skill: cloudHold 280 + gatherMs 1200 + returnSpeed 0.16.
    cloudHold: 280,
    gatherMs: 1200,
    // Soft poke — less aggressive than the default cursor shove.
    displaceStrength: 0.28,
    displaceRadius: 0.09,
    velocityInfluence: 0.18,
    returnSpeed: 0.16,
    videoUpdateRate: 120,
  },
  wordParticle: {
    character: "●",
    fontSize: 64,
    fontFamily: "Inter, system-ui, sans-serif",
    particleColor: "#f7f9fb",
    sampling: 3,
    tilt: false,
    cloud: 1.7,
    gather: true,
    cloudHold: 180,
    gatherMs: 700,
    displaceStrength: 0.22,
    displaceRadius: 0.08,
    velocityInfluence: 0.15,
    returnSpeed: 0.14,
  },
};

export default nnReluTheme;
