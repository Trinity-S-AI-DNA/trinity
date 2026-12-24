// Dust theme: nn-sigmoid (second factory consumer — proves scale).
// Law: specs/theme/dust_theme_factory.t27
// Geometry: public/widgets/nn-sigmoid/tv.svg

const nnSigmoidTheme = {
  id: "nn-sigmoid",
  svgSelector:
    "svg.nn-tv, svg.nn-dust, svg.dk-svg, svg.ig-triptych-svg, .ls-chart > svg",
  wordSelector: ".pgl-clip, .dust-word, .nn-ask",
  viewBox: "0 18 1600 612",
  shelfClass: "nn-tv--shelf",
  shelfPoses: {
    "act-a": "translate(4px, 88px) scale(1.36)",
    "act-b": "translate(532px, 88px) scale(1.36)",
    "act-c": "translate(1060px, 88px) scale(1.36)",
  },
  restPoseClasses: ["a-curve", "b-peak", "c-tail"],
  colors: { silver: "#d5deea", text: "#eef3f9", gold: "#e4b15a" },
  canvasLong: 1600,
  plateParticle: {
    character: "●", fontSize: 40, fontFamily: "Inter, system-ui, sans-serif",
    particleSize: 0.0034, particleColor: "#e8eef6", sampling: 3, tilt: false,
    cloud: 1.05, cloudShape: "galaxy", cloudArms: 3, cloudTwist: 3.12,
    cloudFill: 1.42, cloudFillAspect: 16 / 9, cloudDrift: 0.00068, gather: true,
    cloudHold: 280, gatherMs: 1200, displaceStrength: 0.28, displaceRadius: 0.09,
    velocityInfluence: 0.18, returnSpeed: 0.16, videoUpdateRate: 120,
  },
  wordParticle: {
    character: "●", fontSize: 64, fontFamily: "Inter, system-ui, sans-serif",
    particleColor: "#f7f9fb", sampling: 3, tilt: false, cloud: 1.7, gather: true,
    cloudHold: 180, gatherMs: 700, displaceStrength: 0.22, displaceRadius: 0.08,
    velocityInfluence: 0.15, returnSpeed: 0.14,
  },
};
export default nnSigmoidTheme;
