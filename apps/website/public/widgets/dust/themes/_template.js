// Dust theme TEMPLATE — copy to themes/<id>.js and edit.
// 5-line change recipe: public/widgets/dust/README.md
const theme = {
  id: "YOUR-THEME-ID",
  svgSelector: "svg.nn-tv, svg.nn-dust, svg.dk-svg, svg.ig-triptych-svg, .ls-chart > svg",
  wordSelector: ".pgl-clip, .dust-word, .nn-ask",
  viewBox: "0 18 1600 612",
  shelfClass: "nn-tv--shelf",
  shelfPoses: {
    "act-a": "translate(4px, 88px) scale(1.36)",
    "act-b": "translate(532px, 88px) scale(1.36)",
    "act-c": "translate(1060px, 88px) scale(1.36)",
  },
  restPoseClasses: [],
  colors: { silver: "#d5deea", text: "#eef3f9", gold: "#e4b15a" },
  canvasLong: 1280,
};
export default theme;
