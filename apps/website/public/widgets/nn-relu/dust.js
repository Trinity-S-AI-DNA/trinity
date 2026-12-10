// Shared dust bundle — one particlesGL for the whole course program.
// Law: specs/theme/dust_theme_factory.t27
// Online: themeFromWidget(T27_WIDGET) — new lesson needs SVG + .t27 keys only.
import particlesGL from "./vendor/particlesGL.js";
import {
  registerTheme,
  createDust,
  installGlobals,
  themeFromWidget,
  getTheme,
} from "../dust/factory.js";
import nnReluTheme from "../dust/themes/nn-relu.js";
import {
  sceneFromSlide,
  blendScenes,
  easeScroll,
  pointsFromScene,
  installSceneApi,
  sigma,
  slopeAt,
} from "../dust/scene.js";

// Gold polish (rest poses / shelf) — optional override, not required per lesson.
registerTheme(nnReluTheme);

const W =
  typeof window !== "undefined" && window.T27_WIDGET ? window.T27_WIDGET : {};
const themeId = W.K_DUST_THEME || W.ID || nnReluTheme.id;
if (!getTheme(themeId)) {
  registerTheme(themeFromWidget(W));
}

const api = installGlobals(createDust(themeId, { particlesGL }));
installSceneApi(typeof window !== "undefined" ? window : undefined);
if (typeof window !== "undefined" && window.T27DustFactory) {
  window.T27DustFactory.sceneFromSlide = sceneFromSlide;
  window.T27DustFactory.blendScenes = blendScenes;
  window.T27DustFactory.easeScroll = easeScroll;
  window.T27DustFactory.pointsFromScene = pointsFromScene;
}

export const mount = api.mount;
export const flush = api.flush;
export const morphTo = api.morphTo;
export const morphScene = api.morphScene;
export const words = api.words;
export { sceneFromSlide, blendScenes, easeScroll, pointsFromScene, sigma, slopeAt };
