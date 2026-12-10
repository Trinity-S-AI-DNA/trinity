/*
 * particlesGL – Universal WebGL Particles Effect
 * -----------------------------------------------------------------------------
 *
 * Author: NaughtyDuk© – https://particlesgl.naughtyduk.com
 * Licence: Dual Licence
 */

import * as THREE from "three";
import { GLTFLoader } from "./gltf-stub.js";

if (typeof window !== "undefined" && !window.THREE) {
  window.THREE = THREE;
}

const particlesGL = (function () {
  "use strict";

  /* --------------------------------------------------
   *  Global State Management
   * ------------------------------------------------*/
  let globalRenderer = null;
  let instanceCounter = 0;
  let activeInstances = new Map();
  let animationFrameId = null;
  let isAnimating = false;
  let resizeObserver = null;
  let resizeDebounceTimer = null;

  /* --------------------------------------------------
   *  Shared Renderer Architecture
   * ------------------------------------------------*/
  class ParticlesGLRenderer {
    constructor() {
      this.particleSystems = new Map();
      this.targetElements = new Map();
      this.renderers = new Map();

      this.mouse = new THREE.Vector2();
      this.lastMousePos = new THREE.Vector2();
      this.mouseVelocity = new THREE.Vector2();

      this.onMouseMove = this.onMouseMove.bind(this);
      this.onTouchMove = this.onTouchMove.bind(this);

      document.addEventListener("mousemove", this.onMouseMove);
      document.addEventListener("touchstart", this.onTouchMove, {
        passive: false,
      });
      document.addEventListener("touchmove", this.onTouchMove, {
        passive: false,
      });
    }

    addParticleSystem(instanceId, particleSystem, targetElement, options) {
      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: "high-performance",
        alpha: true,
      });

      const pixelRatio = Math.min(window.devicePixelRatio, 2);
      renderer.setPixelRatio(pixelRatio);
      renderer.setClearColor(0x000000, 0);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 1000);
      camera.position.z = 1.15;

      scene.add(particleSystem);

      const stacking = getStackingProperties(targetElement);

      const canvas = renderer.domElement;
      canvas.setAttribute("data-particles-target", instanceId);
      canvas.__dustPoints = particleSystem;

      if (stacking.isFixedContext) {
        document.body.appendChild(canvas);
      } else {
        targetElement.parentNode.insertBefore(canvas, targetElement);
      }

      this.renderers.set(instanceId, { renderer, scene, camera });

      this.particleSystems.set(instanceId, {
        system: particleSystem,
        element: targetElement,
        options: options,
        inView: false,
        observer: null,
        originalVisibility: targetElement.style.visibility,
        targetRotation: new THREE.Vector2(),
        isMouseOver: false,
        resetAnimation: { x: 0, y: 0 },
        currentMouse: new THREE.Vector2(),
        lastMousePos: new THREE.Vector2(),
        stacking: stacking,
        mouseVelocity: 0,
        isMoving: false,
        inactivityTimer: 0,
        effectRadius: 0,
        targetEffectRadius: 0,
        lastMoveTime: 0,
        isVideo: targetElement.tagName.toLowerCase() === "video",
        videoCanvas: null,
        videoContext: null,
        lastVideoUpdate: 0,
        videoUpdateInterval: options.videoUpdateRate || 100,
        // Starfield slice that keeps drifting after the drawing forms.
        ambientStart:
          (particleSystem.userData && particleSystem.userData.ambientStart) ||
          0,
        // Storyboard: START = cloud hold, FINALE = gather into diagram.
        // gatherUntil covers hold + flight so the attractor stays frozen
        // until grains finish assembling the triptych.
        cloudHoldUntil: Number(options.cloud) > 0
          ? performance.now() + (Number(options.cloudHold) || 0)
          : 0,
        gatherUntil: Number(options.cloud) > 0
          ? performance.now() +
            (Number(options.cloudHold) || 0) +
            (Number(options.gatherMs) || 1700)
          : 0,
      });
      if (typeof window !== "undefined") {
        const sd = this.particleSystems.get(instanceId);
        const startedAt = performance.now();
        window.__dustStory = {
          id: instanceId,
          cloudHoldMs: Number(options.cloudHold) || 0,
          gatherMs: Number(options.gatherMs) || 0,
          cloudHoldUntil: sd && sd.cloudHoldUntil,
          gatherUntil: sd && sd.gatherUntil,
          startedAt,
          phase: "cloud",
        };
        window.__dustPhaseLog = [{ t: startedAt, phase: "cloud" }];
      }

      this.targetElements.set(instanceId, targetElement);

      if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(
          (entries) => {
            const systemData = this.particleSystems.get(instanceId);
            if (systemData) {
              systemData.inView = entries[0].isIntersecting;
            }
          },
          {
            root: null,
            threshold: 0,
            rootMargin: "500px",
          },
        );

        observer.observe(targetElement);
        this.particleSystems.get(instanceId).observer = observer;
      } else {
        this.particleSystems.get(instanceId).inView = true;
      }

      setTimeout(() => {
        targetElement.style.visibility = "hidden";
      }, 16);
    }

    removeParticleSystem(instanceId, keepTargetHidden = false) {
      const systemData = this.particleSystems.get(instanceId);
      const rendererData = this.renderers.get(instanceId);

      if (systemData) {
        if (!keepTargetHidden) {
          setTimeout(() => {
            systemData.element.style.visibility =
              systemData.originalVisibility || "";
          }, 16);
        }

        const canvas = document.querySelector(
          `canvas[data-particles-target="${instanceId}"]`,
        );
        if (canvas) {
          canvas.remove();
        }

        if (systemData.system.geometry) systemData.system.geometry.dispose();
        if (systemData.system.material) {
          if (systemData.system.material.map)
            systemData.system.material.map.dispose();
          systemData.system.material.dispose();
        }

        if (systemData.observer) {
          systemData.observer.disconnect();
        }

        if (systemData.videoCanvas) {
          systemData.videoCanvas = null;
          systemData.videoContext = null;
        }

        this.particleSystems.delete(instanceId);
        this.targetElements.delete(instanceId);
      }

      if (rendererData) {
        if (rendererData.renderer) {
          rendererData.renderer.dispose();
        }
        this.renderers.delete(instanceId);
      }
    }

    onMouseMove(event) {
      for (const [instanceId, systemData] of this.particleSystems) {
        // Prefer the live WebGL canvas / shell — video may be opacity:0 but
        // full-bleed; canvas tracks the dust the user actually sees.
        const rendererData = this.renderers.get(instanceId);
        const hitEl =
          (rendererData && rendererData.renderer && rendererData.renderer.domElement) ||
          (systemData.element && systemData.element.parentElement) ||
          systemData.element;
        const rect = hitEl.getBoundingClientRect();
        const isMouseOver =
          event.clientX >= rect.left &&
          event.clientX <= rect.right &&
          event.clientY >= rect.top &&
          event.clientY <= rect.bottom;

        if (isMouseOver && !systemData.isMouseOver) {
          systemData.isMouseOver = true;
        } else if (!isMouseOver && systemData.isMouseOver) {
          systemData.isMouseOver = false;
          this.startResetAnimation(instanceId);
        }

        if (isMouseOver) {
          const relativeX = event.clientX - rect.left;
          const relativeY = event.clientY - rect.top;

          let mouseX = (relativeX / rect.width) * 2 - 1;
          const mouseY = -(relativeY / rect.height) * 2 + 1;

          if (systemData.element.dataset.flipHorizontal === "true") {
            mouseX = -mouseX;
          }

          const newMousePos = new THREE.Vector2(mouseX, mouseY);

          const velocity = newMousePos.clone().sub(systemData.currentMouse);
          systemData.mouseVelocity = velocity.length();

          systemData.lastMoveTime = performance.now();

          systemData.isMoving = systemData.mouseVelocity > 0.001;

          if (systemData.isMoving) {
            systemData.inactivityTimer = 0;
          }

          if (systemData.options.tilt) {
            systemData.targetRotation.x =
              mouseY * systemData.options.tiltFactor;
            systemData.targetRotation.y =
              mouseX * systemData.options.tiltFactor;
          }

          systemData.currentMouse.copy(newMousePos);
        }
      }
    }

    onTouchMove(event) {
      if (event.touches.length > 0) {
        const touch = event.touches[0];
        const mouseEvent = new MouseEvent("mousemove", {
          clientX: touch.clientX,
          clientY: touch.clientY,
        });
        this.onMouseMove(mouseEvent);
      }
    }

    startResetAnimation(instanceId) {
      const systemData = this.particleSystems.get(instanceId);
      if (!systemData) return;

      systemData.resetAnimation.x = systemData.targetRotation.x;
      systemData.resetAnimation.y = systemData.targetRotation.y;

      const animate = () => {
        const easeSpeed = 0.08;

        systemData.resetAnimation.x +=
          (0 - systemData.resetAnimation.x) * easeSpeed;
        systemData.resetAnimation.y +=
          (0 - systemData.resetAnimation.y) * easeSpeed;

        systemData.targetRotation.x = systemData.resetAnimation.x;
        systemData.targetRotation.y = systemData.resetAnimation.y;

        if (
          Math.abs(systemData.resetAnimation.x) > 0.001 ||
          Math.abs(systemData.resetAnimation.y) > 0.001
        ) {
          requestAnimationFrame(animate);
        } else {
          systemData.targetRotation.x = 0;
          systemData.targetRotation.y = 0;
          systemData.resetAnimation.x = 0;
          systemData.resetAnimation.y = 0;
        }
      };

      animate();
    }

    animate() {
      if (!isAnimating) return;

      for (const [instanceId, systemData] of this.particleSystems) {
        if (!systemData.inView) continue;

        const { system, options } = systemData;
        const rendererData = this.renderers.get(instanceId);

        if (!rendererData) continue;

        const { renderer, scene, camera } = rendererData;

        if (systemData.externalRadiusUpdate) {
          systemData.targetEffectRadius = options.displaceRadius;
          systemData.externalRadiusUpdate = false;
        } else {
          if (systemData.isMouseOver) {
            const currentTime = performance.now();
            const timeSinceLastMove = currentTime - systemData.lastMoveTime;

            if (timeSinceLastMove > 100) {
              systemData.isMoving = false;
            }

            systemData.targetEffectRadius = systemData.isMoving
              ? options.displaceRadius
              : 0;
          } else {
            systemData.targetEffectRadius = 0;
            systemData.isMoving = false;
          }
        }

        const easeSpeed = 0.08;
        const radiusDiff =
          systemData.targetEffectRadius - systemData.effectRadius;
        if (Math.abs(radiusDiff) > 0.001) {
          systemData.effectRadius += radiusDiff * easeSpeed;
        } else {
          systemData.effectRadius = systemData.targetEffectRadius;
        }

        if (system.rotation) {
          system.rotation.x +=
            (systemData.targetRotation.x - system.rotation.x) *
            options.tiltSpeed;
          system.rotation.y +=
            (systemData.targetRotation.y - system.rotation.y) *
            options.tiltSpeed;
        }

        if (systemData.isVideo) {
          this.updateVideoParticles(instanceId, systemData);
        }

        const rect = systemData.element.getBoundingClientRect();

        if (rect.width > 0 && rect.height > 0) {
          camera.aspect = rect.width / rect.height;
          camera.updateProjectionMatrix();
          renderer.setSize(rect.width, rect.height);
        } else {
          continue;
        }

        const fov = camera.fov * (Math.PI / 180);
        const visibleHeight = 2 * Math.tan(fov / 2) * camera.position.z;
        const visibleWidth = visibleHeight * camera.aspect;
        const mouseWorld = new THREE.Vector2(
          systemData.currentMouse.x * (visibleWidth / 2),
          systemData.currentMouse.y * (visibleHeight / 2),
        );

        this.applyGlitchEffect(system, options, systemData, mouseWorld);

        const canvas = renderer.domElement;
        const stacking = systemData.stacking;
        canvas.style.position = stacking.position;

        canvas.style.display = "block";
        canvas.style.visibility = "visible";

        if (stacking.position === "fixed") {
          canvas.style.top = `${rect.top}px`;
          canvas.style.left = `${rect.left}px`;
          canvas.style.zIndex = stacking.zIndex + 1;
        } else {
          canvas.style.top = `${systemData.element.offsetTop}px`;
          canvas.style.left = `${systemData.element.offsetLeft}px`;
          const targetStyle = window.getComputedStyle(systemData.element);
          canvas.style.zIndex =
            targetStyle.zIndex === "auto" ? "0" : targetStyle.zIndex;
        }

        canvas.style.width = `${rect.width}px`;
        canvas.style.height = `${rect.height}px`;
        canvas.style.pointerEvents = "none";

        renderer.render(scene, camera);
      }

      animationFrameId = requestAnimationFrame(() => this.animate());
    }

    applyGlitchEffect(particleSystem, options, systemData, mouseWorld) {
      if (!particleSystem || !particleSystem.geometry) return;

      const posAttr = particleSystem.geometry.attributes.position;
      const originalPosAttr =
        particleSystem.geometry.attributes.originalPosition;

      if (!posAttr || !originalPosAttr) return;

      const currentRadius = systemData.effectRadius;
      const now = performance.now();
      const held =
        systemData.cloudHoldUntil && now < systemData.cloudHoldUntil;
      // During gather flight, still allow a soft poke — do not freeze fingers out.
      const gathering =
        systemData.gatherUntil && now < systemData.gatherUntil && !held;
      const positions = posAttr.array;
      const originalPositions = originalPosAttr.array;
      const ambientStart =
        (particleSystem.userData && particleSystem.userData.ambientStart) ||
        systemData.ambientStart ||
        positions.length;

      if (currentRadius < 0.001) {
        if (held) {
          // Living nebula: gentle swirl + breath while the cloud holds.
          driftCloudPositions(positions, options, now);
          posAttr.needsUpdate = true;
          if (typeof window !== "undefined" && window.__dustStory) {
            if (window.__dustStory.phase !== "cloud") {
              window.__dustStory.phase = "cloud";
              (window.__dustPhaseLog || (window.__dustPhaseLog = [])).push({
                t: now,
                phase: "cloud",
              });
            }
            window.__dustStory.now = now;
          }
          return;
        }

        // Organic morph: Lasseter slow-in/out (SIGGRAPH 87) — quintic
        // smootherstep so peel and settle read as continuous motion.
        const holdEnd = systemData.cloudHoldUntil || now;
        const gatherEnd = systemData.gatherUntil || now;
        const gatherSpan = Math.max(1, gatherEnd - holdEnd);
        const gatherT = gathering
          ? Math.min(1, Math.max(0, (now - holdEnd) / gatherSpan))
          : 1;
        // Perlin smootherstep 6t^5-15t^4+10t^3 (gentler than smoothstep^2).
        const ease =
          gatherT *
          gatherT *
          gatherT *
          (gatherT * (gatherT * 6 - 15) + 10);
        const baseReturn = Number(options.returnSpeed) || 0.08;
        const lerpFactor = gathering
          ? 0.01 + ease * (0.09 + baseReturn * 0.35)
          : baseReturn;
        // Mild Reynolds flock-centering weight (peaks mid-gather).
        const cohW =
          gathering && gatherT > 0.12 && gatherT < 0.88
            ? 0.014 * (1 - Math.abs(gatherT - 0.5) * 2)
            : 0;
        for (let i = 0; i < ambientStart; i += 3) {
          // Mild per-grain stagger so the figure blooms from the cloud.
          const grain = (i * 0.00037) % 1;
          const localT = gathering
            ? Math.min(1, Math.max(0, (gatherT - grain * 0.22) / 0.78))
            : 1;
          const gEase =
            localT *
            localT *
            localT *
            (localT * (localT * 6 - 15) + 10);
          const lf = gathering
            ? 0.009 + gEase * (0.095 + baseReturn * 0.35)
            : lerpFactor;
          positions[i] += (originalPositions[i] - positions[i]) * lf;
          positions[i + 1] +=
            (originalPositions[i + 1] - positions[i + 1]) * lf;
          positions[i + 2] +=
            (originalPositions[i + 2] - positions[i + 2]) * lf;
          // Reynolds 1987 cohesion: soft steer toward a few flockmates'
          // current positions so the cloud gathers as a flock, not a snap.
          if (cohW > 0) {
            let cx = 0;
            let cy = 0;
            let n = 0;
            const stride = 63;
            for (let k = 1; k <= 3; k++) {
              const j = (i + k * stride * 3) % ambientStart;
              cx += positions[j];
              cy += positions[j + 1];
              n++;
            }
            if (n > 0) {
              positions[i] += (cx / n - positions[i]) * cohW;
              positions[i + 1] += (cy / n - positions[i + 1]) * cohW;
            }
          }
        }
        // Early gather: ink still breathes with the nebula (organic peel).
        if (gathering && gatherT < 0.42) {
          driftCloudPositions(
            positions,
            Object.assign({}, options, {
              cloudDrift:
                (Number(options.cloudDrift) || 0.00062) *
                (0.55 * (1 - gatherT / 0.42)),
            }),
            now,
            0,
            ambientStart,
          );
        }
        // Ambient haze: stays nebula longer while ink settles, then forever soft.
        const ambHome = gathering
          ? 0.012 + ease * 0.02
          : 0.016;
        for (let i = ambientStart; i < positions.length; i += 3) {
          positions[i] += (originalPositions[i] - positions[i]) * ambHome;
          positions[i + 1] +=
            (originalPositions[i + 1] - positions[i + 1]) * ambHome;
          positions[i + 2] +=
            (originalPositions[i + 2] - positions[i + 2]) * ambHome;
        }
        const ambOpts = Object.assign({}, options, {
          // During gather ambient keeps swirling; finale = light haze forever.
          cloudDrift:
            (Number(options.cloudDrift) || 0.00062) *
            (gathering ? 0.95 : 1.42),
          _hazeBreath: gathering ? 1.25 : 1.55,
        });
        driftCloudPositions(
          positions,
          ambOpts,
          now,
          ambientStart,
          positions.length,
        );

        posAttr.needsUpdate = true;
        if (typeof window !== "undefined" && window.__dustStory) {
          const next = gathering ? "gather" : "finale";
          if (window.__dustStory.phase !== next) {
            window.__dustStory.phase = next;
            (window.__dustPhaseLog || (window.__dustPhaseLog = [])).push({
              t: now,
              phase: next,
            });
          }
          window.__dustStory.now = now;
          // Probe: ambient slice keeps moving after gatherUntil (never-stop haze).
          if (ambientStart < positions.length) {
            window.__dustStory.ambientN =
              (positions.length - ambientStart) / 3;
            window.__dustStory.ambientSample = [
              positions[ambientStart],
              positions[ambientStart + 1],
              positions[ambientStart + 2],
            ];
          }
        }
        return;
      }

      const currentMouse = systemData.currentMouse;
      const mouseVelocity = currentMouse.clone().sub(systemData.lastMousePos);
      systemData.lastMousePos.copy(currentMouse);

      const velocityAngle = Math.atan2(mouseVelocity.y, mouseVelocity.x);
      const pokeScale = held ? 0.65 : gathering ? 0.28 : 0.55;
      // Soft gather under the finger — match organic ease, not a snap.
      const holdEndM = systemData.cloudHoldUntil || now;
      const gatherEndM = systemData.gatherUntil || now;
      const gatherSpanM = Math.max(1, gatherEndM - holdEndM);
      const gatherTM = gathering
        ? Math.min(1, Math.max(0, (now - holdEndM) / gatherSpanM))
        : 1;
      // Same Lasseter quintic as the no-poke gather path.
      const easeM =
        gatherTM *
        gatherTM *
        gatherTM *
        (gatherTM * (gatherTM * 6 - 15) + 10);
      const baseReturnM = Number(options.returnSpeed) || 0.08;
      const gatherLerp = gathering
        ? 0.01 + easeM * (0.085 + baseReturnM * 0.3)
        : baseReturnM;

      if (held) {
        driftCloudPositions(positions, options, now);
      }

      for (let i = 0; i < positions.length; i += 3) {
        const isAmbient = i >= ambientStart;
        const tempVec = new THREE.Vector2(positions[i], positions[i + 1]);
        const distanceToMouse = mouseWorld.distanceTo(tempVec);
        const homeLerp = isAmbient ? 0.04 : gatherLerp;

        if (distanceToMouse > currentRadius * 2) {
          if (!held) {
            positions[i] += (originalPositions[i] - positions[i]) * homeLerp;
            positions[i + 1] +=
              (originalPositions[i + 1] - positions[i + 1]) * homeLerp;
          }
          continue;
        }

        const normalizedDist = distanceToMouse / currentRadius;
        const falloff = Math.exp(-normalizedDist * normalizedDist * 2);

        if (falloff > 0.01) {
          const baseAngle = Math.atan2(
            tempVec.y - mouseWorld.y,
            tempVec.x - mouseWorld.x,
          );
          const finalAngle =
            baseAngle + velocityAngle * options.velocityInfluence;
          const randomAngle = (Math.random() - 0.5) * Math.PI * 0.5;
          const strength =
            falloff *
            options.displaceStrength *
            pokeScale *
            (1 + Math.random() * 0.5);

          const displacement = new THREE.Vector2(
            Math.cos(finalAngle + randomAngle) * strength,
            Math.sin(finalAngle + randomAngle) * strength,
          );

          if (held || isAmbient) {
            positions[i] += displacement.x;
            positions[i + 1] += displacement.y;
          } else {
            positions[i] = originalPositions[i] + displacement.x;
            positions[i + 1] = originalPositions[i + 1] + displacement.y;
          }
        } else if (!held) {
          positions[i] += (originalPositions[i] - positions[i]) * homeLerp;
          positions[i + 1] +=
            (originalPositions[i + 1] - positions[i + 1]) * homeLerp;
        }
      }

      if (!held && ambientStart < positions.length) {
        driftCloudPositions(
          positions,
          Object.assign({}, options, {
            cloudDrift: (Number(options.cloudDrift) || 0.00062) * 1.28,
            _hazeBreath: 1.35,
          }),
          now,
          ambientStart,
          positions.length,
        );
      }

      posAttr.needsUpdate = true;
    }

    updateVideoParticles(instanceId, systemData) {
      const currentTime = performance.now();

      // Hold attractor still through cloud + gather — never reshape mid-morph.
      if (systemData.gatherUntil && currentTime < systemData.gatherUntil) {
        return;
      }
      // Let the organic settle breathe before the first video refresh.
      if (
        systemData.gatherUntil &&
        currentTime < systemData.gatherUntil + 900
      ) {
        return;
      }

      if (
        currentTime - systemData.lastVideoUpdate <
        systemData.videoUpdateInterval
      ) {
        return;
      }

      const videoElement = systemData.element;

      if (
        videoElement.readyState >= 2 &&
        !videoElement.paused &&
        !videoElement.ended
      ) {
        if (!systemData.videoCanvas) {
          const MAX_SIDE = 2048;
          const aspect =
            (videoElement.videoWidth || 16) / (videoElement.videoHeight || 9);

          systemData.videoCanvas = document.createElement("canvas");

          if (aspect >= 1) {
            systemData.videoCanvas.width = MAX_SIDE;
            systemData.videoCanvas.height = Math.round(MAX_SIDE / aspect);
          } else {
            systemData.videoCanvas.height = MAX_SIDE;
            systemData.videoCanvas.width = Math.round(MAX_SIDE * aspect);
          }

          systemData.videoContext = systemData.videoCanvas.getContext("2d", {
            willReadFrequently: true,
          });
        }

        const vcw = systemData.videoCanvas.width;
        const vch = systemData.videoCanvas.height;

        systemData.videoContext.clearRect(0, 0, vcw, vch);
        systemData.videoContext.drawImage(videoElement, 0, 0, vcw, vch);

        const imageData = systemData.videoContext.getImageData(0, 0, vcw, vch);

        const newPositions = [];
        const newColors = [];
        // Lower threshold so glyph descenders (anti-aliased bottoms) still sample.
        const brightnessThreshold = 48;
        const useColorSampling = systemData.options.particleColor === "sample";

        for (let y = 0; y < vch; y += systemData.options.sampling) {
          for (let x = 0; x < vcw; x += systemData.options.sampling) {
            const i = (y * vcw + x) * 4;
            const r = imageData.data[i];
            const g = imageData.data[i + 1];
            const b = imageData.data[i + 2];

            const brightness = r * 0.299 + g * 0.587 + b * 0.114;

            const maxColorComponent = Math.max(r, g, b);
            const hasSignificantColor = maxColorComponent > 36;

            if (brightness > brightnessThreshold && hasSignificantColor) {
              const mapped = pixelToFrustum(
                x,
                y,
                vcw,
                vch,
                systemData.options,
              );
              newPositions.push(mapped.x, mapped.y, 0);

              if (useColorSampling) {
                const colorR = r / 255;
                const colorG = g / 255;
                const colorB = b / 255;
                newColors.push(colorR, colorG, colorB);
              }
            }
          }
        }

        const geometry = systemData.system.geometry;
        const positionAttr = geometry.attributes.position;
        const originalPositionAttr = geometry.attributes.originalPosition;

        if (newPositions.length > 0) {
          // Keep residual haze: carry ambient slice across video ink refresh.
          const oldPos = positionAttr && positionAttr.array;
          const oldOrig =
            originalPositionAttr && originalPositionAttr.array;
          const oldColors =
            geometry.attributes.color && geometry.attributes.color.array;
          const oldOrigColors =
            geometry.attributes.originalColor &&
            geometry.attributes.originalColor.array;
          const prevAmb =
            (systemData.system.userData &&
              systemData.system.userData.ambientStart) ||
            systemData.ambientStart ||
            (oldPos ? oldPos.length : 0);
          // I13 OT_PAIR (Cuturi-0 / McCann): reorder new ink to previous homes
          // so slide->slide is displacement interpolation, not a raster reshuffle.
          const paired = pairInkHomes(
            oldOrig,
            prevAmb,
            newPositions,
            newColors,
            useColorSampling,
          );
          const inkFloats = paired.positions.length;
          const originalMerged = paired.positions.slice();
          if (useColorSampling && paired.colors.length) {
            newColors.length = 0;
            for (let ci = 0; ci < paired.colors.length; ci++) {
              newColors.push(paired.colors[ci]);
            }
          }
          // Replace newPositions contents with paired order for live buffer seed.
          newPositions.length = 0;
          for (let pi = 0; pi < paired.positions.length; pi++) {
            newPositions.push(paired.positions[pi]);
          }
          // Home snap from dust_ui_kit.t27 (MORPH_HOME_SNAP_CENTI via options).
          // Host must not invent this number — edit the .t27 and re-emit.
          if (
            oldPos &&
            prevAmb > 0 &&
            newPositions.length === prevAmb &&
            originalMerged.length >= prevAmb
          ) {
            const snap = Math.max(
              0,
              Math.min(
                1,
                Number(systemData.options.morphHomeSnap) >= 0
                  ? Number(systemData.options.morphHomeSnap)
                  : 1,
              ),
            );
            const keep = 1 - snap;
            for (let i = 0; i < prevAmb; i++) {
              newPositions[i] =
                snap >= 1
                  ? originalMerged[i]
                  : oldPos[i] * keep + originalMerged[i] * snap;
            }
          }
          if (oldPos && prevAmb < oldPos.length) {
            // Live ambient positions (keep drifting haze).
            for (let i = prevAmb; i < oldPos.length; i++) {
              newPositions.push(oldPos[i]);
            }
            // Ambient sky homes (not the drifted live pos).
            if (oldOrig && prevAmb < oldOrig.length) {
              for (let i = prevAmb; i < oldOrig.length; i++) {
                originalMerged.push(oldOrig[i]);
              }
            } else {
              for (let i = prevAmb; i < oldPos.length; i++) {
                originalMerged.push(oldPos[i]);
              }
            }
            if (useColorSampling && oldColors && oldColors.length > prevAmb) {
              for (let i = prevAmb; i < oldColors.length; i++) {
                newColors.push(oldColors[i]);
              }
            }
          }

          geometry.setAttribute(
            "position",
            new THREE.Float32BufferAttribute(newPositions, 3),
          );
          geometry.setAttribute(
            "originalPosition",
            new THREE.Float32BufferAttribute(originalMerged, 3),
          );

          const ambientStart = inkFloats;
          systemData.ambientStart = ambientStart;
          if (systemData.system.userData) {
            systemData.system.userData.ambientStart = ambientStart;
          }

          if (useColorSampling && newColors.length > 0) {
            const colorAttr = geometry.attributes.color;
            const originalColorAttr = geometry.attributes.originalColor;

            if (colorAttr) {
              geometry.setAttribute(
                "color",
                new THREE.Float32BufferAttribute(newColors, 3),
              );
              geometry.setAttribute(
                "originalColor",
                new THREE.Float32BufferAttribute(newColors, 3),
              );

              colorAttr.needsUpdate = true;
              if (originalColorAttr) originalColorAttr.needsUpdate = true;
            }
          }

          positionAttr.needsUpdate = true;
          originalPositionAttr.needsUpdate = true;
        }

        systemData.lastVideoUpdate = currentTime;
      }
    }

    startAnimation() {
      if (!isAnimating) {
        isAnimating = true;
        this.animate();
      }
    }

    stopAnimation() {
      if (isAnimating) {
        isAnimating = false;
        if (animationFrameId) {
          cancelAnimationFrame(animationFrameId);
          animationFrameId = null;
        }
      }
    }

    dispose() {
      this.stopAnimation();

      for (const [instanceId] of this.particleSystems) {
        this.removeParticleSystem(instanceId);
      }

      document.removeEventListener("mousemove", this.onMouseMove);
      document.removeEventListener("touchstart", this.onTouchMove);
      document.removeEventListener("touchmove", this.onTouchMove);

      for (const [instanceId, rendererData] of this.renderers) {
        if (rendererData.renderer) {
          rendererData.renderer.dispose();
        }
      }

      this.particleSystems.clear();
      this.targetElements.clear();
      this.renderers.clear();
    }
  }

  /* --------------------------------------------------
   *  Universal Element to Canvas Converter
   * ------------------------------------------------*/
  async function elementToCanvas(element, options = {}) {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });

    let canvasWidth, canvasHeight;
    const tagName = element.tagName.toLowerCase();

    const MAX_SIDE = 2048;

    if (["img", "svg", "canvas", "video"].includes(tagName)) {
      let intrinsicW = 0;
      let intrinsicH = 0;

      if (tagName === "img") {
        intrinsicW = element.naturalWidth || 0;
        intrinsicH = element.naturalHeight || 0;
      } else if (tagName === "video") {
        intrinsicW = element.videoWidth || 0;
        intrinsicH = element.videoHeight || 0;
      } else if (tagName === "canvas") {
        intrinsicW = element.width || 0;
        intrinsicH = element.height || 0;
      } else if (tagName === "svg") {
        const viewBox = element.getAttribute("viewBox");
        if (viewBox) {
          const vb = viewBox.split(/[ ,]+/).map(Number);
          if (vb.length === 4) {
            intrinsicW = vb[2];
            intrinsicH = vb[3];
          }
        }
      }

      if (!intrinsicW || !intrinsicH) {
        const rect = element.getBoundingClientRect();
        intrinsicW = rect.width;
        intrinsicH = rect.height;
      }

      const aspect = intrinsicW / intrinsicH || 1;
      if (aspect >= 1) {
        canvasWidth = MAX_SIDE;
        canvasHeight = Math.round(MAX_SIDE / aspect);
      } else {
        canvasHeight = MAX_SIDE;
        canvasWidth = Math.round(MAX_SIDE * aspect);
      }
    } else {
      const rect = element.getBoundingClientRect();
      const scale = 4;
      canvasWidth = Math.min(MAX_SIDE, Math.round(rect.width * scale));
      canvasHeight = Math.min(MAX_SIDE, Math.round(rect.height * scale));
    }

    canvas.width = canvasWidth;
    canvas.height = canvasHeight;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    try {
      switch (element.tagName.toLowerCase()) {
        case "img":
          await new Promise((resolve, reject) => {
            if (element.complete) {
              ctx.drawImage(element, 0, 0, canvasWidth, canvasHeight);
              resolve();
            } else {
              element.onload = () => {
                ctx.drawImage(element, 0, 0, canvasWidth, canvasHeight);
                resolve();
              };
              element.onerror = reject;
            }
          });
          break;

        case "svg":
          const svgData = new XMLSerializer().serializeToString(element);
          const svgBlob = new Blob([svgData], { type: "image/svg+xml" });
          const svgUrl = URL.createObjectURL(svgBlob);
          const img = new Image();

          await new Promise((resolve, reject) => {
            img.onload = () => {
              ctx.drawImage(img, 0, 0, canvasWidth, canvasHeight);
              URL.revokeObjectURL(svgUrl);
              resolve();
            };
            img.onerror = reject;
            img.src = svgUrl;
          });
          break;

        case "canvas":
          ctx.drawImage(element, 0, 0, canvasWidth, canvasHeight);
          break;

        case "video":
          if (element.readyState >= 2) {
            ctx.drawImage(element, 0, 0, canvasWidth, canvasHeight);
          } else {
            await new Promise((resolve) => {
              element.addEventListener(
                "loadeddata",
                () => {
                  ctx.drawImage(element, 0, 0, canvasWidth, canvasHeight);
                  resolve();
                },
                { once: true },
              );
            });
          }
          break;

        default:
          const computedStyle = window.getComputedStyle(element);
          const text = element.textContent || element.innerText || "Text";

          const originalFontSize = parseFloat(computedStyle.fontSize);
          const fontFamily = computedStyle.fontFamily;
          const fontWeight = computedStyle.fontWeight;
          const fontStyle = computedStyle.fontStyle;

          const canvasScale = 4;
          const canvasFontSize = originalFontSize * canvasScale;

          ctx.font = `${fontStyle} ${fontWeight} ${canvasFontSize}px ${fontFamily}`;
          ctx.fillStyle = options.particleColor || computedStyle.color;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";

          ctx.fillText(text, canvasWidth / 2, canvasHeight / 2);
          break;
      }
    } catch (error) {
      console.error("Error converting element to canvas:", error);
      ctx.fillStyle = "#333333";
      ctx.fillRect(
        canvasWidth / 4,
        canvasHeight / 4,
        canvasWidth / 2,
        canvasHeight / 2,
      );
    }

    return canvas;
  }

  /* --------------------------------------------------
   *  3D Model Loader
   * ------------------------------------------------*/
  async function loadModelGeometry(modelSrc, options) {
    return new Promise((resolve, reject) => {
      if (!GLTFLoader) {
        console.error("particlesGL: GLTFLoader is required for model loading.");
        return reject("Missing GLTFLoader. Required for 3D model support.");
      }

      const loader = new GLTFLoader();
      loader.load(
        modelSrc,
        (gltf) => {
          const positions = [];
          const box = new THREE.Box3().setFromObject(gltf.scene);
          const center = box.getCenter(new THREE.Vector3());
          const size = box.getSize(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z);
          const scale = options.modelScale / maxDim;

          gltf.scene.traverse((child) => {
            if (child.isMesh) {
              const geometry = child.geometry;
              const posAttr = geometry.attributes.position;
              const tempVertex = new THREE.Vector3();
              child.updateWorldMatrix(true, false);

              for (let i = 0; i < posAttr.count; i++) {
                tempVertex.fromBufferAttribute(posAttr, i);
                tempVertex.applyMatrix4(child.matrixWorld);

                tempVertex.sub(center);
                tempVertex.multiplyScalar(scale);

                positions.push(tempVertex.x, tempVertex.y, tempVertex.z);
              }
            }
          });

          if (positions.length === 0) {
            console.warn(`particlesGL: No mesh geometry found in ${modelSrc}`);
            return reject(`No mesh geometry found in ${modelSrc}`);
          }

          resolve(positions);
        },
        undefined,
        (error) => {
          console.error(
            `particlesGL: Failed to load 3D model from ${modelSrc}`,
            error,
          );
          reject(`Failed to load model: ${error}`);
        },
      );
    });
  }

  /* --------------------------------------------------
   *  Particle System Creation
   * ------------------------------------------------*/
  // Map unit polar dust into the live camera frustum so the cloud fills the board.
  function frustumScale(options) {
    const fov = (75 * Math.PI) / 180;
    const cameraZ = 1.15;
    const visH = 2 * Math.tan(fov / 2) * cameraZ;
    const fillAspect = Number(options.cloudFillAspect);
    const aspect =
      Number.isFinite(fillAspect) && fillAspect > 0.25
        ? fillAspect
        : 1 / Math.max(0.35, Number(options.cloudAspect) || 0.56);
    const visW = visH * aspect;
    const fill = Number(options.cloudFill);
    const f = Number.isFinite(fill) && fill > 0 ? fill : 1.14;
    return { sx: (visW / 2) * f, sy: (visH / 2) * f, visW, visH, aspect };
  }

  /**
   * OT sort-pair (Cuturi-0 approx / McCann coupling).
   * Reorder new ink samples to previous ink home order by sorting both on (y,x).
   * Equal-cardinality displacement interpolation → continuous slide morph.
   * Law: specs/theme/dust_scene_transition.t27 I13.
   */
  function pairInkHomes(oldOrig, prevAmb, newPos, newCol, useColor) {
    const nNew = Math.floor(newPos.length / 3);
    const nOld = Math.max(0, Math.floor((prevAmb || 0) / 3));
    if (nNew === 0) {
      return { positions: [], colors: [] };
    }
    const fresh = [];
    for (let i = 0; i < nNew; i++) {
      fresh.push({
        x: newPos[i * 3],
        y: newPos[i * 3 + 1],
        z: newPos[i * 3 + 2],
        r: useColor ? newCol[i * 3] : 0,
        g: useColor ? newCol[i * 3 + 1] : 0,
        b: useColor ? newCol[i * 3 + 2] : 0,
        k: newPos[i * 3 + 1] * 1000 + newPos[i * 3],
      });
    }
    fresh.sort((a, b) => a.k - b.k);
    if (!oldOrig || nOld === 0) {
      const positions = [];
      const colors = [];
      for (let i = 0; i < fresh.length; i++) {
        positions.push(fresh[i].x, fresh[i].y, fresh[i].z);
        if (useColor) colors.push(fresh[i].r, fresh[i].g, fresh[i].b);
      }
      return { positions, colors };
    }
    const prev = [];
    for (let i = 0; i < nOld; i++) {
      prev.push({
        i,
        x: oldOrig[i * 3],
        y: oldOrig[i * 3 + 1],
        k: oldOrig[i * 3 + 1] * 1000 + oldOrig[i * 3],
      });
    }
    prev.sort((a, b) => a.k - b.k);
    // I2: scrub dual-plate can spike nNew — hold nOld so count does not jump up.
    // Hard scene change (cloud→shelf, beat→beat) may shrink — follow nNew so we
    // do not pad-duplicate glyphs (ghost second title layer).
    const outCount = nNew > nOld ? nOld : nNew;
    const assigned = new Array(outCount);
    const nPair = Math.min(prev.length, fresh.length, outCount);
    for (let i = 0; i < nPair; i++) {
      assigned[i] = fresh[i];
    }
    for (let i = nPair; i < outCount; i++) {
      // Pad with evenly spaced fresh samples (or last) — same pool, new homes.
      const src = fresh.length
        ? fresh[Math.min(fresh.length - 1, Math.floor((i * fresh.length) / outCount))]
        : null;
      assigned[i] = src || {
        x: prev[i % prev.length].x,
        y: prev[i % prev.length].y,
        z: 0,
        r: 0,
        g: 0,
        b: 0,
      };
    }
    // Emit in previous particle order — spring path stays short (McCann coupling).
    const byOldOrder = new Array(nOld);
    for (let i = 0; i < nPair; i++) {
      byOldOrder[prev[i].i] = assigned[i];
    }
    const positions = [];
    const colors = [];
    for (let i = 0; i < nOld; i++) {
      const p =
        byOldOrder[i] ||
        assigned[i] ||
        (fresh.length ? fresh[i % fresh.length] : null);
      if (!p) continue;
      positions.push(p.x, p.y, p.z);
      if (useColor) colors.push(p.r, p.g, p.b);
    }
    return { positions, colors };
  }

  // Map a bake pixel into the SAME frustum the cloud fills — no tiny cropped strip.
  function pixelToFrustum(x, y, width, height, options) {
    const { visW, visH } = frustumScale(options);
    return {
      x: ((x - width / 2) / width) * visW,
      y: ((height / 2 - y) / height) * visH,
    };
  }

  // Cloud spawn: default disk, or galactic smoke (spiral arms + rings + clusters)
  // scaled to fill the current display frustum (living screen).
  // Spiral mass uses an exponential-disk radial PDF (galaxy RT models:
  // Bianchi 2003; Xilouris-style Sigma ~ e^{-r/rd}) — not a flat starfield.
  function scatterCloudPositions(positions, cloud, options) {
    const shape = String(options.cloudShape || "disk");
    const { sx, sy } = frustumScale(options);
    const depth = Math.max(sx, sy);
    if (shape !== "galaxy" && shape !== "nebula") {
      for (let i = 0; i < positions.length; i += 3) {
        const ang = Math.random() * Math.PI * 2;
        const rad = Math.sqrt(Math.random());
        positions[i] = Math.cos(ang) * rad * sx;
        positions[i + 1] = Math.sin(ang) * rad * sy;
        positions[i + 2] = (Math.random() - 0.5) * depth * 0.06;
      }
      return;
    }

    const arms = Math.max(2, Math.min(7, Number(options.cloudArms) || 3));
    const twist = Number.isFinite(Number(options.cloudTwist))
      ? Number(options.cloudTwist)
      : 2.7;
    // Disk scale length in unit space (mass piles toward the core).
    const rd = 0.34;
    const expRad = () => {
      let r;
      do {
        r = -rd * Math.log(1 - Math.random());
      } while (r > 1.12);
      return r;
    };
    // Unit-space galaxy + full-frustum field dust (reaches under glass tabs).
    for (let i = 0; i < positions.length; i += 3) {
      const pick = Math.random();
      let ux;
      let uy;
      let uz;
      if (pick < 0.24) {
        // Ambient starfield: fill the live rectangle, including under glass tabs.
        if (Math.random() < 0.38) {
          // Bias into the top / bottom chrome bands so tabs sit on dust.
          ux = (Math.random() * 2 - 1) * 1.1;
          uy = (Math.random() < 0.55 ? 1 : -1) * (0.72 + Math.random() * 0.38);
        } else {
          ux = (Math.random() * 2 - 1) * 1.1;
          uy = (Math.random() * 2 - 1) * 1.1;
        }
        uz = (Math.random() - 0.5) * 0.34;
      } else if (pick < 0.31) {
        // Bulge / nuclear dust — compact exponential core.
        const rad = 0.14 * Math.pow(Math.random(), 0.55);
        const ang = Math.random() * Math.PI * 2;
        ux = Math.cos(ang) * rad;
        uy = Math.sin(ang) * rad;
        uz = (Math.random() - 0.5) * 0.28;
      } else if (pick < 0.62) {
        // Spiral arms: log pitch + exponential radial mass + clumpy cores
        // (visual echo of clumpy ISM dust, not a physics claim).
        const arm = Math.floor(Math.random() * arms);
        const armBase = (arm / arms) * Math.PI * 2;
        const rad = Math.max(0.12, Math.min(1.05, expRad()));
        const t = Math.min(1, rad);
        const clump =
          Math.random() < 0.38 ? 0.018 * Math.sqrt(Math.random()) : 0;
        const ang =
          armBase +
          rad * twist +
          (Math.random() - 0.5) * (0.045 + 0.03 * t) +
          clump;
        const wobble =
          (Math.random() - 0.5) * (0.018 + (1 - t) * 0.012);
        ux = Math.cos(ang) * rad + Math.cos(ang + Math.PI / 2) * wobble;
        uy = Math.sin(ang) * rad + Math.sin(ang + Math.PI / 2) * wobble;
        uz = (Math.random() - 0.5) * (0.04 + t * 0.12);
      } else if (pick < 0.84) {
        // Disk rings with exponential weight toward inner rings.
        const ringIdx = Math.floor(Math.random() * Math.random() * 4);
        const ring = 0.26 + ringIdx * 0.2;
        const rad = ring + (Math.random() - 0.5) * 0.035;
        const ang = Math.random() * Math.PI * 2;
        if (Math.random() * Math.random() < 0.18) {
          const skip = 0.05 + Math.random() * 0.16;
          ux = Math.cos(ang) * Math.min(1.15, rad + skip);
          uy = Math.sin(ang) * Math.min(1.15, rad + skip);
        } else {
          ux = Math.cos(ang) * rad;
          uy = Math.sin(ang) * rad;
        }
        uz = (Math.random() - 0.5) * 0.09;
      } else if (pick < 0.93) {
        const rad = 0.88 + 0.55 * Math.pow(Math.random(), 0.45);
        const ang = Math.random() * Math.PI * 2;
        const ragged = 1 + (Math.random() - 0.5) * 0.3;
        ux = Math.cos(ang) * rad * ragged;
        uy = Math.sin(ang) * rad * ragged;
        uz = (Math.random() - 0.5) * 0.18;
      } else {
        // Turbulent dust clumps (Hopkins & Lee 2016 clustering feel).
        const cx = (Math.random() - 0.5) * 1.85;
        const cy = (Math.random() - 0.5) * 1.45;
        const cr = 0.02 + 0.1 * Math.sqrt(Math.random());
        const ca = Math.random() * Math.PI * 2;
        ux = cx + Math.cos(ca) * cr;
        uy = cy + Math.sin(ca) * cr;
        uz = (Math.random() - 0.5) * 0.22;
      }
      positions[i] = ux * sx;
      positions[i + 1] = uy * sy;
      positions[i + 2] = uz * depth;
    }
  }

  function driftCloudPositions(positions, options, nowMs, from = 0, to = -1) {
    let speed = Number.isFinite(Number(options.cloudDrift))
      ? Number(options.cloudDrift)
      : 0.00042;
    if (options._cloudPulseUntil && nowMs < options._cloudPulseUntil) {
      speed *= 2.4;
    }
    if (options._ambientDriftScale) speed *= options._ambientDriftScale;
    if (!(speed > 0)) return;
    const t = nowMs * 0.001;
    const hazeBreath = Number(options._hazeBreath) > 0 ? Number(options._hazeBreath) : 1;
    // Mild Brownian residual (small-grain thermal motion feel; Hirashita &
    // Yan / ISM dust dynamics) — keeps residual haze alive forever.
    const brown = 0.00016 * hazeBreath;
    const end = to < 0 ? positions.length : Math.min(to, positions.length);
    for (let i = from; i < end; i += 3) {
      const x = positions[i];
      const y = positions[i + 1];
      const r = Math.hypot(x, y) || 1e-6;
      const ang = Math.atan2(y, x) + speed * (0.55 + Math.min(r, 2) * 0.35);
      const breath =
        1 +
        Math.sin(t * 0.55 + r * 2.2 + i * 0.0007) * (0.012 * hazeBreath);
      const shear =
        Math.sin(t * 0.32 + ang * 2) * (0.0028 * hazeBreath) * Math.min(r, 2);
      // Soft lateral smoke wander — keeps haze alive without yanking ink.
      const smoke =
        Math.sin(t * 0.22 + i * 0.0011) * 0.0011 * hazeBreath;
      positions[i] =
        Math.cos(ang) * r * breath +
        Math.cos(ang) * shear +
        smoke +
        (Math.random() - 0.5) * brown;
      positions[i + 1] =
        Math.sin(ang) * r * breath +
        Math.sin(ang) * shear +
        smoke * 0.65 +
        (Math.random() - 0.5) * brown;
      positions[i + 2] +=
        Math.sin(t * 0.7 + r * 3 + i * 0.001) * (0.00035 * hazeBreath) +
        (Math.random() - 0.5) * brown * 0.4;
    }
  }

  async function createParticleSystem(element, options) {
    let particleData;
    const modelSrc = element.dataset.modelSrc;

    if (modelSrc) {
      try {
        const positions = await loadModelGeometry(modelSrc, options);
        particleData = { positions: positions, colors: [] };
      } catch (error) {
        console.error(
          `particlesGL: Could not process model ${modelSrc}.`,
          error,
        );
        const canvas = await elementToCanvas(element, options);
        particleData = { positions: [], colors: [] };
      }
    } else if (options.geometry) {
      particleData = { positions: options.geometry, colors: [] };
    } else {
      const canvas = await elementToCanvas(element, options);
      const ctx = canvas.getContext("2d");
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const tempPositions = [];
      const tempColors = [];

      const useColorSampling = options.particleColor === "sample";
      // Ambient dim (owner 2026-12-11 "слайды нечитабельны"): vertex colors are
      // ALWAYS built — ink rides (1,1,1), haze/stars use their optical-depth
      // dims — so the static reads faint without dimming the glyphs. Decoupled
      // from "sample" (bake ink arrives pre-dimmed there).
      const forceVertexColors = true;

      const isVideo = element.tagName.toLowerCase() === "video";
      const alphaThreshold = 128;
      const brightnessThreshold = 80;

      for (let y = 0; y < canvas.height; y += options.sampling) {
        for (let x = 0; x < canvas.width; x += options.sampling) {
          const i = (y * canvas.width + x) * 4;
          const r = imageData.data[i];
          const g = imageData.data[i + 1];
          const b = imageData.data[i + 2];
          const alpha = imageData.data[i + 3];

          let shouldCreateParticle = false;

          if (isVideo) {
            const brightness = r * 0.299 + g * 0.587 + b * 0.114;

            const maxColorComponent = Math.max(r, g, b);
            const hasSignificantColor = maxColorComponent > 50;

            shouldCreateParticle =
              brightness > brightnessThreshold && hasSignificantColor;
          } else {
            shouldCreateParticle = alpha > alphaThreshold;
          }

          if (shouldCreateParticle) {
            let xPos, yPos;

            const isTextCanvas = !["img", "svg", "canvas", "video"].includes(
              element.tagName.toLowerCase(),
            );

            // Always map into the living frustum so ANY drawing fills the display
            // the same way the stardust cloud does (factory morph, no crop strip).
            const mapped = pixelToFrustum(
              x,
              y,
              canvas.width,
              canvas.height,
              options,
            );
            xPos = mapped.x;
            yPos = mapped.y;

            tempPositions.push(xPos, yPos, 0);

            if (useColorSampling) {
              const colorR = r / 255;
              const colorG = g / 255;
              const colorB = b / 255;
              tempColors.push(colorR, colorG, colorB);
            } else {
              // Ink rides full white; dimming happens on the ambient only.
              tempColors.push(1, 1, 1);
            }
          }
        }
      }
      // Living haze + stars: soft optical-depth smoke behind the ink, plus
      // sparse star grains. Never fully clears after the drawing forms.
      // Wavelength mix echoes dust scattering (Witt & Gordon / Bianchi):
      // cool short-lambda haze deeper, warmer residual closer — feel only.
      const { sx, sy } = frustumScale(options);
      const inkCount = Math.floor(tempPositions.length / 3);
      const ambientN = Math.max(
        700,
        // 0.35 (owner 2026-12-11 "слайды нечитабельны"): 1.2 -> haze ~34% of
        // particles drowning glyphs; 0.6 still too noisy at 3.7px grain; 0.35
        // keeps depth cues, static reads as faint background. ("sample" vertex
        // colors were tried too: bake ink arrives pre-dimmed, text lost 8x.)
        Math.min(5600, Math.floor(inkCount * 0.35)),
      );
      const hazeN = Math.floor(ambientN * 0.62);
      const starN = ambientN - hazeN;
      // Soft filamentary smoke clumps (mid-field, optical-depth layers).
      for (let a = 0; a < hazeN; a++) {
        const clump = Math.floor(Math.random() * 9);
        const cx = ((clump % 3) - 1) * 0.52 + (Math.random() - 0.5) * 0.32;
        const cy =
          (Math.floor(clump / 3) - 1) * 0.38 + (Math.random() - 0.5) * 0.36;
        // Filament stretch — thin lanes, not round blobs.
        const stretch = 0.55 + Math.random() * 0.9;
        const spread = 0.06 + Math.random() * 0.22;
        const ang = Math.random() * Math.PI * 2;
        const rr = Math.pow(Math.random(), 0.7) * spread;
        const ux = Math.max(
          -1.12,
          Math.min(1.12, cx + Math.cos(ang) * rr * stretch),
        );
        const uy = Math.max(
          -1.05,
          Math.min(1.05, cy + Math.sin(ang) * rr * 0.72),
        );
        // Depth = optical-depth proxy: farther = thinner / cooler.
        const tau = Math.random();
        const z = -0.04 - tau * 0.16;
        tempPositions.push(ux * sx, uy * sy, z);
        if (useColorSampling || forceVertexColors) {
          const dim = 0.1 + (1 - tau) * 0.14 + Math.random() * 0.06;
          if (tau > 0.62) {
            // Deep cool silver-blue (short-lambda scatter feel).
            tempColors.push(dim * 0.74, dim * 0.86, dim * 1.1);
          } else if (tau > 0.28) {
            // Mid lunar silver.
            tempColors.push(dim * 0.88, dim * 0.93, dim * 1.02);
          } else {
            // Near warm residual (longer lambda less extinguished).
            tempColors.push(dim * 1.06, dim * 0.9, dim * 0.72);
          }
        }
      }
      // Distant star grains around / through the haze.
      for (let a = 0; a < starN; a++) {
        const edge = Math.random() < 0.42;
        const ux = (Math.random() * 2 - 1) * (edge ? 1.18 : 1.02);
        const uy = edge
          ? (Math.random() < 0.5 ? 1 : -1) * (0.48 + Math.random() * 0.62)
          : (Math.random() * 2 - 1) * 1.02;
        tempPositions.push(ux * sx, uy * sy, (Math.random() - 0.5) * 0.14);
        if (useColorSampling || forceVertexColors) {
          const dim = 0.28 + Math.random() * 0.24;
          // Sparse warm flecks among cool stars (wavelength mix).
          if (Math.random() < 0.18) {
            tempColors.push(dim * 1.08, dim * 0.94, dim * 0.78);
          } else {
            tempColors.push(dim * 0.88, dim * 0.94, dim * 1.05);
          }
        }
      }
      particleData = {
        positions: tempPositions,
        colors: tempColors,
        ambientStart: inkCount * 3,
      };
    }

    const { positions, colors } = particleData;
    const ambientStart =
      particleData.ambientStart != null
        ? particleData.ambientStart
        : positions.length;
    const originalPositions = positions.slice();
    const originalColors = [...colors];
    const cloud = options.cloud == null ? 1.05 : options.cloud;
    if (cloud > 0) {
      scatterCloudPositions(positions, cloud, options);
    }

    const useColorSampling =
      options.particleColor === "sample" && colors.length > 0;

    const geometry = new THREE.BufferGeometry();
    // Vertex colors: built whenever available (ink white / ambient dims).
    const hasColors = colors.length === positions.length && colors.length > 0;

    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3),
    );
    geometry.setAttribute(
      "originalPosition",
      new THREE.Float32BufferAttribute(originalPositions, 3),
    );

    if (hasColors) {
      geometry.setAttribute(
        "color",
        new THREE.Float32BufferAttribute(colors, 3),
      );
      geometry.setAttribute(
        "originalColor",
        new THREE.Float32BufferAttribute(originalColors, 3),
      );
    }

    const material = new THREE.PointsMaterial({
      size: options.particleSize,
      map: createCharacterSprite(options.character, options, hasColors),
      transparent: true,
      // Soft stars must survive; 0.5 alphaTest erased the ambient field.
      alphaTest: 0.12,
      sizeAttenuation: true,
      vertexColors: hasColors,
      depthWrite: false,
    });

    const particleSystem = new THREE.Points(geometry, material);
    particleSystem.userData = {
      options,
      useColorSampling,
      ambientStart,
    };

    return particleSystem;
  }

  function createCharacterSprite(character, options, useColorSampling = false) {
    const canvas = document.createElement("canvas");
    const size = 64;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = useColorSampling
      ? "#ffffff"
      : options.particleColor || "#8c8c8c";
    ctx.font = `${options.fontSize || 48}px ${
      options.fontFamily || "monospace"
    }`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(character, size / 2, size / 2);

    const texture = new THREE.CanvasTexture(canvas);
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    return texture;
  }

  /* --------------------------------------------------
   *  DOM Analysis Helper
   * ------------------------------------------------*/
  function getStackingProperties(element) {
    let zIndex = 0;
    let isFixed = false;
    let el = element;

    while (el && el !== document.body) {
      const style = window.getComputedStyle(el);
      const currentPosition = style.position;
      const currentZIndex = parseInt(style.zIndex, 10);

      if (currentPosition === "fixed") {
        isFixed = true;
      }

      if (currentPosition !== "static" && !isNaN(currentZIndex)) {
        zIndex = Math.max(zIndex, currentZIndex);
      }

      el = el.parentElement;
    }

    const style = window.getComputedStyle(element);
    const elementZIndex = parseInt(style.zIndex, 10);
    if (style.position !== "static" && !isNaN(elementZIndex)) {
      zIndex = Math.max(zIndex, elementZIndex);
    }

    return {
      position: isFixed ? "fixed" : "absolute",
      zIndex: zIndex,
      isFixedContext: isFixed,
    };
  }

  /* --------------------------------------------------
   *  Instance Management
   * ------------------------------------------------*/
  class ParticlesGLInstance {
    constructor(options, elements) {
      this.id = `particles-gl-${++instanceCounter}`;
      this.options = options;
      this.elements = elements;
      this.initialized = false;
    }

    async init() {
      if (this.initialized) return;

      if (!globalRenderer) {
        globalRenderer = new ParticlesGLRenderer();
        globalRenderer.startAnimation();
        setupGlobalResizeObserver();
      }

      for (let i = 0; i < this.elements.length; i++) {
        const element = this.elements[i];
        try {
          const particleSystem = await createParticleSystem(
            element,
            this.options,
          );
          const elementId = element.id || `element-${i}`;
          globalRenderer.addParticleSystem(
            this.id + "-" + elementId,
            particleSystem,
            element,
            this.options,
          );
        } catch (error) {
          console.error(
            "particlesGL: Failed to create particle system for element:",
            element,
            error,
          );
        }
      }

      this.initialized = true;
      activeInstances.set(this.id, this);

      if (this.options.on && this.options.on.init) {
        this.options.on.init(this);
      }
    }

    cleanup(keepTargetHidden = false) {
      if (!this.initialized) return;

      for (let i = 0; i < this.elements.length; i++) {
        const element = this.elements[i];
        const elementId = element.id || `element-${i}`;
        globalRenderer.removeParticleSystem(
          this.id + "-" + elementId,
          keepTargetHidden,
        );
      }

      activeInstances.delete(this.id);

      if (activeInstances.size === 0 && globalRenderer) {
        globalRenderer.dispose();
        globalRenderer = null;
        cleanupGlobalResizeObserver();
      }

      this.initialized = false;
    }

    updateOptions(newOptions) {
      const oldOptions = { ...this.options };
      this.options = { ...this.options, ...newOptions };

      const isVideo = this.elements.every(
        (el) => el.tagName.toLowerCase() === "video",
      );

      const reinitKeys = ["target", "geometry"];

      if (!isVideo) {
        reinitKeys.push("sampling", "particleSpacing");
      }

      const needsReinit = reinitKeys.some(
        (key) =>
          newOptions[key] !== undefined && newOptions[key] !== oldOptions[key],
      );

      if (needsReinit) {
        this.cleanup();
        setTimeout(() => this.init(), 100);
      } else {
        this.updateLiveProperties(newOptions, oldOptions);
      }
    }

    // Living screen: reshape the cloud to a new board aspect without tearing WebGL down.
    reflowCloud(opts = {}) {
      if (!this.initialized || !globalRenderer) return;
      this.options = { ...this.options, ...opts };
      const now = performance.now();
      for (let i = 0; i < this.elements.length; i++) {
        const element = this.elements[i];
        const elementId = element.id || `element-${i}`;
        const instanceId = this.id + "-" + elementId;
        const systemData = globalRenderer.particleSystems.get(instanceId);
        if (!systemData || !systemData.system || !systemData.system.geometry) {
          continue;
        }
        systemData.options = { ...systemData.options, ...opts };
        const held =
          systemData.cloudHoldUntil && now < systemData.cloudHoldUntil;
        const posAttr = systemData.system.geometry.attributes.position;
        if (!posAttr) continue;
        // Only reshape spawn while still in the opening cloud — never delay
        // the morph finale by extending cloudHold on every resize tick.
        if (held || opts.force) {
          const cloud =
            systemData.options.cloud == null ? 1.05 : systemData.options.cloud;
          scatterCloudPositions(posAttr.array, cloud, systemData.options);
          posAttr.needsUpdate = true;
          if (opts.pulse) {
            systemData.options._cloudPulseUntil = now + 480;
          }
        }
      }
    }

    updateLiveProperties(newOptions, oldOptions) {
      if (!globalRenderer) return;

      for (let i = 0; i < this.elements.length; i++) {
        const element = this.elements[i];
        const elementId = element.id || `element-${i}`;
        const instanceId = this.id + "-" + elementId;
        const systemData = globalRenderer.particleSystems.get(instanceId);

        if (systemData) {
          if (newOptions.displaceRadius !== undefined) {
            systemData.externalRadiusUpdate = true;
          }

          systemData.options = { ...systemData.options, ...newOptions };

          if (newOptions.videoUpdateRate !== undefined) {
            systemData.videoUpdateInterval = newOptions.videoUpdateRate;
          }

          const material = systemData.system.material;
          if (material) {
            if (newOptions.particleSize !== undefined) {
              material.size = newOptions.particleSize;
            }

            const characterChanged =
              newOptions.character !== undefined &&
              newOptions.character !== oldOptions.character;
            const fontChanged =
              (newOptions.fontSize !== undefined &&
                newOptions.fontSize !== oldOptions.fontSize) ||
              (newOptions.fontFamily !== undefined &&
                newOptions.fontFamily !== oldOptions.fontFamily);
            const colorChanged =
              newOptions.particleColor !== undefined &&
              newOptions.particleColor !== oldOptions.particleColor;

            if (characterChanged || fontChanged || colorChanged) {
              const useColorSampling = this.options.particleColor === "sample";
              const wasColorSampling = oldOptions.particleColor === "sample";

              const oldMap = material.map;
              material.map = createCharacterSprite(
                this.options.character,
                this.options,
                useColorSampling,
              );
              if (oldMap) oldMap.dispose();

              material.vertexColors = useColorSampling;

              if (useColorSampling !== wasColorSampling) {
                material.needsUpdate = true;
              }
            }
          }
        }
      }
    }

    createCharacterSprite(character, options, useColorSampling = false) {
      const canvas = document.createElement("canvas");
      const size = 64;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");

      ctx.fillStyle = useColorSampling
        ? "#ffffff"
        : options.particleColor || "#8c8c8c";
      ctx.font = `${options.fontSize || 48}px ${
        options.fontFamily || "monospace"
      }`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(character, size / 2, size / 2);

      const texture = new THREE.CanvasTexture(canvas);
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      return texture;
    }
  }

  /* --------------------------------------------------
   *  Global Resize Observer
   * ------------------------------------------------*/
  function setupGlobalResizeObserver() {
    if (resizeObserver) return;

    let lastWidth = window.innerWidth;
    let lastHeight = window.innerHeight;
    let lastDevicePixelRatio = window.devicePixelRatio;

    const isMobile =
      /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
        navigator.userAgent,
      ) ||
      ("ontouchstart" in window && window.innerWidth < 1024);

    const handleResize = () => {
      if (resizeDebounceTimer) {
        clearTimeout(resizeDebounceTimer);
      }

      resizeDebounceTimer = setTimeout(() => {
        const currentWidth = window.innerWidth;
        const currentHeight = window.innerHeight;
        const currentDevicePixelRatio = window.devicePixelRatio;
        const vv = window.visualViewport;
        const vvW = vv ? vv.width : currentWidth;
        const vvH = vv ? vv.height : currentHeight;

        const widthChanged = Math.abs(currentWidth - lastWidth) > 8;
        const heightChanged = Math.abs(currentHeight - lastHeight) > 8;
        const pixelRatioChanged =
          currentDevicePixelRatio !== lastDevicePixelRatio;

        if (widthChanged || heightChanged || pixelRatioChanged) {
          const aspect = Math.max(0.35, vvW / Math.max(vvH, 1));
          for (const [, instance] of activeInstances) {
            if (instance && instance.initialized && instance.reflowCloud) {
              // Prefer soft reflow (living screen) over full WebGL teardown.
              instance.reflowCloud({
                cloudFillAspect: aspect,
                pulse: true,
              });
            }
          }

          lastWidth = currentWidth;
          lastHeight = currentHeight;
          lastDevicePixelRatio = currentDevicePixelRatio;
        }
      }, 120);
    };

    const handleOrientationChange = () => {
      setTimeout(() => {
        handleResize();
      }, isMobile ? 400 : 120);
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("orientationchange", handleOrientationChange);
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", handleResize);
      window.visualViewport.addEventListener("scroll", handleResize);
    }

    resizeObserver = {
      handleResize,
      handleOrientationChange,
      isMobile,
      visualViewport: !!window.visualViewport,
    };
  }

  function cleanupGlobalResizeObserver() {
    if (resizeObserver) {
      window.removeEventListener("resize", resizeObserver.handleResize);
      window.removeEventListener(
        "orientationchange",
        resizeObserver.handleOrientationChange,
      );
      if (resizeObserver.visualViewport && window.visualViewport) {
        window.visualViewport.removeEventListener(
          "resize",
          resizeObserver.handleResize,
        );
        window.visualViewport.removeEventListener(
          "scroll",
          resizeObserver.handleResize,
        );
      }

      resizeObserver = null;
    }

    if (resizeDebounceTimer) {
      clearTimeout(resizeDebounceTimer);
      resizeDebounceTimer = null;
    }
  }

  /* --------------------------------------------------
   *  Public API
   * ------------------------------------------------*/
  const particlesGL = function (userOptions = {}) {
    const defaults = {
      target: ".particlesGL",
      character: "•",
      particleSize: 0.015,
      particleSpacing: 0.002,
      particleColor: "sample",
      sampling: 4,
      tilt: false,
      tiltFactor: 0.2,
      tiltSpeed: 0.05,
      displaceStrength: 0.6,
      displaceRadius: 0.1,
      velocityInfluence: 0.3,
      returnSpeed: 0.05,
      cloud: 1.05,
      cloudShape: "disk",
      cloudArms: 3,
      cloudTwist: 2.55,
      cloudAspect: 0.56,
      cloudFill: 1.14,
      cloudFillAspect: 16 / 9,
      cloudDrift: 0.00042,
      fontSize: 48,
      fontFamily: "monospace",
      videoUpdateRate: 100,
      modelScale: 1,
      geometry: null,
      on: {},
    };

    const options = { ...defaults, ...userOptions };

    const elements = document.querySelectorAll(options.target);
    if (elements.length === 0) {
      console.error(
        `particlesGL: No elements found with selector "${options.target}"`,
      );
      return null;
    }

    const instance = new ParticlesGLInstance(options, Array.from(elements));

    instance.init();

    return {
      init: () => instance.init(),
      cleanup: () => instance.cleanup(),
      updateOptions: (newOptions) => instance.updateOptions(newOptions),
      reflowCloud: (opts) => instance.reflowCloud(opts),
      options: instance.options,
    };
  };

  return particlesGL;
})();

export default particlesGL;
