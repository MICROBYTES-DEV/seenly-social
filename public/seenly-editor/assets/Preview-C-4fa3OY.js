const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./index-C_62tb0o.js","./index-DXMqAQce.js","./index-GXGTFKWS.css"])))=>i.map(i=>d[i]);
import { kh as createLucideIcon, kA as WebGLRenderer, kB as Scene, kC as OrthographicCamera, kD as AmbientLight, kE as DirectionalLight, kF as CanvasTexture, kG as AdditiveBlending, kH as NormalBlending, kI as SubtractiveBlending, kJ as MultiplyBlending, kK as MeshBasicMaterial, kL as DoubleSide, kM as PlaneGeometry, kN as Mesh, kO as Group, kP as TextGeometry, kQ as MeshStandardMaterial, kR as Color, kS as IcosahedronGeometry, kT as CylinderGeometry, kU as ConeGeometry, kV as TorusGeometry, kW as SphereGeometry, kX as BoxGeometry, kY as Material, kZ as FontLoader, k_ as getTransitionBridge, jS as getBackgroundRemovalEngine, k$ as getEffectsBridge, as as isNeutralColorGrading, av as AnimationEngine, cf as textAnimationEngine, cd as titleEngine, ki as reactExports, kg as jsxRuntimeExports, kq as ToolcraftButton, kw as ToolcraftIconButton, ks as X, kt as Check, ka as generateBezierPath, l0 as React, kf as getParticleEngine, l1 as BufferGeometry, l2 as BufferAttribute, l3 as PointsMaterial, l4 as Points, l5 as ToolcraftCard, ku as LoaderCircle, kj as ToolcraftText, l6 as CircleX, l7 as Clock, bJ as getPreviewAudioEffects, bL as splitProfileAwareNoiseReductionEffects, bH as initializeAudioEffectsEngine, bN as resolveClipAudioEffects, bO as resolveClipVolumeAutomation, l8 as useThemeStore, km as useProjectStore, l9 as useEngineStore, la as useUIStore, c_ as MotionRenderer, b$ as getRealtimeAudioGraph, aF as getSpeedEngine, bz as getTrackTransitionAudioFades, aT as getVidstabEngine, c8 as getMasterClock, lb as Move, lc as Play, ld as Monitor, b2 as RendererFactory, b0 as isWebGPUSupported, jV as getPersonSegmentationEngine, kk as __vitePreload, aR as getStabilizedTransform, jW as createMotionAwareOcclusionMask } from './index-DXMqAQce.js';
import { C as CircleCheckBig, u as useTimelineStore, g as getRenderBridge, M as Minimize2 } from './ErrorBoundary-D6mHIV-g.js';
import { r as renderAnimatedCaption } from './particle-presets-BTTfrv3S.js';
import { M as Maximize2, u as useProcessingStore, T as ToolcraftProgressBar, P as PROCESSING_TYPE_LABELS } from './InspectorPanel-Cn_VNogs.js';
import { S as SkipBack, a as SkipForward } from './skip-forward-DdtUnTOE.js';
import { P as Pause, V as VolumeX, b as Volume2, Z as ZoomIn } from './ShaderPreviewBrowser-it_lr6XO.js';
import { M as Magnet } from './magnet-By_YOr6Z.js';
import './compression-C5lL3E1R.js';
import './Icon-DVVdjQU3.js';

/**
 * @license lucide-react v0.555.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */


const __iconNode = [
  ["rect", { width: "20", height: "16", x: "2", y: "4", rx: "2", key: "18n3k1" }],
  ["path", { d: "M12 9v11", key: "1fnkrn" }],
  ["path", { d: "M2 9h13a2 2 0 0 1 2 2v9", key: "11z3ex" }]
];
const Proportions = createLucideIcon("proportions", __iconNode);

const DEFAULT_TRANSFORM = {
  position: { x: 0, y: 0 },
  scale: { x: 1, y: 1 },
  rotation: 0,
  opacity: 1,
  anchor: { x: 0.5, y: 0.5 },
  borderRadius: 0,
  fitMode: "contain"
};

const formatTime = (timeInSeconds) => {
  const minutes = Math.floor(timeInSeconds / 60);
  const seconds = Math.floor(timeInSeconds % 60);
  const ms = Math.floor(timeInSeconds % 1 * 100);
  return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}:${ms.toString().padStart(2, "0")}`;
};

const FONT_CACHE = /* @__PURE__ */ new Map();
const FONT_LOADING = /* @__PURE__ */ new Map();
const DEFAULT_3D_FONT_URL = "/fonts/helvetiker_regular.typeface.json";
const DEFAULT_3D_BOLD_FONT_URL = "/fonts/helvetiker_bold.typeface.json";
function darkenHex(hex, amount) {
  let h = hex.replace("#", "");
  if (h.length === 3) {
    h = h.split("").map((c) => c + c).join("");
  }
  if (h.length !== 6) return hex;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const factor = Math.max(0, 1 - amount);
  const dr = Math.round(r * factor);
  const dg = Math.round(g * factor);
  const db = Math.round(b * factor);
  return `#${dr.toString(16).padStart(2, "0")}${dg.toString(16).padStart(2, "0")}${db.toString(16).padStart(2, "0")}`;
}
function pick3DFontUrl(textClip) {
  const fw = textClip.style.fontWeight;
  const isBold = fw === "bold" || typeof fw === "number" && fw >= 600;
  return isBold ? DEFAULT_3D_BOLD_FONT_URL : DEFAULT_3D_FONT_URL;
}
function get3DFont(url, onReady) {
  const cached = FONT_CACHE.get(url);
  if (cached) return cached;
  if (!FONT_LOADING.has(url)) {
    const loader = new FontLoader();
    const promise = new Promise((resolve, reject) => {
      loader.load(
        url,
        (font) => {
          FONT_CACHE.set(url, font);
          FONT_LOADING.delete(url);
          if (onReady) onReady();
          resolve(font);
        },
        void 0,
        (err) => {
          FONT_LOADING.delete(url);
          reject(err);
        }
      );
    });
    FONT_LOADING.set(url, promise);
    promise.catch(() => {
    });
  }
  return void 0;
}
const BLEND_MODE_MAP = {
  normal: NormalBlending,
  multiply: MultiplyBlending,
  screen: AdditiveBlending,
  overlay: NormalBlending,
  // Approximated as normal
  darken: NormalBlending,
  // Approximated as normal
  lighten: AdditiveBlending,
  "color-dodge": AdditiveBlending,
  "color-burn": MultiplyBlending,
  "hard-light": NormalBlending,
  // Approximated as normal
  "soft-light": NormalBlending,
  // Approximated as normal
  difference: SubtractiveBlending,
  exclusion: SubtractiveBlending,
  hue: NormalBlending,
  // Approximated as normal
  saturation: NormalBlending,
  // Approximated as normal
  color: NormalBlending,
  // Approximated as normal
  luminosity: NormalBlending,
  // Approximated as normal
  add: AdditiveBlending,
  "linear-dodge": AdditiveBlending
};
class ThreeJSLayerRenderer {
  scene;
  camera;
  renderer;
  _canvas;
  constructor(width, height) {
    this._canvas = document.createElement("canvas");
    this._canvas.width = width;
    this._canvas.height = height;
    this.renderer = new WebGLRenderer({
      canvas: this._canvas,
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true
      // Enables readPixels for canvas capture
    });
    this.renderer.setSize(width, height);
    this.renderer.setClearColor(0, 0);
    this.scene = new Scene();
    const aspect = width / height;
    const frustumSize = height;
    this.camera = new OrthographicCamera(
      -frustumSize * aspect / 2,
      frustumSize * aspect / 2,
      frustumSize / 2,
      -frustumSize / 2,
      0.1,
      2e3
    );
    this.camera.position.z = 1e3;
    const ambient = new AmbientLight(16777215, 0.7);
    this.scene.add(ambient);
    const directional = new DirectionalLight(16777215, 0.6);
    directional.position.set(0.5, 1, 1).normalize().multiplyScalar(500);
    this.scene.add(directional);
  }
  /** Callback the host can register so we can request a re-render
   *  when a 3D font has finished loading. */
  _onFontReady = null;
  setFontReadyCallback(cb) {
    this._onFontReady = cb;
  }
  resize(width, height) {
    this._canvas.width = width;
    this._canvas.height = height;
    this.renderer.setSize(width, height);
    const aspect = width / height;
    const frustumSize = height;
    this.camera.left = -frustumSize * aspect / 2;
    this.camera.right = frustumSize * aspect / 2;
    this.camera.top = frustumSize / 2;
    this.camera.bottom = -frustumSize / 2;
    this.camera.updateProjectionMatrix();
  }
  createTextTexture(textClip, _canvasWidth, _canvasHeight) {
    const textCanvas = document.createElement("canvas");
    textCanvas.width = _canvasWidth;
    textCanvas.height = _canvasHeight;
    const ctx = textCanvas.getContext("2d");
    ctx.clearRect(0, 0, _canvasWidth, _canvasHeight);
    const style = textClip.style;
    const fontWeight = typeof style.fontWeight === "number" ? style.fontWeight : style.fontWeight === "bold" ? 700 : 400;
    ctx.font = `${style.fontStyle} ${fontWeight} ${style.fontSize}px "${style.fontFamily}"`;
    ctx.fillStyle = style.color;
    ctx.textAlign = style.textAlign;
    ctx.textBaseline = "middle";
    if (style.shadowColor && style.shadowBlur) {
      ctx.shadowColor = style.shadowColor;
      ctx.shadowBlur = style.shadowBlur;
      ctx.shadowOffsetX = style.shadowOffsetX || 0;
      ctx.shadowOffsetY = style.shadowOffsetY || 0;
    }
    if (style.strokeColor && style.strokeWidth) {
      ctx.strokeStyle = style.strokeColor;
      ctx.lineWidth = style.strokeWidth;
    }
    const lines = textClip.text.split("\n");
    const lineHeight = style.fontSize * style.lineHeight;
    lines.forEach((line, index) => {
      const y = _canvasHeight / 2 + (index - (lines.length - 1) / 2) * lineHeight;
      if (style.strokeColor && style.strokeWidth) {
        ctx.strokeText(line, _canvasWidth / 2, y);
      }
      ctx.fillText(line, _canvasWidth / 2, y);
    });
    const texture = new CanvasTexture(textCanvas);
    texture.needsUpdate = true;
    return texture;
  }
  applyTransform(mesh, transform, _canvasWidth, _canvasHeight) {
    const posX = (transform.position.x - 0.5) * _canvasWidth;
    const posY = -(transform.position.y - 0.5) * _canvasHeight;
    mesh.position.set(posX, posY, 0);
    mesh.scale.set(transform.scale.x, transform.scale.y, 1);
    mesh.rotation.z = transform.rotation * Math.PI / 180;
    if (transform.rotate3d) {
      mesh.rotation.x = transform.rotate3d.x * Math.PI / 180;
      mesh.rotation.y = transform.rotate3d.y * Math.PI / 180;
      mesh.rotation.z += transform.rotate3d.z * Math.PI / 180;
    }
    if (transform.perspective) {
      this.camera.position.z = transform.perspective;
      this.camera.updateProjectionMatrix();
    }
  }
  applyBlendMode(material, blendMode, blendOpacity) {
    material.blending = BLEND_MODE_MAP[blendMode] || NormalBlending;
    material.opacity = (blendOpacity ?? 100) / 100;
    material.transparent = true;
  }
  renderTextClip(textClip, _canvasWidth, _canvasHeight) {
    if (textClip.text3d?.enabled) {
      const fontUrl = pick3DFontUrl(textClip);
      const font = get3DFont(fontUrl, () => {
        if (this._onFontReady) this._onFontReady();
      });
      if (font) {
        const mesh2 = this.buildText3DMesh(
          textClip,
          font,
          _canvasWidth,
          _canvasHeight
        );
        if (mesh2) return mesh2;
      }
    }
    const texture = this.createTextTexture(
      textClip,
      _canvasWidth,
      _canvasHeight
    );
    const material = new MeshBasicMaterial({
      map: texture,
      transparent: true,
      opacity: textClip.transform.opacity,
      side: DoubleSide
    });
    this.applyBlendMode(
      material,
      textClip.blendMode || "normal",
      textClip.blendOpacity ?? 100
    );
    const geometry = new PlaneGeometry(_canvasWidth, _canvasHeight);
    const mesh = new Mesh(geometry, material);
    this.applyTransform(mesh, textClip.transform, _canvasWidth, _canvasHeight);
    return mesh;
  }
  /**
   * Build a 3D-extruded text Group sized to match the host canvas.
   * Returns null on geometry/font errors (caller falls back to 2D).
   */
  buildText3DMesh(textClip, font, canvasWidth, canvasHeight) {
    try {
      const settings = textClip.text3d;
      const fontSize = textClip.style.fontSize;
      const depth = Math.max(1, settings.depth);
      const bevelEnabled = settings.bevelThickness > 0 || settings.bevelSize > 0;
      const lines = textClip.text.split("\n");
      const lineHeight = fontSize * textClip.style.lineHeight;
      const group = new Group();
      lines.forEach((line, index) => {
        if (!line) return;
        const geometry = new TextGeometry(line, {
          font,
          size: fontSize,
          depth,
          curveSegments: 4,
          bevelEnabled,
          bevelThickness: settings.bevelThickness,
          bevelSize: settings.bevelSize,
          bevelSegments: Math.max(1, settings.bevelSegments),
          bevelOffset: 0
        });
        geometry.computeBoundingBox();
        const bbox = geometry.boundingBox;
        const textWidth = bbox ? bbox.max.x - bbox.min.x : 0;
        let xOffset = 0;
        if (textClip.style.textAlign === "center") {
          xOffset = -textWidth / 2;
        } else if (textClip.style.textAlign === "right") {
          xOffset = -textWidth;
        }
        geometry.translate(
          xOffset,
          -index * lineHeight + (lines.length - 1) * lineHeight / 2,
          -depth / 2
        );
        const front = settings.frontColor ?? textClip.style.color;
        const side = settings.sideColor ?? darkenHex(front, 0.6);
        let frontMat;
        let sideMat;
        if (settings.material === "physical") {
          frontMat = new MeshStandardMaterial({
            color: new Color(front),
            metalness: settings.metalness ?? 0.4,
            roughness: settings.roughness ?? 0.45
          });
          sideMat = new MeshStandardMaterial({
            color: new Color(side),
            metalness: settings.metalness ?? 0.4,
            roughness: settings.roughness ?? 0.45
          });
        } else {
          frontMat = new MeshBasicMaterial({
            color: new Color(front)
          });
          sideMat = new MeshBasicMaterial({
            color: new Color(side)
          });
        }
        const mesh = new Mesh(geometry, [frontMat, sideMat]);
        group.add(mesh);
      });
      this.applyTransform(group, textClip.transform, canvasWidth, canvasHeight);
      group.traverse((obj) => {
        if (obj instanceof Mesh) {
          const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of materials) {
            m.transparent = true;
            m.opacity = textClip.transform.opacity;
          }
        }
      });
      return group;
    } catch (err) {
      console.error("[ThreeJSLayerRenderer] 3D text build failed:", err);
      return null;
    }
  }
  createCanvasTexture(renderFn, width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    renderFn(ctx);
    const texture = new CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }
  /**
   * Build a 3D-primitive mesh (cube / sphere / torus / cone / etc.)
   * sized relative to the host canvas. Honors transform (including
   * rotate3d) and fill color; uses MeshStandardMaterial when the user
   * has selected a "physical" material kind so scene lights show.
   */
  buildShape3DMesh(shapeClip, canvasWidth, canvasHeight) {
    const { shapeType, style, transform } = shapeClip;
    const baseSize = Math.min(canvasWidth, canvasHeight) * 0.15;
    let geometry;
    switch (shapeType) {
      case "mesh-cube":
        geometry = new BoxGeometry(baseSize, baseSize, baseSize);
        break;
      case "mesh-sphere":
        geometry = new SphereGeometry(baseSize / 2, 32, 32);
        break;
      case "mesh-torus":
        geometry = new TorusGeometry(
          baseSize / 2,
          baseSize / 6,
          16,
          48
        );
        break;
      case "mesh-cone":
        geometry = new ConeGeometry(baseSize / 2, baseSize, 32);
        break;
      case "mesh-cylinder":
        geometry = new CylinderGeometry(
          baseSize / 2,
          baseSize / 2,
          baseSize,
          32
        );
        break;
      case "mesh-icosahedron":
        geometry = new IcosahedronGeometry(baseSize / 2, 0);
        break;
      default:
        return null;
    }
    const color = style.fill?.color ?? "#3b82f6";
    const mat3d = style.material3d;
    const kind = mat3d?.kind ?? "physical";
    const material = kind === "physical" ? new MeshStandardMaterial({
      color: new Color(color),
      metalness: mat3d?.metalness ?? 0.3,
      roughness: mat3d?.roughness ?? 0.5,
      transparent: true,
      opacity: transform.opacity
    }) : new MeshBasicMaterial({
      color: new Color(color),
      transparent: true,
      opacity: transform.opacity
    });
    const mesh = new Mesh(geometry, material);
    this.applyTransform(mesh, transform, canvasWidth, canvasHeight);
    return mesh;
  }
  renderShapeClip(shapeClip, canvasWidth, canvasHeight) {
    const { shapeType, style, transform } = shapeClip;
    if (shapeType.startsWith("mesh-")) {
      return this.buildShape3DMesh(shapeClip, canvasWidth, canvasHeight);
    }
    const texture = this.createCanvasTexture(
      (ctx) => {
        const posX = transform.position.x * canvasWidth;
        const posY = transform.position.y * canvasHeight;
        ctx.translate(posX, posY);
        ctx.scale(transform.scale.x, transform.scale.y);
        if (style.shadow?.blur && style.shadow.blur > 0) {
          ctx.shadowColor = style.shadow.color || "#000000";
          ctx.shadowBlur = style.shadow.blur;
          ctx.shadowOffsetX = style.shadow.offsetX || 0;
          ctx.shadowOffsetY = style.shadow.offsetY || 0;
        }
        const baseSize = Math.min(canvasWidth, canvasHeight);
        const shapeSize = baseSize * 0.15;
        const halfSize = shapeSize / 2;
        const strokeScale = baseSize / 1080;
        ctx.fillStyle = style.fill?.color || "#3b82f6";
        ctx.strokeStyle = style.stroke?.color || "#1d4ed8";
        ctx.lineWidth = (style.stroke?.width || 2) * strokeScale;
        if (style.stroke?.dashArray && style.stroke.dashArray.length > 0) {
          ctx.setLineDash(style.stroke.dashArray);
        }
        ctx.beginPath();
        switch (shapeType) {
          case "rectangle": {
            const radius = style.cornerRadius || 0;
            if (radius > 0) {
              ctx.roundRect(
                -halfSize,
                -halfSize,
                shapeSize,
                shapeSize,
                Math.min(radius, halfSize)
              );
            } else {
              ctx.rect(-halfSize, -halfSize, shapeSize, shapeSize);
            }
            break;
          }
          case "circle":
          case "ellipse": {
            ctx.ellipse(0, 0, halfSize, halfSize, 0, 0, Math.PI * 2);
            break;
          }
          case "triangle": {
            ctx.moveTo(0, -halfSize);
            ctx.lineTo(halfSize, halfSize);
            ctx.lineTo(-halfSize, halfSize);
            ctx.closePath();
            break;
          }
          case "star": {
            const outerRadius = halfSize;
            const innerRadius = halfSize * 0.4;
            const points = 5;
            for (let i = 0; i < points * 2; i++) {
              const radius = i % 2 === 0 ? outerRadius : innerRadius;
              const angle = i * Math.PI / points - Math.PI / 2;
              const x = Math.cos(angle) * radius;
              const y = Math.sin(angle) * radius;
              if (i === 0) {
                ctx.moveTo(x, y);
              } else {
                ctx.lineTo(x, y);
              }
            }
            ctx.closePath();
            break;
          }
          case "polygon": {
            const sides = 6;
            for (let i = 0; i < sides; i++) {
              const angle = i * 2 * Math.PI / sides - Math.PI / 2;
              const x = Math.cos(angle) * halfSize;
              const y = Math.sin(angle) * halfSize;
              if (i === 0) {
                ctx.moveTo(x, y);
              } else {
                ctx.lineTo(x, y);
              }
            }
            ctx.closePath();
            break;
          }
          case "line": {
            ctx.moveTo(-halfSize, 0);
            ctx.lineTo(halfSize, 0);
            break;
          }
        }
        if (style.fill?.color && shapeType !== "line") {
          ctx.fill();
        }
        if (style.stroke?.width && style.stroke.width > 0) {
          ctx.stroke();
        }
      },
      canvasWidth,
      canvasHeight
    );
    const material = new MeshBasicMaterial({
      map: texture,
      transparent: true,
      opacity: transform.opacity,
      side: DoubleSide
    });
    this.applyBlendMode(
      material,
      shapeClip.blendMode || "normal",
      shapeClip.blendOpacity ?? 100
    );
    const geometry = new PlaneGeometry(canvasWidth, canvasHeight);
    const mesh = new Mesh(geometry, material);
    this.applyTransform(mesh, transform, canvasWidth, canvasHeight);
    return mesh;
  }
  renderSVGClip(svgClip, canvasWidth, canvasHeight) {
    const { svgContent, transform, viewBox } = svgClip;
    const texture = this.createCanvasTexture(
      (ctx) => {
        const img = new Image();
        const blob = new Blob([svgContent], { type: "image/svg+xml" });
        img.src = URL.createObjectURL(blob);
        if (img.complete && img.naturalWidth > 0) {
          const posX = transform.position.x * canvasWidth;
          const posY = transform.position.y * canvasHeight;
          ctx.translate(posX, posY);
          ctx.scale(transform.scale.x, transform.scale.y);
          const svgWidth = viewBox?.width || 200;
          const svgHeight = viewBox?.height || 200;
          ctx.drawImage(
            img,
            -svgWidth / 2,
            -svgHeight / 2,
            svgWidth,
            svgHeight
          );
        }
        URL.revokeObjectURL(img.src);
      },
      canvasWidth,
      canvasHeight
    );
    const material = new MeshBasicMaterial({
      map: texture,
      transparent: true,
      opacity: transform.opacity,
      side: DoubleSide
    });
    this.applyBlendMode(
      material,
      svgClip.blendMode || "normal",
      svgClip.blendOpacity ?? 100
    );
    const geometry = new PlaneGeometry(canvasWidth, canvasHeight);
    const mesh = new Mesh(geometry, material);
    this.applyTransform(mesh, transform, canvasWidth, canvasHeight);
    return mesh;
  }
  renderStickerClip(stickerClip, canvasWidth, canvasHeight) {
    const { imageUrl, transform } = stickerClip;
    const texture = this.createCanvasTexture(
      (ctx) => {
        const img = new Image();
        img.src = imageUrl;
        if (img.complete && img.naturalWidth > 0) {
          const posX = transform.position.x * canvasWidth;
          const posY = transform.position.y * canvasHeight;
          ctx.translate(posX, posY);
          ctx.scale(transform.scale.x, transform.scale.y);
          ctx.drawImage(
            img,
            -img.naturalWidth / 2,
            -img.naturalHeight / 2,
            img.naturalWidth,
            img.naturalHeight
          );
        }
      },
      canvasWidth,
      canvasHeight
    );
    const material = new MeshBasicMaterial({
      map: texture,
      transparent: true,
      opacity: transform.opacity,
      side: DoubleSide
    });
    this.applyBlendMode(
      material,
      stickerClip.blendMode || "normal",
      stickerClip.blendOpacity ?? 100
    );
    const geometry = new PlaneGeometry(canvasWidth, canvasHeight);
    const mesh = new Mesh(geometry, material);
    this.applyTransform(mesh, transform, canvasWidth, canvasHeight);
    return mesh;
  }
  render() {
    this.renderer.render(this.scene, this.camera);
    return this._canvas;
  }
  clear() {
    while (this.scene.children.length > 0) {
      const object = this.scene.children[0];
      this.scene.remove(object);
      if (object instanceof Mesh) {
        object.geometry.dispose();
        if (object.material instanceof Material) {
          object.material.dispose();
        }
      }
    }
    this.renderer.clear();
  }
  dispose() {
    this.clear();
    this.renderer.dispose();
  }
  getScene() {
    return this.scene;
  }
  get canvas() {
    return this._canvas;
  }
}

let lastEffectsLogTime = 0;
let threeJSRenderer = null;
const animationEngine = new AnimationEngine();
const DEFAULT_EMPHASIS_STATE = {
  opacity: 1,
  scale: 1,
  scaleX: 1,
  scaleY: 1,
  offsetX: 0,
  offsetY: 0,
  rotation: 0
};
const applyEmphasisAnimation = (animation, time) => {
  const { type, speed, intensity, loop, startTime, animationDuration } = animation;
  const animStart = startTime ?? 0;
  if (time < animStart) {
    return DEFAULT_EMPHASIS_STATE;
  }
  if (animationDuration !== void 0 && animationDuration > 0) {
    const animEnd = animStart + animationDuration;
    if (time > animEnd) {
      return DEFAULT_EMPHASIS_STATE;
    }
  }
  const adjustedTime = time - animStart;
  const cycleTime = loop ? adjustedTime * speed % 1 : Math.min(adjustedTime * speed, 1);
  const t = cycleTime * Math.PI * 2;
  switch (type) {
    case "pulse": {
      const pulseScale = 1 + Math.sin(t) * 0.1 * intensity;
      return {
        opacity: 1,
        scale: pulseScale,
        scaleX: 1,
        scaleY: 1,
        offsetX: 0,
        offsetY: 0,
        rotation: 0
      };
    }
    case "shake": {
      const shakeX = Math.sin(t * 5) * 0.02 * intensity;
      const shakeY = Math.cos(t * 5) * 0.02 * intensity;
      return {
        opacity: 1,
        scale: 1,
        scaleX: 1,
        scaleY: 1,
        offsetX: shakeX,
        offsetY: shakeY,
        rotation: 0
      };
    }
    case "bounce": {
      const bounceY = Math.abs(Math.sin(t)) * -0.05 * intensity;
      return {
        opacity: 1,
        scale: 1,
        scaleX: 1,
        scaleY: 1,
        offsetX: 0,
        offsetY: bounceY,
        rotation: 0
      };
    }
    case "float": {
      const floatY = Math.sin(t) * 0.03 * intensity;
      return {
        opacity: 1,
        scale: 1,
        scaleX: 1,
        scaleY: 1,
        offsetX: 0,
        offsetY: floatY,
        rotation: 0
      };
    }
    case "spin": {
      const spinRotation = cycleTime * 360 * intensity;
      return {
        opacity: 1,
        scale: 1,
        scaleX: 1,
        scaleY: 1,
        offsetX: 0,
        offsetY: 0,
        rotation: spinRotation
      };
    }
    case "flash": {
      const flashOpacity = 0.5 + Math.abs(Math.sin(t)) * 0.5;
      return {
        opacity: flashOpacity,
        scale: 1,
        scaleX: 1,
        scaleY: 1,
        offsetX: 0,
        offsetY: 0,
        rotation: 0
      };
    }
    case "heartbeat": {
      const phase = cycleTime * 4;
      let heartScale = 1;
      if (phase < 1)
        heartScale = 1 + 0.15 * intensity * Math.sin(phase * Math.PI);
      else if (phase < 2)
        heartScale = 1 + 0.1 * intensity * Math.sin((phase - 1) * Math.PI);
      return {
        opacity: 1,
        scale: heartScale,
        scaleX: 1,
        scaleY: 1,
        offsetX: 0,
        offsetY: 0,
        rotation: 0
      };
    }
    case "swing": {
      const swingRotation = Math.sin(t) * 15 * intensity;
      return {
        opacity: 1,
        scale: 1,
        scaleX: 1,
        scaleY: 1,
        offsetX: 0,
        offsetY: 0,
        rotation: swingRotation
      };
    }
    case "wobble": {
      const wobbleRotation = Math.sin(t * 3) * 5 * intensity;
      const wobbleX = Math.sin(t) * 0.02 * intensity;
      return {
        opacity: 1,
        scale: 1,
        scaleX: 1,
        scaleY: 1,
        offsetX: wobbleX,
        offsetY: 0,
        rotation: wobbleRotation
      };
    }
    case "jello": {
      const jelloScaleX = 1 + Math.sin(t * 2) * 0.1 * intensity;
      const jelloScaleY = 1 - Math.sin(t * 2) * 0.1 * intensity;
      return {
        opacity: 1,
        scale: 1,
        scaleX: jelloScaleX,
        scaleY: jelloScaleY,
        offsetX: 0,
        offsetY: 0,
        rotation: 0
      };
    }
    case "rubber-band": {
      const rubberScaleX = 1 + Math.sin(t) * 0.2 * intensity;
      const rubberScaleY = 1 - Math.sin(t) * 0.1 * intensity;
      return {
        opacity: 1,
        scale: 1,
        scaleX: rubberScaleX,
        scaleY: rubberScaleY,
        offsetX: 0,
        offsetY: 0,
        rotation: 0
      };
    }
    case "tada": {
      const tadaRotation = Math.sin(t * 4) * 10 * intensity;
      const tadaScale = 1 + Math.sin(t * 2) * 0.1 * intensity;
      return {
        opacity: 1,
        scale: tadaScale,
        scaleX: 1,
        scaleY: 1,
        offsetX: 0,
        offsetY: 0,
        rotation: tadaRotation
      };
    }
    case "vibrate": {
      const vibrateX = (Math.random() - 0.5) * 0.02 * intensity;
      const vibrateY = (Math.random() - 0.5) * 0.02 * intensity;
      return {
        opacity: 1,
        scale: 1,
        scaleX: 1,
        scaleY: 1,
        offsetX: vibrateX,
        offsetY: vibrateY,
        rotation: 0
      };
    }
    case "flicker": {
      const flickerOpacity = Math.random() > 0.1 ? 1 : 0.3;
      return {
        opacity: flickerOpacity,
        scale: 1,
        scaleX: 1,
        scaleY: 1,
        offsetX: 0,
        offsetY: 0,
        rotation: 0
      };
    }
    case "glow": {
      const glowScale = 1 + Math.sin(t) * 0.05 * intensity;
      const glowOpacity = 0.8 + Math.sin(t) * 0.2;
      return {
        opacity: glowOpacity,
        scale: glowScale,
        scaleX: 1,
        scaleY: 1,
        offsetX: 0,
        offsetY: 0,
        rotation: 0
      };
    }
    case "breathe": {
      const breatheScale = 1 + Math.sin(t * 0.5) * 0.08 * intensity;
      return {
        opacity: 1,
        scale: breatheScale,
        scaleX: 1,
        scaleY: 1,
        offsetX: 0,
        offsetY: 0,
        rotation: 0
      };
    }
    case "wave": {
      const waveY = Math.sin(t + time * 2) * 0.03 * intensity;
      const waveRotation = Math.sin(t) * 5 * intensity;
      return {
        opacity: 1,
        scale: 1,
        scaleX: 1,
        scaleY: 1,
        offsetX: 0,
        offsetY: waveY,
        rotation: waveRotation
      };
    }
    case "tilt": {
      const tiltRotation = Math.sin(t * 0.5) * 10 * intensity;
      return {
        opacity: 1,
        scale: 1,
        scaleX: 1,
        scaleY: 1,
        offsetX: 0,
        offsetY: 0,
        rotation: tiltRotation
      };
    }
    case "zoom-pulse": {
      const zoomScale = 1 + Math.sin(t) * 0.15 * intensity;
      return {
        opacity: 1,
        scale: zoomScale,
        scaleX: 1,
        scaleY: 1,
        offsetX: 0,
        offsetY: 0,
        rotation: 0
      };
    }
    case "focus-zoom": {
      const focusPoint = animation.focusPoint || { x: 0.5, y: 0.5 };
      const zoomAmount = animation.zoomScale || 1.5;
      const holdDuration = animation.holdDuration || 0.3;
      const zoomInPhase = 0.3;
      const zoomOutPhase = 1 - holdDuration - zoomInPhase;
      let focusScale = 1;
      let focusOffsetX = 0;
      let focusOffsetY = 0;
      if (cycleTime < zoomInPhase) {
        const zoomProgress = cycleTime / zoomInPhase;
        const eased = 1 - Math.pow(1 - zoomProgress, 3);
        focusScale = 1 + (zoomAmount - 1) * eased * intensity;
        focusOffsetX = (0.5 - focusPoint.x) * (focusScale - 1);
        focusOffsetY = (0.5 - focusPoint.y) * (focusScale - 1);
      } else if (cycleTime < zoomInPhase + holdDuration) {
        focusScale = zoomAmount * intensity;
        focusOffsetX = (0.5 - focusPoint.x) * (focusScale - 1);
        focusOffsetY = (0.5 - focusPoint.y) * (focusScale - 1);
      } else {
        const zoomOutProgress = (cycleTime - zoomInPhase - holdDuration) / zoomOutPhase;
        const eased = Math.pow(zoomOutProgress, 3);
        focusScale = zoomAmount - (zoomAmount - 1) * eased * intensity;
        focusOffsetX = (0.5 - focusPoint.x) * (focusScale - 1);
        focusOffsetY = (0.5 - focusPoint.y) * (focusScale - 1);
      }
      return {
        opacity: 1,
        scale: focusScale,
        scaleX: 1,
        scaleY: 1,
        offsetX: focusOffsetX,
        offsetY: focusOffsetY,
        rotation: 0
      };
    }
    case "pan-left": {
      const panLeftX = -cycleTime * 0.2 * intensity;
      return {
        opacity: 1,
        scale: 1,
        scaleX: 1,
        scaleY: 1,
        offsetX: panLeftX,
        offsetY: 0,
        rotation: 0
      };
    }
    case "pan-right": {
      const panRightX = cycleTime * 0.2 * intensity;
      return {
        opacity: 1,
        scale: 1,
        scaleX: 1,
        scaleY: 1,
        offsetX: panRightX,
        offsetY: 0,
        rotation: 0
      };
    }
    case "pan-up": {
      const panUpY = -cycleTime * 0.2 * intensity;
      return {
        opacity: 1,
        scale: 1,
        scaleX: 1,
        scaleY: 1,
        offsetX: 0,
        offsetY: panUpY,
        rotation: 0
      };
    }
    case "pan-down": {
      const panDownY = cycleTime * 0.2 * intensity;
      return {
        opacity: 1,
        scale: 1,
        scaleX: 1,
        scaleY: 1,
        offsetX: 0,
        offsetY: panDownY,
        rotation: 0
      };
    }
    case "ken-burns": {
      const kbZoom = 1 + cycleTime * 0.3 * intensity;
      const kbX = cycleTime * 0.1 * intensity;
      const kbY = cycleTime * 0.05 * intensity;
      return {
        opacity: 1,
        scale: kbZoom,
        scaleX: 1,
        scaleY: 1,
        offsetX: kbX,
        offsetY: kbY,
        rotation: 0
      };
    }
    case "none":
    default:
      return {
        opacity: 1,
        scale: 1,
        scaleX: 1,
        scaleY: 1,
        offsetX: 0,
        offsetY: 0,
        rotation: 0
      };
  }
};
const getAnimatedTransform = (baseTransform, keyframes, clipLocalTime) => {
  if (!keyframes || keyframes.length === 0) {
    return baseTransform;
  }
  const result = { ...baseTransform };
  const posXKeyframes = keyframes.filter((kf) => kf.property === "position.x");
  const posYKeyframes = keyframes.filter((kf) => kf.property === "position.y");
  const scaleXKeyframes = keyframes.filter((kf) => kf.property === "scale.x");
  const scaleYKeyframes = keyframes.filter((kf) => kf.property === "scale.y");
  const rotationKeyframes = keyframes.filter(
    (kf) => kf.property === "rotation"
  );
  const opacityKeyframes = keyframes.filter((kf) => kf.property === "opacity");
  if (posXKeyframes.length > 0) {
    const { value } = animationEngine.getValueAtTime(
      posXKeyframes,
      clipLocalTime
    );
    if (typeof value === "number") {
      result.position = { ...result.position, x: value };
    }
  }
  if (posYKeyframes.length > 0) {
    const { value } = animationEngine.getValueAtTime(
      posYKeyframes,
      clipLocalTime
    );
    if (typeof value === "number") {
      result.position = { ...result.position, y: value };
    }
  }
  if (scaleXKeyframes.length > 0) {
    const { value } = animationEngine.getValueAtTime(
      scaleXKeyframes,
      clipLocalTime
    );
    if (typeof value === "number") {
      result.scale = { ...result.scale, x: value };
    }
  }
  if (scaleYKeyframes.length > 0) {
    const { value } = animationEngine.getValueAtTime(
      scaleYKeyframes,
      clipLocalTime
    );
    if (typeof value === "number") {
      result.scale = { ...result.scale, y: value };
    }
  }
  if (rotationKeyframes.length > 0) {
    const { value } = animationEngine.getValueAtTime(
      rotationKeyframes,
      clipLocalTime
    );
    if (typeof value === "number") {
      result.rotation = value;
    }
  }
  if (opacityKeyframes.length > 0) {
    const { value } = animationEngine.getValueAtTime(
      opacityKeyframes,
      clipLocalTime
    );
    if (typeof value === "number") {
      result.opacity = value;
    }
  }
  return result;
};
const renderTextClipToCanvas = (ctx, textClip, canvasWidth, canvasHeight, time) => {
  const clipLocalTime = time - textClip.startTime;
  const animatedState = textAnimationEngine.getAnimatedState(
    textClip,
    clipLocalTime
  );
  let { opacity, transform } = animatedState;
  const { style, visibleText } = animatedState;
  if (opacity <= 0 || visibleText.length === 0) {
    return;
  }
  if (textClip.emphasisAnimation && textClip.emphasisAnimation.type !== "none") {
    const emphasisState = applyEmphasisAnimation(
      textClip.emphasisAnimation,
      clipLocalTime
    );
    opacity = opacity * emphasisState.opacity;
    transform = {
      ...transform,
      scale: {
        x: transform.scale.x * emphasisState.scale * emphasisState.scaleX,
        y: transform.scale.y * emphasisState.scale * emphasisState.scaleY
      },
      position: {
        x: transform.position.x + emphasisState.offsetX,
        y: transform.position.y + emphasisState.offsetY
      },
      rotation: transform.rotation + emphasisState.rotation
    };
  }
  const has3DTransforms = transform.rotate3d && (transform.rotate3d.x !== 0 || transform.rotate3d.y !== 0);
  const hasBlendMode = textClip.blendMode && textClip.blendMode !== "normal";
  const has3DText = textClip.text3d?.enabled === true;
  if (has3DTransforms || hasBlendMode || has3DText) {
    if (!threeJSRenderer) {
      threeJSRenderer = new ThreeJSLayerRenderer(canvasWidth, canvasHeight);
    }
    if (threeJSRenderer.canvas.width !== canvasWidth || threeJSRenderer.canvas.height !== canvasHeight) {
      threeJSRenderer.resize(canvasWidth, canvasHeight);
    }
    threeJSRenderer.clear();
    const animatedTextClip = {
      ...textClip,
      text: visibleText,
      style,
      transform: {
        ...transform,
        opacity
      }
    };
    const mesh = threeJSRenderer.renderTextClip(
      animatedTextClip,
      canvasWidth,
      canvasHeight
    );
    if (mesh) {
      threeJSRenderer.getScene().add(mesh);
      const threeCanvas = threeJSRenderer.render();
      ctx.drawImage(threeCanvas, 0, 0);
    }
    return;
  }
  const rendered = titleEngine.renderText(
    textClip,
    canvasWidth,
    canvasHeight,
    clipLocalTime
  );
  ctx.drawImage(rendered.canvas, 0, 0, canvasWidth, canvasHeight);
};
const getActiveTextClips = (allTextClips, currentTime) => {
  return allTextClips.filter((clip) => {
    const clipEnd = clip.startTime + clip.duration;
    return currentTime >= clip.startTime && currentTime < clipEnd;
  });
};
const getActiveShapeClips = (allShapeClips, currentTime) => {
  return allShapeClips.filter((clip) => {
    const clipEnd = clip.startTime + clip.duration;
    return currentTime >= clip.startTime && currentTime < clipEnd;
  });
};
const svgImageCache = /* @__PURE__ */ new Map();
const stickerImageCache = /* @__PURE__ */ new Map();
let imageLoadCallback = null;
const setImageLoadCallback = (callback) => {
  imageLoadCallback = callback;
};
const wrapSVGWithTransparentPadding = (svgContent, width, height, padding, viewBox) => {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgContent, "image/svg+xml");
  const svgEl = doc.querySelector("svg");
  if (!svgEl) {
    return svgContent;
  }
  const vbMinX = viewBox?.minX ?? 0;
  const vbMinY = viewBox?.minY ?? 0;
  const vbWidth = viewBox?.width ?? width;
  const vbHeight = viewBox?.height ?? height;
  const padX = padding / width * vbWidth;
  const padY = padding / height * vbHeight;
  const paddedWidth = width + padding * 2;
  const paddedHeight = height + padding * 2;
  svgEl.setAttribute("width", String(paddedWidth));
  svgEl.setAttribute("height", String(paddedHeight));
  svgEl.setAttribute(
    "viewBox",
    `${vbMinX - padX} ${vbMinY - padY} ${vbWidth + padX * 2} ${vbHeight + padY * 2}`
  );
  svgEl.setAttribute("overflow", "visible");
  return new XMLSerializer().serializeToString(svgEl);
};
const renderStickerClip = (ctx, stickerClip, canvasWidth, canvasHeight, currentTime) => {
  const { imageUrl, transform, keyframes } = stickerClip;
  const clipLocalTime = currentTime - stickerClip.startTime;
  const animatedTransform = keyframes && keyframes.length > 0 ? getAnimatedTransform(transform, keyframes, clipLocalTime) : transform;
  ctx.save();
  const posX = animatedTransform.position.x * canvasWidth;
  const posY = animatedTransform.position.y * canvasHeight;
  ctx.translate(posX, posY);
  ctx.rotate(animatedTransform.rotation * Math.PI / 180);
  ctx.globalAlpha = animatedTransform.opacity;
  let img = stickerImageCache.get(imageUrl);
  if (!img) {
    img = new Image();
    img.onload = () => imageLoadCallback?.();
    img.src = imageUrl;
    stickerImageCache.set(imageUrl, img);
  }
  if (img.complete && img.naturalHeight !== 0) {
    const imgWidth = img.naturalWidth;
    const imgHeight = img.naturalHeight;
    const scaleX = animatedTransform.scale.x;
    const scaleY = animatedTransform.scale.y;
    const anchorX = animatedTransform.anchor?.x ?? 0.5;
    const anchorY = animatedTransform.anchor?.y ?? 0.5;
    if (animatedTransform.crop) {
      const sx = animatedTransform.crop.x * imgWidth;
      const sy = animatedTransform.crop.y * imgHeight;
      const sWidth = animatedTransform.crop.width * imgWidth;
      const sHeight = animatedTransform.crop.height * imgHeight;
      ctx.drawImage(
        img,
        sx,
        sy,
        sWidth,
        sHeight,
        -sWidth * scaleX * anchorX,
        -sHeight * scaleY * anchorY,
        sWidth * scaleX,
        sHeight * scaleY
      );
    } else {
      ctx.drawImage(
        img,
        -imgWidth * scaleX * anchorX,
        -imgHeight * scaleY * anchorY,
        imgWidth * scaleX,
        imgHeight * scaleY
      );
    }
  }
  ctx.restore();
};
const renderSVGClip = (ctx, svgClip, canvasWidth, canvasHeight, currentTime) => {
  const {
    svgContent,
    viewBox,
    colorStyle,
    entryAnimation,
    exitAnimation
  } = svgClip;
  const clipLocalTime = currentTime - svgClip.startTime;
  let transform = svgClip.transform;
  if (svgClip.keyframes && svgClip.keyframes.length > 0) {
    transform = getAnimatedTransform(svgClip.transform, svgClip.keyframes, clipLocalTime);
  }
  ctx.save();
  const posX = Math.round(transform.position.x * canvasWidth);
  const posY = Math.round(transform.position.y * canvasHeight);
  let animationScale = { x: transform.scale.x, y: transform.scale.y };
  let animationOpacity = transform.opacity;
  let animationTranslateX = 0;
  let animationTranslateY = 0;
  const clipEndLocalTime = svgClip.duration;
  let clipRect = null;
  let drawProgress = 0;
  if (entryAnimation && clipLocalTime < entryAnimation.duration) {
    const progress = clipLocalTime / entryAnimation.duration;
    const eased = progress;
    switch (entryAnimation.type) {
      case "fade":
        animationOpacity *= eased;
        break;
      case "scale":
        const scale = eased;
        animationScale = {
          x: animationScale.x * scale,
          y: animationScale.y * scale
        };
        break;
      case "slide-left":
        animationTranslateX = -(1 - eased) * canvasWidth;
        break;
      case "slide-right":
        animationTranslateX = (1 - eased) * canvasWidth;
        break;
      case "slide-up":
        animationTranslateY = -(1 - eased) * canvasHeight;
        break;
      case "slide-down":
        animationTranslateY = (1 - eased) * canvasHeight;
        break;
      case "rotate":
        ctx.rotate((1 - eased) * Math.PI * 2);
        animationOpacity *= eased;
        break;
      case "bounce":
        const bounceProgress = eased < 0.5 ? 2 * eased * eased : 1 - Math.pow(-2 * eased + 2, 2) / 2;
        animationScale = {
          x: animationScale.x * bounceProgress,
          y: animationScale.y * bounceProgress
        };
        animationOpacity *= eased;
        break;
      case "pop":
        const popScale = eased < 0.5 ? eased * 2.2 : 1 + (1 - eased) * 0.2;
        animationScale = {
          x: animationScale.x * popScale,
          y: animationScale.y * popScale
        };
        break;
      case "draw":
        drawProgress = eased;
        animationOpacity *= Math.min(1, eased * 2);
        break;
      case "wipe-left":
        clipRect = {
          x: 0,
          y: 0,
          width: (viewBox?.width || 200) * eased,
          height: viewBox?.height || 200
        };
        break;
      case "wipe-right":
        clipRect = {
          x: (viewBox?.width || 200) * (1 - eased),
          y: 0,
          width: (viewBox?.width || 200) * eased,
          height: viewBox?.height || 200
        };
        break;
      case "wipe-up":
        clipRect = {
          x: 0,
          y: (viewBox?.height || 200) * (1 - eased),
          width: viewBox?.width || 200,
          height: (viewBox?.height || 200) * eased
        };
        break;
      case "wipe-down":
        clipRect = {
          x: 0,
          y: 0,
          width: viewBox?.width || 200,
          height: (viewBox?.height || 200) * eased
        };
        break;
      case "reveal-center":
        const centerScale = eased;
        animationScale = {
          x: animationScale.x * centerScale,
          y: animationScale.y * centerScale
        };
        clipRect = {
          x: (viewBox?.width || 200) * (1 - eased) * 0.5,
          y: (viewBox?.height || 200) * (1 - eased) * 0.5,
          width: (viewBox?.width || 200) * eased,
          height: (viewBox?.height || 200) * eased
        };
        break;
      case "reveal-edges":
        clipRect = {
          x: (viewBox?.width || 200) * eased * 0.5,
          y: (viewBox?.height || 200) * eased * 0.5,
          width: (viewBox?.width || 200) * (1 - eased),
          height: (viewBox?.height || 200) * (1 - eased)
        };
        break;
      case "elastic":
        const elasticScale = eased < 0.5 ? 4 * eased * eased * eased : 1 - Math.pow(-2 * eased + 2, 3) / 2;
        const overshoot = elasticScale > 1 ? elasticScale : elasticScale;
        animationScale = {
          x: animationScale.x * overshoot,
          y: animationScale.y * overshoot
        };
        break;
      case "flip-horizontal":
        animationScale = {
          x: animationScale.x * Math.cos(eased * Math.PI),
          y: animationScale.y
        };
        animationOpacity *= Math.abs(Math.cos(eased * Math.PI / 2));
        break;
      case "flip-vertical":
        animationScale = {
          x: animationScale.x,
          y: animationScale.y * Math.cos(eased * Math.PI)
        };
        animationOpacity *= Math.abs(Math.cos(eased * Math.PI / 2));
        break;
    }
  }
  if (exitAnimation && clipLocalTime > clipEndLocalTime - exitAnimation.duration) {
    const exitStartTime = clipEndLocalTime - exitAnimation.duration;
    const exitProgress = (clipLocalTime - exitStartTime) / exitAnimation.duration;
    const eased = exitProgress;
    switch (exitAnimation.type) {
      case "fade":
        animationOpacity *= 1 - eased;
        break;
      case "scale":
        const scale = 1 - eased;
        animationScale = {
          x: animationScale.x * scale,
          y: animationScale.y * scale
        };
        break;
      case "slide-left":
        animationTranslateX = -eased * canvasWidth;
        break;
      case "slide-right":
        animationTranslateX = eased * canvasWidth;
        break;
      case "slide-up":
        animationTranslateY = -eased * canvasHeight;
        break;
      case "slide-down":
        animationTranslateY = eased * canvasHeight;
        break;
      case "rotate":
        ctx.rotate(eased * Math.PI * 2);
        animationOpacity *= 1 - eased;
        break;
      case "bounce":
        const bounceOut = 1 - (eased < 0.5 ? 2 * eased * eased : 1 - Math.pow(-2 * eased + 2, 2) / 2);
        animationScale = {
          x: animationScale.x * bounceOut,
          y: animationScale.y * bounceOut
        };
        animationOpacity *= 1 - eased;
        break;
      case "pop":
        const popOutScale = eased < 0.5 ? 1 - eased * 0.2 : 1 - eased * 2.2;
        animationScale = {
          x: animationScale.x * Math.max(0, popOutScale),
          y: animationScale.y * Math.max(0, popOutScale)
        };
        break;
      case "draw":
        drawProgress = 1 - eased;
        animationOpacity *= Math.max(0, 1 - eased * 2);
        break;
      case "wipe-left":
        clipRect = {
          x: (viewBox?.width || 200) * eased,
          y: 0,
          width: (viewBox?.width || 200) * (1 - eased),
          height: viewBox?.height || 200
        };
        break;
      case "wipe-right":
        clipRect = {
          x: 0,
          y: 0,
          width: (viewBox?.width || 200) * (1 - eased),
          height: viewBox?.height || 200
        };
        break;
      case "wipe-up":
        clipRect = {
          x: 0,
          y: 0,
          width: viewBox?.width || 200,
          height: (viewBox?.height || 200) * (1 - eased)
        };
        break;
      case "wipe-down":
        clipRect = {
          x: 0,
          y: (viewBox?.height || 200) * eased,
          width: viewBox?.width || 200,
          height: (viewBox?.height || 200) * (1 - eased)
        };
        break;
      case "reveal-center":
        clipRect = {
          x: (viewBox?.width || 200) * eased * 0.5,
          y: (viewBox?.height || 200) * eased * 0.5,
          width: (viewBox?.width || 200) * (1 - eased),
          height: (viewBox?.height || 200) * (1 - eased)
        };
        break;
      case "reveal-edges":
        clipRect = {
          x: (viewBox?.width || 200) * (1 - eased) * 0.5,
          y: (viewBox?.height || 200) * (1 - eased) * 0.5,
          width: (viewBox?.width || 200) * eased,
          height: (viewBox?.height || 200) * eased
        };
        break;
      case "elastic":
        const elasticOut = 1 - (eased < 0.5 ? 4 * eased * eased * eased : 1 - Math.pow(-2 * eased + 2, 3) / 2);
        animationScale = {
          x: animationScale.x * Math.max(0, elasticOut),
          y: animationScale.y * Math.max(0, elasticOut)
        };
        break;
      case "flip-horizontal":
        animationScale = {
          x: animationScale.x * Math.cos((1 - eased) * Math.PI + Math.PI),
          y: animationScale.y
        };
        animationOpacity *= Math.abs(Math.cos((1 - eased) * Math.PI / 2));
        break;
      case "flip-vertical":
        animationScale = {
          x: animationScale.x,
          y: animationScale.y * Math.cos((1 - eased) * Math.PI + Math.PI)
        };
        animationOpacity *= Math.abs(Math.cos((1 - eased) * Math.PI / 2));
        break;
    }
  }
  ctx.translate(
    posX + Math.round(animationTranslateX),
    posY + Math.round(animationTranslateY)
  );
  ctx.rotate(transform.rotation * Math.PI / 180);
  ctx.scale(animationScale.x, animationScale.y);
  ctx.globalAlpha = animationOpacity;
  const svgWidth = viewBox?.width || 200;
  const svgHeight = viewBox?.height || 200;
  const svgAspect = svgWidth / svgHeight;
  const maxScale = Math.max(
    Math.abs(animationScale.x),
    Math.abs(animationScale.y),
    1
  );
  const scaleBucket = Math.ceil(maxScale * 2) / 2;
  let renderWidth;
  let renderHeight;
  if (svgAspect > 1) {
    renderWidth = Math.ceil(canvasWidth * scaleBucket);
    renderHeight = Math.ceil(renderWidth / svgAspect);
  } else {
    renderHeight = Math.ceil(canvasHeight * scaleBucket);
    renderWidth = Math.ceil(renderHeight * svgAspect);
  }
  const svgPad = 16;
  const paddedWidth = renderWidth + svgPad * 2;
  const paddedHeight = renderHeight + svgPad * 2;
  const cacheKey = `${svgClip.id}_${renderWidth}x${renderHeight}`;
  let img = svgImageCache.get(cacheKey);
  if (!img) {
    const scaledContent = wrapSVGWithTransparentPadding(
      svgContent,
      renderWidth,
      renderHeight,
      svgPad,
      viewBox ? { minX: viewBox.minX, minY: viewBox.minY, width: svgWidth, height: svgHeight } : void 0
    );
    img = new Image();
    const blob = new Blob([scaledContent], { type: "image/svg+xml" });
    img.onload = () => imageLoadCallback?.();
    img.src = URL.createObjectURL(blob);
    svgImageCache.set(cacheKey, img);
    if (svgImageCache.size > 50) {
      const firstKey = svgImageCache.keys().next().value;
      if (firstKey) {
        const oldImg = svgImageCache.get(firstKey);
        if (oldImg?.src?.startsWith("blob:")) {
          URL.revokeObjectURL(oldImg.src);
        }
        svgImageCache.delete(firstKey);
      }
    }
  }
  if (img.complete && img.naturalWidth > 0) {
    const drawWidth = renderWidth / scaleBucket;
    const drawHeight = renderHeight / scaleBucket;
    const padDraw = svgPad / scaleBucket;
    const needsTempCanvas = colorStyle && colorStyle.colorMode && colorStyle.colorMode !== "none" || drawProgress > 0 && drawProgress < 1;
    if (clipRect) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(
        -drawWidth / 2 + clipRect.x / svgWidth * drawWidth,
        -drawHeight / 2 + clipRect.y / svgHeight * drawHeight,
        clipRect.width / svgWidth * drawWidth,
        clipRect.height / svgHeight * drawHeight
      );
      ctx.clip();
    }
    if (needsTempCanvas) {
      const tempCanvas = document.createElement("canvas");
      tempCanvas.width = paddedWidth;
      tempCanvas.height = paddedHeight;
      const tempCtx = tempCanvas.getContext("2d");
      if (tempCtx) {
        tempCtx.drawImage(img, 0, 0, paddedWidth, paddedHeight);
        if (colorStyle && colorStyle.colorMode && colorStyle.colorMode !== "none") {
          if (colorStyle.colorMode === "tint" || colorStyle.colorMode === "replace") {
            tempCtx.globalCompositeOperation = "source-in";
            tempCtx.fillStyle = colorStyle.tintColor || "#ffffff";
            tempCtx.globalAlpha = colorStyle.tintOpacity ?? 1;
            tempCtx.fillRect(0, 0, paddedWidth, paddedHeight);
          }
        }
        if (drawProgress > 0 && drawProgress < 1) {
          const dashLength = Math.max(renderWidth, renderHeight) * 4;
          const offset = dashLength * (1 - drawProgress);
          tempCtx.globalCompositeOperation = "destination-in";
          tempCtx.strokeStyle = "#000";
          tempCtx.lineWidth = Math.max(renderWidth, renderHeight);
          tempCtx.setLineDash([dashLength]);
          tempCtx.lineDashOffset = offset;
          tempCtx.strokeRect(svgPad, svgPad, renderWidth, renderHeight);
          tempCtx.setLineDash([]);
        }
        ctx.drawImage(
          tempCanvas,
          -(drawWidth / 2 + padDraw),
          -(drawHeight / 2 + padDraw),
          drawWidth + padDraw * 2,
          drawHeight + padDraw * 2
        );
      }
    } else {
      ctx.drawImage(
        img,
        -(drawWidth / 2 + padDraw),
        -(drawHeight / 2 + padDraw),
        drawWidth + padDraw * 2,
        drawHeight + padDraw * 2
      );
    }
    if (clipRect) {
      ctx.restore();
    }
  }
  ctx.restore();
};
const renderShapeOnly = (ctx, shapeClip, canvasWidth, canvasHeight) => {
  const { shapeType, style, transform } = shapeClip;
  ctx.save();
  const posX = transform.position.x * canvasWidth;
  const posY = transform.position.y * canvasHeight;
  ctx.translate(posX, posY);
  ctx.rotate(transform.rotation * Math.PI / 180);
  ctx.scale(transform.scale.x, transform.scale.y);
  ctx.globalAlpha = transform.opacity;
  if (style.shadow?.blur && style.shadow.blur > 0) {
    ctx.shadowColor = style.shadow.color || "#000000";
    ctx.shadowBlur = style.shadow.blur;
    ctx.shadowOffsetX = style.shadow.offsetX || 0;
    ctx.shadowOffsetY = style.shadow.offsetY || 0;
  }
  const baseSize = Math.min(canvasWidth, canvasHeight);
  const shapeSize = baseSize * 0.15;
  const halfSize = shapeSize / 2;
  const strokeScale = baseSize / 1080;
  ctx.fillStyle = style.fill?.color || "#3b82f6";
  ctx.strokeStyle = style.stroke?.color || "#1d4ed8";
  ctx.lineWidth = (style.stroke?.width || 2) * strokeScale;
  if (style.stroke?.dashArray && style.stroke.dashArray.length > 0) {
    ctx.setLineDash(style.stroke.dashArray);
  }
  ctx.beginPath();
  switch (shapeType) {
    case "rectangle": {
      const radius = style.cornerRadius || 0;
      if (radius > 0) {
        ctx.roundRect(
          -halfSize,
          -halfSize,
          shapeSize,
          shapeSize,
          Math.min(radius, halfSize)
        );
      } else {
        ctx.rect(-halfSize, -halfSize, shapeSize, shapeSize);
      }
      break;
    }
    case "circle":
    case "ellipse": {
      ctx.ellipse(0, 0, halfSize, halfSize, 0, 0, Math.PI * 2);
      break;
    }
    case "triangle": {
      ctx.moveTo(0, -halfSize);
      ctx.lineTo(halfSize, halfSize);
      ctx.lineTo(-halfSize, halfSize);
      ctx.closePath();
      break;
    }
    case "star": {
      const points = style.points || 5;
      const innerRadius = (style.innerRadius || 0.5) * halfSize;
      for (let i = 0; i < points * 2; i++) {
        const radius = i % 2 === 0 ? halfSize : innerRadius;
        const angle = i * Math.PI / points - Math.PI / 2;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      break;
    }
    case "arrow": {
      ctx.moveTo(-halfSize, 0);
      ctx.lineTo(halfSize * 0.3, 0);
      ctx.lineTo(halfSize * 0.3, -halfSize * 0.4);
      ctx.lineTo(halfSize, 0);
      ctx.lineTo(halfSize * 0.3, halfSize * 0.4);
      ctx.lineTo(halfSize * 0.3, 0);
      ctx.closePath();
      break;
    }
    case "line": {
      ctx.moveTo(-halfSize, 0);
      ctx.lineTo(halfSize, 0);
      break;
    }
    default: {
      ctx.rect(-halfSize, -halfSize, shapeSize, shapeSize);
    }
  }
  ctx.globalAlpha = transform.opacity * (style.fill?.opacity ?? 1);
  ctx.fill();
  if (style.stroke?.width && style.stroke.width > 0) {
    ctx.globalAlpha = transform.opacity * (style.stroke?.opacity ?? 1);
    ctx.stroke();
  }
  ctx.restore();
};
const renderShapeClipToCanvas = (ctx, clip, canvasWidth, canvasHeight, time) => {
  const clipLocalTime = time - clip.startTime;
  let baseTransform = clip.transform;
  if (clip.keyframes && clip.keyframes.length > 0) {
    baseTransform = getAnimatedTransform(clip.transform, clip.keyframes, clipLocalTime);
  }
  let transformedClip = { ...clip, transform: baseTransform };
  if (clip.emphasisAnimation && clip.emphasisAnimation.type !== "none") {
    const emphasisState = applyEmphasisAnimation(
      clip.emphasisAnimation,
      clipLocalTime
    );
    transformedClip = {
      ...transformedClip,
      transform: {
        ...baseTransform,
        opacity: baseTransform.opacity * emphasisState.opacity,
        scale: {
          x: baseTransform.scale.x * emphasisState.scale * emphasisState.scaleX,
          y: baseTransform.scale.y * emphasisState.scale * emphasisState.scaleY
        },
        position: {
          x: baseTransform.position.x + emphasisState.offsetX,
          y: baseTransform.position.y + emphasisState.offsetY
        },
        rotation: baseTransform.rotation + emphasisState.rotation
      }
    };
  }
  const has3DTransforms = transformedClip.transform.rotate3d && (transformedClip.transform.rotate3d.x !== 0 || transformedClip.transform.rotate3d.y !== 0);
  const hasBlendMode = transformedClip.blendMode && transformedClip.blendMode !== "normal";
  const isShape3D = transformedClip.type === "shape" && transformedClip.shapeType.startsWith("mesh-");
  if (has3DTransforms || hasBlendMode || isShape3D) {
    if (!threeJSRenderer) {
      threeJSRenderer = new ThreeJSLayerRenderer(canvasWidth, canvasHeight);
    }
    if (threeJSRenderer.canvas.width !== canvasWidth || threeJSRenderer.canvas.height !== canvasHeight) {
      threeJSRenderer.resize(canvasWidth, canvasHeight);
    }
    threeJSRenderer.clear();
    let mesh = null;
    if (transformedClip.type === "svg") {
      mesh = threeJSRenderer.renderSVGClip(
        transformedClip,
        canvasWidth,
        canvasHeight
      );
    } else if (transformedClip.type === "sticker" || transformedClip.type === "emoji") {
      mesh = threeJSRenderer.renderStickerClip(
        transformedClip,
        canvasWidth,
        canvasHeight
      );
    } else {
      mesh = threeJSRenderer.renderShapeClip(
        transformedClip,
        canvasWidth,
        canvasHeight
      );
    }
    if (mesh) {
      threeJSRenderer.getScene().add(mesh);
      const threeCanvas = threeJSRenderer.render();
      ctx.drawImage(threeCanvas, 0, 0);
    }
    return;
  }
  if (transformedClip.type === "svg") {
    renderSVGClip(
      ctx,
      transformedClip,
      canvasWidth,
      canvasHeight,
      time
    );
  } else if (transformedClip.type === "sticker" || transformedClip.type === "emoji") {
    renderStickerClip(
      ctx,
      transformedClip,
      canvasWidth,
      canvasHeight,
      time
    );
  } else {
    renderShapeOnly(
      ctx,
      transformedClip,
      canvasWidth,
      canvasHeight
    );
  }
};
const getActiveSubtitles = (subtitles, currentTime) => {
  return subtitles.filter((sub) => {
    return currentTime >= sub.startTime && currentTime < sub.endTime;
  });
};
const renderSubtitleToCanvas = (ctx, subtitle, canvasWidth, canvasHeight, currentTime) => {
  const { text, animationStyle, words } = subtitle;
  if (!text || text.trim().length === 0) return;
  const hasAnimation = animationStyle && animationStyle !== "none" && words && words.length > 0;
  const time = currentTime ?? subtitle.startTime;
  if (hasAnimation) {
    renderAnimatedSubtitle(ctx, subtitle, canvasWidth, canvasHeight, time);
  } else {
    renderStaticSubtitle(ctx, subtitle, canvasWidth, canvasHeight);
  }
};
const renderStaticSubtitle = (ctx, subtitle, canvasWidth, canvasHeight) => {
  const { text, style } = subtitle;
  ctx.save();
  const fontSize = style?.fontSize || 24;
  const fontFamily = style?.fontFamily || "Inter";
  const color = style?.color || "#ffffff";
  const backgroundColor = style?.backgroundColor || "rgba(0, 0, 0, 0.7)";
  const position = style?.position || "bottom";
  ctx.font = `bold ${fontSize}px "${fontFamily}"`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const lines = text.split("\n");
  const lineHeight = fontSize * 1.3;
  const totalHeight = lines.length * lineHeight;
  let baseY;
  if (position === "top") {
    baseY = fontSize * 2;
  } else if (position === "center") {
    baseY = canvasHeight / 2 - totalHeight / 2;
  } else {
    baseY = canvasHeight - fontSize * 2 - totalHeight;
  }
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.length === 0) continue;
    const y = baseY + i * lineHeight + lineHeight / 2;
    const metrics = ctx.measureText(line);
    const bgWidth = metrics.width + 20;
    const bgHeight = lineHeight;
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(
      canvasWidth / 2 - bgWidth / 2,
      y - bgHeight / 2,
      bgWidth,
      bgHeight
    );
    ctx.fillStyle = color;
    ctx.fillText(line, canvasWidth / 2, y);
  }
  ctx.restore();
};
const renderAnimatedSubtitle = (ctx, subtitle, canvasWidth, canvasHeight, currentTime) => {
  const frame = renderAnimatedCaption(subtitle, currentTime);
  if (!frame.visible || frame.segments.length === 0) {
    return;
  }
  ctx.save();
  const style = subtitle.style;
  const fontSize = style?.fontSize || 24;
  const fontFamily = style?.fontFamily || "Inter";
  const baseColor = style?.color || "#ffffff";
  const backgroundColor = style?.backgroundColor || "rgba(0, 0, 0, 0.7)";
  const position = style?.position || "bottom";
  ctx.font = `bold ${fontSize}px "${fontFamily}"`;
  ctx.textBaseline = "middle";
  const lineHeight = fontSize * 1.3;
  let baseY;
  if (position === "top") {
    baseY = fontSize * 2 + lineHeight / 2;
  } else if (position === "center") {
    baseY = canvasHeight / 2;
  } else {
    baseY = canvasHeight - fontSize * 2 - lineHeight / 2;
  }
  const totalText = frame.segments.map((s) => s.text).join(" ");
  const totalWidth = ctx.measureText(totalText).width;
  const bgWidth = totalWidth + 30;
  const bgHeight = lineHeight + 10;
  ctx.fillStyle = backgroundColor;
  ctx.fillRect(
    canvasWidth / 2 - bgWidth / 2,
    baseY - bgHeight / 2,
    bgWidth,
    bgHeight
  );
  let xOffset = canvasWidth / 2 - totalWidth / 2;
  for (const segment of frame.segments) {
    const segmentWidth = ctx.measureText(segment.text + " ").width;
    ctx.save();
    ctx.globalAlpha = segment.opacity;
    const centerX = xOffset + ctx.measureText(segment.text).width / 2;
    const centerY = baseY + segment.offsetY;
    ctx.translate(centerX, centerY);
    ctx.scale(segment.scale, segment.scale);
    ctx.translate(-centerX, -centerY);
    const segmentColor = getSegmentColor(
      segment,
      baseColor,
      style?.highlightColor
    );
    ctx.fillStyle = segmentColor;
    ctx.textAlign = "left";
    ctx.fillText(segment.text, xOffset, baseY + segment.offsetY);
    ctx.restore();
    xOffset += segmentWidth;
  }
  ctx.restore();
};
const getSegmentColor = (segment, baseColor, highlightColor) => {
  if (segment.color) {
    if (segment.color.startsWith("linear-gradient")) {
      return highlightColor || "#ffff00";
    }
    if (segment.color === "transparent") {
      return "rgba(0,0,0,0)";
    }
    return segment.color;
  }
  switch (segment.style) {
    case "highlighted":
    case "active":
      return highlightColor || "#ffff00";
    case "hidden":
      return "rgba(0,0,0,0)";
    default:
      return baseColor;
  }
};
const drawFrameWithTransform = (ctx, frame, transform, canvasWidth, canvasHeight, filter) => {
  const t = {
    ...DEFAULT_TRANSFORM,
    ...transform,
    position: {
      x: transform?.position?.x ?? DEFAULT_TRANSFORM.position.x,
      y: transform?.position?.y ?? DEFAULT_TRANSFORM.position.y
    },
    scale: {
      x: transform?.scale?.x ?? DEFAULT_TRANSFORM.scale.x,
      y: transform?.scale?.y ?? DEFAULT_TRANSFORM.scale.y
    },
    anchor: {
      x: transform?.anchor?.x ?? DEFAULT_TRANSFORM.anchor.x,
      y: transform?.anchor?.y ?? DEFAULT_TRANSFORM.anchor.y
    }
  };
  ctx.save();
  ctx.globalAlpha = t.opacity ?? 1;
  if (filter) {
    ctx.filter = filter;
  }
  const centerX = canvasWidth / 2;
  const centerY = canvasHeight / 2;
  ctx.translate(centerX + t.position.x, centerY + t.position.y);
  ctx.rotate(t.rotation * Math.PI / 180);
  ctx.scale(t.scale.x, t.scale.y);
  let sourceWidth;
  let sourceHeight;
  if (frame instanceof HTMLVideoElement) {
    sourceWidth = frame.videoWidth || canvasWidth;
    sourceHeight = frame.videoHeight || canvasHeight;
  } else {
    sourceWidth = "width" in frame ? frame.width : canvasWidth;
    sourceHeight = "height" in frame ? frame.height : canvasHeight;
  }
  const sourceAspect = sourceWidth / sourceHeight;
  const canvasAspect = canvasWidth / canvasHeight;
  const fitMode = !t.fitMode || t.fitMode === "none" ? "contain" : t.fitMode;
  let drawWidth;
  let drawHeight;
  if (fitMode === "stretch") {
    drawWidth = canvasWidth;
    drawHeight = canvasHeight;
  } else if (fitMode === "cover") {
    if (sourceAspect > canvasAspect) {
      drawHeight = canvasHeight;
      drawWidth = canvasHeight * sourceAspect;
    } else {
      drawWidth = canvasWidth;
      drawHeight = canvasWidth / sourceAspect;
    }
  } else {
    if (sourceAspect > canvasAspect) {
      drawWidth = canvasWidth;
      drawHeight = canvasWidth / sourceAspect;
    } else {
      drawHeight = canvasHeight;
      drawWidth = canvasHeight * sourceAspect;
    }
  }
  const drawX = -drawWidth * t.anchor.x;
  const drawY = -drawHeight * t.anchor.y;
  const borderRadius = t.borderRadius || 0;
  if (borderRadius > 0) {
    ctx.beginPath();
    const radius = Math.min(borderRadius, drawWidth / 2, drawHeight / 2);
    ctx.roundRect(drawX, drawY, drawWidth, drawHeight, radius);
    ctx.clip();
  }
  if (t.crop) {
    const sx = t.crop.x * sourceWidth;
    const sy = t.crop.y * sourceHeight;
    const sWidth = t.crop.width * sourceWidth;
    const sHeight = t.crop.height * sourceHeight;
    const croppedAspect = sWidth / sHeight;
    let cropDrawWidth;
    let cropDrawHeight;
    if (croppedAspect > canvasAspect) {
      cropDrawWidth = canvasWidth;
      cropDrawHeight = canvasWidth / croppedAspect;
    } else {
      cropDrawHeight = canvasHeight;
      cropDrawWidth = canvasHeight * croppedAspect;
    }
    const cropDrawX = -cropDrawWidth * t.anchor.x;
    const cropDrawY = -cropDrawHeight * t.anchor.y;
    ctx.drawImage(
      frame,
      sx,
      sy,
      sWidth,
      sHeight,
      cropDrawX,
      cropDrawY,
      cropDrawWidth,
      cropDrawHeight
    );
  } else {
    ctx.drawImage(frame, drawX, drawY, drawWidth, drawHeight);
  }
  ctx.restore();
};
const applyEffectsToFrame = async (clipId, frame) => {
  try {
    let processedFrame = frame;
    const bgEngine = getBackgroundRemovalEngine();
    if (bgEngine && bgEngine.isInitialized()) {
      const settings = bgEngine.getSettings(clipId);
      if (settings.enabled) {
        try {
          const bgResult = await bgEngine.processFrame(
            clipId,
            processedFrame,
            processedFrame.width,
            processedFrame.height
          );
          if (bgResult && bgResult.width > 0 && bgResult.height > 0) {
            processedFrame = bgResult;
          }
        } catch {
        }
      }
    }
    const effectsBridge = getEffectsBridge();
    const isInit = effectsBridge.isInitialized();
    if (!isInit) {
      return processedFrame;
    }
    const effects = effectsBridge.getEffects(clipId);
    const colorGrading = effectsBridge.getColorGrading(clipId);
    const now = Date.now();
    if (now - lastEffectsLogTime > 5e3) {
      lastEffectsLogTime = now;
    }
    const enabledEffects = effects.filter((e) => e.enabled);
    if (enabledEffects.length > 0) {
      try {
        const effectsResult = await effectsBridge.processEffects(
          clipId,
          processedFrame
        );
        if (effectsResult.image && effectsResult.image.width > 0 && effectsResult.image.height > 0) {
          processedFrame = effectsResult.image;
        }
      } catch {
      }
    }
    if (Object.keys(colorGrading).length > 0 && !isNeutralColorGrading(colorGrading)) {
      try {
        const colorGradingResult = await effectsBridge.processColorGrading(
          clipId,
          processedFrame
        );
        if (colorGradingResult.image && colorGradingResult.image.width > 0 && colorGradingResult.image.height > 0) {
          processedFrame = colorGradingResult.image;
        }
      } catch {
      }
    }
    return processedFrame;
  } catch {
    return frame;
  }
};
const applyEffectsToFrameCanvas = async (clipId, frame) => {
  const bgEngine = getBackgroundRemovalEngine();
  if (bgEngine && bgEngine.isInitialized() && bgEngine.getSettings(clipId).enabled) {
    return null;
  }
  const effectsBridge = getEffectsBridge();
  if (!effectsBridge.isInitialized()) {
    return null;
  }
  const colorGrading = effectsBridge.getColorGrading(clipId);
  const gradingActive = Object.keys(colorGrading).length > 0 && !isNeutralColorGrading(colorGrading);
  const enabledEffects = effectsBridge.getEffects(clipId).filter((e) => e.enabled);
  const effectsActive = enabledEffects.length > 0;
  if (!gradingActive && !effectsActive) {
    return null;
  }
  if (gradingActive && !effectsBridge.gradingYieldsCanvas(clipId)) {
    return null;
  }
  try {
    if (gradingActive) {
      let fxBitmap = frame;
      if (effectsActive) {
        const effectsResult = await effectsBridge.processEffects(
          clipId,
          frame
        );
        if (effectsResult.image && effectsResult.image.width > 0 && effectsResult.image.height > 0) {
          fxBitmap = effectsResult.image;
        }
      }
      try {
        return await effectsBridge.processColorGradingToCanvas(
          clipId,
          fxBitmap
        );
      } finally {
        if (fxBitmap !== frame) {
          fxBitmap.close();
        }
      }
    }
    return await effectsBridge.processEffectsToCanvas(clipId, frame);
  } catch {
    return null;
  }
};
const getTransitionAtTime = (time, tracks) => {
  try {
    const transitionBridge = getTransitionBridge();
    if (!transitionBridge.isInitialized()) {
      return null;
    }
    const videoTracks = tracks.filter(
      (t) => t.type === "video" || t.type === "image"
    );
    for (const track of videoTracks) {
      const transitions = transitionBridge.getTransitionsForTrack(track.id);
      for (const transition of transitions) {
        const clipA = track.clips.find((c) => c.id === transition.clipAId);
        const clipB = transition.clipBId ? track.clips.find((c) => c.id === transition.clipBId) : void 0;
        if (!clipA || transition.clipBId && !clipB) continue;
        if (transitionBridge.isTimeInTransition(
          transition,
          clipA,
          time
        )) {
          const progress = transitionBridge.calculateProgress(
            transition,
            clipA,
            time
          );
          return {
            clipA: {
              id: clipA.id,
              startTime: clipA.startTime,
              duration: clipA.duration,
              mediaId: clipA.mediaId,
              inPoint: clipA.inPoint
            },
            clipB: clipB ? {
              id: clipB.id,
              startTime: clipB.startTime,
              duration: clipB.duration,
              mediaId: clipB.mediaId,
              inPoint: clipB.inPoint
            } : null,
            edge: transition.edge,
            transitionId: transition.id,
            progress
          };
        }
      }
    }
    return null;
  } catch {
    return null;
  }
};
const renderTransitionFrame = async (transitionInfo, outgoingFrame, incomingFrame) => {
  try {
    const transitionBridge = getTransitionBridge();
    if (!transitionBridge.isInitialized()) {
      return transitionInfo.progress < 0.5 ? outgoingFrame : incomingFrame;
    }
    const transition = transitionBridge.getTransition(
      transitionInfo.transitionId
    );
    if (!transition) {
      return transitionInfo.progress < 0.5 ? outgoingFrame : incomingFrame;
    }
    const result = await transitionBridge.renderTransition(
      outgoingFrame,
      incomingFrame,
      transition,
      transitionInfo.progress
    );
    if (result && result.frame && result.frame.width > 0 && result.frame.height > 0) {
      return result.frame;
    }
    return transitionInfo.progress < 0.5 ? outgoingFrame : incomingFrame;
  } catch {
    return transitionInfo.progress < 0.5 ? outgoingFrame : incomingFrame;
  }
};
const renderTransitionCanvas = async (transitionInfo, outgoingFrame, incomingFrame) => {
  try {
    const transitionBridge = getTransitionBridge();
    if (!transitionBridge.isInitialized()) {
      return transitionInfo.progress < 0.5 ? outgoingFrame : incomingFrame;
    }
    const transition = transitionBridge.getTransition(
      transitionInfo.transitionId
    );
    if (!transition) {
      return transitionInfo.progress < 0.5 ? outgoingFrame : incomingFrame;
    }
    const canvas = await transitionBridge.renderTransitionToCanvas(
      outgoingFrame,
      incomingFrame,
      transition,
      transitionInfo.progress
    );
    if (canvas && canvas.width > 0 && canvas.height > 0) {
      return canvas;
    }
    return transitionInfo.progress < 0.5 ? outgoingFrame : incomingFrame;
  } catch {
    return transitionInfo.progress < 0.5 ? outgoingFrame : incomingFrame;
  }
};

const PREVIEW_MAX_DIMENSION = 1920;
function computePreviewResolution(width, height, maxDimension = PREVIEW_MAX_DIMENSION) {
  if (width <= 0 || height <= 0) {
    return {
      width: Math.max(1, Math.round(width)),
      height: Math.max(1, Math.round(height)),
      scale: 1
    };
  }
  const longest = Math.max(width, height);
  const scale = longest > maxDimension ? maxDimension / longest : 1;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
    scale
  };
}
const PREVIEW_QUALITY_OPTIONS = [
  { value: "auto", label: "Auto" },
  { value: "full", label: "Full" },
  { value: "half", label: "½" },
  { value: "quarter", label: "¼" }
];
function previewQualityScale(quality, width, height) {
  switch (quality) {
    case "full":
      return 1;
    case "half":
      return 0.5;
    case "quarter":
      return 0.25;
    case "auto":
    default:
      return Math.max(width, height) > 2560 ? 0.5 : 1;
  }
}

async function drawFrameWithMasks(options, dependencies = {}) {
  const drawFrame = dependencies.drawFrame ?? drawFrameWithTransform;
  if (options.masks.length === 0) {
    drawFrame(
      options.ctx,
      options.frame,
      options.transform,
      options.canvasWidth,
      options.canvasHeight,
      options.filter
    );
    return;
  }
  const createCanvas = dependencies.createCanvas ?? ((width, height) => new OffscreenCanvas(width, height));
  const createBitmap = dependencies.createBitmap ?? createImageBitmap;
  const layerCanvas = createCanvas(options.canvasWidth, options.canvasHeight);
  const layerCtx = layerCanvas.getContext("2d");
  if (!layerCtx) return;
  drawFrame(
    layerCtx,
    options.frame,
    options.transform,
    options.canvasWidth,
    options.canvasHeight,
    options.filter
  );
  options.maskEngine.loadMasks([...options.masks]);
  let renderedLayer = await createBitmap(layerCanvas);
  try {
    for (const mask of options.masks) {
      const result = await options.maskEngine.applyMask(
        renderedLayer,
        mask,
        options.time
      );
      renderedLayer.close();
      renderedLayer = result.image;
    }
    options.ctx.drawImage(
      renderedLayer,
      0,
      0,
      options.canvasWidth,
      options.canvasHeight
    );
  } finally {
    renderedLayer.close();
  }
}

const ASPECT_RATIOS = [
  { label: "Free", value: null },
  { label: "9:16", value: 9 / 16 },
  { label: "16:9", value: 16 / 9 },
  { label: "1:1", value: 1 },
  { label: "4:3", value: 4 / 3 },
  { label: "3:4", value: 3 / 4 }
];
const CropModeView = ({
  clip,
  videoSrc,
  mediaType,
  currentTime,
  canvasWidth,
  canvasHeight,
  onCropChange,
  onComplete,
  onCancel
}) => {
  const containerRef = reactExports.useRef(null);
  const videoDisplayRef = reactExports.useRef(null);
  const imageDisplayRef = reactExports.useRef(null);
  const initialCrop = clip.transform.crop || {
    x: 0,
    y: 0,
    width: 1,
    height: 1
  };
  const [crop, setCrop] = reactExports.useState(initialCrop);
  const [isDragging, setIsDragging] = reactExports.useState(false);
  const [dragHandle, setDragHandle] = reactExports.useState(null);
  const [dragStart, setDragStart] = reactExports.useState({ x: 0, y: 0 });
  const [cropStart, setCropStart] = reactExports.useState(initialCrop);
  const [lockedAspect, setLockedAspect] = reactExports.useState(null);
  const [videoSize, setVideoSize] = reactExports.useState({ width: 0, height: 0 });
  const [isLoading, setIsLoading] = reactExports.useState(true);
  reactExports.useEffect(() => {
    setIsLoading(true);
    if (mediaType === "image") {
      const image = imageDisplayRef.current;
      if (!image) return;
      const handleLoad = () => {
        if (image.naturalWidth > 0 && image.naturalHeight > 0) {
          setVideoSize({
            width: image.naturalWidth,
            height: image.naturalHeight
          });
          setIsLoading(false);
        }
      };
      const handleError = () => {
        console.error("[CropModeView] Image load error");
        setIsLoading(false);
      };
      image.addEventListener("load", handleLoad);
      image.addEventListener("error", handleError);
      image.src = videoSrc;
      return () => {
        image.removeEventListener("load", handleLoad);
        image.removeEventListener("error", handleError);
      };
    } else {
      const video = videoDisplayRef.current;
      if (!video) return;
      const handleLoadedMetadata = () => {
        if (video.videoWidth > 0 && video.videoHeight > 0) {
          setVideoSize({
            width: video.videoWidth,
            height: video.videoHeight
          });
          setIsLoading(false);
        }
      };
      const handleError = () => {
        console.error("[CropModeView] Video load error");
        setIsLoading(false);
      };
      video.addEventListener("loadedmetadata", handleLoadedMetadata);
      video.addEventListener("error", handleError);
      video.src = videoSrc;
      video.currentTime = currentTime;
      return () => {
        video.removeEventListener("loadedmetadata", handleLoadedMetadata);
        video.removeEventListener("error", handleError);
      };
    }
  }, [videoSrc, currentTime, mediaType]);
  const handleMouseDown = (e, handle) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
    setDragHandle(handle);
    setDragStart({ x: e.clientX, y: e.clientY });
    setCropStart(crop);
  };
  const handleMouseMove = (e) => {
    if (!isDragging || !dragHandle || !containerRef.current) return;
    const deltaX = (e.clientX - dragStart.x) / (videoSize.width * scale);
    const deltaY = (e.clientY - dragStart.y) / (videoSize.height * scale);
    let newCrop = { ...cropStart };
    if (dragHandle === "center") {
      newCrop.x = Math.max(
        0,
        Math.min(1 - cropStart.width, cropStart.x + deltaX)
      );
      newCrop.y = Math.max(
        0,
        Math.min(1 - cropStart.height, cropStart.y + deltaY)
      );
    } else if (dragHandle === "nw") {
      const minDeltaX = -cropStart.x;
      const maxDeltaX = cropStart.width - 0.05;
      const minDeltaY = -cropStart.y;
      const maxDeltaY = cropStart.height - 0.05;
      const clampedDeltaX = Math.max(minDeltaX, Math.min(deltaX, maxDeltaX));
      const clampedDeltaY = Math.max(minDeltaY, Math.min(deltaY, maxDeltaY));
      if (lockedAspect) {
        const avgDelta = (clampedDeltaX + clampedDeltaY) / 2;
        newCrop.x = cropStart.x + avgDelta;
        newCrop.y = cropStart.y + avgDelta;
        newCrop.width = cropStart.width - avgDelta;
        newCrop.height = cropStart.height - avgDelta;
      } else {
        newCrop.x = cropStart.x + clampedDeltaX;
        newCrop.y = cropStart.y + clampedDeltaY;
        newCrop.width = cropStart.width - clampedDeltaX;
        newCrop.height = cropStart.height - clampedDeltaY;
      }
    } else if (dragHandle === "ne") {
      const minDeltaY = -cropStart.y;
      const maxDeltaY = cropStart.height - 0.05;
      const clampedDeltaY = Math.max(minDeltaY, Math.min(deltaY, maxDeltaY));
      if (lockedAspect) {
        const avgDelta = (-deltaX + clampedDeltaY) / 2;
        newCrop.y = cropStart.y + avgDelta;
        newCrop.width = cropStart.width - avgDelta;
        newCrop.height = cropStart.height - avgDelta;
      } else {
        newCrop.y = cropStart.y + clampedDeltaY;
        newCrop.width = Math.min(1 - cropStart.x, cropStart.width + deltaX);
        newCrop.height = cropStart.height - clampedDeltaY;
      }
    } else if (dragHandle === "sw") {
      const minDeltaX = -cropStart.x;
      const maxDeltaX = cropStart.width - 0.05;
      const clampedDeltaX = Math.max(minDeltaX, Math.min(deltaX, maxDeltaX));
      if (lockedAspect) {
        const avgDelta = (clampedDeltaX - deltaY) / 2;
        newCrop.x = cropStart.x + avgDelta;
        newCrop.width = cropStart.width - avgDelta;
        newCrop.height = cropStart.height - avgDelta;
      } else {
        newCrop.x = cropStart.x + clampedDeltaX;
        newCrop.width = cropStart.width - clampedDeltaX;
        newCrop.height = Math.min(1 - cropStart.y, cropStart.height + deltaY);
      }
    } else if (dragHandle === "se") {
      if (lockedAspect) {
        const avgDelta = (deltaX + deltaY) / 2;
        newCrop.width = Math.min(
          1 - cropStart.x,
          Math.max(0.1, cropStart.width + avgDelta)
        );
        newCrop.height = Math.min(
          1 - cropStart.y,
          Math.max(0.1, cropStart.height + avgDelta)
        );
      } else {
        newCrop.width = Math.min(
          1 - cropStart.x,
          Math.max(0.1, cropStart.width + deltaX)
        );
        newCrop.height = Math.min(
          1 - cropStart.y,
          Math.max(0.1, cropStart.height + deltaY)
        );
      }
    } else if (dragHandle === "n") {
      const minDelta = -cropStart.y;
      const maxDelta = cropStart.height - 0.05;
      const clampedDelta = Math.max(minDelta, Math.min(deltaY, maxDelta));
      newCrop.y = cropStart.y + clampedDelta;
      newCrop.height = cropStart.height - clampedDelta;
    } else if (dragHandle === "s") {
      newCrop.height = Math.min(
        1 - cropStart.y,
        Math.max(0.1, cropStart.height + deltaY)
      );
    } else if (dragHandle === "w") {
      const minDelta = -cropStart.x;
      const maxDelta = cropStart.width - 0.05;
      const clampedDelta = Math.max(minDelta, Math.min(deltaX, maxDelta));
      newCrop.x = cropStart.x + clampedDelta;
      newCrop.width = cropStart.width - clampedDelta;
    } else if (dragHandle === "e") {
      newCrop.width = Math.min(
        1 - cropStart.x,
        Math.max(0.1, cropStart.width + deltaX)
      );
    }
    newCrop.width = Math.max(0.05, Math.min(1, newCrop.width));
    newCrop.height = Math.max(0.05, Math.min(1, newCrop.height));
    newCrop.x = Math.max(0, Math.min(1 - newCrop.width, newCrop.x));
    newCrop.y = Math.max(0, Math.min(1 - newCrop.height, newCrop.y));
    setCrop(newCrop);
  };
  const displaySize = videoSize.width > 0 && canvasWidth > 0 && canvasHeight > 0 ? (() => {
    const videoAspect = videoSize.width / videoSize.height;
    const canvasAspect = canvasWidth / canvasHeight;
    let width;
    let height;
    if (videoAspect > canvasAspect) {
      width = canvasWidth;
      height = canvasWidth / videoAspect;
    } else {
      height = canvasHeight;
      width = canvasHeight * videoAspect;
    }
    return { width, height };
  })() : { width: canvasWidth, height: canvasHeight };
  const scale = videoSize.width > 0 ? displaySize.width / videoSize.width : 1;
  const cropPixels = videoSize.width > 0 ? {
    x: crop.x * videoSize.width * scale,
    y: crop.y * videoSize.height * scale,
    width: crop.width * videoSize.width * scale,
    height: crop.height * videoSize.height * scale
  } : { x: 0, y: 0, width: 0, height: 0 };
  const handleMouseUp = () => {
    if (isDragging && dragHandle) {
      onCropChange(crop);
    }
    setIsDragging(false);
    setDragHandle(null);
  };
  reactExports.useEffect(() => {
    if (isDragging) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
      return () => {
        window.removeEventListener("mousemove", handleMouseMove);
        window.removeEventListener("mouseup", handleMouseUp);
      };
    }
  }, [
    isDragging,
    dragHandle,
    dragStart,
    cropStart,
    lockedAspect,
    videoSize,
    scale
  ]);
  const handleAspectRatio = (ratio) => {
    setLockedAspect(ratio);
    if (ratio) {
      const currentAspect = crop.width / crop.height;
      let newCrop;
      if (currentAspect > ratio) {
        const newWidth = crop.height * ratio;
        newCrop = {
          ...crop,
          x: crop.x + (crop.width - newWidth) / 2,
          width: newWidth
        };
      } else {
        const newHeight = crop.width / ratio;
        newCrop = {
          ...crop,
          y: crop.y + (crop.height - newHeight) / 2,
          height: newHeight
        };
      }
      setCrop(newCrop);
      onCropChange(newCrop);
    }
  };
  const handleReset = () => {
    const resetCrop = { x: 0, y: 0, width: 1, height: 1 };
    setCrop(resetCrop);
    setLockedAspect(null);
    onCropChange(resetCrop);
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "absolute inset-0 z-10 bg-background-secondary flex flex-col", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between p-3 bg-background border-b border-border", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-medium text-text-primary", children: "Crop Video" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center gap-1", children: ASPECT_RATIOS.map((ratio) => /* @__PURE__ */ jsxRuntimeExports.jsx(
          ToolcraftButton,
          {
            label: ratio.label,
            variant: lockedAspect === ratio.value ? "primary" : "secondary",
            size: "sm",
            onClick: () => handleAspectRatio(ratio.value),
            isDisabled: isLoading,
            className: `px-2.5 py-1 text-xs rounded transition-colors ${lockedAspect === ratio.value ? "bg-primary text-white font-medium" : "bg-background-tertiary text-text-secondary hover:bg-background-secondary"}`
          },
          ratio.label
        )) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          ToolcraftIconButton,
          {
            label: "Reset crop",
            icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Maximize2, { size: 14, "aria-hidden": true }),
            variant: "ghost",
            size: "sm",
            onClick: handleReset,
            isDisabled: isLoading,
            className: "p-1 text-text-muted hover:bg-background-secondary rounded transition-colors"
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          ToolcraftButton,
          {
            label: "Cancel",
            icon: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 14, "aria-hidden": true }),
            variant: "secondary",
            size: "sm",
            onClick: onCancel,
            className: "px-3 py-1.5 text-xs bg-background-tertiary hover:bg-background-secondary text-text-primary rounded transition-colors flex items-center gap-1.5"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          ToolcraftButton,
          {
            label: "Apply",
            icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 14, "aria-hidden": true }),
            variant: "primary",
            size: "sm",
            onClick: () => {
              onCropChange(crop);
              onComplete();
            },
            isDisabled: isLoading,
            className: "px-3 py-1.5 text-xs bg-primary hover:bg-primary/90 text-black font-medium rounded transition-colors flex items-center gap-1.5"
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 flex items-center justify-center p-4 overflow-hidden relative", children: [
      isLoading && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 flex items-center justify-center bg-background-secondary", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-text-muted text-sm", children: "Loading video..." }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          ref: containerRef,
          className: "relative",
          style: {
            width: displaySize.width,
            height: displaySize.height,
            opacity: isLoading ? 0 : 1
          },
          children: [
            mediaType === "image" ? /* @__PURE__ */ jsxRuntimeExports.jsx(
              "img",
              {
                ref: imageDisplayRef,
                className: "w-full h-full",
                style: { objectFit: "contain" },
                alt: "Crop preview"
              }
            ) : /* @__PURE__ */ jsxRuntimeExports.jsx(
              "video",
              {
                ref: videoDisplayRef,
                className: "w-full h-full",
                style: { objectFit: "contain" },
                muted: true,
                playsInline: true,
                preload: "metadata"
              }
            ),
            !isLoading && videoSize.width > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "svg",
                {
                  className: "absolute inset-0 pointer-events-none",
                  width: displaySize.width,
                  height: displaySize.height,
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("defs", { children: /* @__PURE__ */ jsxRuntimeExports.jsxs("mask", { id: "crop-mask", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "rect",
                        {
                          x: "0",
                          y: "0",
                          width: displaySize.width,
                          height: displaySize.height,
                          fill: "white"
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "rect",
                        {
                          x: cropPixels.x,
                          y: cropPixels.y,
                          width: cropPixels.width,
                          height: cropPixels.height,
                          fill: "black"
                        }
                      )
                    ] }) }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "rect",
                      {
                        x: "0",
                        y: "0",
                        width: displaySize.width,
                        height: displaySize.height,
                        fill: "black",
                        opacity: "0.6",
                        mask: "url(#crop-mask)"
                      }
                    )
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "div",
                {
                  className: "absolute border-2 border-white pointer-events-auto cursor-move",
                  style: {
                    left: cropPixels.x,
                    top: cropPixels.y,
                    width: cropPixels.width,
                    height: cropPixels.height
                  },
                  onMouseDown: (e) => handleMouseDown(e, "center"),
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "svg",
                      {
                        className: "absolute inset-0 pointer-events-none",
                        width: "100%",
                        height: "100%",
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "line",
                            {
                              x1: "33.33%",
                              y1: "0",
                              x2: "33.33%",
                              y2: "100%",
                              stroke: "white",
                              strokeWidth: "1",
                              opacity: "0.5"
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "line",
                            {
                              x1: "66.66%",
                              y1: "0",
                              x2: "66.66%",
                              y2: "100%",
                              stroke: "white",
                              strokeWidth: "1",
                              opacity: "0.5"
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "line",
                            {
                              x1: "0",
                              y1: "33.33%",
                              x2: "100%",
                              y2: "33.33%",
                              stroke: "white",
                              strokeWidth: "1",
                              opacity: "0.5"
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "line",
                            {
                              x1: "0",
                              y1: "66.66%",
                              x2: "100%",
                              y2: "66.66%",
                              stroke: "white",
                              strokeWidth: "1",
                              opacity: "0.5"
                            }
                          )
                        ]
                      }
                    ),
                    ["nw", "ne", "sw", "se"].map((handle) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "div",
                      {
                        className: "absolute w-4 h-4 bg-white border-2 border-gray-800 rounded-sm cursor-nwse-resize pointer-events-auto hover:bg-primary transition-colors",
                        style: {
                          top: handle.includes("n") ? -8 : void 0,
                          bottom: handle.includes("s") ? -8 : void 0,
                          left: handle.includes("w") ? -8 : void 0,
                          right: handle.includes("e") ? -8 : void 0
                        },
                        onMouseDown: (e) => handleMouseDown(e, handle)
                      },
                      handle
                    )),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "div",
                      {
                        className: "absolute w-16 h-4 bg-white border-2 border-gray-800 rounded-sm cursor-ns-resize pointer-events-auto hover:bg-primary transition-colors -top-2 left-1/2 -translate-x-1/2",
                        onMouseDown: (e) => handleMouseDown(e, "n")
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "div",
                      {
                        className: "absolute w-16 h-4 bg-white border-2 border-gray-800 rounded-sm cursor-ns-resize pointer-events-auto hover:bg-primary transition-colors -bottom-2 left-1/2 -translate-x-1/2",
                        onMouseDown: (e) => handleMouseDown(e, "s")
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "div",
                      {
                        className: "absolute w-4 h-16 bg-white border-2 border-gray-800 rounded-sm cursor-ew-resize pointer-events-auto hover:bg-primary transition-colors -left-2 top-1/2 -translate-y-1/2",
                        onMouseDown: (e) => handleMouseDown(e, "w")
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "div",
                      {
                        className: "absolute w-4 h-16 bg-white border-2 border-gray-800 rounded-sm cursor-ew-resize pointer-events-auto hover:bg-primary transition-colors -right-2 top-1/2 -translate-y-1/2",
                        onMouseDown: (e) => handleMouseDown(e, "e")
                      }
                    )
                  ]
                }
              )
            ] })
          ]
        }
      )
    ] })
  ] });
};

const MotionPathHandles = ({
  points,
  canvasWidth: _canvasWidth,
  canvasHeight: _canvasHeight,
  selectedPoint,
  hoveredPoint,
  disabled,
  onPointSelect,
  onPointHover,
  onPointMove,
  onPointRemove,
  onControlPointMove
}) => {
  const [dragState, setDragState] = reactExports.useState(null);
  const svgRef = reactExports.useRef(null);
  const handleMouseDown = reactExports.useCallback(
    (e, type, pointIndex, initialX, initialY) => {
      if (disabled) return;
      e.preventDefault();
      e.stopPropagation();
      setDragState({
        type,
        pointIndex,
        startX: e.clientX,
        startY: e.clientY,
        initialX,
        initialY
      });
      if (type === "point") {
        onPointSelect(pointIndex);
      }
    },
    [disabled, onPointSelect]
  );
  const handleMouseMove = reactExports.useCallback(
    (e) => {
      if (!dragState) return;
      const deltaX = e.clientX - dragState.startX;
      const deltaY = e.clientY - dragState.startY;
      const newX = dragState.initialX + deltaX;
      const newY = dragState.initialY + deltaY;
      if (dragState.type === "point") {
        onPointMove(dragState.pointIndex, newX, newY);
      } else {
        onControlPointMove(dragState.pointIndex, dragState.type, newX, newY);
      }
    },
    [dragState, onPointMove, onControlPointMove]
  );
  const handleMouseUp = reactExports.useCallback(() => {
    setDragState(null);
  }, []);
  reactExports.useEffect(() => {
    if (dragState) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
      return () => {
        window.removeEventListener("mousemove", handleMouseMove);
        window.removeEventListener("mouseup", handleMouseUp);
      };
    }
  }, [dragState, handleMouseMove, handleMouseUp]);
  const handleContextMenu = reactExports.useCallback(
    (e, index) => {
      e.preventDefault();
      if (points.length > 2) {
        onPointRemove(index);
      }
    },
    [points.length, onPointRemove]
  );
  return /* @__PURE__ */ jsxRuntimeExports.jsx("g", { ref: svgRef, children: points.map((point, index) => {
    const isSelected = selectedPoint === index;
    const isHovered = hoveredPoint === index;
    const showHandles = isSelected && point.controlPoints;
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("g", { children: [
      showHandles && point.controlPoints && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "line",
          {
            x1: point.controlPoints.cp1.x,
            y1: point.controlPoints.cp1.y,
            x2: point.screenX,
            y2: point.screenY,
            stroke: "#a855f7",
            strokeWidth: "1",
            opacity: "0.6"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "line",
          {
            x1: point.screenX,
            y1: point.screenY,
            x2: point.controlPoints.cp2.x,
            y2: point.controlPoints.cp2.y,
            stroke: "#a855f7",
            strokeWidth: "1",
            opacity: "0.6"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "circle",
          {
            cx: point.controlPoints.cp1.x,
            cy: point.controlPoints.cp1.y,
            r: "5",
            fill: "#a855f7",
            stroke: "white",
            strokeWidth: "1",
            className: "cursor-move pointer-events-auto",
            onMouseDown: (e) => handleMouseDown(
              e,
              "cp1",
              index,
              point.controlPoints.cp1.x,
              point.controlPoints.cp1.y
            )
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "circle",
          {
            cx: point.controlPoints.cp2.x,
            cy: point.controlPoints.cp2.y,
            r: "5",
            fill: "#a855f7",
            stroke: "white",
            strokeWidth: "1",
            className: "cursor-move pointer-events-auto",
            onMouseDown: (e) => handleMouseDown(
              e,
              "cp2",
              index,
              point.controlPoints.cp2.x,
              point.controlPoints.cp2.y
            )
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "g",
        {
          transform: `translate(${point.screenX}, ${point.screenY}) rotate(45)`,
          className: "pointer-events-auto cursor-move",
          onMouseDown: (e) => handleMouseDown(e, "point", index, point.screenX, point.screenY),
          onMouseEnter: () => onPointHover(index),
          onMouseLeave: () => onPointHover(null),
          onContextMenu: (e) => handleContextMenu(e, index),
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "rect",
              {
                x: "-7",
                y: "-7",
                width: "14",
                height: "14",
                fill: isSelected ? "#22d3ee" : isHovered ? "#67e8f9" : "white",
                stroke: isSelected ? "white" : "#22d3ee",
                strokeWidth: "2",
                rx: "2"
              }
            ),
            index === 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
              "text",
              {
                transform: "rotate(-45)",
                x: "0",
                y: "4",
                textAnchor: "middle",
                fill: isSelected ? "white" : "#22d3ee",
                fontSize: "8",
                fontWeight: "bold",
                className: "pointer-events-none select-none",
                children: "S"
              }
            ),
            index === points.length - 1 && index !== 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
              "text",
              {
                transform: "rotate(-45)",
                x: "0",
                y: "4",
                textAnchor: "middle",
                fill: isSelected ? "white" : "#22d3ee",
                fontSize: "8",
                fontWeight: "bold",
                className: "pointer-events-none select-none",
                children: "E"
              }
            )
          ]
        }
      )
    ] }, `point-${index}`);
  }) });
};

const MotionPathOverlay = ({
  config,
  canvasWidth,
  canvasHeight,
  currentTime,
  clipDuration,
  onPointMove,
  onPointAdd,
  onPointRemove,
  onControlPointMove,
  disabled = false
}) => {
  const [selectedPoint, setSelectedPoint] = reactExports.useState(null);
  const [hoveredPoint, setHoveredPoint] = reactExports.useState(null);
  const screenPoints = reactExports.useMemo(() => {
    return config.points.map((point) => ({
      ...point,
      screenX: canvasWidth / 2 + point.x,
      screenY: canvasHeight / 2 + point.y,
      controlPoints: point.controlPoints ? {
        cp1: {
          x: canvasWidth / 2 + point.controlPoints.cp1.x,
          y: canvasHeight / 2 + point.controlPoints.cp1.y
        },
        cp2: {
          x: canvasWidth / 2 + point.controlPoints.cp2.x,
          y: canvasHeight / 2 + point.controlPoints.cp2.y
        }
      } : void 0
    }));
  }, [config.points, canvasWidth, canvasHeight]);
  const svgPath = reactExports.useMemo(() => {
    if (screenPoints.length < 2) return "";
    const pathPoints = screenPoints.map((p) => ({
      x: p.screenX,
      y: p.screenY,
      time: p.time,
      controlPoints: p.controlPoints
    }));
    return generateBezierPath(pathPoints);
  }, [screenPoints]);
  const currentPosition = reactExports.useMemo(() => {
    if (config.points.length === 0 || clipDuration <= 0) return null;
    const normalizedTime = currentTime / clipDuration;
    const sortedPoints = [...screenPoints].sort((a, b) => a.time - b.time);
    if (normalizedTime <= sortedPoints[0].time) {
      return { x: sortedPoints[0].screenX, y: sortedPoints[0].screenY };
    }
    if (normalizedTime >= sortedPoints[sortedPoints.length - 1].time) {
      const last = sortedPoints[sortedPoints.length - 1];
      return { x: last.screenX, y: last.screenY };
    }
    for (let i = 0; i < sortedPoints.length - 1; i++) {
      if (normalizedTime >= sortedPoints[i].time && normalizedTime <= sortedPoints[i + 1].time) {
        const p0 = sortedPoints[i];
        const p1 = sortedPoints[i + 1];
        const segmentDuration = p1.time - p0.time;
        const t = segmentDuration > 0 ? (normalizedTime - p0.time) / segmentDuration : 0;
        if (p0.controlPoints && p1.controlPoints) {
          return cubicBezierPoint(
            { x: p0.screenX, y: p0.screenY },
            p0.controlPoints.cp2,
            p1.controlPoints.cp1,
            { x: p1.screenX, y: p1.screenY },
            t
          );
        }
        return {
          x: p0.screenX + (p1.screenX - p0.screenX) * t,
          y: p0.screenY + (p1.screenY - p0.screenY) * t
        };
      }
    }
    return null;
  }, [screenPoints, currentTime, clipDuration, config.points.length]);
  const handlePathClick = reactExports.useCallback(
    (e) => {
      if (disabled) return;
      const svg = e.currentTarget.closest("svg");
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const worldX = x - canvasWidth / 2;
      const worldY = y - canvasHeight / 2;
      let insertTime = 0.5;
      if (screenPoints.length >= 2) {
        let minDist = Infinity;
        let bestTime = 0.5;
        for (let i = 0; i < screenPoints.length - 1; i++) {
          const p0 = screenPoints[i];
          const p1 = screenPoints[i + 1];
          const dx = p1.screenX - p0.screenX;
          const dy = p1.screenY - p0.screenY;
          const len = Math.sqrt(dx * dx + dy * dy);
          if (len === 0) continue;
          const t = Math.max(
            0,
            Math.min(
              1,
              ((x - p0.screenX) * dx + (y - p0.screenY) * dy) / (len * len)
            )
          );
          const projX = p0.screenX + t * dx;
          const projY = p0.screenY + t * dy;
          const dist = Math.sqrt((x - projX) ** 2 + (y - projY) ** 2);
          if (dist < minDist) {
            minDist = dist;
            bestTime = p0.time + t * (p1.time - p0.time);
          }
        }
        insertTime = bestTime;
      }
      onPointAdd({
        x: worldX,
        y: worldY,
        time: insertTime
      });
    },
    [canvasWidth, canvasHeight, screenPoints, onPointAdd, disabled]
  );
  const handlePointSelect = reactExports.useCallback((index) => {
    setSelectedPoint((prev) => prev === index ? null : index);
  }, []);
  if (!config.enabled || !config.showPath) {
    return null;
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "svg",
    {
      className: "absolute inset-0 pointer-events-none",
      width: canvasWidth,
      height: canvasHeight,
      style: { overflow: "visible" },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("defs", { children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          "marker",
          {
            id: "motion-path-arrow",
            markerWidth: "6",
            markerHeight: "6",
            refX: "3",
            refY: "3",
            orient: "auto",
            markerUnits: "strokeWidth",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M0,0 L6,3 L0,6 Z", fill: "#22d3ee" })
          }
        ) }),
        svgPath && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "path",
            {
              d: svgPath,
              fill: "none",
              stroke: "#22d3ee",
              strokeWidth: "2",
              strokeDasharray: "6 3",
              opacity: "0.8",
              className: "pointer-events-auto cursor-crosshair",
              onClick: handlePathClick
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "path",
            {
              d: svgPath,
              fill: "none",
              stroke: "transparent",
              strokeWidth: "16",
              className: "pointer-events-auto cursor-crosshair",
              onClick: handlePathClick
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          MotionPathHandles,
          {
            points: screenPoints,
            canvasWidth,
            canvasHeight,
            selectedPoint,
            hoveredPoint,
            disabled,
            onPointSelect: handlePointSelect,
            onPointHover: setHoveredPoint,
            onPointMove: (index, screenX, screenY) => {
              const worldX = screenX - canvasWidth / 2;
              const worldY = screenY - canvasHeight / 2;
              onPointMove(index, worldX, worldY);
            },
            onPointRemove,
            onControlPointMove: (pointIndex, handleType, screenX, screenY) => {
              const worldX = screenX - canvasWidth / 2;
              const worldY = screenY - canvasHeight / 2;
              onControlPointMove(pointIndex, handleType, worldX, worldY);
            }
          }
        ),
        currentPosition && /* @__PURE__ */ jsxRuntimeExports.jsxs("g", { transform: `translate(${currentPosition.x}, ${currentPosition.y})`, children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { r: "8", fill: "#22d3ee", opacity: "0.3" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { r: "5", fill: "#22d3ee" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { r: "3", fill: "white" })
        ] }),
        screenPoints.map((point, index) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "text",
          {
            x: point.screenX + 12,
            y: point.screenY - 12,
            fill: "white",
            fontSize: "10",
            fontFamily: "system-ui",
            className: "pointer-events-none select-none",
            children: [
              (point.time * 100).toFixed(0),
              "%"
            ]
          },
          `label-${index}`
        ))
      ]
    }
  );
};
function cubicBezierPoint(p0, cp1, cp2, p1, t) {
  const oneMinusT = 1 - t;
  const oneMinusT2 = oneMinusT * oneMinusT;
  const oneMinusT3 = oneMinusT2 * oneMinusT;
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: oneMinusT3 * p0.x + 3 * oneMinusT2 * t * cp1.x + 3 * oneMinusT * t2 * cp2.x + t3 * p1.x,
    y: oneMinusT3 * p0.y + 3 * oneMinusT2 * t * cp1.y + 3 * oneMinusT * t2 * cp2.y + t3 * p1.y
  };
}

const ParticleRenderer = ({
  effects,
  width,
  height,
  currentTime,
  isPlaying
}) => {
  const containerRef = reactExports.useRef(null);
  const rendererRef = reactExports.useRef(null);
  const sceneRef = reactExports.useRef(null);
  const cameraRef = reactExports.useRef(null);
  const geometryRef = reactExports.useRef(null);
  const animationFrameRef = reactExports.useRef(null);
  const currentTimeRef = reactExports.useRef(currentTime);
  const lastFrameTimeRef = reactExports.useRef(performance.now());
  const playStartTimeRef = reactExports.useRef(0);
  const playStartPlayheadRef = reactExports.useRef(0);
  const isPlayingRef = reactExports.useRef(isPlaying);
  const [isReady, setIsReady] = React.useState(false);
  const engine = reactExports.useMemo(() => getParticleEngine(), []);
  reactExports.useEffect(() => {
    currentTimeRef.current = currentTime;
  }, [currentTime]);
  reactExports.useEffect(() => {
    engine.setCanvasSize(width, height);
  }, [engine, width, height]);
  const prevEffectIdsRef = reactExports.useRef(/* @__PURE__ */ new Set());
  reactExports.useEffect(() => {
    const currentIds = new Set(effects.map((e) => e.id));
    const prevIds = prevEffectIdsRef.current;
    for (const effect of effects) {
      const existingEffect = engine.getEffect(effect.id);
      if (!existingEffect) {
        engine.addEffect(effect);
      } else if (!prevIds.has(effect.id)) {
        engine.updateEffect(effect.id, effect.config);
      }
    }
    for (const prevId of prevIds) {
      if (!currentIds.has(prevId)) {
        engine.removeEffect(prevId);
      }
    }
    prevEffectIdsRef.current = currentIds;
  }, [effects, engine]);
  reactExports.useEffect(() => {
    if (!containerRef.current || width <= 0 || height <= 0) {
      return;
    }
    const scene = new Scene();
    sceneRef.current = scene;
    const camera = new OrthographicCamera(
      0,
      width,
      height,
      0,
      0.1,
      1e3
    );
    camera.position.z = 100;
    cameraRef.current = camera;
    const renderer = new WebGLRenderer({
      alpha: true,
      antialias: true,
      premultipliedAlpha: false
    });
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0, 0);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.objectFit = "contain";
    renderer.domElement.style.position = "absolute";
    renderer.domElement.style.top = "0";
    renderer.domElement.style.left = "0";
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;
    const geometry = new BufferGeometry();
    const positions = new Float32Array(1e4 * 3);
    const colors = new Float32Array(1e4 * 3);
    const sizes = new Float32Array(1e4);
    const alphas = new Float32Array(1e4);
    geometry.setAttribute("position", new BufferAttribute(positions, 3));
    geometry.setAttribute("color", new BufferAttribute(colors, 3));
    geometry.setAttribute("size", new BufferAttribute(sizes, 1));
    geometry.setAttribute("alpha", new BufferAttribute(alphas, 1));
    geometryRef.current = geometry;
    const material = new PointsMaterial({
      size: 12,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      blending: AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: false
    });
    const points = new Points(geometry, material);
    scene.add(points);
    setIsReady(true);
    return () => {
      setIsReady(false);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (containerRef.current && renderer.domElement) {
        containerRef.current.removeChild(renderer.domElement);
      }
    };
  }, [width, height]);
  const hexToRgbNormalized = reactExports.useCallback(
    (hex) => {
      const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
      if (result) {
        return {
          r: parseInt(result[1], 16) / 255,
          g: parseInt(result[2], 16) / 255,
          b: parseInt(result[3], 16) / 255
        };
      }
      const rgbMatch = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/i.exec(hex);
      if (rgbMatch) {
        return {
          r: parseInt(rgbMatch[1], 10) / 255,
          g: parseInt(rgbMatch[2], 10) / 255,
          b: parseInt(rgbMatch[3], 10) / 255
        };
      }
      return { r: 1, g: 1, b: 1 };
    },
    []
  );
  const updateParticles = reactExports.useCallback(
    (particles) => {
      if (!geometryRef.current) return;
      const positions = geometryRef.current.attributes.position.array;
      const colors = geometryRef.current.attributes.color.array;
      const sizes = geometryRef.current.attributes.size.array;
      const count = Math.min(particles.length, 1e4);
      for (let i = 0; i < count; i++) {
        const particle = particles[i];
        const i3 = i * 3;
        positions[i3] = particle.position.x;
        positions[i3 + 1] = height - particle.position.y;
        positions[i3 + 2] = particle.position.z;
        const rgb = hexToRgbNormalized(particle.color);
        colors[i3] = rgb.r * particle.opacity;
        colors[i3 + 1] = rgb.g * particle.opacity;
        colors[i3 + 2] = rgb.b * particle.opacity;
        sizes[i] = particle.size;
      }
      for (let i = count; i < 1e4; i++) {
        const i3 = i * 3;
        positions[i3] = 0;
        positions[i3 + 1] = 0;
        positions[i3 + 2] = -1e3;
        sizes[i] = 0;
      }
      geometryRef.current.attributes.position.needsUpdate = true;
      geometryRef.current.attributes.color.needsUpdate = true;
      geometryRef.current.attributes.size.needsUpdate = true;
      geometryRef.current.setDrawRange(0, count);
    },
    [hexToRgbNormalized, height]
  );
  const render = reactExports.useCallback(() => {
    if (!rendererRef.current || !sceneRef.current || !cameraRef.current) return;
    rendererRef.current.render(sceneRef.current, cameraRef.current);
  }, []);
  reactExports.useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);
  reactExports.useEffect(() => {
    if (!isReady) return;
    if (isPlaying) {
      playStartTimeRef.current = performance.now();
      playStartPlayheadRef.current = currentTimeRef.current;
      lastFrameTimeRef.current = performance.now();
      const animate = () => {
        if (!isPlayingRef.current) return;
        const now = performance.now();
        const deltaMs = now - lastFrameTimeRef.current;
        lastFrameTimeRef.current = now;
        const deltaTime = deltaMs / 1e3;
        const elapsedSinceStart = (now - playStartTimeRef.current) / 1e3;
        const estimatedCurrentTime = playStartPlayheadRef.current + elapsedSinceStart;
        engine.update(estimatedCurrentTime, deltaTime);
        const particles = engine.getParticles();
        updateParticles(particles);
        render();
        animationFrameRef.current = requestAnimationFrame(animate);
      };
      animationFrameRef.current = requestAnimationFrame(animate);
      return () => {
        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current);
          animationFrameRef.current = null;
        }
      };
    } else {
      engine.update(currentTime, 1 / 30);
      const particles = engine.getParticles();
      updateParticles(particles);
      render();
    }
  }, [isPlaying, isReady, currentTime, engine, updateParticles, render, effects]);
  reactExports.useEffect(() => {
    if (cameraRef.current) {
      cameraRef.current.left = 0;
      cameraRef.current.right = width;
      cameraRef.current.top = height;
      cameraRef.current.bottom = 0;
      cameraRef.current.updateProjectionMatrix();
    }
    if (rendererRef.current) {
      rendererRef.current.setSize(width, height, false);
    }
  }, [width, height]);
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      ref: containerRef,
      className: "absolute inset-0 pointer-events-none w-full h-full",
      style: { zIndex: 50 }
    }
  );
};

function snapAxis(value, candidates, threshold) {
  let nearest = null;
  let nearestDistance = Infinity;
  for (const candidate of candidates) {
    const distance = Math.abs(candidate.value - value);
    if (distance <= threshold && distance < nearestDistance) {
      nearest = candidate;
      nearestDistance = distance;
    }
  }
  return nearest ? { value: nearest.value, guide: nearest.guide } : { value, guide: null };
}
function snapCanvasPosition({
  x,
  y,
  xCandidates,
  yCandidates,
  thresholdX,
  thresholdY,
  enabled = true
}) {
  if (!enabled) return { x, y, guideX: null, guideY: null };
  const snappedX = snapAxis(x, xCandidates, thresholdX);
  const snappedY = snapAxis(y, yCandidates, thresholdY);
  return {
    x: snappedX.value,
    y: snappedY.value,
    guideX: snappedX.guide,
    guideY: snappedY.guide
  };
}

const TaskItem = ({ task }) => {
  const getIcon = () => {
    switch (task.status) {
      case "queued":
        return /* @__PURE__ */ jsxRuntimeExports.jsx(Clock, { size: 14, className: "text-text-muted", "aria-hidden": true });
      case "processing":
        return /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 14, className: "text-blue-400 animate-spin", "aria-hidden": true });
      case "completed":
        return /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheckBig, { size: 14, className: "text-green-400", "aria-hidden": true });
      case "failed":
        return /* @__PURE__ */ jsxRuntimeExports.jsx(CircleX, { size: 14, className: "text-red-400", "aria-hidden": true });
    }
  };
  const getStatusColor = () => {
    switch (task.status) {
      case "queued":
        return "text-text-muted";
      case "processing":
        return "text-blue-400";
      case "completed":
        return "text-green-400";
      case "failed":
        return "text-red-400";
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(ToolcraftCard, { variant: "muted", padding: 2, className: "flex items-center gap-3 bg-black/20", children: [
    getIcon(),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-w-0", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftText, { type: "supporting", weight: "bold", maxLines: 1, children: PROCESSING_TYPE_LABELS[task.type] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftText, { type: "supporting", className: `text-[10px] ${getStatusColor()}`, children: task.status === "processing" ? `${task.progress}%` : task.status })
      ] }),
      task.status === "processing" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-1", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          ToolcraftProgressBar,
          {
            label: `${PROCESSING_TYPE_LABELS[task.type]} progress`,
            isLabelHidden: true,
            value: task.progress,
            max: 100,
            variant: "accent"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          ToolcraftText,
          {
            type: "supporting",
            color: "secondary",
            display: "block",
            maxLines: 1,
            className: "mt-0.5 text-[9px]",
            children: task.message
          }
        )
      ] }),
      task.status === "failed" && task.error && /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftText, { type: "supporting", display: "block", maxLines: 1, className: "mt-0.5 text-[9px] text-red-400", children: task.error })
    ] })
  ] });
};
const ProcessingOverlay = () => {
  const { tasks, isProcessing, getOverallProgress } = useProcessingStore();
  const taskList = Array.from(tasks.values());
  const activeTasks = taskList.filter(
    (t) => t.status === "queued" || t.status === "processing"
  );
  if (!isProcessing || activeTasks.length === 0) {
    return null;
  }
  const { progress } = getOverallProgress();
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
    ToolcraftCard,
    {
      variant: "default",
      padding: 6,
      className: "max-w-sm w-full mx-4 bg-background-secondary/95 shadow-2xl border border-border",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 mb-4", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 20, className: "text-blue-400 animate-spin", "aria-hidden": true }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftText, { as: "h3", type: "label", weight: "bold", display: "block", children: "Processing Effects" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(ToolcraftText, { type: "supporting", color: "secondary", display: "block", children: [
              activeTasks.length,
              " task",
              activeTasks.length !== 1 ? "s" : "",
              " in progress"
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-4", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between mb-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftText, { type: "supporting", color: "secondary", className: "text-[10px]", children: "Overall Progress" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(ToolcraftText, { type: "supporting", color: "secondary", className: "text-[10px] font-mono", children: [
              progress,
              "%"
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            ToolcraftProgressBar,
            {
              label: "Overall progress",
              isLabelHidden: true,
              value: progress,
              max: 100,
              variant: "accent"
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "max-h-48 overflow-y-auto", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-2", children: activeTasks.map((task) => /* @__PURE__ */ jsxRuntimeExports.jsx(TaskItem, { task }, task.id)) }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftText, { type: "supporting", color: "secondary", display: "block", justify: "center", className: "mt-4 text-[10px]", children: "Please wait while effects are being applied..." })
      ]
    }
  ) });
};

const adjustmentBlendOperation = (mode) => mode === "add" || mode === "linear-dodge" ? "lighter" : mode;
const applyPreviewAdjustmentLayers = async (canvas, ctx, layers, time) => {
  let applied = false;
  const effectsBridge = getEffectsBridge();
  if (!effectsBridge.isInitialized()) return false;
  for (const layer of layers) {
    if (!layer.enabled || layer.opacity <= 0 || time < layer.startTime || time >= layer.startTime + layer.duration) continue;
    const effects = layer.effects.filter((effect) => effect.enabled !== false);
    if (effects.length === 0) continue;
    let source = null;
    let processed = null;
    try {
      source = await createImageBitmap(canvas);
      processed = await effectsBridge.processEffectList(source, effects);
      if (processed.width <= 0 || processed.height <= 0) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity));
      ctx.globalCompositeOperation = adjustmentBlendOperation(layer.blendMode);
      ctx.drawImage(processed, 0, 0, canvas.width, canvas.height);
      ctx.restore();
      applied = true;
    } catch (error) {
      console.warn(`[Preview] Adjustment layer ${layer.id} failed:`, error);
    } finally {
      if (processed && processed !== source) processed.close();
      source?.close();
    }
  }
  return applied;
};
const clipNeedsFrameProcessing = (clipId) => {
  const bgEngine = getBackgroundRemovalEngine();
  if (bgEngine?.isInitialized() && bgEngine.getSettings(clipId).enabled) {
    return true;
  }
  const effectsBridge = getEffectsBridge();
  if (!effectsBridge.isInitialized()) {
    return false;
  }
  if (effectsBridge.getEffects(clipId).some((effect) => effect.enabled)) {
    return true;
  }
  return Object.keys(effectsBridge.getColorGrading(clipId)).length > 0;
};
const clipCssFilterOnly = (clipId) => {
  const bgEngine = getBackgroundRemovalEngine();
  if (bgEngine?.isInitialized() && bgEngine.getSettings(clipId).enabled) {
    return null;
  }
  const effectsBridge = getEffectsBridge();
  if (!effectsBridge.isInitialized()) {
    return null;
  }
  return effectsBridge.getNativeCssFilter(clipId);
};
const preparePreviewFrame = async (clipId, frameCanvas, preferBitmap, allowCanvasByRef = false) => {
  const needsProcessing = clipNeedsFrameProcessing(clipId);
  if (!preferBitmap && !needsProcessing) {
    return {
      frame: frameCanvas,
      cleanup: () => {
      }
    };
  }
  let frameBitmap = null;
  let processedFrame = null;
  try {
    frameBitmap = await createImageBitmap(frameCanvas);
    if (!needsProcessing) {
      return {
        frame: frameBitmap,
        cleanup: () => {
          frameBitmap?.close();
        }
      };
    }
    if (allowCanvasByRef) {
      const effectsCanvas = await applyEffectsToFrameCanvas(
        clipId,
        frameBitmap
      );
      if (effectsCanvas) {
        const sourceBitmap = frameBitmap;
        return {
          frame: effectsCanvas,
          cleanup: () => {
            sourceBitmap.close();
          }
        };
      }
    }
    processedFrame = await applyEffectsToFrame(clipId, frameBitmap);
    if (processedFrame === frameBitmap) {
      return {
        frame: frameBitmap,
        cleanup: () => {
          frameBitmap?.close();
        }
      };
    }
    return {
      frame: processedFrame,
      cleanup: () => {
        processedFrame?.close();
        frameBitmap?.close();
      }
    };
  } catch {
    processedFrame?.close();
    frameBitmap?.close();
    return {
      frame: frameCanvas,
      cleanup: () => {
      }
    };
  }
};
const scaleTransformPositionForPreview = (transform, scale) => {
  if (scale === 1) {
    return transform;
  }
  return {
    ...transform,
    position: {
      x: transform.position.x * scale,
      y: transform.position.y * scale
    }
  };
};
const applyStabilizationTransform = (clip, transform, sourceTime, canvasWidth, canvasHeight, frameWidth, frameHeight) => {
  return getStabilizedTransform(
    clip,
    transform,
    sourceTime,
    {
      canvasWidth,
      canvasHeight,
      sourceWidth: frameWidth,
      sourceHeight: frameHeight
    }
  );
};
const computeFitScale = (fitMode, sourceWidth, sourceHeight, canvasWidth, canvasHeight) => {
  const mode = !fitMode || fitMode === "none" ? "contain" : fitMode;
  if (mode === "stretch" || sourceWidth <= 0 || sourceHeight <= 0 || canvasWidth <= 0 || canvasHeight <= 0) {
    return { x: 1, y: 1 };
  }
  const sourceAspect = sourceWidth / sourceHeight;
  const canvasAspect = canvasWidth / canvasHeight;
  let drawWidth;
  let drawHeight;
  if (mode === "cover") {
    if (sourceAspect > canvasAspect) {
      drawHeight = canvasHeight;
      drawWidth = canvasHeight * sourceAspect;
    } else {
      drawWidth = canvasWidth;
      drawHeight = canvasWidth / sourceAspect;
    }
  } else {
    if (sourceAspect > canvasAspect) {
      drawWidth = canvasWidth;
      drawHeight = canvasWidth / sourceAspect;
    } else {
      drawHeight = canvasHeight;
      drawWidth = canvasHeight * sourceAspect;
    }
  }
  return { x: drawWidth / canvasWidth, y: drawHeight / canvasHeight };
};
const ASPECT_PRESETS = [
  { label: "16:9", width: 1920, height: 1080 },
  { label: "9:16", width: 1080, height: 1920 },
  { label: "1:1", width: 1080, height: 1080 },
  { label: "4:5", width: 1080, height: 1350 },
  { label: "4:3", width: 1440, height: 1080 },
  { label: "21:9", width: 2560, height: 1080 }
];
const aspectLabelFor = (width, height) => {
  const ratio = width / height;
  let closest = ASPECT_PRESETS[0];
  let smallestDelta = Infinity;
  for (const preset of ASPECT_PRESETS) {
    const delta = Math.abs(preset.width / preset.height - ratio);
    if (delta < smallestDelta) {
      smallestDelta = delta;
      closest = preset;
    }
  }
  return smallestDelta < 0.01 ? closest.label : "Custom";
};
const drawBlurredBackdrop = (ctx, source, sourceWidth, sourceHeight, width, height) => {
  if (sourceWidth <= 0 || sourceHeight <= 0) return;
  const sourceAspect = sourceWidth / sourceHeight;
  const canvasAspect = width / height;
  let drawWidth = width;
  let drawHeight = height;
  if (sourceAspect > canvasAspect) {
    drawHeight = height;
    drawWidth = height * sourceAspect;
  } else {
    drawWidth = width;
    drawHeight = width / sourceAspect;
  }
  const drawX = (width - drawWidth) / 2;
  const drawY = (height - drawHeight) / 2;
  const blurPx = Math.max(Math.min(width, height) / 32, 8);
  ctx.save();
  ctx.filter = `blur(${blurPx}px)`;
  ctx.drawImage(source, drawX, drawY, drawWidth, drawHeight);
  ctx.restore();
};
const renderAllLayersWithGPU = async (renderer, layers, canvasWidth, canvasHeight) => {
  try {
    const device = renderer.getDevice();
    if (!device || layers.length === 0) {
      return null;
    }
    renderer.beginFrame();
    const textures = [];
    for (let i = 0; i < layers.length; i++) {
      const layer = layers[i];
      const texture = renderer.createTextureFromImage(layer.bitmap);
      textures.push(texture);
      const fitScale = computeFitScale(
        layer.transform.fitMode,
        layer.bitmap.width,
        layer.bitmap.height,
        canvasWidth,
        canvasHeight
      );
      const gpuTransform = {
        position: layer.transform.position,
        scale: {
          x: layer.transform.scale.x * fitScale.x,
          y: layer.transform.scale.y * fitScale.y
        },
        rotation: layer.transform.rotation,
        anchor: layer.transform.anchor,
        opacity: layer.transform.opacity,
        borderRadius: layer.transform.borderRadius
      };
      renderer.renderLayer({
        texture,
        transform: gpuTransform,
        effects: [],
        opacity: layer.transform.opacity,
        borderRadius: layer.transform.borderRadius || 0
      });
    }
    const result = await renderer.endFrame();
    for (const texture of textures) {
      renderer.releaseTexture(texture);
    }
    return result;
  } catch (e) {
    console.error("[renderAllLayersWithGPU] Error:", e);
    return null;
  }
};
const hasBehindSubjectText = (textClips) => textClips.some((textClip) => textClip.behindSubject);
const getBehindSubjectStreamId = (tracks, time) => {
  const activeSourceIds = tracks.filter(
    (track) => (track.type === "video" || track.type === "image") && !track.hidden
  ).flatMap(
    (track) => track.clips.filter(
      (clip) => time >= clip.startTime && time < clip.startTime + clip.duration
    ).map((clip) => clip.id)
  ).sort();
  return `editor:text-behind-subject:${activeSourceIds.join("|") || "canvas"}`;
};
const subjectMaskRequestCache = /* @__PURE__ */ new WeakMap();
const subjectOcclusionMaskCache = /* @__PURE__ */ new WeakMap();
const getSubjectMaskForFrame = (subjectFrame, time, realtime, streamId) => {
  let requests = subjectMaskRequestCache.get(subjectFrame);
  if (!requests) {
    requests = /* @__PURE__ */ new Map();
    subjectMaskRequestCache.set(subjectFrame, requests);
  }
  const key = `${streamId}:${time}:${Number(realtime)}`;
  const cached = requests.get(key);
  if (cached) return cached;
  const request = getPersonSegmentationEngine().getPersonMask(subjectFrame, {
    timestampMs: time * 1e3,
    streamId,
    realtime
  });
  requests.set(key, request);
  return request;
};
const createTransparentCanvasSource = (width, height) => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")?.clearRect(0, 0, width, height);
  return canvas;
};
const createTransparentImageBitmap = async (width, height) => {
  try {
    return await createImageBitmap(createTransparentCanvasSource(width, height));
  } catch {
    return null;
  }
};
const captureSubjectFrame = async (ctx, width, height) => {
  try {
    return await createImageBitmap(
      ctx.canvas,
      0,
      0,
      width,
      height
    );
  } catch {
    return null;
  }
};
const applySubjectOcclusionMask = (textCtx, subjectFrame, canvasWidth, canvasHeight, maskResult) => {
  if (!subjectFrame || !maskResult) return false;
  try {
    const maskCanvas = new OffscreenCanvas(maskResult.width, maskResult.height);
    const maskCtx = maskCanvas.getContext("2d");
    if (!maskCtx) return false;
    let occlusionMask = subjectOcclusionMaskCache.get(subjectFrame)?.get(maskResult);
    if (!occlusionMask) {
      occlusionMask = maskResult.mask;
    }
    if (!subjectOcclusionMaskCache.get(subjectFrame)?.has(maskResult) && maskResult.referenceWidth > 0 && maskResult.referenceHeight > 0 && maskResult.referenceRgba.length === maskResult.referenceWidth * maskResult.referenceHeight * 4) {
      try {
        const currentReferenceCanvas = new OffscreenCanvas(
          maskResult.referenceWidth,
          maskResult.referenceHeight
        );
        const currentReferenceCtx = currentReferenceCanvas.getContext("2d", {
          willReadFrequently: true
        });
        if (currentReferenceCtx) {
          currentReferenceCtx.drawImage(
            subjectFrame,
            0,
            0,
            maskResult.referenceWidth,
            maskResult.referenceHeight
          );
          const currentRgba = currentReferenceCtx.getImageData(
            0,
            0,
            maskResult.referenceWidth,
            maskResult.referenceHeight
          ).data;
          const motionAwareMaskRgba = createMotionAwareOcclusionMask(
            maskResult.mask.data,
            maskResult.width,
            maskResult.height,
            maskResult.referenceRgba,
            currentRgba,
            maskResult.referenceWidth,
            maskResult.referenceHeight
          );
          occlusionMask = new ImageData(maskResult.width, maskResult.height);
          occlusionMask.data.set(motionAwareMaskRgba);
        }
      } catch {
        occlusionMask = maskResult.mask;
      }
    }
    let frameMasks = subjectOcclusionMaskCache.get(subjectFrame);
    if (!frameMasks) {
      frameMasks = /* @__PURE__ */ new WeakMap();
      subjectOcclusionMaskCache.set(subjectFrame, frameMasks);
    }
    frameMasks.set(maskResult, occlusionMask);
    maskCtx.putImageData(occlusionMask, 0, 0);
    textCtx.save();
    textCtx.globalCompositeOperation = "destination-out";
    textCtx.imageSmoothingEnabled = true;
    textCtx.imageSmoothingQuality = "high";
    textCtx.drawImage(maskCanvas, 0, 0, canvasWidth, canvasHeight);
    textCtx.restore();
    return true;
  } catch {
    return false;
  }
};
const renderOverlayLayerWithEffects = async (ctx, clipId, canvasWidth, canvasHeight, render) => {
  if (!clipNeedsFrameProcessing(clipId)) {
    await render(ctx);
    return;
  }
  const layerCanvas = document.createElement("canvas");
  layerCanvas.width = canvasWidth;
  layerCanvas.height = canvasHeight;
  const layerCtx = layerCanvas.getContext("2d");
  if (!layerCtx) return;
  await render(layerCtx);
  const prepared = await preparePreviewFrame(
    clipId,
    layerCanvas,
    false,
    true
  );
  try {
    ctx.drawImage(prepared.frame, 0, 0, canvasWidth, canvasHeight);
  } finally {
    prepared.cleanup();
  }
};
const renderShapeClipWithEffects = async (ctx, shapeClip, canvasWidth, canvasHeight, time) => {
  await renderOverlayLayerWithEffects(
    ctx,
    shapeClip.id,
    canvasWidth,
    canvasHeight,
    (layerCtx) => renderShapeClipToCanvas(
      layerCtx,
      shapeClip,
      canvasWidth,
      canvasHeight,
      time
    )
  );
};
const renderTextClipWithSubjectMask = async (ctx, textClip, canvasWidth, canvasHeight, time, subjectFrame, realtime = true, streamId = "editor:text-behind-subject:canvas") => {
  let subjectMask = null;
  if (textClip.behindSubject && subjectFrame) {
    const segEngine = getPersonSegmentationEngine();
    if (segEngine.isInitialized()) {
      subjectMask = await getSubjectMaskForFrame(
        subjectFrame,
        time,
        realtime,
        streamId
      );
    }
    if (!subjectMask && realtime) return;
  }
  const renderTextLayer = (targetCtx) => renderOverlayLayerWithEffects(
    targetCtx,
    textClip.id,
    canvasWidth,
    canvasHeight,
    (layerCtx) => renderTextClipToCanvas(
      layerCtx,
      textClip,
      canvasWidth,
      canvasHeight,
      time
    )
  );
  if (!textClip.behindSubject || !subjectFrame || !subjectMask) {
    await renderTextLayer(ctx);
    return;
  }
  const textLayerCanvas = document.createElement("canvas");
  textLayerCanvas.width = canvasWidth;
  textLayerCanvas.height = canvasHeight;
  const textLayerCtx = textLayerCanvas.getContext("2d");
  if (!textLayerCtx) return;
  await renderTextLayer(textLayerCtx);
  if (!applySubjectOcclusionMask(
    textLayerCtx,
    subjectFrame,
    canvasWidth,
    canvasHeight,
    subjectMask
  )) {
    return;
  }
  ctx.drawImage(textLayerCanvas, 0, 0, canvasWidth, canvasHeight);
};
const Preview = () => {
  const canvasRef = reactExports.useRef(null);
  const containerRef = reactExports.useRef(null);
  const videoAreaRef = reactExports.useRef(null);
  const overlayRef = reactExports.useRef(null);
  const animationRef = reactExports.useRef(null);
  const renderBridgeInitialized = reactExports.useRef(false);
  const lastGoodFrameRef = reactExports.useRef(null);
  const offscreenCanvasRef = reactExports.useRef(null);
  const decodeDebounceRef = reactExports.useRef(null);
  const decodeDebounceResolveRef = reactExports.useRef(
    null
  );
  const decodeRequestSeqRef = reactExports.useRef(0);
  const scrubVideoReleaseTimerRef = reactExports.useRef(
    null
  );
  const lastPreviewRenderTimeRef = reactExports.useRef(0);
  const offscreenCtxRef = reactExports.useRef(
    null
  );
  const videoElementRef = reactExports.useRef(null);
  const videoUrlRef = reactExports.useRef(null);
  const currentVideoMediaIdRef = reactExports.useRef(null);
  const nativePlaybackActiveRef = reactExports.useRef(false);
  const nativeVideoCacheRef = reactExports.useRef(/* @__PURE__ */ new Map());
  const nativeImageBitmapCacheRef = reactExports.useRef(/* @__PURE__ */ new Map());
  const audioSourceRef = reactExports.useRef(null);
  const gainNodeRef = reactExports.useRef(null);
  const audioGraphRef = reactExports.useRef(
    null
  );
  const audioBufferCacheRef = reactExports.useRef(/* @__PURE__ */ new Map());
  const processedAudioBufferCacheRef = reactExports.useRef(/* @__PURE__ */ new Map());
  const noAudioBufferRef = reactExports.useRef(/* @__PURE__ */ new Set());
  const getAudioBufferCacheKey = (mediaId, audioTrackIndex) => `${mediaId}:${audioTrackIndex ?? 0}`;
  const loadAudioBuffer = async (audioContext, blob, audioTrackIndex = 0) => {
    try {
      const { extractAudioWav } = await __vitePreload(async () => { const { extractAudioWav } = await import('./index-C_62tb0o.js').then(n => n.i);return { extractAudioWav }},true?__vite__mapDeps([0,1,2]):void 0,import.meta.url);
      const wavBlob = await extractAudioWav(blob, audioTrackIndex);
      const arrayBuffer = await wavBlob.arrayBuffer();
      return await audioContext.decodeAudioData(arrayBuffer);
    } catch (error) {
      if (error instanceof Error && error.name === "NoAudioStreamError") {
        return null;
      }
    }
    if (audioTrackIndex === 0) {
      try {
        const arrayBuffer = await blob.arrayBuffer();
        return await audioContext.decodeAudioData(arrayBuffer);
      } catch {
        return null;
      }
    }
    return null;
  };
  const getAudioEffectSignature = reactExports.useCallback((effects) => JSON.stringify(
    effects.map((effect) => ({
      id: effect.id,
      type: effect.type,
      enabled: effect.enabled,
      params: effect.params,
      metadata: effect.metadata
    }))
  ), []);
  const getPreviewAudioBufferForEffects = reactExports.useCallback(
    async (audioBuffer, baseCacheKey, effects) => {
      const previewEffects = getPreviewAudioEffects(
        effects.filter((effect) => effect.enabled)
      );
      const { profileAwareNoiseEffects, realtimeEffects } = splitProfileAwareNoiseReductionEffects(previewEffects);
      if (profileAwareNoiseEffects.length === 0) {
        return { audioBuffer, effects: realtimeEffects };
      }
      const processedCacheKey = `${baseCacheKey}:profile-denoise:${getAudioEffectSignature(profileAwareNoiseEffects)}`;
      const cached = processedAudioBufferCacheRef.current.get(processedCacheKey);
      if (cached) {
        return { audioBuffer: cached, effects: realtimeEffects };
      }
      const effectsEngine = await initializeAudioEffectsEngine();
      let processedBuffer = audioBuffer;
      for (const effect of profileAwareNoiseEffects) {
        const params = effect.params;
        if (!params.profile) {
          continue;
        }
        processedBuffer = await effectsEngine.applyNoiseReductionWithProfileData(
          processedBuffer,
          params.profile,
          params.reduction ?? 0.5,
          params.focus ?? "balanced",
          params.threshold ?? -40
        );
      }
      processedAudioBufferCacheRef.current.set(processedCacheKey, processedBuffer);
      return { audioBuffer: processedBuffer, effects: realtimeEffects };
    },
    [getAudioEffectSignature]
  );
  const getResolvedClipAudioEffects = reactExports.useCallback((clip) => {
    return resolveClipAudioEffects(clip, {
      tracks: timelineTracksRef.current
    });
  }, []);
  const getResolvedClipVolumeAutomation = reactExports.useCallback((clip) => resolveClipVolumeAutomation(clip, {
    tracks: timelineTracksRef.current
  }), []);
  const rendererRef = reactExports.useRef(null);
  const rendererInitializedRef = reactExports.useRef(false);
  const motionRendererRef = reactExports.useRef(null);
  const motionAssetBitmapCacheRef = reactExports.useRef(/* @__PURE__ */ new Map());
  reactExports.useEffect(() => () => {
    motionRendererRef.current?.dispose();
    motionRendererRef.current = null;
  }, []);
  const [isMuted, setIsMuted] = reactExports.useState(false);
  const [isRenderBridgeReady, setIsRenderBridgeReady] = reactExports.useState(false);
  const [canvasSize, setCanvasSize] = reactExports.useState({ width: 0, height: 0 });
  const [videoAreaSize, setVideoAreaSize] = reactExports.useState({ width: 0, height: 0 });
  const [, setRendererType] = reactExports.useState("none");
  const [isMaximized, setIsMaximized] = reactExports.useState(false);
  const [isFullscreen, setIsFullscreen] = reactExports.useState(false);
  const [zoomLevel, setZoomLevel] = reactExports.useState(1);
  const [showZoomMenu, setShowZoomMenu] = reactExports.useState(false);
  const [showQualityMenu, setShowQualityMenu] = reactExports.useState(false);
  const [showAspectMenu, setShowAspectMenu] = reactExports.useState(false);
  const [showCompositionGrid, setShowCompositionGrid] = reactExports.useState(false);
  const [showSafeMargins, setShowSafeMargins] = reactExports.useState(false);
  const [canvasSnappingEnabled, setCanvasSnappingEnabled] = reactExports.useState(true);
  const ZOOM_OPTIONS = [
    { label: "50%", value: 0.5 },
    { label: "75%", value: 0.75 },
    { label: "100%", value: 1 },
    { label: "125%", value: 1.25 },
    { label: "150%", value: 1.5 },
    { label: "200%", value: 2 }
  ];
  const isDark = useThemeStore((state) => state.isDark);
  const previewBgRef = reactExports.useRef(isDark ? "#000000" : "#ffffff");
  const [interactionMode, setInteractionMode] = reactExports.useState("none");
  const [activeHandle, setActiveHandle] = reactExports.useState(null);
  const [lockAspectRatio, setLockAspectRatio] = reactExports.useState(true);
  const interactionStartRef = reactExports.useRef(null);
  const pendingTransformRef = reactExports.useRef(null);
  const rafIdRef = reactExports.useRef(null);
  const isInteractingRef = reactExports.useRef(false);
  const lastStoreUpdateRef = reactExports.useRef(0);
  const STORE_UPDATE_THROTTLE_MS = 32;
  const lastPlayheadUpdateRef = reactExports.useRef(0);
  const PLAYHEAD_UPDATE_THROTTLE_MS = 33;
  const [liveTransform, setLiveTransform] = reactExports.useState(null);
  const [canvasSnapGuides, setCanvasSnapGuides] = reactExports.useState({ x: null, y: null });
  const [interactionTargetType, setInteractionTargetType] = reactExports.useState(null);
  const interactionTargetIdRef = reactExports.useRef(null);
  const videoElementCacheRef = reactExports.useRef(/* @__PURE__ */ new Map());
  const releaseVideoElement = reactExports.useCallback(
    (entry) => {
      const { video, url } = entry;
      video.pause();
      video.removeAttribute("src");
      video.onloadedmetadata = null;
      video.onerror = null;
      video.load();
      URL.revokeObjectURL(url);
    },
    []
  );
  const evictOldestVideoElement = reactExports.useCallback(() => {
    let oldestKey = "";
    let oldestTime = Infinity;
    for (const [key, entry] of videoElementCacheRef.current.entries()) {
      if (entry.lastUsed < oldestTime) {
        oldestTime = entry.lastUsed;
        oldestKey = key;
      }
    }
    if (!oldestKey) return;
    const oldEntry = videoElementCacheRef.current.get(oldestKey);
    if (!oldEntry) return;
    releaseVideoElement(oldEntry);
    videoElementCacheRef.current.delete(oldestKey);
  }, [releaseVideoElement]);
  const cancelPendingScrubDecode = reactExports.useCallback(() => {
    if (decodeDebounceRef.current) {
      clearTimeout(decodeDebounceRef.current);
      decodeDebounceRef.current = null;
    }
    decodeDebounceResolveRef.current?.(null);
    decodeDebounceResolveRef.current = null;
    decodeRequestSeqRef.current += 1;
  }, []);
  const releaseScrubVideoElements = reactExports.useCallback(() => {
    if (scrubVideoReleaseTimerRef.current) {
      clearTimeout(scrubVideoReleaseTimerRef.current);
      scrubVideoReleaseTimerRef.current = null;
    }
    cancelPendingScrubDecode();
    for (const entry of videoElementCacheRef.current.values()) {
      releaseVideoElement(entry);
    }
    videoElementCacheRef.current.clear();
  }, [cancelPendingScrubDecode, releaseVideoElement]);
  const scheduleScrubVideoRelease = reactExports.useCallback(() => {
    if (scrubVideoReleaseTimerRef.current) {
      clearTimeout(scrubVideoReleaseTimerRef.current);
    }
    scrubVideoReleaseTimerRef.current = setTimeout(() => {
      releaseScrubVideoElements();
    }, 350);
  }, [releaseScrubVideoElements]);
  const decoderCacheRef = reactExports.useRef(/* @__PURE__ */ new Map());
  reactExports.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        setCanvasSize({ width, height });
        if (width > 0 && height > 0) {
          offscreenCanvasRef.current = new OffscreenCanvas(width, height);
          offscreenCtxRef.current = offscreenCanvasRef.current.getContext("2d");
        }
      }
    });
    resizeObserver.observe(canvas);
    return () => resizeObserver.disconnect();
  }, []);
  reactExports.useEffect(() => {
    const videoArea = videoAreaRef.current;
    if (!videoArea) return;
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        setVideoAreaSize({ width, height });
      }
    });
    resizeObserver.observe(videoArea);
    return () => resizeObserver.disconnect();
  }, []);
  const project = useProjectStore((state) => state.project);
  const getMediaItem = useProjectStore((state) => state.getMediaItem);
  const getTitleEngine = useEngineStore((state) => state.getTitleEngine);
  const allTextClips = reactExports.useMemo(() => {
    const titleEngine = getTitleEngine();
    return titleEngine?.getAllTextClips() || [];
  }, [getTitleEngine, project.modifiedAt]);
  const getGraphicsEngine = useEngineStore((state) => state.getGraphicsEngine);
  const allShapeClips = reactExports.useMemo(() => {
    const graphicsEngine = getGraphicsEngine();
    const shapes = graphicsEngine?.getAllShapeClips() || [];
    const svgs = graphicsEngine?.getAllSVGClips() || [];
    const stickers = graphicsEngine?.getAllStickerClips() || [];
    return [...shapes, ...svgs, ...stickers];
  }, [getGraphicsEngine, project.modifiedAt]);
  const getMaskEngine = useEngineStore((state) => state.getMaskEngine);
  const clipMasksById = reactExports.useMemo(() => {
    const byClip = /* @__PURE__ */ new Map();
    for (const mask of project.masks ?? []) {
      const existing = byClip.get(mask.clipId) ?? [];
      byClip.set(mask.clipId, [...existing, mask]);
    }
    return byClip;
  }, [project.masks]);
  const drawClipFrame = reactExports.useCallback(
    async (ctx, clipId, frame, transform, canvasWidth, canvasHeight, time, filter) => {
      const masks = clipMasksById.get(clipId) ?? [];
      if (masks.length === 0) {
        drawFrameWithTransform(
          ctx,
          frame,
          transform,
          canvasWidth,
          canvasHeight,
          filter
        );
        return;
      }
      try {
        const maskEngine = await getMaskEngine();
        await drawFrameWithMasks({
          ctx,
          frame,
          transform,
          canvasWidth,
          canvasHeight,
          masks,
          maskEngine,
          time,
          filter
        });
      } catch (error) {
        console.warn(`[Preview] Failed to apply masks to ${clipId}:`, error);
        drawFrameWithTransform(
          ctx,
          frame,
          transform,
          canvasWidth,
          canvasHeight,
          filter
        );
      }
    },
    [clipMasksById, getMaskEngine]
  );
  const allSubtitles = reactExports.useMemo(() => {
    return project.timeline.subtitles || [];
  }, [project.timeline.subtitles]);
  const updateClipTransform = useProjectStore(
    (state) => state.updateClipTransform
  );
  const updateTextTransform = useProjectStore(
    (state) => state.updateTextTransform
  );
  const updateShapeTransform = useProjectStore(
    (state) => state.updateShapeTransform
  );
  const beginHistoryGroup = useProjectStore((state) => state.beginHistoryGroup);
  const endHistoryGroup = useProjectStore((state) => state.endHistoryGroup);
  const updateSettings = useProjectStore((state) => state.updateSettings);
  const timelineTracks = project.timeline.tracks;
  const settings = project.settings;
  const canvasFillMode = project.timeline.backgroundFillMode;
  const canvasFillColor = project.timeline.layoutBackgroundColor;
  reactExports.useEffect(() => {
    if (canvasFillMode === "color" && canvasFillColor) {
      previewBgRef.current = canvasFillColor;
      return;
    }
    const screenBg = typeof window !== "undefined" ? getComputedStyle(document.documentElement).getPropertyValue("--screen-bg").trim() : "";
    previewBgRef.current = screenBg || (isDark ? "#000000" : "#ffffff");
  }, [canvasFillMode, canvasFillColor, isDark]);
  const playbackQuality = useUIStore((state) => state.playbackQuality);
  const setPlaybackQuality = useUIStore((state) => state.setPlaybackQuality);
  const previewRes = reactExports.useMemo(
    () => computePreviewResolution(
      settings.width,
      settings.height,
      PREVIEW_MAX_DIMENSION * previewQualityScale(playbackQuality, settings.width, settings.height)
    ),
    [settings.width, settings.height, playbackQuality]
  );
  const previewFrameSize = reactExports.useMemo(() => {
    if (videoAreaSize.width <= 0 || videoAreaSize.height <= 0) {
      return { width: 0, height: 0 };
    }
    const aspectRatio = settings.width / settings.height;
    const PREVIEW_PADDING = 24;
    const availableWidth = Math.max(1, videoAreaSize.width - PREVIEW_PADDING * 2);
    const availableHeight = Math.max(
      1,
      videoAreaSize.height - PREVIEW_PADDING * 2
    );
    let width = availableWidth;
    let height = width / aspectRatio;
    if (height > availableHeight) {
      height = availableHeight;
      width = height * aspectRatio;
    }
    return {
      width: width * zoomLevel,
      height: height * zoomLevel
    };
  }, [settings.height, settings.width, videoAreaSize, zoomLevel]);
  const timelineTracksRef = reactExports.useRef(timelineTracks);
  reactExports.useEffect(() => {
    timelineTracksRef.current = timelineTracks;
  }, [timelineTracks]);
  const canvasFillModeRef = reactExports.useRef(canvasFillMode);
  reactExports.useEffect(() => {
    canvasFillModeRef.current = canvasFillMode;
  }, [canvasFillMode]);
  const canvasFillColorRef = reactExports.useRef(canvasFillColor);
  reactExports.useEffect(() => {
    canvasFillColorRef.current = canvasFillColor;
  }, [canvasFillColor]);
  const allTextClipsRef = reactExports.useRef(allTextClips);
  reactExports.useEffect(() => {
    allTextClipsRef.current = allTextClips;
  }, [allTextClips]);
  const allShapeClipsRef = reactExports.useRef(allShapeClips);
  reactExports.useEffect(() => {
    allShapeClipsRef.current = allShapeClips;
  }, [allShapeClips]);
  const allSubtitlesRef = reactExports.useRef(allSubtitles);
  reactExports.useEffect(() => {
    allSubtitlesRef.current = allSubtitles;
  }, [allSubtitles]);
  const isScrubbingRef = reactExports.useRef(false);
  const selectedItems = useUIStore((state) => state.selectedItems);
  const cropMode = useUIStore((state) => state.cropMode);
  const cropClipId = useUIStore((state) => state.cropClipId);
  const setCropMode = useUIStore((state) => state.setCropMode);
  const exportState = useUIStore((state) => state.exportState);
  const motionPathMode = useUIStore((state) => state.motionPathMode);
  const motionPathClipId = useUIStore((state) => state.motionPathClipId);
  const select = useUIStore((state) => state.select);
  const {
    playheadPosition,
    playbackState,
    playbackLockedReason,
    playbackRate,
    isScrubbing,
    pause,
    togglePlayback,
    seekTo,
    seekRelative,
    setPlayheadPosition
  } = useTimelineStore();
  reactExports.useEffect(() => {
    isScrubbingRef.current = isScrubbing;
  }, [isScrubbing]);
  const isPlaying = playbackState === "playing";
  const motionPathClip = React.useMemo(() => {
    if (!motionPathMode || !motionPathClipId) return null;
    for (const track of project.timeline.tracks) {
      const clip = track.clips.find((c) => c.id === motionPathClipId);
      if (clip) return clip;
    }
    return null;
  }, [motionPathMode, motionPathClipId, project.timeline.tracks]);
  const [motionPathConfig, setMotionPathConfig] = React.useState(null);
  React.useEffect(() => {
    if (motionPathClip) {
      setMotionPathConfig({
        clipId: motionPathClip.id,
        enabled: true,
        pathType: "bezier",
        points: [],
        showPath: true,
        autoOrient: false,
        alignOrigin: [0.5, 0.5]
      });
    } else {
      setMotionPathConfig(null);
    }
  }, [motionPathClip]);
  const handleMotionPathPointMove = React.useCallback(
    (index, x, y) => {
      setMotionPathConfig((prev) => {
        if (!prev) return prev;
        const newPoints = [...prev.points];
        newPoints[index] = { ...newPoints[index], x, y };
        return { ...prev, points: newPoints };
      });
    },
    []
  );
  const handleMotionPathPointAdd = React.useCallback(
    (point) => {
      setMotionPathConfig((prev) => {
        if (!prev) return prev;
        const newPoints = [...prev.points, point].sort((a, b) => a.time - b.time);
        return { ...prev, points: newPoints };
      });
    },
    []
  );
  const handleMotionPathPointRemove = React.useCallback((index) => {
    setMotionPathConfig((prev) => {
      if (!prev) return prev;
      const newPoints = prev.points.filter((_, i) => i !== index);
      return { ...prev, points: newPoints };
    });
  }, []);
  const handleMotionPathControlPointMove = React.useCallback(
    (pointIndex, handleType, x, y) => {
      setMotionPathConfig((prev) => {
        if (!prev) return prev;
        const newPoints = [...prev.points];
        const point = newPoints[pointIndex];
        if (!point.controlPoints) {
          point.controlPoints = { cp1: { x: 0, y: 0 }, cp2: { x: 0, y: 0 } };
        }
        point.controlPoints[handleType] = { x, y };
        return { ...prev, points: newPoints };
      });
    },
    []
  );
  const particleEngine = React.useMemo(() => getParticleEngine(), []);
  const [particleUpdateTrigger, setParticleUpdateTrigger] = React.useState(
    () => particleEngine.getChangeVersion()
  );
  React.useEffect(() => {
    const unsubscribe = particleEngine.onEffectsChange(() => {
      setParticleUpdateTrigger(particleEngine.getChangeVersion());
    });
    return unsubscribe;
  }, [particleEngine]);
  const particleEffects = React.useMemo(() => {
    return particleEngine.getAllEffects();
  }, [particleEngine, particleUpdateTrigger]);
  const actualEndTime = React.useMemo(() => {
    const tracks = project.timeline.tracks;
    let maxEnd = 0;
    for (const track of tracks) {
      for (const clip of track.clips) {
        const end = clip.startTime + clip.duration;
        if (end > maxEnd) maxEnd = end;
      }
    }
    for (const textClip of allTextClips) {
      const end = textClip.startTime + textClip.duration;
      if (end > maxEnd) maxEnd = end;
    }
    for (const shapeClip of allShapeClips) {
      const end = shapeClip.startTime + shapeClip.duration;
      if (end > maxEnd) maxEnd = end;
    }
    return maxEnd;
  }, [project.timeline.tracks, allTextClips, allShapeClips]);
  reactExports.useEffect(() => {
    if (renderBridgeInitialized.current) return;
    const bridge = getRenderBridge();
    if (canvasRef.current) {
      bridge.setCanvas(canvasRef.current);
    }
    renderBridgeInitialized.current = true;
    setIsRenderBridgeReady(true);
  }, []);
  reactExports.useEffect(() => {
    return () => {
      for (const entry of decoderCacheRef.current.values()) {
        entry.input[Symbol.dispose]?.();
      }
      decoderCacheRef.current.clear();
      releaseScrubVideoElements();
      if (videoElementRef.current) {
        videoElementRef.current.pause();
        videoElementRef.current.removeAttribute("src");
        videoElementRef.current.load();
        videoElementRef.current = null;
      }
      if (videoUrlRef.current) {
        URL.revokeObjectURL(videoUrlRef.current);
        videoUrlRef.current = null;
      }
      currentVideoMediaIdRef.current = null;
      for (const [, entry] of nativeVideoCacheRef.current) {
        releaseVideoElement(entry);
      }
      nativeVideoCacheRef.current.clear();
      for (const [, bitmap] of nativeImageBitmapCacheRef.current) {
        bitmap.close();
      }
      nativeImageBitmapCacheRef.current.clear();
    };
  }, [releaseScrubVideoElements]);
  React.useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (canvas.width !== previewRes.width || canvas.height !== previewRes.height) {
      canvas.width = previewRes.width;
      canvas.height = previewRes.height;
    }
  }, [previewRes.width, previewRes.height]);
  reactExports.useEffect(() => {
    if (isRenderBridgeReady && canvasRef.current) {
      const bridge = getRenderBridge();
      bridge.setCanvas(canvasRef.current);
    }
  }, [isRenderBridgeReady]);
  reactExports.useEffect(() => {
    if (rendererInitializedRef.current || !canvasRef.current) return;
    const initializeRenderer = async () => {
      try {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const factory = RendererFactory.getInstance();
        const renderer = await factory.createRenderer({
          canvas,
          width: previewRes.width,
          height: previewRes.height,
          preferredRenderer: isWebGPUSupported() ? "webgpu" : "canvas2d"
        });
        rendererRef.current = renderer;
        rendererInitializedRef.current = true;
        setRendererType(renderer.type);
        renderer.onDeviceLost(() => {
          console.warn("[Preview] GPU device lost, attempting recovery...");
          renderer.recreateDevice().then((success) => {
            if (!success) {
              console.error("[Preview] Failed to recover GPU device");
              setRendererType("canvas2d");
            }
          });
        });
      } catch (error) {
        console.warn("[Preview] Failed to initialize GPU renderer:", error);
        setRendererType("canvas2d");
      }
    };
    initializeRenderer();
    return () => {
      if (rendererRef.current) {
        rendererRef.current.destroy();
        rendererRef.current = null;
        rendererInitializedRef.current = false;
      }
    };
  }, []);
  reactExports.useEffect(() => {
    if (rendererRef.current && canvasRef.current) {
      const canvas = canvasRef.current;
      if (canvas.width !== previewRes.width || canvas.height !== previewRes.height) {
        rendererRef.current.resize(previewRes.width, previewRes.height);
      }
    }
  }, [previewRes.width, previewRes.height]);
  const rateRef = reactExports.useRef(playbackRate);
  const startPositionRef = reactExports.useRef(playheadPosition);
  const playbackResourcesRef = reactExports.useRef(/* @__PURE__ */ new Map());
  const imageBitmapCacheRef = reactExports.useRef(/* @__PURE__ */ new Map());
  const failedImageDecodesRef = reactExports.useRef(/* @__PURE__ */ new Set());
  reactExports.useEffect(() => {
    rateRef.current = playbackRate;
  }, [playbackRate]);
  reactExports.useEffect(() => {
    if (!isPlaying) {
      startPositionRef.current = playheadPosition;
    }
  }, [isPlaying, playheadPosition]);
  const cleanupPlaybackResources = reactExports.useCallback(() => {
    const resources = playbackResourcesRef.current;
    for (const [, resource] of resources) {
      resource.input[Symbol.dispose]?.();
    }
    playbackResourcesRef.current = /* @__PURE__ */ new Map();
    for (const [, bitmap] of imageBitmapCacheRef.current) {
      bitmap.close();
    }
    imageBitmapCacheRef.current = /* @__PURE__ */ new Map();
    for (const [, bitmap] of motionAssetBitmapCacheRef.current) {
      bitmap.close();
    }
    motionAssetBitmapCacheRef.current = /* @__PURE__ */ new Map();
  }, []);
  const cleanupAudioResources = reactExports.useCallback(() => {
    if (audioSourceRef.current) {
      try {
        audioSourceRef.current.stop();
      } catch {
      }
      audioSourceRef.current.disconnect();
      audioSourceRef.current = null;
    }
    if (audioGraphRef.current) {
      audioGraphRef.current.stopScheduler();
      audioGraphRef.current.stopAllClips();
    }
  }, []);
  reactExports.useEffect(() => {
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.value = isMuted ? 0 : 1;
    }
    if (audioGraphRef.current) {
      audioGraphRef.current.setPreviewMuted(isMuted);
    }
  }, [isMuted]);
  const resolveMotionImageAsset = reactExports.useCallback(
    async (asset) => {
      const cacheKey = asset.mediaId ? `media:${asset.mediaId}` : asset.url ? `url:${asset.url}` : `asset:${asset.id}`;
      const cached = motionAssetBitmapCacheRef.current.get(cacheKey);
      if (cached) return cached;
      let blob = null;
      if (asset.mediaId) {
        const mediaItem = getMediaItem(asset.mediaId);
        if (mediaItem?.type === "image" && mediaItem.blob) {
          blob = mediaItem.blob;
        }
      } else if (asset.url) {
        try {
          const response = await fetch(asset.url);
          if (response.ok) {
            blob = await response.blob();
          }
        } catch {
          return null;
        }
      }
      if (!blob) return null;
      try {
        const bitmap = await createImageBitmap(blob);
        motionAssetBitmapCacheRef.current.set(cacheKey, bitmap);
        return bitmap;
      } catch {
        return null;
      }
    },
    [getMediaItem]
  );
  const hasActiveMotionInstances = reactExports.useCallback(
    (time, trackId) => (project.motionInstances ?? []).some((instance) => {
      if (trackId && instance.trackId !== trackId) return false;
      return time >= instance.startTime && time < instance.startTime + instance.duration;
    }),
    [project.motionInstances]
  );
  const renderMotionInstancesForTrack = reactExports.useCallback(
    async (ctx, track, time, canvasWidth, canvasHeight) => {
      const instances = (project.motionInstances ?? []).filter(
        (instance) => instance.trackId === track.id && time >= instance.startTime && time < instance.startTime + instance.duration
      );
      if (instances.length === 0) return false;
      const compositions = project.motionCompositions ?? [];
      const assetResolver = { resolveImageAsset: resolveMotionImageAsset };
      const renderer = motionRendererRef.current ?? (motionRendererRef.current = new MotionRenderer());
      let rendered = false;
      for (const instance of instances) {
        const composition = compositions.find(
          (candidate) => candidate.id === instance.compositionId
        );
        if (!composition) continue;
        let bitmap = null;
        try {
          bitmap = await renderer.renderInstance(
            composition,
            instance,
            time,
            compositions,
            assetResolver,
            1
          );
          const baseTransform = scaleTransformPositionForPreview(
            instance.transform,
            previewRes.scale
          );
          drawFrameWithTransform(
            ctx,
            bitmap,
            {
              ...baseTransform,
              opacity: instance.opacity * (baseTransform.opacity ?? 1)
            },
            canvasWidth,
            canvasHeight
          );
          rendered = true;
        } catch (error) {
          console.warn(
            `[Preview] Motion render failed for instance ${instance.id}:`,
            error
          );
        } finally {
          bitmap?.close();
        }
      }
      return rendered;
    },
    [
      project.motionCompositions,
      project.motionInstances,
      previewRes.scale,
      resolveMotionImageAsset
    ]
  );
  const renderOverlayClipsInTrackOrder = reactExports.useCallback(
    async (ctx, tracks, shapeClips, textClips, time, canvasWidth, canvasHeight, mode = "all", subjectFrame = null) => {
      const subjectStreamId = getBehindSubjectStreamId(tracks, time);
      const videoImageTrackIndices = tracks.map((t, idx) => ({ track: t, originalIndex: idx })).filter(
        ({ track }) => (track.type === "video" || track.type === "image") && !track.hidden
      ).map(({ originalIndex }) => originalIndex);
      const lowestVideoIndex = videoImageTrackIndices.length > 0 ? Math.min(...videoImageTrackIndices) : Infinity;
      const highestVideoIndex = videoImageTrackIndices.length > 0 ? Math.max(...videoImageTrackIndices) : -1;
      const overlayTracksWithIndex = tracks.map((t, idx) => ({ track: t, originalIndex: idx })).filter(
        ({ track }) => (track.type === "text" || track.type === "graphics") && !track.hidden
      );
      const tracksToRender = overlayTracksWithIndex.filter(
        ({ originalIndex }) => {
          if (mode === "below-video") {
            return originalIndex > highestVideoIndex;
          } else if (mode === "above-video") {
            return originalIndex < lowestVideoIndex;
          }
          return true;
        }
      );
      tracksToRender.sort((a, b) => b.originalIndex - a.originalIndex);
      for (const { track } of tracksToRender) {
        if (track.type === "graphics") {
          const trackShapeClips = shapeClips.filter(
            (sc) => sc.trackId === track.id
          );
          for (const shapeClip of trackShapeClips) {
            await renderShapeClipWithEffects(
              ctx,
              shapeClip,
              canvasWidth,
              canvasHeight,
              time
            );
          }
          await renderMotionInstancesForTrack(
            ctx,
            track,
            time,
            canvasWidth,
            canvasHeight
          );
        } else if (track.type === "text") {
          const trackTextClips = textClips.filter(
            (tc) => tc.trackId === track.id
          );
          for (const textClip of trackTextClips) {
            await renderTextClipWithSubjectMask(
              ctx,
              textClip,
              canvasWidth,
              canvasHeight,
              time,
              subjectFrame,
              isPlaying,
              subjectStreamId
            );
          }
        }
      }
    },
    [isPlaying, renderMotionInstancesForTrack]
  );
  const setupAudioFromAudioTrack = reactExports.useCallback(
    async (timelinePosition) => {
      const tracks = timelineTracksRef.current;
      const audioTracks = tracks.filter((t) => t.type === "audio" && !t.hidden);
      if (!audioGraphRef.current) {
        audioGraphRef.current = getRealtimeAudioGraph();
      }
      const audioGraph = audioGraphRef.current;
      audioGraph.setPreviewMuted(isMuted);
      const speedEngine = getSpeedEngine();
      const scheduledClips = [];
      for (const audioTrack of audioTracks) {
        audioGraph.createTrack({
          trackId: audioTrack.id,
          volume: 1,
          pan: 0,
          muted: audioTrack.muted || false,
          solo: audioTrack.solo || false,
          effects: []
        });
        if (audioTrack.muted) {
          continue;
        }
        for (const audioClip of audioTrack.clips) {
          const clipEnd = audioClip.startTime + audioClip.duration;
          if (timelinePosition >= audioClip.startTime && timelinePosition < clipEnd) {
            const mediaItem = getMediaItem(audioClip.mediaId);
            if (!mediaItem?.blob) {
              continue;
            }
            const audioCacheKey = getAudioBufferCacheKey(
              audioClip.mediaId,
              audioClip.audioTrackIndex
            );
            let audioBuffer = audioBufferCacheRef.current.get(audioCacheKey);
            if (!audioBuffer) {
              if (noAudioBufferRef.current.has(audioCacheKey)) {
                continue;
              }
              try {
                const audioContext = audioGraph.getAudioContext();
                const loaded = await loadAudioBuffer(
                  audioContext,
                  mediaItem.blob,
                  audioClip.audioTrackIndex ?? 0
                );
                if (!loaded) {
                  noAudioBufferRef.current.add(audioCacheKey);
                  continue;
                }
                audioBuffer = loaded;
                audioBufferCacheRef.current.set(audioCacheKey, audioBuffer);
              } catch (error) {
                console.warn(
                  `[Preview] Failed to decode audio for clip ${audioClip.id}:`,
                  error
                );
                continue;
              }
            }
            const audioEffects = getResolvedClipAudioEffects(audioClip);
            const enabledEffects = audioEffects.filter(
              (e) => e.enabled
            );
            const previewAudio = await getPreviewAudioBufferForEffects(
              audioBuffer,
              audioCacheKey,
              enabledEffects
            );
            audioGraph.updateTrackEffects(audioTrack.id, previewAudio.effects);
            const clipLocalTime = timelinePosition - audioClip.startTime;
            const isReverse = speedEngine.isReverse(audioClip.id);
            const transitionFades = getTrackTransitionAudioFades(
              audioTrack,
              audioClip.id
            );
            let mediaOffset = (audioClip.inPoint || 0) + clipLocalTime;
            if (isReverse) {
              mediaOffset = audioBuffer.duration - mediaOffset;
              mediaOffset = Math.max(0, mediaOffset);
            }
            scheduledClips.push({
              clipId: audioClip.id,
              trackId: audioTrack.id,
              audioBuffer: previewAudio.audioBuffer,
              startTime: audioClip.startTime,
              endTime: clipEnd,
              mediaOffset,
              volume: audioClip.volume ?? 1,
              volumeAutomation: getResolvedClipVolumeAutomation(audioClip),
              pan: 0,
              effects: previewAudio.effects,
              speed: audioClip.speed ?? 1,
              fadeIn: Math.max(
                audioClip.fade?.fadeIn ?? 0,
                transitionFades.fadeIn
              ),
              fadeOut: Math.max(
                audioClip.fade?.fadeOut ?? 0,
                transitionFades.fadeOut
              )
            });
          }
        }
      }
      if (scheduledClips.length > 0) {
        await audioGraph.resume();
        audioGraph.scheduleClips(scheduledClips);
      }
    },
    [
      getMediaItem,
      getPreviewAudioBufferForEffects,
      getResolvedClipAudioEffects,
      getResolvedClipVolumeAutomation,
      isMuted
    ]
  );
  const preDecodeAllAudioBuffers = reactExports.useCallback(async () => {
    const tracks = timelineTracksRef.current;
    const audioTracks = tracks.filter((t) => t.type === "audio" && !t.hidden);
    const videoTracks = tracks.filter(
      (t) => (t.type === "video" || t.type === "image") && !t.hidden
    );
    if (!audioGraphRef.current) {
      audioGraphRef.current = getRealtimeAudioGraph();
    }
    const audioGraph = audioGraphRef.current;
    const audioContext = audioGraph.getAudioContext();
    const allTracks = [...audioTracks, ...videoTracks];
    for (const track of allTracks) {
      for (const clip of track.clips) {
        const cacheKey = getAudioBufferCacheKey(clip.mediaId, clip.audioTrackIndex);
        let audioBuffer = audioBufferCacheRef.current.get(cacheKey);
        if (!audioBuffer) {
          if (noAudioBufferRef.current.has(cacheKey)) {
            continue;
          }
          const mediaItem = getMediaItem(clip.mediaId);
          if (!mediaItem?.blob) {
            continue;
          }
          try {
            audioBuffer = await loadAudioBuffer(
              audioContext,
              mediaItem.blob,
              clip.audioTrackIndex ?? 0
            );
            if (audioBuffer) {
              audioBufferCacheRef.current.set(cacheKey, audioBuffer);
            } else {
              noAudioBufferRef.current.add(cacheKey);
            }
          } catch {
            audioBuffer = null;
            noAudioBufferRef.current.add(cacheKey);
          }
        }
        if (audioBuffer) {
          const audioEffects = getResolvedClipAudioEffects(clip).filter(
            (effect) => effect.enabled
          );
          if (audioEffects.length > 0) {
            try {
              await getPreviewAudioBufferForEffects(audioBuffer, cacheKey, audioEffects);
            } catch (error) {
              console.warn(
                `[Preview] Failed to pre-process audio effects for clip ${clip.id}:`,
                error
              );
            }
          }
        }
      }
    }
  }, [getMediaItem, getPreviewAudioBufferForEffects, getResolvedClipAudioEffects]);
  const audioWarmupTimerRef = reactExports.useRef(null);
  const audioWarmupIdleRef = reactExports.useRef(null);
  reactExports.useEffect(() => {
    if (isPlaying) {
      return;
    }
    if (audioWarmupTimerRef.current) {
      clearTimeout(audioWarmupTimerRef.current);
    }
    audioWarmupTimerRef.current = setTimeout(() => {
      audioWarmupTimerRef.current = null;
      if (isInteractingRef.current) {
        return;
      }
      const warm = () => {
        void preDecodeAllAudioBuffers().catch(() => {
        });
      };
      const idle = window.requestIdleCallback;
      if (typeof idle === "function") {
        audioWarmupIdleRef.current = idle(warm, { timeout: 1e3 });
      } else {
        warm();
      }
    }, 250);
    return () => {
      if (audioWarmupTimerRef.current) {
        clearTimeout(audioWarmupTimerRef.current);
        audioWarmupTimerRef.current = null;
      }
    };
  }, [timelineTracks, isPlaying, preDecodeAllAudioBuffers]);
  const getAudioClipsForScheduler = reactExports.useCallback(
    (time) => {
      const tracks = timelineTracksRef.current;
      const tracksWithAudio = tracks.filter(
        (t) => (t.type === "audio" || t.type === "video") && !t.hidden && !t.muted
      );
      const schedules = [];
      for (const track of tracksWithAudio) {
        for (const clip of track.clips) {
          const clipEnd = clip.startTime + clip.duration;
          if (clipEnd <= time || clip.startTime > time + 1) {
            continue;
          }
          const audioBuffer = audioBufferCacheRef.current.get(
            getAudioBufferCacheKey(clip.mediaId, clip.audioTrackIndex)
          );
          if (!audioBuffer) {
            continue;
          }
          const audioEffects = getResolvedClipAudioEffects(clip).filter(
            (e) => e.enabled
          );
          const previewEffects = getPreviewAudioEffects(audioEffects);
          const { profileAwareNoiseEffects, realtimeEffects } = splitProfileAwareNoiseReductionEffects(previewEffects);
          let scheduleAudioBuffer = audioBuffer;
          let scheduleEffects = previewEffects;
          if (profileAwareNoiseEffects.length > 0) {
            const processedCacheKey = `${getAudioBufferCacheKey(
              clip.mediaId,
              clip.audioTrackIndex
            )}:profile-denoise:${getAudioEffectSignature(profileAwareNoiseEffects)}`;
            const processedAudioBuffer = processedAudioBufferCacheRef.current.get(processedCacheKey);
            if (processedAudioBuffer) {
              scheduleAudioBuffer = processedAudioBuffer;
              scheduleEffects = realtimeEffects;
            }
          }
          const transitionFades = getTrackTransitionAudioFades(track, clip.id);
          schedules.push({
            clipId: clip.id,
            trackId: track.id,
            audioBuffer: scheduleAudioBuffer,
            startTime: clip.startTime,
            endTime: clipEnd,
            mediaOffset: clip.inPoint || 0,
            volume: clip.volume ?? 1,
            volumeAutomation: getResolvedClipVolumeAutomation(clip),
            pan: 0,
            effects: scheduleEffects,
            speed: clip.speed ?? 1,
            fadeIn: Math.max(
              clip.fade?.fadeIn ?? 0,
              transitionFades.fadeIn
            ),
            fadeOut: Math.max(
              clip.fade?.fadeOut ?? 0,
              transitionFades.fadeOut
            )
          });
        }
      }
      return schedules;
    },
    [
      getAudioEffectSignature,
      getResolvedClipAudioEffects,
      getResolvedClipVolumeAutomation
    ]
  );
  const decodeClipFrame = reactExports.useCallback(
    async (clip, time, canvasWidth, canvasHeight) => {
      const mediaItem = getMediaItem(clip.mediaId);
      if (!mediaItem?.blob) return null;
      const vidstab = getVidstabEngine();
      const mediaBlob = vidstab.hasStabilized(clip.id) ? vidstab.getStabilizedBlob(clip.id) : mediaItem.blob;
      if (mediaItem.type === "image") {
        try {
          return await createImageBitmap(mediaItem.blob);
        } catch {
          return null;
        }
      }
      const requestSeq = ++decodeRequestSeqRef.current;
      const isStaleRequest = () => requestSeq !== decodeRequestSeqRef.current;
      if (scrubVideoReleaseTimerRef.current) {
        clearTimeout(scrubVideoReleaseTimerRef.current);
        scrubVideoReleaseTimerRef.current = null;
      }
      if (decodeDebounceRef.current) {
        clearTimeout(decodeDebounceRef.current);
        decodeDebounceRef.current = null;
      }
      decodeDebounceResolveRef.current?.(null);
      decodeDebounceResolveRef.current = null;
      return new Promise((resolve) => {
        decodeDebounceResolveRef.current = resolve;
        decodeDebounceRef.current = setTimeout(async () => {
          decodeDebounceRef.current = null;
          decodeDebounceResolveRef.current = null;
          if (isStaleRequest()) {
            resolve(null);
            return;
          }
          try {
            const clipLocalTime = time - clip.startTime;
            const speedEngine = getSpeedEngine();
            const adjustedLocalTime = speedEngine.getSourceTimeAtPlaybackTime(
              clip.id,
              clipLocalTime
            );
            const isStabilized = vidstab.hasStabilized(clip.id);
            const mediaTime = isStabilized ? adjustedLocalTime : (clip.inPoint || 0) + adjustedLocalTime;
            const cacheKey = isStabilized ? `${clip.mediaId}:stabilized` : clip.mediaId;
            let cached = videoElementCacheRef.current.get(cacheKey);
            if (!cached) {
              const url = URL.createObjectURL(mediaBlob);
              const video2 = document.createElement("video");
              video2.src = url;
              video2.muted = true;
              video2.playsInline = true;
              video2.preload = "metadata";
              video2.crossOrigin = "anonymous";
              await new Promise((res, rej) => {
                const timeoutId = setTimeout(
                  () => rej(new Error("Video load timeout")),
                  1e4
                );
                video2.onloadedmetadata = () => {
                  clearTimeout(timeoutId);
                  res();
                };
                video2.onerror = () => {
                  clearTimeout(timeoutId);
                  rej(new Error("Video load failed"));
                };
              });
              if (isStaleRequest()) {
                releaseVideoElement({ video: video2, url });
                resolve(null);
                return;
              }
              cached = { video: video2, url, lastUsed: Date.now() };
              videoElementCacheRef.current.set(cacheKey, cached);
              while (videoElementCacheRef.current.size > 2) {
                evictOldestVideoElement();
              }
            }
            cached.lastUsed = Date.now();
            const { video } = cached;
            const clampedTime = Math.max(
              0,
              Math.min(mediaTime, video.duration - 1e-3)
            );
            const seekTime = clampedTime <= 0 && video.duration > 2e-3 ? 1e-3 : clampedTime;
            if (Math.abs(video.currentTime - seekTime) > 0.01 || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
              video.currentTime = seekTime;
              await new Promise((res) => {
                let settled = false;
                let timeoutId = null;
                const onSeeked = () => {
                  if (settled) return;
                  settled = true;
                  if (timeoutId) clearTimeout(timeoutId);
                  video.removeEventListener("seeked", onSeeked);
                  res();
                };
                video.addEventListener("seeked", onSeeked);
                timeoutId = setTimeout(() => {
                  if (settled) return;
                  settled = true;
                  video.removeEventListener("seeked", onSeeked);
                  res();
                }, 250);
              });
            }
            if (isStaleRequest()) {
              resolve(null);
              return;
            }
            await new Promise((res) => {
              if (!("requestVideoFrameCallback" in video)) {
                res();
                return;
              }
              let settled = false;
              let timeoutId = null;
              const finish = () => {
                if (settled) return;
                settled = true;
                if (timeoutId) clearTimeout(timeoutId);
                res();
              };
              video.requestVideoFrameCallback(finish);
              timeoutId = setTimeout(finish, 300);
            });
            if (isStaleRequest()) {
              resolve(null);
              return;
            }
            await new Promise((res) => {
              if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
                res();
                return;
              }
              let settled = false;
              let timeoutId = null;
              const finish = () => {
                if (settled) return;
                settled = true;
                if (timeoutId) clearTimeout(timeoutId);
                video.removeEventListener("loadeddata", finish);
                video.removeEventListener("canplay", finish);
                res();
              };
              video.addEventListener("loadeddata", finish);
              video.addEventListener("canplay", finish);
              timeoutId = setTimeout(finish, 250);
            });
            if (isStaleRequest()) {
              resolve(null);
              return;
            }
            const tempCanvas = document.createElement("canvas");
            tempCanvas.width = canvasWidth;
            tempCanvas.height = canvasHeight;
            const tempCtx = tempCanvas.getContext("2d");
            if (!tempCtx) {
              resolve(null);
              return;
            }
            const videoAspect = video.videoWidth / video.videoHeight;
            const canvasAspect = canvasWidth / canvasHeight;
            let drawWidth = canvasWidth;
            let drawHeight = canvasHeight;
            let offsetX = 0;
            let offsetY = 0;
            if (videoAspect > canvasAspect) {
              drawHeight = canvasWidth / videoAspect;
              offsetY = (canvasHeight - drawHeight) / 2;
            } else {
              drawWidth = canvasHeight * videoAspect;
              offsetX = (canvasWidth - drawWidth) / 2;
            }
            if (canvasFillModeRef.current === "blur" && video.videoWidth > 0 && video.videoHeight > 0) {
              drawBlurredBackdrop(
                tempCtx,
                video,
                video.videoWidth,
                video.videoHeight,
                canvasWidth,
                canvasHeight
              );
            } else {
              tempCtx.fillStyle = previewBgRef.current;
              tempCtx.fillRect(0, 0, canvasWidth, canvasHeight);
            }
            tempCtx.drawImage(video, offsetX, offsetY, drawWidth, drawHeight);
            const frame = await createImageBitmap(tempCanvas);
            if (isStaleRequest()) {
              frame.close();
              resolve(null);
              return;
            }
            scheduleScrubVideoRelease();
            resolve(frame);
          } catch {
            const cached = videoElementCacheRef.current.get(clip.mediaId);
            if (cached) {
              releaseVideoElement(cached);
              videoElementCacheRef.current.delete(clip.mediaId);
            }
            scheduleScrubVideoRelease();
            resolve(null);
          }
        }, 50);
      });
    },
    [
      evictOldestVideoElement,
      getMediaItem,
      releaseVideoElement,
      scheduleScrubVideoRelease
    ]
  );
  const fillPreviewBackground = reactExports.useCallback(
    (ctx, _time, width, height) => {
      if (canvasFillModeRef.current === "color" && canvasFillColorRef.current) {
        ctx.fillStyle = canvasFillColorRef.current;
      } else {
        ctx.fillStyle = previewBgRef.current;
      }
      ctx.fillRect(0, 0, width, height);
    },
    []
  );
  const renderFrameDirectly = reactExports.useCallback(
    async (time) => {
      const canvas = canvasRef.current;
      if (!canvas) return false;
      if (canvas.width === 0 || canvas.height === 0) {
        canvas.width = previewRes.width;
        canvas.height = previewRes.height;
      }
      const mainCtx = canvas.getContext("2d");
      if (!mainCtx) return false;
      const hasActiveCompound = timelineTracks.some(
        (track) => !track.hidden && track.clips.some(
          (clip) => typeof clip.metadata?.compoundClipId === "string" && time >= clip.startTime && time < clip.startTime + clip.duration
        )
      );
      if (hasActiveCompound) {
        const frame = await getRenderBridge().renderFrame(time);
        if (frame) {
          mainCtx.clearRect(0, 0, canvas.width, canvas.height);
          mainCtx.drawImage(frame.image, 0, 0, canvas.width, canvas.height);
          return true;
        }
      }
      if (!offscreenCanvasRef.current || offscreenCanvasRef.current.width !== canvas.width || offscreenCanvasRef.current.height !== canvas.height) {
        offscreenCanvasRef.current = new OffscreenCanvas(
          canvas.width,
          canvas.height
        );
        offscreenCtxRef.current = offscreenCanvasRef.current.getContext(
          "2d"
        );
      }
      const ctx = offscreenCtxRef.current;
      if (!ctx) return false;
      const videoTracks = timelineTracks.filter(
        (t) => (t.type === "video" || t.type === "image") && !t.hidden
      );
      let hasRenderedFrame = false;
      let shouldClearCanvas = true;
      const hadBackground = Boolean(lastGoodFrameRef.current);
      if (lastGoodFrameRef.current) {
        ctx.drawImage(
          lastGoodFrameRef.current,
          0,
          0,
          canvas.width,
          canvas.height
        );
        shouldClearCanvas = false;
      }
      const activeShapeClips = getActiveShapeClips(allShapeClips, time);
      const activeTextClips = getActiveTextClips(allTextClips, time);
      const hasActiveClipMasks = videoTracks.some(
        (track) => track.clips.some(
          (clip) => clipMasksById.has(clip.id) && time >= clip.startTime && time < clip.startTime + clip.duration
        )
      );
      if (hasActiveClipMasks) {
        fillPreviewBackground(ctx, time, canvas.width, canvas.height);
        shouldClearCanvas = false;
      }
      const transitionInfo = getTransitionAtTime(time, timelineTracks);
      if (transitionInfo) {
        try {
          const clipAFrame = await decodeClipFrame(
            transitionInfo.clipA,
            time,
            canvas.width,
            canvas.height
          );
          const clipBFrame = transitionInfo.clipB ? await decodeClipFrame(
            transitionInfo.clipB,
            time,
            canvas.width,
            canvas.height
          ) : null;
          const blankFrame = transitionInfo.clipB ? null : await createTransparentImageBitmap(canvas.width, canvas.height);
          const closeOnce = /* @__PURE__ */ (() => {
            const closed = /* @__PURE__ */ new Set();
            return (bitmap) => {
              if (!bitmap || closed.has(bitmap)) return;
              closed.add(bitmap);
              bitmap.close();
            };
          })();
          if (clipAFrame && (clipBFrame || blankFrame)) {
            const processedA = await applyEffectsToFrame(
              transitionInfo.clipA.id,
              clipAFrame
            );
            const processedB = transitionInfo.clipB && clipBFrame ? await applyEffectsToFrame(transitionInfo.clipB.id, clipBFrame) : null;
            const validA = processedA.width > 0 && processedA.height > 0 ? processedA : clipAFrame;
            const validB = processedB && processedB.width > 0 && processedB.height > 0 ? processedB : clipBFrame;
            const outgoingTransitionFrame = transitionInfo.clipB || transitionInfo.edge !== "in" ? validA : blankFrame;
            const incomingTransitionFrame = transitionInfo.clipB ? validB : transitionInfo.edge === "in" ? validA : blankFrame;
            const blendedFrame = outgoingTransitionFrame && incomingTransitionFrame ? await renderTransitionFrame(
              transitionInfo,
              outgoingTransitionFrame,
              incomingTransitionFrame
            ) : null;
            if (blendedFrame && blendedFrame.width > 0 && blendedFrame.height > 0) {
              if (shouldClearCanvas) {
                fillPreviewBackground(ctx, time, canvas.width, canvas.height);
                shouldClearCanvas = false;
              }
              await renderOverlayClipsInTrackOrder(
                ctx,
                timelineTracks,
                activeShapeClips,
                activeTextClips,
                time,
                canvas.width,
                canvas.height,
                "below-video"
              );
              ctx.drawImage(blendedFrame, 0, 0);
              await renderOverlayClipsInTrackOrder(
                ctx,
                timelineTracks,
                activeShapeClips,
                activeTextClips,
                time,
                canvas.width,
                canvas.height,
                "above-video",
                hasBehindSubjectText(activeTextClips) ? blendedFrame : null
              );
              if (processedA !== clipAFrame) closeOnce(processedA);
              if (processedB && processedB !== clipBFrame) closeOnce(processedB);
              closeOnce(clipAFrame);
              closeOnce(clipBFrame);
              closeOnce(blankFrame);
              if (blendedFrame !== validA && blendedFrame !== validB && blendedFrame !== blankFrame) {
                closeOnce(blendedFrame);
              }
              hasRenderedFrame = true;
            }
            if (processedA !== clipAFrame) closeOnce(processedA);
            if (processedB && processedB !== clipBFrame) closeOnce(processedB);
            closeOnce(clipAFrame);
            closeOnce(clipBFrame);
            closeOnce(blankFrame);
            if (blendedFrame && blendedFrame !== validA && blendedFrame !== validB && blendedFrame !== blankFrame) {
              closeOnce(blendedFrame);
            }
          } else if (clipAFrame) {
            const processed = await applyEffectsToFrame(
              transitionInfo.clipA.id,
              clipAFrame
            );
            const validFrame = processed.width > 0 && processed.height > 0 ? processed : clipAFrame;
            if (shouldClearCanvas) {
              fillPreviewBackground(ctx, time, canvas.width, canvas.height);
              shouldClearCanvas = false;
            }
            await renderOverlayClipsInTrackOrder(
              ctx,
              timelineTracks,
              activeShapeClips,
              activeTextClips,
              time,
              canvas.width,
              canvas.height,
              "below-video"
            );
            ctx.drawImage(validFrame, 0, 0);
            await renderOverlayClipsInTrackOrder(
              ctx,
              timelineTracks,
              activeShapeClips,
              activeTextClips,
              time,
              canvas.width,
              canvas.height,
              "above-video",
              hasBehindSubjectText(activeTextClips) ? validFrame : null
            );
            if (processed !== clipAFrame) {
              closeOnce(processed);
            }
            closeOnce(clipAFrame);
            hasRenderedFrame = true;
          } else if (clipBFrame && transitionInfo.clipB) {
            const processed = await applyEffectsToFrame(
              transitionInfo.clipB.id,
              clipBFrame
            );
            const validFrame = processed.width > 0 && processed.height > 0 ? processed : clipBFrame;
            if (shouldClearCanvas) {
              fillPreviewBackground(ctx, time, canvas.width, canvas.height);
              shouldClearCanvas = false;
            }
            await renderOverlayClipsInTrackOrder(
              ctx,
              timelineTracks,
              activeShapeClips,
              activeTextClips,
              time,
              canvas.width,
              canvas.height,
              "below-video"
            );
            ctx.drawImage(validFrame, 0, 0);
            await renderOverlayClipsInTrackOrder(
              ctx,
              timelineTracks,
              activeShapeClips,
              activeTextClips,
              time,
              canvas.width,
              canvas.height,
              "above-video",
              hasBehindSubjectText(activeTextClips) ? validFrame : null
            );
            if (processed !== clipBFrame) {
              closeOnce(processed);
            }
            closeOnce(clipBFrame);
            hasRenderedFrame = true;
          }
          closeOnce(blankFrame);
        } catch (error) {
          console.warn("[Preview] Transition render failed:", error);
        }
      }
      if (!hasRenderedFrame) {
        const hasVideoContent = videoTracks.some(
          (track) => track.clips.some(
            (clip) => time >= clip.startTime && time < clip.startTime + clip.duration
          )
        );
        const hasMotionContent = hasActiveMotionInstances(time);
        if (shouldClearCanvas && (hasVideoContent || hasMotionContent || activeShapeClips.length > 0 || activeTextClips.length > 0)) {
          if (hasVideoContent) {
            fillPreviewBackground(ctx, time, canvas.width, canvas.height);
          } else {
            ctx.fillStyle = isDark ? "#0f0f11" : "#ffffff";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
          shouldClearCanvas = false;
        }
        const allRenderableTracks = timelineTracks.map((track, idx) => ({ track, originalIndex: idx })).filter(
          ({ track }) => (track.type === "video" || track.type === "image" || track.type === "text" || track.type === "graphics") && !track.hidden
        ).sort((a, b) => b.originalIndex - a.originalIndex);
        let subjectFrame = null;
        const shouldCompositeSubject = hasBehindSubjectText(activeTextClips);
        let blurBackdropDrawn = false;
        for (const { track } of allRenderableTracks) {
          if (track.type === "video" || track.type === "image") {
            for (const clip of track.clips) {
              const clipStart = clip.startTime;
              const clipEnd = clip.startTime + clip.duration;
              if (time >= clipStart && time < clipEnd) {
                const frame = await decodeClipFrame(
                  clip,
                  time,
                  canvas.width,
                  canvas.height
                );
                if (frame) {
                  if (canvasFillModeRef.current === "blur" && !blurBackdropDrawn && getMediaItem(clip.mediaId)?.type === "image") {
                    drawBlurredBackdrop(
                      ctx,
                      frame,
                      frame.width,
                      frame.height,
                      canvas.width,
                      canvas.height
                    );
                    blurBackdropDrawn = true;
                  }
                  const clipLocalTime = time - clip.startTime;
                  const speedEngine = getSpeedEngine();
                  const adjustedLocalTime = speedEngine.getSourceTimeAtPlaybackTime(
                    clip.id,
                    clipLocalTime
                  );
                  const sourceTime = Math.max(
                    clip.inPoint,
                    Math.min(clip.outPoint, clip.inPoint + adjustedLocalTime)
                  );
                  let animatedTransform = scaleTransformPositionForPreview(
                    getAnimatedTransform(
                      clip.transform,
                      clip.keyframes,
                      clipLocalTime
                    ),
                    previewRes.scale
                  );
                  if (clip.emphasisAnimation && clip.emphasisAnimation.type !== "none") {
                    const emphasisState = applyEmphasisAnimation(
                      clip.emphasisAnimation,
                      clipLocalTime
                    );
                    animatedTransform = {
                      ...animatedTransform,
                      opacity: animatedTransform.opacity * emphasisState.opacity,
                      scale: {
                        x: animatedTransform.scale.x * emphasisState.scale * emphasisState.scaleX,
                        y: animatedTransform.scale.y * emphasisState.scale * emphasisState.scaleY
                      },
                      position: {
                        x: animatedTransform.position.x + emphasisState.offsetX * canvas.width,
                        y: animatedTransform.position.y + emphasisState.offsetY * canvas.height
                      },
                      rotation: animatedTransform.rotation + emphasisState.rotation
                    };
                  }
                  const stabilizedTransform = applyStabilizationTransform(
                    clip,
                    animatedTransform,
                    sourceTime,
                    canvas.width,
                    canvas.height,
                    frame.width,
                    frame.height
                  );
                  const nativeCssFilter = clipCssFilterOnly(clip.id);
                  let processedFrame = null;
                  try {
                    if (nativeCssFilter) {
                      await drawClipFrame(
                        ctx,
                        clip.id,
                        frame,
                        stabilizedTransform,
                        canvas.width,
                        canvas.height,
                        time,
                        nativeCssFilter
                      );
                      hasRenderedFrame = true;
                    } else {
                      processedFrame = await applyEffectsToFrame(clip.id, frame);
                      if (processedFrame.width > 0 && processedFrame.height > 0) {
                        await drawClipFrame(
                          ctx,
                          clip.id,
                          processedFrame,
                          stabilizedTransform,
                          canvas.width,
                          canvas.height,
                          time
                        );
                        hasRenderedFrame = true;
                      } else {
                        await drawClipFrame(
                          ctx,
                          clip.id,
                          frame,
                          stabilizedTransform,
                          canvas.width,
                          canvas.height,
                          time
                        );
                        hasRenderedFrame = true;
                      }
                    }
                  } catch {
                    await drawClipFrame(
                      ctx,
                      clip.id,
                      frame,
                      stabilizedTransform,
                      canvas.width,
                      canvas.height,
                      time
                    );
                    hasRenderedFrame = true;
                  } finally {
                    if (processedFrame && processedFrame !== frame) {
                      processedFrame.close();
                    }
                  }
                  if (shouldCompositeSubject) {
                    subjectFrame?.close();
                    subjectFrame = await captureSubjectFrame(
                      ctx,
                      canvas.width,
                      canvas.height
                    );
                  }
                  frame.close();
                }
              }
            }
          } else if (track.type === "graphics") {
            const trackShapeClips = activeShapeClips.filter(
              (sc) => sc.trackId === track.id
            );
            for (const shapeClip of trackShapeClips) {
              await renderShapeClipWithEffects(
                ctx,
                shapeClip,
                canvas.width,
                canvas.height,
                time
              );
              hasRenderedFrame = true;
            }
            if (await renderMotionInstancesForTrack(
              ctx,
              track,
              time,
              canvas.width,
              canvas.height
            )) {
              hasRenderedFrame = true;
            }
          } else if (track.type === "text") {
            const trackTextClips = activeTextClips.filter(
              (tc) => tc.trackId === track.id
            );
            for (const textClip of trackTextClips) {
              await renderTextClipWithSubjectMask(
                ctx,
                textClip,
                canvas.width,
                canvas.height,
                time,
                subjectFrame,
                isPlaying,
                getBehindSubjectStreamId(timelineTracks, time)
              );
              hasRenderedFrame = true;
            }
          }
        }
        subjectFrame?.close();
      }
      const activeSubtitles = getActiveSubtitles(allSubtitles, time);
      if (activeSubtitles.length > 0 && ctx) {
        for (const subtitle of activeSubtitles) {
          renderSubtitleToCanvas(
            ctx,
            subtitle,
            canvas.width,
            canvas.height,
            time
          );
        }
      }
      if (ctx && offscreenCanvasRef.current) {
        const adjusted = await applyPreviewAdjustmentLayers(
          offscreenCanvasRef.current,
          ctx,
          project.adjustmentLayers ?? [],
          time
        );
        hasRenderedFrame = hasRenderedFrame || adjusted;
      }
      if (hasRenderedFrame && offscreenCanvasRef.current) {
        mainCtx.clearRect(0, 0, canvas.width, canvas.height);
        mainCtx.drawImage(offscreenCanvasRef.current, 0, 0);
        try {
          lastGoodFrameRef.current?.close();
          lastGoodFrameRef.current = await createImageBitmap(
            offscreenCanvasRef.current
          );
        } catch {
        }
        return true;
      }
      const hasActiveContent = videoTracks.some(
        (track) => track.clips.some(
          (clip) => time >= clip.startTime && time < clip.startTime + clip.duration
        )
      ) || hasActiveMotionInstances(time) || activeShapeClips.length > 0 || activeTextClips.length > 0;
      if (hadBackground && hasActiveContent && offscreenCanvasRef.current) {
        mainCtx.clearRect(0, 0, canvas.width, canvas.height);
        mainCtx.drawImage(offscreenCanvasRef.current, 0, 0);
        return true;
      }
      return hasRenderedFrame;
    },
    [
      timelineTracks,
      getMediaItem,
      decodeClipFrame,
      previewRes.width,
      previewRes.height,
      previewRes.scale,
      allTextClips,
      allShapeClips,
      allSubtitles,
      renderOverlayClipsInTrackOrder,
      renderMotionInstancesForTrack,
      hasActiveMotionInstances,
      clipMasksById,
      drawClipFrame,
      fillPreviewBackground,
      isDark,
      isPlaying,
      project.adjustmentLayers
    ]
  );
  const renderFrameDirectlyRef = reactExports.useRef(renderFrameDirectly);
  reactExports.useEffect(() => {
    renderFrameDirectlyRef.current = renderFrameDirectly;
  }, [renderFrameDirectly]);
  const isPlayingRef = reactExports.useRef(isPlaying);
  reactExports.useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);
  const playheadPositionRef = reactExports.useRef(playheadPosition);
  reactExports.useEffect(() => {
    playheadPositionRef.current = playheadPosition;
  }, [playheadPosition]);
  reactExports.useEffect(() => {
    setImageLoadCallback(() => {
      if (!isPlayingRef.current) {
        renderFrameDirectlyRef.current(playheadPositionRef.current);
      }
    });
    return () => setImageLoadCallback(null);
  }, []);
  const renderFallbackFrame = reactExports.useCallback(
    async (time) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      if (canvas.width === 0 || canvas.height === 0) {
        canvas.width = previewRes.width;
        canvas.height = previewRes.height;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const emptyBg = isDark ? "#0f0f11" : "#ffffff";
      const emptyText = isDark ? "#52525b" : "#a1a1aa";
      const textPrimary = isDark ? "#ffffff" : "#18181b";
      const textSecondary = isDark ? "#a1a1aa" : "#71717a";
      const activeShapeClips = getActiveShapeClips(allShapeClips, time);
      const activeTextClips = getActiveTextClips(allTextClips, time);
      const videoTracks = timelineTracks.filter(
        (t) => (t.type === "video" || t.type === "image") && !t.hidden
      );
      const hasVideoContent = videoTracks.some(
        (track) => track.clips.some(
          (clip) => time >= clip.startTime && time < clip.startTime + clip.duration
        )
      );
      ctx.fillStyle = hasVideoContent ? isDark ? "#18181b" : "#f4f4f5" : emptyBg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      let hasRenderedContent = false;
      const allRenderableTracks = timelineTracks.map((track, idx) => ({ track, originalIndex: idx })).filter(
        ({ track }) => (track.type === "video" || track.type === "image" || track.type === "text" || track.type === "graphics") && !track.hidden
      ).sort((a, b) => b.originalIndex - a.originalIndex);
      for (const { track } of allRenderableTracks) {
        if (track.type === "video" || track.type === "image") {
          for (const clip of track.clips) {
            const clipStart = clip.startTime;
            const clipEnd = clip.startTime + clip.duration;
            if (time >= clipStart && time < clipEnd) {
              const mediaItem = getMediaItem(clip.mediaId);
              if (mediaItem) {
                hasRenderedContent = true;
                ctx.fillStyle = textPrimary;
                ctx.font = "bold 24px Inter, sans-serif";
                ctx.textAlign = "center";
                ctx.fillText(
                  mediaItem.name,
                  canvas.width / 2,
                  canvas.height / 2
                );
                ctx.font = "16px Inter, sans-serif";
                ctx.fillStyle = textSecondary;
                ctx.fillText(
                  `${formatTime(time)} / ${formatTime(clip.duration)}`,
                  canvas.width / 2,
                  canvas.height / 2 + 30
                );
              } else if (clip.isPlaceholder) {
                hasRenderedContent = true;
                ctx.fillStyle = textSecondary;
                ctx.font = "bold 20px Inter, sans-serif";
                ctx.textAlign = "center";
                ctx.fillText(
                  "Drop media here",
                  canvas.width / 2,
                  canvas.height / 2
                );
                ctx.font = "14px Inter, sans-serif";
                ctx.fillStyle = emptyText;
                ctx.fillText(
                  "Replace this placeholder with your content",
                  canvas.width / 2,
                  canvas.height / 2 + 28
                );
              }
            }
          }
        } else if (track.type === "graphics") {
          const trackShapeClips = activeShapeClips.filter(
            (sc) => sc.trackId === track.id
          );
          for (const shapeClip of trackShapeClips) {
            await renderShapeClipWithEffects(
              ctx,
              shapeClip,
              canvas.width,
              canvas.height,
              time
            );
            hasRenderedContent = true;
          }
        } else if (track.type === "text") {
          const trackTextClips = activeTextClips.filter(
            (tc) => tc.trackId === track.id
          );
          for (const textClip of trackTextClips) {
            await renderTextClipWithSubjectMask(
              ctx,
              textClip,
              canvas.width,
              canvas.height,
              time,
              null,
              isPlaying,
              getBehindSubjectStreamId(timelineTracks, time)
            );
            hasRenderedContent = true;
          }
        }
      }
      const activeSubtitles = getActiveSubtitles(allSubtitles, time);
      for (const subtitle of activeSubtitles) {
        renderSubtitleToCanvas(
          ctx,
          subtitle,
          canvas.width,
          canvas.height,
          time
        );
      }
      const audioTracks = timelineTracks.filter(
        (t) => t.type === "audio" && !t.hidden
      );
      const hasActiveAudioClip = audioTracks.some(
        (track) => track.clips.some(
          (clip) => time >= clip.startTime && time < clip.startTime + clip.duration
        )
      );
      if (!hasRenderedContent && activeTextClips.length === 0 && activeShapeClips.length === 0 && !hasActiveMotionInstances(time) && !hasActiveAudioClip) {
        ctx.fillStyle = emptyText;
        ctx.font = "24px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(
          "Import media to get started",
          canvas.width / 2,
          canvas.height / 2
        );
      }
    },
    [
      timelineTracks,
      getMediaItem,
      previewRes.width,
      previewRes.height,
      allTextClips,
      allShapeClips,
      allSubtitles,
      hasActiveMotionInstances,
      isDark,
      isPlaying
    ]
  );
  const canUseNativeVideoPlayback = reactExports.useCallback(
    (startPosition) => {
      const tracks = timelineTracks;
      if (tracks.some(
        (track) => !track.hidden && track.clips.some(
          (clip) => clip.startTime + clip.duration > startPosition && typeof clip.metadata?.compoundClipId === "string"
        )
      )) {
        return { canUse: false, clips: [] };
      }
      const videoTracks = tracks.filter((t) => t.type === "video" && !t.hidden);
      const allVideoClips = [];
      const speedEngine = getSpeedEngine();
      for (const track of videoTracks) {
        for (const clip of track.clips) {
          if (clip.startTime + clip.duration > startPosition) {
            if (clipMasksById.has(clip.id)) {
              return { canUse: false, clips: [] };
            }
            const mediaItem = getMediaItem(clip.mediaId);
            if (mediaItem?.blob && mediaItem.type === "video") {
              const clipSpeed = speedEngine.getClipSpeed(clip.id);
              const isReverse = speedEngine.isReverse(clip.id);
              if (clipSpeed !== 1 || isReverse || clipNeedsFrameProcessing(clip.id) && clipCssFilterOnly(clip.id) === null) {
                return { canUse: false, clips: [] };
              }
              allVideoClips.push({ clip, mediaItem });
            }
          }
        }
      }
      const hasActiveAudioEffects = tracks.some(
        (track) => (track.type === "audio" || track.type === "video") && !track.hidden && track.clips.some((clip) => {
          if (clip.startTime + clip.duration <= startPosition) {
            return false;
          }
          return getPreviewAudioEffects(
            getResolvedClipAudioEffects(clip)
          ).some(
            (effect) => effect.enabled
          );
        })
      );
      if (hasActiveAudioEffects) {
        return { canUse: false, clips: [] };
      }
      if (allVideoClips.length === 0) return { canUse: false, clips: [] };
      allVideoClips.sort((a, b) => a.clip.startTime - b.clip.startTime);
      for (let i = 0; i < allVideoClips.length - 1; i++) {
        const current = allVideoClips[i];
        const next = allVideoClips[i + 1];
        const currentEnd = current.clip.startTime + current.clip.duration;
        if (next.clip.startTime < currentEnd) {
          return { canUse: false, clips: [] };
        }
      }
      const imageTracks = tracks.filter((t) => t.type === "image" && !t.hidden);
      const imageClips = [];
      imageTracks.forEach((track) => {
        const trackIndex = tracks.indexOf(track);
        for (const clip of track.clips) {
          imageClips.push({ clip, trackIndex });
        }
      });
      if (imageClips.some(({ clip }) => clipMasksById.has(clip.id))) {
        return { canUse: false, clips: [] };
      }
      return { canUse: true, clips: allVideoClips, imageClips };
    },
    [
      timelineTracks,
      getMediaItem,
      allTextClips,
      allShapeClips,
      getResolvedClipAudioEffects,
      clipMasksById
    ]
  );
  const startNativeVideoPlayback = reactExports.useCallback(
    async (clips, imageClips, startPosition, onEnd) => {
      const canvas = canvasRef.current;
      if (!canvas || clips.length === 0) {
        onEnd();
        return () => {
        };
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        onEnd();
        return () => {
        };
      }
      nativePlaybackActiveRef.current = true;
      const imageBitmapCache = nativeImageBitmapCacheRef.current;
      for (const { clip } of imageClips) {
        if (imageBitmapCache.has(clip.id)) {
          continue;
        }
        const mediaItem = getMediaItem(clip.mediaId);
        if (mediaItem?.type === "image" && mediaItem.blob) {
          try {
            const bitmap = await createImageBitmap(mediaItem.blob);
            imageBitmapCache.set(clip.id, bitmap);
          } catch (error) {
            console.warn(`Failed to cache image bitmap for ${clip.id}:`, error);
          }
        }
      }
      preDecodeAllAudioBuffers().catch((error) => {
        console.warn("[Preview] Audio warmup failed:", error);
      });
      const videoCache = nativeVideoCacheRef.current;
      const loadingVideos = /* @__PURE__ */ new Map();
      const loadVideoForClip = (clip, mediaItem) => {
        const vidstabCheck = getVidstabEngine();
        const clipStabilized = vidstabCheck.hasStabilized(clip.id);
        const videoCacheId = clipStabilized ? `stabilized:${clip.id}` : clip.mediaId;
        const existingLoad = loadingVideos.get(videoCacheId);
        if (existingLoad) {
          return existingLoad;
        }
        const cachedVideo = videoCache.get(videoCacheId)?.video;
        if (cachedVideo) {
          if (cachedVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
            return Promise.resolve();
          }
        }
        if (!mediaItem.blob) {
          return Promise.resolve();
        }
        const vidstabEng = getVidstabEngine();
        const isStabilized = vidstabEng.hasStabilized(clip.id);
        const playBlob = isStabilized ? vidstabEng.getStabilizedBlob(clip.id) : mediaItem.blob;
        const cacheId = isStabilized ? `stabilized:${clip.id}` : clip.mediaId;
        const url = URL.createObjectURL(playBlob);
        const video = document.createElement("video");
        video.src = url;
        video.muted = true;
        video.playsInline = true;
        video.preload = "auto";
        videoCache.set(cacheId, { video, url });
        const loadPromise = new Promise((resolve) => {
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            video.onloadedmetadata = null;
            video.onloadeddata = null;
            video.oncanplay = null;
            video.onerror = null;
            loadingVideos.delete(cacheId);
            resolve();
          };
          video.onloadeddata = finish;
          video.oncanplay = finish;
          video.onloadedmetadata = () => {
            if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
              finish();
            }
          };
          video.onerror = finish;
          video.load();
          setTimeout(finish, 1200);
        });
        loadingVideos.set(cacheId, loadPromise);
        return loadPromise;
      };
      const activeStartClip = clips.find(
        ({ clip }) => startPosition >= clip.startTime && startPosition < clip.startTime + clip.duration
      );
      if (activeStartClip) {
        await loadVideoForClip(activeStartClip.clip, activeStartClip.mediaItem);
      }
      for (const entry of clips) {
        if (entry !== activeStartClip) {
          loadVideoForClip(entry.clip, entry.mediaItem).catch(() => {
          });
        }
      }
      const masterClock = getMasterClock();
      masterClock.setDuration(actualEndTime);
      masterClock.seek(startPosition);
      if (!audioGraphRef.current) {
        audioGraphRef.current = getRealtimeAudioGraph();
      }
      const audioGraph = audioGraphRef.current;
      audioGraph.setPreviewMuted(isMuted);
      const tracksWithAudio = timelineTracks.filter(
        (t) => (t.type === "audio" || t.type === "video") && !t.hidden
      );
      for (const audioTrack of tracksWithAudio) {
        audioGraph.createTrack({
          trackId: audioTrack.id,
          volume: 1,
          pan: 0,
          muted: audioTrack.muted || false,
          solo: audioTrack.solo || false,
          effects: []
        });
      }
      await audioGraph.resume();
      audioGraph.seekTo(startPosition);
      let isActive = true;
      let rafId = null;
      let currentClipId = null;
      const findClipAtTime = (time) => {
        for (const { clip, mediaItem } of clips) {
          if (time >= clip.startTime && time < clip.startTime + clip.duration) {
            return { clip, mediaItem };
          }
        }
        return null;
      };
      const findNextNativeClip = (clipId) => {
        const sorted = [...clips].sort((a, b) => a.clip.startTime - b.clip.startTime);
        const index = sorted.findIndex(({ clip }) => clip.id === clipId);
        return index >= 0 ? sorted[index + 1] ?? null : null;
      };
      const findNativeClipById = (clipId) => clips.find(({ clip }) => clip.id === clipId) ?? null;
      const waitForDrawableVideoFrame = async (video, timeoutMs = 300) => {
        if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
          return;
        }
        await new Promise((resolve) => {
          let settled = false;
          let timeoutId = null;
          const finish = () => {
            if (settled) return;
            settled = true;
            if (timeoutId) clearTimeout(timeoutId);
            video.removeEventListener("loadeddata", finish);
            video.removeEventListener("canplay", finish);
            resolve();
          };
          video.addEventListener("loadeddata", finish);
          video.addEventListener("canplay", finish);
          timeoutId = setTimeout(finish, timeoutMs);
        });
      };
      const syncVideoToClipTime = async (video, clip, time) => {
        const speedEngine = getSpeedEngine();
        const localTime = Math.max(
          0,
          Math.min(clip.duration, time - clip.startTime)
        );
        const adjustedLocalTime = speedEngine.getSourceTimeAtPlaybackTime(
          clip.id,
          localTime
        );
        const sourceTime = Math.max(
          clip.inPoint,
          Math.min(clip.outPoint, clip.inPoint + adjustedLocalTime)
        );
        const vidstabPlay = getVidstabEngine();
        const videoTime = vidstabPlay.hasStabilized(clip.id) ? sourceTime - clip.inPoint : sourceTime;
        let needsDrawableWait = video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA;
        if (Math.abs(video.currentTime - videoTime) > 0.1) {
          needsDrawableWait = true;
          await new Promise((resolve) => {
            let settled = false;
            let timeoutId = null;
            const finish = () => {
              if (settled) return;
              settled = true;
              if (timeoutId) clearTimeout(timeoutId);
              video.removeEventListener("seeked", finish);
              resolve();
            };
            video.addEventListener("seeked", finish);
            timeoutId = setTimeout(finish, 250);
            video.currentTime = videoTime;
          });
        } else if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
          needsDrawableWait = true;
          video.currentTime = videoTime;
        }
        if (needsDrawableWait) {
          await waitForDrawableVideoFrame(video);
        }
      };
      const playVideoElement = async (video) => {
        video.playbackRate = rateRef.current;
        if (!video.paused) {
          return;
        }
        try {
          await video.play();
        } catch {
        }
      };
      const drawFrame = async () => {
        if (!isActive || !nativePlaybackActiveRef.current) return;
        const currentPlayhead = masterClock.currentTime;
        if (currentPlayhead >= actualEndTime) {
          cleanup();
          setPlayheadPosition(0);
          startPositionRef.current = 0;
          onEnd();
          return;
        }
        if (!masterClock.isPlaying) {
          cleanup();
          if (!isScrubbingRef.current) {
            onEnd();
          }
          return;
        }
        const nowPlayhead = performance.now();
        if (nowPlayhead - lastPlayheadUpdateRef.current >= PLAYHEAD_UPDATE_THROTTLE_MS) {
          lastPlayheadUpdateRef.current = nowPlayhead;
          setPlayheadPosition(currentPlayhead);
        }
        const transitionInfo = getTransitionAtTime(
          currentPlayhead,
          timelineTracksRef.current
        );
        if (transitionInfo) {
          const clipARecord = findNativeClipById(transitionInfo.clipA.id);
          const clipBRecord = transitionInfo.clipB ? findNativeClipById(transitionInfo.clipB.id) : null;
          if (clipARecord && (!transitionInfo.clipB || clipBRecord)) {
            const records = clipBRecord ? [clipARecord, clipBRecord] : [clipARecord];
            await Promise.all(
              records.map(
                (record) => loadVideoForClip(record.clip, record.mediaItem)
              )
            );
            if (!isActive || !nativePlaybackActiveRef.current) return;
            const clipACacheId = getVidstabEngine().hasStabilized(
              clipARecord.clip.id
            ) ? `stabilized:${clipARecord.clip.id}` : clipARecord.clip.mediaId;
            const clipBCacheId = clipBRecord && getVidstabEngine().hasStabilized(
              clipBRecord.clip.id
            ) ? `stabilized:${clipBRecord.clip.id}` : clipBRecord?.clip.mediaId;
            const clipAVideo = videoCache.get(clipACacheId)?.video;
            const clipBVideo = clipBCacheId ? videoCache.get(clipBCacheId)?.video : null;
            if (clipAVideo && (!transitionInfo.clipB || clipBVideo)) {
              const sameElement = Boolean(clipBVideo) && clipAVideo === clipBVideo;
              const cutTime = clipBRecord?.clip.startTime ?? clipARecord.clip.startTime;
              const outgoingHeld = Boolean(clipBVideo) && !sameElement && currentPlayhead >= cutTime;
              const incomingHeld = Boolean(clipBVideo) && !sameElement && currentPlayhead < cutTime;
              if (outgoingHeld) clipAVideo.pause();
              if (incomingHeld && clipBVideo) clipBVideo.pause();
              await Promise.all([
                syncVideoToClipTime(
                  clipAVideo,
                  clipARecord.clip,
                  currentPlayhead
                ),
                clipBVideo && clipBRecord ? syncVideoToClipTime(
                  clipBVideo,
                  clipBRecord.clip,
                  currentPlayhead
                ) : Promise.resolve()
              ]);
              if (!isActive || !nativePlaybackActiveRef.current) return;
              if (!outgoingHeld) await playVideoElement(clipAVideo);
              if (!incomingHeld && clipBVideo) {
                await playVideoElement(clipBVideo);
              }
              const blank = transitionInfo.clipB ? null : createTransparentCanvasSource(canvas.width, canvas.height);
              const outgoingSource = transitionInfo.clipB || transitionInfo.edge !== "in" ? clipAVideo : blank;
              const incomingSource = transitionInfo.clipB ? clipBVideo : transitionInfo.edge === "in" ? clipAVideo : blank;
              const blended = outgoingSource && incomingSource ? await renderTransitionCanvas(
                transitionInfo,
                outgoingSource,
                incomingSource
              ) : null;
              if (!isActive || !nativePlaybackActiveRef.current) return;
              if (blended) {
                fillPreviewBackground(
                  ctx,
                  playheadPositionRef.current,
                  canvas.width,
                  canvas.height
                );
                ctx.drawImage(blended, 0, 0, canvas.width, canvas.height);
              }
              const activeShapeClipsTr = getActiveShapeClips(
                allShapeClipsRef.current,
                currentPlayhead
              );
              const activeTextClipsTr = getActiveTextClips(
                allTextClipsRef.current,
                currentPlayhead
              );
              if (activeShapeClipsTr.length > 0 || activeTextClipsTr.length > 0) {
                const transitionSubjectFrame = hasBehindSubjectText(
                  activeTextClipsTr
                ) ? await captureSubjectFrame(ctx, canvas.width, canvas.height) : null;
                try {
                  await renderOverlayClipsInTrackOrder(
                    ctx,
                    timelineTracksRef.current,
                    activeShapeClipsTr,
                    activeTextClipsTr,
                    currentPlayhead,
                    canvas.width,
                    canvas.height,
                    "all",
                    transitionSubjectFrame
                  );
                } finally {
                  transitionSubjectFrame?.close();
                }
              }
              const activeSubtitlesTr = getActiveSubtitles(
                allSubtitles,
                currentPlayhead
              );
              for (const subtitle of activeSubtitlesTr) {
                renderSubtitleToCanvas(
                  ctx,
                  subtitle,
                  canvas.width,
                  canvas.height,
                  currentPlayhead
                );
              }
              const nowTransition = performance.now();
              if (nowTransition - lastPlayheadUpdateRef.current >= PLAYHEAD_UPDATE_THROTTLE_MS) {
                lastPlayheadUpdateRef.current = nowTransition;
                setPlayheadPosition(currentPlayhead);
              }
              rafId = requestAnimationFrame(() => {
                drawFrame();
              });
              return;
            }
          }
        }
        const activeClip = findClipAtTime(currentPlayhead);
        if (!activeClip) {
          fillPreviewBackground(
            ctx,
            playheadPositionRef.current,
            canvas.width,
            canvas.height
          );
          const sortedImageClipsNoVideo = [...imageClips].sort(
            (a, b) => b.trackIndex - a.trackIndex
          );
          for (const { clip: imgClip } of sortedImageClipsNoVideo) {
            if (currentPlayhead >= imgClip.startTime && currentPlayhead < imgClip.startTime + imgClip.duration) {
              const bitmap = imageBitmapCache.get(imgClip.id);
              if (bitmap) {
                const latestImgClip = (() => {
                  for (const track of timelineTracksRef.current) {
                    const found = track.clips.find((c) => c.id === imgClip.id);
                    if (found) return found;
                  }
                  return imgClip;
                })();
                const imgClipLocalTime = currentPlayhead - imgClip.startTime;
                const imgTransform = scaleTransformPositionForPreview(
                  getAnimatedTransform(
                    latestImgClip.transform || DEFAULT_TRANSFORM,
                    latestImgClip.keyframes,
                    imgClipLocalTime
                  ),
                  previewRes.scale
                );
                drawFrameWithTransform(
                  ctx,
                  bitmap,
                  imgTransform,
                  canvas.width,
                  canvas.height
                );
              }
            }
          }
          const activeShapeClipsNoVideo = getActiveShapeClips(
            allShapeClipsRef.current,
            currentPlayhead
          );
          const activeTextClipsNoVideo = getActiveTextClips(
            allTextClipsRef.current,
            currentPlayhead
          );
          if (activeShapeClipsNoVideo.length > 0 || activeTextClipsNoVideo.length > 0 || hasActiveMotionInstances(currentPlayhead)) {
            await renderOverlayClipsInTrackOrder(
              ctx,
              timelineTracksRef.current,
              activeShapeClipsNoVideo,
              activeTextClipsNoVideo,
              currentPlayhead,
              canvas.width,
              canvas.height,
              "all"
            );
          }
          const activeSubtitlesNoVideo = getActiveSubtitles(
            allSubtitles,
            currentPlayhead
          );
          for (const subtitle of activeSubtitlesNoVideo) {
            renderSubtitleToCanvas(
              ctx,
              subtitle,
              canvas.width,
              canvas.height,
              currentPlayhead
            );
          }
          const nowNoClip = performance.now();
          if (nowNoClip - lastPlayheadUpdateRef.current >= PLAYHEAD_UPDATE_THROTTLE_MS) {
            lastPlayheadUpdateRef.current = nowNoClip;
            setPlayheadPosition(currentPlayhead);
          }
          rafId = requestAnimationFrame(() => {
            drawFrame();
          });
          return;
        }
        const { clip, mediaItem } = activeClip;
        const vidstabPlay = getVidstabEngine();
        const clipIsStabilized = vidstabPlay.hasStabilized(clip.id);
        const playbackCacheId = clipIsStabilized ? `stabilized:${clip.id}` : clip.mediaId;
        const cached = videoCache.get(playbackCacheId);
        if (!cached) {
          await loadVideoForClip(clip, mediaItem);
          if (!isActive || !nativePlaybackActiveRef.current) return;
          const nowNoCached = performance.now();
          if (nowNoCached - lastPlayheadUpdateRef.current >= PLAYHEAD_UPDATE_THROTTLE_MS) {
            lastPlayheadUpdateRef.current = nowNoCached;
            setPlayheadPosition(currentPlayhead);
          }
          rafId = requestAnimationFrame(() => {
            drawFrame();
          });
          return;
        }
        const { video } = cached;
        if (currentClipId !== clip.id) {
          currentClipId = clip.id;
        }
        const latestClip = (() => {
          for (const track of timelineTracksRef.current) {
            const found = track.clips.find((c) => c.id === clip.id);
            if (found) return found;
          }
          return clip;
        })();
        const clipLocalTime = currentPlayhead - latestClip.startTime;
        const speedEngine = getSpeedEngine();
        const adjustedLocalTime = speedEngine.getSourceTimeAtPlaybackTime(
          latestClip.id,
          clipLocalTime
        );
        const sourceTime = Math.max(
          latestClip.inPoint,
          Math.min(latestClip.outPoint, latestClip.inPoint + adjustedLocalTime)
        );
        await syncVideoToClipTime(video, latestClip, currentPlayhead);
        if (!isActive || !nativePlaybackActiveRef.current) return;
        await playVideoElement(video);
        const timeUntilClipEnd = latestClip.startTime + latestClip.duration - currentPlayhead;
        if (timeUntilClipEnd <= 1) {
          const nextClip = findNextNativeClip(latestClip.id);
          if (nextClip) {
            loadVideoForClip(nextClip.clip, nextClip.mediaItem).catch(() => {
            });
          }
        }
        let transform = scaleTransformPositionForPreview(
          getAnimatedTransform(
            latestClip.transform || DEFAULT_TRANSFORM,
            latestClip.keyframes,
            clipLocalTime
          ),
          previewRes.scale
        );
        if (latestClip.emphasisAnimation && latestClip.emphasisAnimation.type !== "none") {
          const emphasisState = applyEmphasisAnimation(
            latestClip.emphasisAnimation,
            clipLocalTime
          );
          transform = {
            ...transform,
            opacity: transform.opacity * emphasisState.opacity,
            scale: {
              x: transform.scale.x * emphasisState.scale * emphasisState.scaleX,
              y: transform.scale.y * emphasisState.scale * emphasisState.scaleY
            },
            position: {
              x: transform.position.x + emphasisState.offsetX * canvas.width,
              y: transform.position.y + emphasisState.offsetY * canvas.height
            },
            rotation: transform.rotation + emphasisState.rotation
          };
        }
        fillPreviewBackground(
          ctx,
          playheadPositionRef.current,
          canvas.width,
          canvas.height
        );
        if (canvasFillModeRef.current === "blur" && video.videoWidth > 0 && video.videoHeight > 0) {
          drawBlurredBackdrop(
            ctx,
            video,
            video.videoWidth,
            video.videoHeight,
            canvas.width,
            canvas.height
          );
        }
        const sortedImageClips = [...imageClips].sort(
          (a, b) => b.trackIndex - a.trackIndex
        );
        for (const { clip: imgClip } of sortedImageClips) {
          if (currentPlayhead >= imgClip.startTime && currentPlayhead < imgClip.startTime + imgClip.duration) {
            const bitmap = imageBitmapCache.get(imgClip.id);
            if (bitmap) {
              const latestImgClip = (() => {
                for (const track of timelineTracksRef.current) {
                  const found = track.clips.find((c) => c.id === imgClip.id);
                  if (found) return found;
                }
                return imgClip;
              })();
              const imgClipLocalTime = currentPlayhead - imgClip.startTime;
              const imgTransform = scaleTransformPositionForPreview(
                getAnimatedTransform(
                  latestImgClip.transform || DEFAULT_TRANSFORM,
                  latestImgClip.keyframes,
                  imgClipLocalTime
                ),
                previewRes.scale
              );
              drawFrameWithTransform(
                ctx,
                bitmap,
                imgTransform,
                canvas.width,
                canvas.height
              );
            }
          }
        }
        const allShapeClipsData = allShapeClipsRef.current;
        const activeShapeClips = getActiveShapeClips(
          allShapeClipsData,
          currentPlayhead
        );
        const activeTextClips = getActiveTextClips(
          allTextClipsRef.current,
          currentPlayhead
        );
        const bgEngine = getBackgroundRemovalEngine();
        const hasBgRemoval = bgEngine?.isInitialized() && bgEngine.getSettings(clip.id).enabled;
        let videoFrame = video;
        if (hasBgRemoval) {
          try {
            const rawBitmap = await createImageBitmap(video);
            const processed = await applyEffectsToFrame(clip.id, rawBitmap);
            if (!isActive || !nativePlaybackActiveRef.current) {
              if (processed !== rawBitmap) {
                processed.close();
              }
              rawBitmap.close();
              return;
            }
            if (processed !== rawBitmap) {
              rawBitmap.close();
            }
            videoFrame = processed;
          } catch {
            videoFrame = video;
          }
        }
        let finalTransform = transform;
        const vidstabEng = getVidstabEngine();
        if (latestClip.stabilization?.enabled && latestClip.stabilization.analyzed && !vidstabEng.hasStabilized(latestClip.id)) {
          finalTransform = applyStabilizationTransform(
            latestClip,
            transform,
            sourceTime,
            canvas.width,
            canvas.height,
            video.videoWidth,
            video.videoHeight
          );
        }
        const nativeCssFilter = videoFrame === video ? clipCssFilterOnly(clip.id) : null;
        drawFrameWithTransform(
          ctx,
          videoFrame,
          finalTransform,
          canvas.width,
          canvas.height,
          nativeCssFilter ?? void 0
        );
        if (videoFrame !== video && videoFrame instanceof ImageBitmap) {
          videoFrame.close();
        }
        const subjectFrame = hasBehindSubjectText(activeTextClips) ? await captureSubjectFrame(ctx, canvas.width, canvas.height) : null;
        if (activeShapeClips.length > 0 || activeTextClips.length > 0 || hasActiveMotionInstances(currentPlayhead)) {
          await renderOverlayClipsInTrackOrder(
            ctx,
            timelineTracksRef.current,
            activeShapeClips,
            activeTextClips,
            currentPlayhead,
            canvas.width,
            canvas.height,
            "all",
            subjectFrame
          );
        }
        subjectFrame?.close();
        const activeSubtitles = getActiveSubtitles(
          allSubtitles,
          currentPlayhead
        );
        for (const subtitle of activeSubtitles) {
          renderSubtitleToCanvas(
            ctx,
            subtitle,
            canvas.width,
            canvas.height,
            currentPlayhead
          );
        }
        try {
          lastGoodFrameRef.current?.close();
          lastGoodFrameRef.current = await createImageBitmap(canvas);
        } catch {
        }
        rafId = requestAnimationFrame(() => {
          drawFrame();
        });
      };
      const cleanup = (preserveCaches = false) => {
        isActive = false;
        nativePlaybackActiveRef.current = false;
        if (rafId) cancelAnimationFrame(rafId);
        if (preserveCaches) {
          for (const [, entry] of videoCache) {
            entry.video.pause();
          }
        } else {
          for (const [, entry] of videoCache) {
            releaseVideoElement(entry);
          }
          videoCache.clear();
        }
        if (!preserveCaches) {
          for (const [, bitmap] of imageBitmapCache) {
            bitmap.close();
          }
          imageBitmapCache.clear();
        }
        videoElementRef.current = null;
        currentVideoMediaIdRef.current = null;
        if (preserveCaches) {
          masterClock.pause();
        } else {
          masterClock.stop();
        }
        audioGraph.stopScheduler();
      };
      if (activeStartClip) {
        const startupCacheId = getVidstabEngine().hasStabilized(
          activeStartClip.clip.id
        ) ? `stabilized:${activeStartClip.clip.id}` : activeStartClip.clip.mediaId;
        const startupVideo = videoCache.get(startupCacheId)?.video;
        if (startupVideo) {
          await syncVideoToClipTime(startupVideo, activeStartClip.clip, startPosition);
          if (!isActive || !nativePlaybackActiveRef.current) {
            cleanup(true);
            return () => {
            };
          }
          await playVideoElement(startupVideo);
        }
      }
      await masterClock.play();
      audioGraph.startScheduler(getAudioClipsForScheduler);
      rafId = requestAnimationFrame(() => {
        drawFrame();
      });
      return cleanup;
    },
    [
      actualEndTime,
      allSubtitles,
      getMediaItem,
      getAudioClipsForScheduler,
      isMuted,
      preDecodeAllAudioBuffers,
      releaseVideoElement,
      hasActiveMotionInstances,
      renderOverlayClipsInTrackOrder,
      fillPreviewBackground,
      setPlayheadPosition,
      timelineTracks
    ]
  );
  reactExports.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    if (canvas.width === 0 || canvas.height === 0) {
      canvas.width = previewRes.width;
      canvas.height = previewRes.height;
    }
    if (!isPlaying) {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
      cleanupAudioResources();
      return;
    }
    if (actualEndTime <= 0) {
      pause();
      return;
    }
    let isActive = true;
    let nativeCleanup = null;
    if (startPositionRef.current >= actualEndTime - 1e-3) {
      startPositionRef.current = 0;
      setPlayheadPosition(0);
    }
    const playbackStartPosition = startPositionRef.current;
    const findAllClipsAtTime = (time) => {
      const tracks = timelineTracksRef.current;
      const results = [];
      tracks.forEach((track, originalIndex) => {
        if ((track.type === "video" || track.type === "image") && !track.hidden) {
          for (const clip of track.clips) {
            if (time >= clip.startTime && time < clip.startTime + clip.duration) {
              results.push({ clip, track, trackIndex: originalIndex });
            }
          }
        }
      });
      return results.sort((a, b) => a.trackIndex - b.trackIndex);
    };
    const initClipResources = async (clip, trackIndex) => {
      const mediaItem = getMediaItem(clip.mediaId);
      if (!mediaItem?.blob) {
        return null;
      }
      if (mediaItem.type === "image") {
        return null;
      }
      try {
        const mediabunny = await __vitePreload(() => import('./index-e9poo4np.js'),true?[]:void 0,import.meta.url);
        const { Input, ALL_FORMATS, BlobSource, CanvasSink } = mediabunny;
        const input = new Input({
          source: new BlobSource(mediaItem.blob),
          formats: ALL_FORMATS
        });
        const videoTrack = await input.getPrimaryVideoTrack();
        if (!videoTrack) {
          input[Symbol.dispose]?.();
          return null;
        }
        const canDecode = await videoTrack.canDecode();
        if (!canDecode) {
          input[Symbol.dispose]?.();
          return null;
        }
        const sink = new CanvasSink(videoTrack, {
          poolSize: 3
        });
        return {
          input,
          sink,
          mediaId: clip.mediaId,
          clipId: clip.id,
          trackIndex
        };
      } catch (error) {
        console.error(
          `[Preview] Failed to init resources for clip ${clip.id}:`,
          error
        );
        return null;
      }
    };
    const preCacheAllImageBitmaps = async () => {
      const tracks = timelineTracksRef.current;
      const visualTracks = tracks.filter(
        (t) => (t.type === "image" || t.type === "video") && !t.hidden
      );
      for (const track of visualTracks) {
        for (const clip of track.clips) {
          if (imageBitmapCacheRef.current.has(clip.id)) continue;
          const mediaItem = getMediaItem(clip.mediaId);
          if (mediaItem?.type === "image" && mediaItem.blob) {
            try {
              const bitmap = await createImageBitmap(mediaItem.blob);
              imageBitmapCacheRef.current.set(clip.id, bitmap);
            } catch (error) {
              console.warn(
                `[Preview] Failed to pre-cache image clip ${clip.id}:`,
                error
              );
            }
          }
        }
      }
    };
    const startMultiTrackPlayback = async () => {
      const initialClips = findAllClipsAtTime(playbackStartPosition);
      const activeTextClips = getActiveTextClips(
        allTextClipsRef.current,
        playbackStartPosition
      );
      const activeShapeClips = getActiveShapeClips(
        allShapeClipsRef.current,
        playbackStartPosition
      );
      const audioTracks = timelineTracksRef.current.filter(
        (t) => t.type === "audio" && !t.hidden
      );
      const hasActiveAudioClip = audioTracks.some(
        (track) => track.clips.some(
          (clip) => playbackStartPosition >= clip.startTime && playbackStartPosition < clip.startTime + clip.duration
        )
      );
      const hasAnyVisualContent = initialClips.length > 0 || activeTextClips.length > 0 || activeShapeClips.length > 0 || hasActiveMotionInstances(playbackStartPosition);
      const hasAnyContent = hasAnyVisualContent || hasActiveAudioClip;
      if (!hasAnyContent && actualEndTime <= 0) {
        pause();
        return;
      }
      preCacheAllImageBitmaps().catch((error) => {
        console.warn("[Preview] Image warmup failed:", error);
      });
      for (const { clip, trackIndex } of initialClips) {
        if (!playbackResourcesRef.current.has(clip.id)) {
          const resources = await initClipResources(clip, trackIndex);
          if (resources) {
            playbackResourcesRef.current.set(clip.id, resources);
          }
        }
      }
      const hasTextOrShapeContent = activeTextClips.length > 0 || activeShapeClips.length > 0 || hasActiveMotionInstances(playbackStartPosition);
      if (playbackResourcesRef.current.size === 0 && !hasTextOrShapeContent && !hasActiveAudioClip && actualEndTime <= 0) {
        pause();
        return;
      }
      preDecodeAllAudioBuffers().catch((error) => {
        console.warn("[Preview] Audio warmup failed:", error);
      });
      if (!audioGraphRef.current) {
        audioGraphRef.current = getRealtimeAudioGraph();
      }
      const audioGraph = audioGraphRef.current;
      audioGraph.setPreviewMuted(isMuted);
      const tracksWithAudio = timelineTracksRef.current.filter(
        (t) => (t.type === "audio" || t.type === "video") && !t.hidden
      );
      for (const track of tracksWithAudio) {
        audioGraph.createTrack({
          trackId: track.id,
          volume: 1,
          pan: 0,
          muted: track.muted || false,
          solo: track.solo || false,
          effects: []
        });
      }
      await audioGraph.resume();
      const mainCtx = canvas.getContext("2d");
      if (!mainCtx) {
        console.error("[Preview] Failed to get 2D context");
        pause();
        return;
      }
      if (!offscreenCanvasRef.current || offscreenCanvasRef.current.width !== canvas.width || offscreenCanvasRef.current.height !== canvas.height) {
        offscreenCanvasRef.current = new OffscreenCanvas(
          canvas.width,
          canvas.height
        );
        offscreenCtxRef.current = offscreenCanvasRef.current.getContext(
          "2d"
        );
      }
      const ctx = offscreenCtxRef.current;
      if (!ctx) {
        console.error("[Preview] Failed to get offscreen 2D context");
        pause();
        return;
      }
      const masterClock = getMasterClock();
      masterClock.setDuration(actualEndTime);
      masterClock.seek(playbackStartPosition);
      audioGraph.seekTo(playbackStartPosition);
      await masterClock.play();
      audioGraph.startScheduler(getAudioClipsForScheduler);
      const frameDuration = 1e3 / 30;
      let lastFrameTimestamp = performance.now();
      let frameCount = 0;
      let isProcessingFrame = false;
      const processMultiTrackFrame = async () => {
        if (!isActive) {
          cleanupPlaybackResources();
          masterClock.pause();
          return;
        }
        if (isProcessingFrame) {
          return;
        }
        isProcessingFrame = true;
        const currentPlayhead = masterClock.currentTime;
        try {
          if (currentPlayhead >= actualEndTime) {
            isProcessingFrame = false;
            cleanupPlaybackResources();
            cleanupAudioResources();
            masterClock.stop();
            setPlayheadPosition(0);
            startPositionRef.current = 0;
            pause();
            return;
          }
          if (!masterClock.isPlaying) {
            isProcessingFrame = false;
            cleanupPlaybackResources();
            cleanupAudioResources();
            if (!isScrubbingRef.current) {
              pause();
            }
            return;
          }
          const nowPlayhead = performance.now();
          if (nowPlayhead - lastPlayheadUpdateRef.current >= PLAYHEAD_UPDATE_THROTTLE_MS) {
            lastPlayheadUpdateRef.current = nowPlayhead;
            setPlayheadPosition(currentPlayhead);
          }
          const activeClips = findAllClipsAtTime(currentPlayhead);
          const currentTextClips = getActiveTextClips(
            allTextClipsRef.current,
            currentPlayhead
          );
          const currentShapeClips = getActiveShapeClips(
            allShapeClipsRef.current,
            currentPlayhead
          );
          const audioTracksForFrame = timelineTracksRef.current.filter(
            (t) => t.type === "audio" && !t.hidden
          );
          const hasCurrentAudioClip = audioTracksForFrame.some(
            (track) => track.clips.some(
              (clip) => currentPlayhead >= clip.startTime && currentPlayhead < clip.startTime + clip.duration
            )
          );
          const hasVisualContent = activeClips.length > 0 || currentTextClips.length > 0 || currentShapeClips.length > 0 || hasActiveMotionInstances(currentPlayhead);
          const hasAnyContentAtPlayhead = hasVisualContent || hasCurrentAudioClip;
          if (!hasAnyContentAtPlayhead) {
            const nextClipTime = findNextClipStartTime(currentPlayhead);
            const nextTextTime = findNextTextClipStartTime(currentPlayhead);
            const nextShapeTime = findNextShapeClipStartTime(currentPlayhead);
            const nextMotionTime = findNextMotionInstanceStartTime(currentPlayhead);
            const nextAudioTime = findNextAudioClipStartTime(currentPlayhead);
            const nextTimes = [
              nextClipTime,
              nextTextTime,
              nextShapeTime,
              nextMotionTime,
              nextAudioTime
            ].filter((t) => t !== null && t < actualEndTime);
            const nextTime = nextTimes.length > 0 ? Math.min(...nextTimes) : null;
            if (nextTime !== null) {
              masterClock.seek(nextTime);
              audioGraph.seekTo(nextTime);
              isProcessingFrame = false;
              animationRef.current = requestAnimationFrame(
                processMultiTrackFrame
              );
              return;
            } else {
              isProcessingFrame = false;
              cleanupPlaybackResources();
              cleanupAudioResources();
              if (!isScrubbingRef.current) {
                masterClock.stop();
                setPlayheadPosition(0);
                startPositionRef.current = 0;
                pause();
              }
              return;
            }
          }
          const hasActiveCompound = activeClips.some(
            ({ clip }) => typeof clip.metadata?.compoundClipId === "string"
          );
          if (hasActiveCompound) {
            await renderFrameDirectlyRef.current(currentPlayhead);
            frameCount++;
            masterClock.reportVideoTime(currentPlayhead);
            const now2 = performance.now();
            const elapsed2 = now2 - lastFrameTimestamp;
            const delay2 = Math.max(0, frameDuration / rateRef.current - elapsed2);
            lastFrameTimestamp = now2;
            isProcessingFrame = false;
            if (isActive) {
              if (delay2 > 0) {
                setTimeout(() => {
                  if (isActive) animationRef.current = requestAnimationFrame(processMultiTrackFrame);
                }, delay2);
              } else {
                animationRef.current = requestAnimationFrame(processMultiTrackFrame);
              }
            }
            return;
          }
          for (const { clip, trackIndex } of activeClips) {
            if (!playbackResourcesRef.current.has(clip.id)) {
              const resources = await initClipResources(clip, trackIndex);
              if (resources) {
                playbackResourcesRef.current.set(clip.id, resources);
              }
            }
          }
          const transitionInfoMulti = getTransitionAtTime(
            currentPlayhead,
            timelineTracksRef.current
          );
          const activeShapeClips2 = getActiveShapeClips(
            allShapeClipsRef.current,
            currentPlayhead
          );
          const activeTextClips2 = getActiveTextClips(
            allTextClipsRef.current,
            currentPlayhead
          );
          if (transitionInfoMulti) {
            const tracks = timelineTracksRef.current;
            const findClipById = (id) => {
              for (let idx = 0; idx < tracks.length; idx++) {
                const found = tracks[idx].clips.find((c) => c.id === id);
                if (found) return { clip: found, trackIndex: idx };
              }
              return null;
            };
            const aLookup = findClipById(transitionInfoMulti.clipA.id);
            const bLookup = transitionInfoMulti.clipB ? findClipById(transitionInfoMulti.clipB.id) : null;
            if (aLookup && (!transitionInfoMulti.clipB || bLookup)) {
              const lookups = bLookup ? [aLookup, bLookup] : [aLookup];
              for (const lookup of lookups) {
                if (!playbackResourcesRef.current.has(lookup.clip.id)) {
                  const resources = await initClipResources(
                    lookup.clip,
                    lookup.trackIndex
                  );
                  if (resources) {
                    playbackResourcesRef.current.set(
                      lookup.clip.id,
                      resources
                    );
                  }
                }
              }
              const decodeClipFrameForTransition = async (clip) => {
                const resources = playbackResourcesRef.current.get(clip.id);
                if (!resources) return null;
                const speedEngine = getSpeedEngine();
                const localTime = currentPlayhead - clip.startTime;
                const adjustedLocalTime = speedEngine.getSourceTimeAtPlaybackTime(clip.id, localTime);
                const sourceTime = Math.max(
                  clip.inPoint,
                  Math.min(
                    clip.outPoint,
                    (clip.inPoint || 0) + adjustedLocalTime
                  )
                );
                try {
                  const result = await resources.sink.getCanvas(sourceTime);
                  if (!result?.canvas) return null;
                  return result.canvas;
                } catch (error) {
                  console.warn(
                    `[Preview] Transition decode failed for clip ${clip.id}:`,
                    error
                  );
                  return null;
                }
              };
              const [clipAFrame, clipBFrame] = await Promise.all([
                decodeClipFrameForTransition(aLookup.clip),
                bLookup ? decodeClipFrameForTransition(bLookup.clip) : Promise.resolve(null)
              ]);
              const blank = transitionInfoMulti.clipB ? null : createTransparentCanvasSource(canvas.width, canvas.height);
              const outgoing = transitionInfoMulti.clipB || transitionInfoMulti.edge !== "in" ? clipAFrame : blank;
              const incoming = transitionInfoMulti.clipB ? clipBFrame : transitionInfoMulti.edge === "in" ? clipAFrame : blank;
              if (outgoing && incoming) {
                try {
                  const blended = await renderTransitionCanvas(
                    transitionInfoMulti,
                    outgoing,
                    incoming
                  );
                  fillPreviewBackground(
                    ctx,
                    playheadPositionRef.current,
                    canvas.width,
                    canvas.height
                  );
                  ctx.drawImage(blended, 0, 0, canvas.width, canvas.height);
                  const transitionSubjectFrame = hasBehindSubjectText(
                    activeTextClips2
                  ) ? await captureSubjectFrame(
                    ctx,
                    canvas.width,
                    canvas.height
                  ) : null;
                  try {
                    for (const shapeClip of activeShapeClips2) {
                      await renderShapeClipWithEffects(
                        ctx,
                        shapeClip,
                        canvas.width,
                        canvas.height,
                        currentPlayhead
                      );
                    }
                    for (const textClip of activeTextClips2) {
                      await renderTextClipWithSubjectMask(
                        ctx,
                        textClip,
                        canvas.width,
                        canvas.height,
                        currentPlayhead,
                        transitionSubjectFrame,
                        true,
                        getBehindSubjectStreamId(
                          timelineTracksRef.current,
                          currentPlayhead
                        )
                      );
                    }
                  } finally {
                    transitionSubjectFrame?.close();
                  }
                  const activeSubtitlesTr = getActiveSubtitles(
                    allSubtitlesRef.current,
                    currentPlayhead
                  );
                  for (const subtitle of activeSubtitlesTr) {
                    renderSubtitleToCanvas(
                      ctx,
                      subtitle,
                      canvas.width,
                      canvas.height,
                      currentPlayhead
                    );
                  }
                  mainCtx.drawImage(offscreenCanvasRef.current, 0, 0);
                  frameCount++;
                  masterClock.reportVideoTime(currentPlayhead);
                  const nowTr = performance.now();
                  if (nowTr - lastPlayheadUpdateRef.current >= PLAYHEAD_UPDATE_THROTTLE_MS) {
                    lastPlayheadUpdateRef.current = nowTr;
                    setPlayheadPosition(currentPlayhead);
                  }
                  const elapsedTr = nowTr - lastFrameTimestamp;
                  const targetTimeTr = frameDuration / rateRef.current;
                  const delayTr = Math.max(0, targetTimeTr - elapsedTr);
                  lastFrameTimestamp = nowTr;
                  isProcessingFrame = false;
                  if (isActive) {
                    if (delayTr > 0) {
                      setTimeout(() => {
                        if (isActive) {
                          animationRef.current = requestAnimationFrame(
                            processMultiTrackFrame
                          );
                        }
                      }, delayTr);
                    } else {
                      animationRef.current = requestAnimationFrame(
                        processMultiTrackFrame
                      );
                    }
                  }
                  return;
                } catch (error) {
                  console.warn(
                    "[Preview] Transition render failed, falling back to normal compositing:",
                    error
                  );
                }
              }
            }
          }
          const activeClipIds = new Set(activeClips.map((c) => c.clip.id));
          for (const [clipId, resources] of playbackResourcesRef.current) {
            if (!activeClipIds.has(clipId)) {
              resources.input[Symbol.dispose]?.();
              playbackResourcesRef.current.delete(clipId);
            }
          }
          const sortedClips = [...activeClips].sort(
            (a, b) => b.trackIndex - a.trackIndex
          );
          const activeTextNeedsSubject = hasBehindSubjectText(activeTextClips2);
          const useGPUFrames = rendererRef.current?.type === "webgpu" && !activeTextNeedsSubject;
          const imageClipFrames = [];
          const videoClipPromises = [];
          for (const { clip, track } of sortedClips) {
            if (!isActive) continue;
            const clipLocalTime = currentPlayhead - clip.startTime;
            let transform = scaleTransformPositionForPreview(
              getAnimatedTransform(
                clip.transform || DEFAULT_TRANSFORM,
                clip.keyframes,
                clipLocalTime
              ),
              previewRes.scale
            );
            if (clip.emphasisAnimation && clip.emphasisAnimation.type !== "none") {
              const emphasisState = applyEmphasisAnimation(
                clip.emphasisAnimation,
                clipLocalTime
              );
              transform = {
                ...transform,
                opacity: transform.opacity * emphasisState.opacity,
                scale: {
                  x: transform.scale.x * emphasisState.scale * emphasisState.scaleX,
                  y: transform.scale.y * emphasisState.scale * emphasisState.scaleY
                },
                position: {
                  x: transform.position.x + emphasisState.offsetX * canvas.width,
                  y: transform.position.y + emphasisState.offsetY * canvas.height
                },
                rotation: transform.rotation + emphasisState.rotation
              };
            }
            const clipMedia = getMediaItem(clip.mediaId);
            if (track.type === "image" || clipMedia?.type === "image") {
              let cachedBitmap = imageBitmapCacheRef.current.get(clip.id);
              if (!cachedBitmap && clipMedia?.type === "image" && clipMedia.blob instanceof Blob && !failedImageDecodesRef.current.has(clip.id)) {
                try {
                  cachedBitmap = await createImageBitmap(clipMedia.blob);
                  imageBitmapCacheRef.current.set(clip.id, cachedBitmap);
                } catch (error) {
                  failedImageDecodesRef.current.add(clip.id);
                  console.warn(
                    `[Preview] On-demand image decode failed for clip ${clip.id}:`,
                    error
                  );
                }
              }
              if (cachedBitmap) {
                imageClipFrames.push({ clip, transform, frame: cachedBitmap });
              }
              continue;
            }
            videoClipPromises.push(
              (async () => {
                const resources = playbackResourcesRef.current.get(clip.id);
                if (!resources) return null;
                const speedEngine = getSpeedEngine();
                const adjustedLocalTime = speedEngine.getSourceTimeAtPlaybackTime(
                  clip.id,
                  clipLocalTime
                );
                const sourceTime = Math.max(
                  clip.inPoint,
                  Math.min(clip.outPoint, (clip.inPoint || 0) + adjustedLocalTime)
                );
                try {
                  const frameResult = await resources.sink.getCanvas(sourceTime);
                  if (!isActive) return null;
                  if (frameResult?.canvas) {
                    const preparedFrame = await preparePreviewFrame(
                      clip.id,
                      frameResult.canvas,
                      useGPUFrames
                    );
                    const stabilizedTransform = applyStabilizationTransform(
                      clip,
                      transform,
                      sourceTime,
                      canvas.width,
                      canvas.height,
                      preparedFrame.frame.width,
                      preparedFrame.frame.height
                    );
                    return {
                      clip,
                      transform: stabilizedTransform,
                      frame: preparedFrame.frame,
                      cleanup: preparedFrame.cleanup
                    };
                  }
                } catch (error) {
                  const errorMessage = error instanceof Error ? error.message : String(error);
                  if (errorMessage.includes("disposed") || !isActive) {
                    return null;
                  }
                  console.warn(
                    `[Preview] Failed to get frame for clip ${clip.id}:`,
                    error
                  );
                }
                return null;
              })()
            );
          }
          const videoFrameResults = await Promise.all(videoClipPromises);
          const validVideoFrames = videoFrameResults.filter(
            (f) => f !== null
          );
          const validFrames = [...imageClipFrames, ...validVideoFrames];
          if (validFrames.length > 0 || currentTextClips.length > 0 || currentShapeClips.length > 0 || hasActiveMotionInstances(currentPlayhead)) {
            fillPreviewBackground(
              ctx,
              playheadPositionRef.current,
              canvas.width,
              canvas.height
            );
            const tracks = timelineTracksRef.current;
            const clipToTrackIndex = /* @__PURE__ */ new Map();
            tracks.forEach((track, idx) => {
              if ((track.type === "video" || track.type === "image") && !track.hidden) {
                for (const clip of track.clips) {
                  clipToTrackIndex.set(clip.id, idx);
                }
              }
            });
            const allRenderableTracks = tracks.map((track, idx) => ({ track, originalIndex: idx })).filter(
              ({ track }) => (track.type === "video" || track.type === "image" || track.type === "text" || track.type === "graphics") && !track.hidden
            ).sort((a, b) => b.originalIndex - a.originalIndex);
            if (canvasFillModeRef.current === "blur") {
              for (const { track, originalIndex } of allRenderableTracks) {
                if (track.type !== "video") continue;
                const baseFrame = validFrames.find(
                  (f) => clipToTrackIndex.get(f.clip.id) === originalIndex
                );
                if (baseFrame && baseFrame.frame.width > 0 && baseFrame.frame.height > 0) {
                  drawBlurredBackdrop(
                    ctx,
                    baseFrame.frame,
                    baseFrame.frame.width,
                    baseFrame.frame.height,
                    canvas.width,
                    canvas.height
                  );
                  break;
                }
              }
            }
            const useGPU = rendererRef.current && rendererRef.current.type === "webgpu" && !activeTextNeedsSubject && !validFrames.some(({ clip }) => clipMasksById.has(clip.id));
            if (useGPU) {
              const gpuLayers = [];
              const tempBitmaps = [];
              for (const { track, originalIndex } of allRenderableTracks) {
                if (track.type === "video") {
                  const trackFrames = validFrames.filter(
                    (f) => clipToTrackIndex.get(f.clip.id) === originalIndex
                  );
                  for (const { transform, frame } of trackFrames) {
                    if (frame instanceof ImageBitmap) {
                      gpuLayers.push({
                        bitmap: frame,
                        transform
                      });
                    }
                  }
                } else if (track.type === "image") {
                  const trackFrames = validFrames.filter(
                    (f) => clipToTrackIndex.get(f.clip.id) === originalIndex
                  );
                  for (const { transform, frame } of trackFrames) {
                    drawFrameWithTransform(
                      ctx,
                      frame,
                      transform,
                      canvas.width,
                      canvas.height
                    );
                  }
                } else if (track.type === "graphics") {
                  const trackShapeClips = activeShapeClips2.filter(
                    (sc) => sc.trackId === track.id
                  );
                  for (const shapeClip of trackShapeClips) {
                    await renderShapeClipWithEffects(
                      ctx,
                      shapeClip,
                      canvas.width,
                      canvas.height,
                      currentPlayhead
                    );
                  }
                  await renderMotionInstancesForTrack(
                    ctx,
                    track,
                    currentPlayhead,
                    canvas.width,
                    canvas.height
                  );
                } else if (track.type === "text") {
                  const trackTextClips = activeTextClips2.filter(
                    (tc) => tc.trackId === track.id
                  );
                  for (const textClip of trackTextClips) {
                    const offscreen = new OffscreenCanvas(
                      canvas.width,
                      canvas.height
                    );
                    const offCtx = offscreen.getContext("2d");
                    if (offCtx) {
                      renderTextClipToCanvas(
                        offCtx,
                        textClip,
                        canvas.width,
                        canvas.height,
                        currentPlayhead
                      );
                      const prepared = await preparePreviewFrame(
                        textClip.id,
                        offscreen,
                        true,
                        true
                      );
                      const bitmap = await createImageBitmap(prepared.frame);
                      prepared.cleanup();
                      tempBitmaps.push(bitmap);
                      gpuLayers.push({
                        bitmap,
                        transform: {
                          ...DEFAULT_TRANSFORM,
                          opacity: 1,
                          scale: { x: 1, y: 1 },
                          position: { x: 0, y: 0 },
                          anchor: { x: 0, y: 0 }
                        }
                      });
                    }
                  }
                }
              }
              if (gpuLayers.length > 0) {
                const gpuResult = await renderAllLayersWithGPU(
                  rendererRef.current,
                  gpuLayers,
                  canvas.width,
                  canvas.height
                );
                if (gpuResult) {
                  ctx.drawImage(gpuResult, 0, 0, canvas.width, canvas.height);
                  gpuResult.close();
                } else {
                  for (const layer of gpuLayers) {
                    drawFrameWithTransform(
                      ctx,
                      layer.bitmap,
                      layer.transform,
                      canvas.width,
                      canvas.height
                    );
                  }
                }
              }
              for (const bitmap of tempBitmaps) {
                bitmap.close();
              }
            } else {
              let subjectFrame = null;
              for (const { track, originalIndex } of allRenderableTracks) {
                if (track.type === "video" || track.type === "image") {
                  const trackFrames = validFrames.filter(
                    (f) => clipToTrackIndex.get(f.clip.id) === originalIndex
                  );
                  for (const { clip, transform, frame } of trackFrames) {
                    await drawClipFrame(
                      ctx,
                      clip.id,
                      frame,
                      transform,
                      canvas.width,
                      canvas.height,
                      currentPlayhead
                    );
                    if (activeTextNeedsSubject) {
                      subjectFrame?.close();
                      subjectFrame = await captureSubjectFrame(
                        ctx,
                        canvas.width,
                        canvas.height
                      );
                    }
                  }
                } else if (track.type === "graphics") {
                  const trackShapeClips = activeShapeClips2.filter(
                    (sc) => sc.trackId === track.id
                  );
                  for (const shapeClip of trackShapeClips) {
                    await renderShapeClipWithEffects(
                      ctx,
                      shapeClip,
                      canvas.width,
                      canvas.height,
                      currentPlayhead
                    );
                  }
                  await renderMotionInstancesForTrack(
                    ctx,
                    track,
                    currentPlayhead,
                    canvas.width,
                    canvas.height
                  );
                } else if (track.type === "text") {
                  const trackTextClips = activeTextClips2.filter(
                    (tc) => tc.trackId === track.id
                  );
                  for (const textClip of trackTextClips) {
                    await renderTextClipWithSubjectMask(
                      ctx,
                      textClip,
                      canvas.width,
                      canvas.height,
                      currentPlayhead,
                      subjectFrame,
                      true,
                      getBehindSubjectStreamId(
                        timelineTracksRef.current,
                        currentPlayhead
                      )
                    );
                  }
                }
              }
              subjectFrame?.close();
            }
            for (const frame of validVideoFrames) {
              frame.cleanup();
            }
            const activeSubtitles = getActiveSubtitles(
              allSubtitlesRef.current,
              currentPlayhead
            );
            for (const subtitle of activeSubtitles) {
              renderSubtitleToCanvas(
                ctx,
                subtitle,
                canvas.width,
                canvas.height,
                currentPlayhead
              );
            }
            mainCtx.drawImage(offscreenCanvasRef.current, 0, 0);
            try {
              lastGoodFrameRef.current?.close();
              lastGoodFrameRef.current = await createImageBitmap(offscreenCanvasRef.current);
            } catch {
            }
          } else if (lastGoodFrameRef.current) {
            ctx.drawImage(
              lastGoodFrameRef.current,
              0,
              0,
              canvas.width,
              canvas.height
            );
            const activeSubtitles = getActiveSubtitles(
              allSubtitlesRef.current,
              currentPlayhead
            );
            for (const subtitle of activeSubtitles) {
              renderSubtitleToCanvas(
                ctx,
                subtitle,
                canvas.width,
                canvas.height,
                currentPlayhead
              );
            }
            mainCtx.drawImage(offscreenCanvasRef.current, 0, 0);
          }
          frameCount++;
          masterClock.reportVideoTime(currentPlayhead);
          const now = performance.now();
          const elapsed = now - lastFrameTimestamp;
          const targetTime = frameDuration / rateRef.current;
          const delay = Math.max(0, targetTime - elapsed);
          lastFrameTimestamp = now;
          isProcessingFrame = false;
          if (isActive) {
            if (delay > 0) {
              setTimeout(() => {
                if (isActive) {
                  animationRef.current = requestAnimationFrame(
                    processMultiTrackFrame
                  );
                }
              }, delay);
            } else {
              animationRef.current = requestAnimationFrame(
                processMultiTrackFrame
              );
            }
          }
        } catch (error) {
          isProcessingFrame = false;
          console.error("[Preview] Multi-track frame error:", error);
          cleanupPlaybackResources();
          pause();
        }
      };
      animationRef.current = requestAnimationFrame(processMultiTrackFrame);
    };
    const findNextClipStartTime = (afterTime) => {
      const tracks = timelineTracksRef.current;
      const videoTracks = tracks.filter(
        (t) => (t.type === "video" || t.type === "image") && !t.hidden
      );
      let nextStart = null;
      for (const track of videoTracks) {
        for (const clip of track.clips) {
          if (clip.startTime > afterTime) {
            if (nextStart === null || clip.startTime < nextStart) {
              nextStart = clip.startTime;
            }
          }
        }
      }
      return nextStart;
    };
    const findNextTextClipStartTime = (afterTime) => {
      const textClips = allTextClipsRef.current;
      let nextStart = null;
      for (const clip of textClips) {
        if (clip.startTime > afterTime) {
          if (nextStart === null || clip.startTime < nextStart) {
            nextStart = clip.startTime;
          }
        }
      }
      return nextStart;
    };
    const findNextShapeClipStartTime = (afterTime) => {
      const shapeClips = allShapeClipsRef.current;
      let nextStart = null;
      for (const clip of shapeClips) {
        if (clip.startTime > afterTime) {
          if (nextStart === null || clip.startTime < nextStart) {
            nextStart = clip.startTime;
          }
        }
      }
      return nextStart;
    };
    const findNextMotionInstanceStartTime = (afterTime) => {
      let nextStart = null;
      for (const instance of project.motionInstances ?? []) {
        if (instance.startTime > afterTime) {
          if (nextStart === null || instance.startTime < nextStart) {
            nextStart = instance.startTime;
          }
        }
      }
      return nextStart;
    };
    const findNextAudioClipStartTime = (afterTime) => {
      const tracks = timelineTracksRef.current;
      const audioTracks = tracks.filter((t) => t.type === "audio" && !t.hidden);
      let nextStart = null;
      for (const track of audioTracks) {
        for (const clip of track.clips) {
          if (clip.startTime > afterTime) {
            if (nextStart === null || clip.startTime < nextStart) {
              nextStart = clip.startTime;
            }
          }
        }
      }
      return nextStart;
    };
    const startPlayback = async () => {
      const nativeCheck = canUseNativeVideoPlayback(playbackStartPosition);
      if (nativeCheck.canUse && nativeCheck.clips.length > 0) {
        try {
          nativeCleanup = await startNativeVideoPlayback(
            nativeCheck.clips,
            nativeCheck.imageClips || [],
            playbackStartPosition,
            () => pause()
          );
          return nativeCleanup;
        } catch (error) {
          console.warn(
            "[Preview] Native video playback failed, falling back to MediaBunny:",
            error
          );
        }
      }
      await startMultiTrackPlayback();
    };
    startPlayback().catch((error) => {
      console.error("[Preview] startPlayback error:", error);
    });
    return () => {
      isActive = false;
      nativePlaybackActiveRef.current = false;
      const masterClock = getMasterClock();
      if (masterClock.isPlaying || masterClock.isPaused) {
        startPositionRef.current = masterClock.currentTime;
      }
      if (nativeCleanup) {
        const pausedForResume = useTimelineStore.getState().playbackState === "paused";
        nativeCleanup(pausedForResume);
        nativeCleanup = null;
      }
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
      if (videoElementRef.current) {
        videoElementRef.current.pause();
        videoElementRef.current.removeAttribute("src");
        videoElementRef.current.load();
        videoElementRef.current = null;
      }
      if (videoUrlRef.current) {
        URL.revokeObjectURL(videoUrlRef.current);
        videoUrlRef.current = null;
      }
      masterClock.pause();
      cleanupAudioResources();
    };
  }, [
    isPlaying,
    canUseNativeVideoPlayback,
    startNativeVideoPlayback,
    actualEndTime,
    setPlayheadPosition,
    pause,
    getMediaItem,
    cleanupPlaybackResources,
    cleanupAudioResources,
    setupAudioFromAudioTrack,
    preDecodeAllAudioBuffers,
    getAudioClipsForScheduler,
    isMuted,
    previewRes.width,
    previewRes.height,
    previewRes.scale,
    hasActiveMotionInstances,
    renderMotionInstancesForTrack,
    project.motionInstances,
    clipMasksById,
    drawClipFrame,
    fillPreviewBackground
  ]);
  const lastModifiedAtRef = reactExports.useRef(project.modifiedAt);
  const lastPlayheadForRenderRef = reactExports.useRef(playheadPosition);
  const modifiedRenderTimerRef = reactExports.useRef(null);
  const renderInFlightRef = reactExports.useRef(false);
  const pendingRenderTimeRef = reactExports.useRef(null);
  reactExports.useEffect(() => {
    if (isPlaying) return;
    if (isInteractingRef.current) {
      lastModifiedAtRef.current = project.modifiedAt;
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const playheadChanged = playheadPosition !== lastPlayheadForRenderRef.current;
    const modifiedChanged = project.modifiedAt !== lastModifiedAtRef.current;
    lastModifiedAtRef.current = project.modifiedAt;
    lastPlayheadForRenderRef.current = playheadPosition;
    const previousRenderTime = lastPreviewRenderTimeRef.current;
    const isLargeJump = Math.abs(playheadPosition - previousRenderTime) > 1 || playheadPosition < previousRenderTime - 0.25;
    if (isLargeJump) {
      releaseScrubVideoElements();
    }
    lastPreviewRenderTimeRef.current = playheadPosition;
    const doRender = async (time) => {
      if (renderInFlightRef.current) {
        pendingRenderTimeRef.current = time;
        return;
      }
      renderInFlightRef.current = true;
      try {
        const rendered = await renderFrameDirectly(time);
        if (!rendered) {
          await renderFallbackFrame(time);
        }
      } finally {
        renderInFlightRef.current = false;
        const next = pendingRenderTimeRef.current;
        if (next !== null && next !== time) {
          pendingRenderTimeRef.current = null;
          doRender(next);
        } else {
          pendingRenderTimeRef.current = null;
        }
      }
    };
    if (playheadChanged) {
      doRender(playheadPosition);
    } else if (modifiedChanged) {
      if (modifiedRenderTimerRef.current) {
        clearTimeout(modifiedRenderTimerRef.current);
      }
      modifiedRenderTimerRef.current = setTimeout(() => {
        modifiedRenderTimerRef.current = null;
        doRender(playheadPosition);
      }, 150);
    }
    return () => {
      if (modifiedRenderTimerRef.current) {
        clearTimeout(modifiedRenderTimerRef.current);
        modifiedRenderTimerRef.current = null;
      }
    };
  }, [
    playheadPosition,
    isPlaying,
    isScrubbing,
    renderFrameDirectly,
    renderFallbackFrame,
    releaseScrubVideoElements,
    project.modifiedAt,
    isDark
  ]);
  const [previewInvalidateCounter, setPreviewInvalidateCounter] = reactExports.useState(0);
  reactExports.useEffect(() => {
    const handler = () => {
      processedAudioBufferCacheRef.current.clear();
      if (audioGraphRef.current) {
        audioGraphRef.current.seekTo(getMasterClock().currentTime);
      }
      setPreviewInvalidateCounter((c) => c + 1);
    };
    window.addEventListener("seenly-editor:preview-invalidate", handler);
    return () => window.removeEventListener("seenly-editor:preview-invalidate", handler);
  }, []);
  reactExports.useEffect(() => {
    if (isPlaying || previewInvalidateCounter === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderFrameDirectly(playheadPosition);
  }, [previewInvalidateCounter, isPlaying, renderFrameDirectly, playheadPosition]);
  const selectedClipId = reactExports.useMemo(() => {
    const clipSelection = selectedItems.find((item) => item.type === "clip");
    return clipSelection?.id || null;
  }, [selectedItems]);
  const selectedClip = reactExports.useMemo(() => {
    if (!selectedClipId) return null;
    for (const track of timelineTracks) {
      const clip = track.clips.find((c) => c.id === selectedClipId);
      if (clip) return clip;
    }
    return null;
  }, [selectedClipId, timelineTracks]);
  const clipAtPlayhead = reactExports.useMemo(() => {
    const videoTracks = timelineTracks.filter(
      (t) => (t.type === "video" || t.type === "image") && !t.hidden
    );
    for (const track of videoTracks) {
      for (const clip of track.clips) {
        const clipStart = clip.startTime;
        const clipEnd = clip.startTime + clip.duration;
        if (playheadPosition >= clipStart && playheadPosition < clipEnd) {
          return clip;
        }
      }
    }
    return null;
  }, [timelineTracks, playheadPosition]);
  const selectedTextClipId = reactExports.useMemo(() => {
    const textClipSelection = selectedItems.find(
      (item) => item.type === "text-clip"
    );
    return textClipSelection?.id || null;
  }, [selectedItems]);
  const selectedTextClip = reactExports.useMemo(() => {
    if (!selectedTextClipId) return null;
    return allTextClips.find((clip) => clip.id === selectedTextClipId) || null;
  }, [selectedTextClipId, allTextClips]);
  const activeTextClip = selectedTextClip;
  const clipBounds = reactExports.useMemo(() => {
    const clip = selectedClip || clipAtPlayhead;
    if (!clip || !canvasRef.current || !overlayRef.current) return null;
    const canvas = canvasRef.current;
    const overlay = overlayRef.current;
    const overlayRect = overlay.getBoundingClientRect();
    const canvasRect = canvas.getBoundingClientRect();
    const clipTransform = clip.transform || {
      position: { x: 0, y: 0 },
      scale: { x: 1, y: 1 },
      rotation: 0,
      opacity: 1,
      anchor: { x: 0.5, y: 0.5 }
    };
    const transform = liveTransform ? {
      ...clipTransform,
      position: liveTransform.position,
      scale: liveTransform.scale
    } : clipTransform;
    const canvasWidth = settings.width;
    const canvasHeight = settings.height;
    const canvasAspect = canvasWidth / canvasHeight;
    const elementAspect = canvasRect.width / canvasRect.height;
    let actualWidth;
    let actualHeight;
    let letterboxOffsetX = 0;
    let letterboxOffsetY = 0;
    if (elementAspect > canvasAspect) {
      actualHeight = canvasRect.height;
      actualWidth = actualHeight * canvasAspect;
      letterboxOffsetX = (canvasRect.width - actualWidth) / 2;
    } else {
      actualWidth = canvasRect.width;
      actualHeight = actualWidth / canvasAspect;
      letterboxOffsetY = (canvasRect.height - actualHeight) / 2;
    }
    const displayScale = actualWidth / canvasWidth;
    const fitMode = !clipTransform.fitMode || clipTransform.fitMode === "none" ? "contain" : clipTransform.fitMode;
    const mediaItem = getMediaItem(clip.mediaId);
    const mediaWidth = mediaItem?.metadata?.width ?? canvasWidth;
    const mediaHeight = mediaItem?.metadata?.height ?? canvasHeight;
    let baseWidth;
    let baseHeight;
    if (fitMode === "stretch") {
      baseWidth = canvasWidth;
      baseHeight = canvasHeight;
    } else if (fitMode === "cover") {
      const mediaAspect = mediaWidth / mediaHeight;
      if (mediaAspect > canvasAspect) {
        baseHeight = canvasHeight;
        baseWidth = canvasHeight * mediaAspect;
      } else {
        baseWidth = canvasWidth;
        baseHeight = canvasWidth / mediaAspect;
      }
    } else {
      const mediaAspect = mediaWidth / mediaHeight;
      if (mediaAspect > canvasAspect) {
        baseWidth = canvasWidth;
        baseHeight = canvasWidth / mediaAspect;
      } else {
        baseHeight = canvasHeight;
        baseWidth = canvasHeight * mediaAspect;
      }
    }
    const clipWidth = baseWidth * transform.scale.x * displayScale;
    const clipHeight = baseHeight * transform.scale.y * displayScale;
    const offsetX = transform.position.x * displayScale;
    const offsetY = transform.position.y * displayScale;
    const canvasOffsetX = canvasRect.left - overlayRect.left + letterboxOffsetX;
    const canvasOffsetY = canvasRect.top - overlayRect.top + letterboxOffsetY;
    const centerX = canvasOffsetX + actualWidth / 2 + offsetX;
    const centerY = canvasOffsetY + actualHeight / 2 + offsetY;
    return {
      x: centerX - clipWidth / 2,
      y: centerY - clipHeight / 2,
      width: clipWidth,
      height: clipHeight,
      centerX,
      centerY,
      displayScale
    };
  }, [
    selectedClip,
    clipAtPlayhead,
    settings.width,
    settings.height,
    canvasSize,
    liveTransform,
    getMediaItem
  ]);
  const textClipBounds = reactExports.useMemo(() => {
    if (!selectedTextClip || !canvasRef.current || !overlayRef.current)
      return null;
    const canvas = canvasRef.current;
    const overlay = overlayRef.current;
    const overlayRect = overlay.getBoundingClientRect();
    const canvasRect = canvas.getBoundingClientRect();
    const { transform, style, text } = selectedTextClip;
    const canvasWidth = settings.width;
    const canvasHeight = settings.height;
    const canvasAspect = canvasWidth / canvasHeight;
    const elementAspect = canvasRect.width / canvasRect.height;
    let actualWidth;
    let actualHeight;
    let letterboxOffsetX = 0;
    let letterboxOffsetY = 0;
    if (elementAspect > canvasAspect) {
      actualHeight = canvasRect.height;
      actualWidth = actualHeight * canvasAspect;
      letterboxOffsetX = (canvasRect.width - actualWidth) / 2;
    } else {
      actualWidth = canvasRect.width;
      actualHeight = actualWidth / canvasAspect;
      letterboxOffsetY = (canvasRect.height - actualHeight) / 2;
    }
    const displayScale = actualWidth / canvasWidth;
    const lines = text.split("\n");
    const lineHeight = style.fontSize * style.lineHeight;
    const estimatedHeight = lines.length * lineHeight;
    const estimatedWidth = style.fontSize * Math.max(...lines.map((l) => l.length)) * 0.6;
    const textWidth = estimatedWidth * transform.scale.x * displayScale;
    const textHeight = estimatedHeight * transform.scale.y * displayScale;
    const posX = transform.position.x * canvasWidth * displayScale;
    const posY = transform.position.y * canvasHeight * displayScale;
    const canvasOffsetX = canvasRect.left - overlayRect.left + letterboxOffsetX;
    const canvasOffsetY = canvasRect.top - overlayRect.top + letterboxOffsetY;
    const centerX = canvasOffsetX + posX;
    const centerY = canvasOffsetY + posY;
    return {
      x: centerX - textWidth / 2,
      y: centerY - textHeight / 2,
      width: textWidth,
      height: textHeight,
      centerX,
      centerY,
      displayScale,
      isTextClip: true
    };
  }, [selectedTextClip, settings.width, settings.height, canvasSize]);
  const selectedShapeClipId = reactExports.useMemo(() => {
    const shapeClipSelection = selectedItems.find(
      (item) => item.type === "shape-clip"
    );
    return shapeClipSelection?.id || null;
  }, [selectedItems]);
  const selectedShapeClip = reactExports.useMemo(() => {
    if (!selectedShapeClipId) return null;
    return allShapeClips.find((clip) => clip.id === selectedShapeClipId) || null;
  }, [selectedShapeClipId, allShapeClips]);
  const activeShapeClip = selectedShapeClip;
  const handlePreviewKeyDown = reactExports.useCallback(
    (event) => {
      const target = event.target;
      if (target.closest(
        "input, textarea, select, button, [contenteditable='true']"
      )) {
        return;
      }
      const direction = event.key === "ArrowLeft" ? { x: -1, y: 0 } : event.key === "ArrowRight" ? { x: 1, y: 0 } : event.key === "ArrowUp" ? { x: 0, y: -1 } : event.key === "ArrowDown" ? { x: 0, y: 1 } : null;
      if (!direction || selectedItems.length === 0) return;
      const amount = event.shiftKey ? 10 : 1;
      const pixelX = direction.x * amount;
      const pixelY = direction.y * amount;
      const normalizedX = pixelX / Math.max(1, settings.width);
      const normalizedY = pixelY / Math.max(1, settings.height);
      const pending = [];
      let changed = false;
      beginHistoryGroup("Nudge canvas selection");
      for (const item of selectedItems) {
        if (item.type === "clip") {
          const clip = timelineTracks.flatMap((track) => track.clips).find((candidate) => candidate.id === item.id);
          if (!clip) continue;
          changed = true;
          pending.push(
            updateClipTransform(item.id, {
              position: {
                x: clip.transform.position.x + pixelX,
                y: clip.transform.position.y + pixelY
              }
            })
          );
          continue;
        }
        if (item.type === "text-clip") {
          const clip = allTextClips.find((candidate) => candidate.id === item.id);
          if (!clip) continue;
          changed = true;
          updateTextTransform(item.id, {
            position: {
              x: clip.transform.position.x + normalizedX,
              y: clip.transform.position.y + normalizedY
            }
          });
          continue;
        }
        if (item.type === "shape-clip") {
          const clip = allShapeClips.find((candidate) => candidate.id === item.id);
          if (!clip) continue;
          changed = true;
          updateShapeTransform(item.id, {
            position: {
              x: clip.transform.position.x + normalizedX,
              y: clip.transform.position.y + normalizedY
            }
          });
        }
      }
      if (!changed) {
        endHistoryGroup();
        return;
      }
      event.preventDefault();
      void Promise.all(pending).finally(endHistoryGroup);
    },
    [
      allShapeClips,
      allTextClips,
      beginHistoryGroup,
      endHistoryGroup,
      selectedItems,
      settings.height,
      settings.width,
      timelineTracks,
      updateClipTransform,
      updateShapeTransform,
      updateTextTransform
    ]
  );
  const [hoveredGraphicClipId, setHoveredGraphicClipId] = reactExports.useState(null);
  const activeGraphicClips = reactExports.useMemo(() => {
    return getActiveShapeClips(allShapeClips, playheadPosition);
  }, [allShapeClips, playheadPosition]);
  const shapeClipBounds = reactExports.useMemo(() => {
    if (!selectedShapeClip || !canvasRef.current || !overlayRef.current)
      return null;
    const canvas = canvasRef.current;
    const overlay = overlayRef.current;
    const overlayRect = overlay.getBoundingClientRect();
    const canvasRect = canvas.getBoundingClientRect();
    const { transform } = selectedShapeClip;
    const canvasWidth = settings.width;
    const canvasHeight = settings.height;
    const canvasAspect = canvasWidth / canvasHeight;
    const elementAspect = canvasRect.width / canvasRect.height;
    let actualWidth;
    let actualHeight;
    let letterboxOffsetX = 0;
    let letterboxOffsetY = 0;
    if (elementAspect > canvasAspect) {
      actualHeight = canvasRect.height;
      actualWidth = actualHeight * canvasAspect;
      letterboxOffsetX = (canvasRect.width - actualWidth) / 2;
    } else {
      actualWidth = canvasRect.width;
      actualHeight = actualWidth / canvasAspect;
      letterboxOffsetY = (canvasRect.height - actualHeight) / 2;
    }
    const displayScale = actualWidth / canvasWidth;
    let baseWidth;
    let baseHeight;
    if (selectedShapeClip.type === "svg") {
      const svgClip = selectedShapeClip;
      const svgWidth = svgClip.viewBox?.width || 200;
      const svgHeight = svgClip.viewBox?.height || 200;
      const svgAspect = svgWidth / svgHeight;
      if (svgAspect > 1) {
        baseWidth = canvasWidth;
        baseHeight = canvasWidth / svgAspect;
      } else {
        baseHeight = canvasHeight;
        baseWidth = canvasHeight * svgAspect;
      }
    } else {
      baseWidth = 200;
      baseHeight = 200;
    }
    const shapeWidth = baseWidth * transform.scale.x * displayScale;
    const shapeHeight = baseHeight * transform.scale.y * displayScale;
    const posX = transform.position.x * canvasWidth * displayScale;
    const posY = transform.position.y * canvasHeight * displayScale;
    const canvasOffsetX = canvasRect.left - overlayRect.left + letterboxOffsetX;
    const canvasOffsetY = canvasRect.top - overlayRect.top + letterboxOffsetY;
    const centerX = canvasOffsetX + posX;
    const centerY = canvasOffsetY + posY;
    return {
      x: centerX - shapeWidth / 2,
      y: centerY - shapeHeight / 2,
      width: shapeWidth,
      height: shapeHeight,
      centerX,
      centerY,
      displayScale,
      isShapeClip: true
    };
  }, [selectedShapeClip, settings.width, settings.height, canvasSize]);
  const getGraphicClipDisplayBounds = reactExports.useCallback(
    (clip) => {
      if (!canvasRef.current || !overlayRef.current) return null;
      const canvas = canvasRef.current;
      const overlay = overlayRef.current;
      const overlayRect = overlay.getBoundingClientRect();
      const canvasRect = canvas.getBoundingClientRect();
      const { transform } = clip;
      const canvasWidth = settings.width;
      const canvasHeight = settings.height;
      const canvasAspect = canvasWidth / canvasHeight;
      const elementAspect = canvasRect.width / canvasRect.height;
      let actualWidth;
      let actualHeight;
      let letterboxOffsetX = 0;
      let letterboxOffsetY = 0;
      if (elementAspect > canvasAspect) {
        actualHeight = canvasRect.height;
        actualWidth = actualHeight * canvasAspect;
        letterboxOffsetX = (canvasRect.width - actualWidth) / 2;
      } else {
        actualWidth = canvasRect.width;
        actualHeight = actualWidth / canvasAspect;
        letterboxOffsetY = (canvasRect.height - actualHeight) / 2;
      }
      const displayScale = actualWidth / canvasWidth;
      let baseWidth;
      let baseHeight;
      if (clip.type === "svg") {
        const svgClip = clip;
        const svgW = svgClip.viewBox?.width || 200;
        const svgH = svgClip.viewBox?.height || 200;
        const svgAspect = svgW / svgH;
        if (svgAspect > 1) {
          baseWidth = canvasWidth;
          baseHeight = canvasWidth / svgAspect;
        } else {
          baseHeight = canvasHeight;
          baseWidth = canvasHeight * svgAspect;
        }
      } else {
        baseWidth = 200;
        baseHeight = 200;
      }
      const shapeWidth = baseWidth * transform.scale.x * displayScale;
      const shapeHeight = baseHeight * transform.scale.y * displayScale;
      const posX = transform.position.x * canvasWidth * displayScale;
      const posY = transform.position.y * canvasHeight * displayScale;
      const canvasOffsetX = canvasRect.left - overlayRect.left + letterboxOffsetX;
      const canvasOffsetY = canvasRect.top - overlayRect.top + letterboxOffsetY;
      const centerX = canvasOffsetX + posX;
      const centerY = canvasOffsetY + posY;
      return {
        x: centerX - shapeWidth / 2,
        y: centerY - shapeHeight / 2,
        width: shapeWidth,
        height: shapeHeight,
        centerX,
        centerY
      };
    },
    [settings.width, settings.height]
  );
  const findGraphicClipAtPoint = reactExports.useCallback(
    (clientX, clientY) => {
      if (!overlayRef.current) return null;
      const overlayRect = overlayRef.current.getBoundingClientRect();
      const pointX = clientX - overlayRect.left;
      const pointY = clientY - overlayRect.top;
      for (let i = activeGraphicClips.length - 1; i >= 0; i--) {
        const clip = activeGraphicClips[i];
        const bounds = getGraphicClipDisplayBounds(clip);
        if (!bounds) continue;
        if (pointX >= bounds.x && pointX <= bounds.x + bounds.width && pointY >= bounds.y && pointY <= bounds.y + bounds.height) {
          return clip;
        }
      }
      return null;
    },
    [activeGraphicClips, getGraphicClipDisplayBounds]
  );
  const selectedSubtitleId = reactExports.useMemo(() => {
    const subtitleSelection = selectedItems.find(
      (item) => item.type === "subtitle"
    );
    return subtitleSelection?.id || null;
  }, [selectedItems]);
  const selectedSubtitleObj = reactExports.useMemo(() => {
    if (!selectedSubtitleId) return null;
    return allSubtitles.find((sub) => sub.id === selectedSubtitleId) || null;
  }, [selectedSubtitleId, allSubtitles]);
  const subtitleBounds = reactExports.useMemo(() => {
    if (!selectedSubtitleObj || !canvasRef.current || !overlayRef.current)
      return null;
    if (playheadPosition < selectedSubtitleObj.startTime || playheadPosition >= selectedSubtitleObj.endTime)
      return null;
    const canvas = canvasRef.current;
    const overlay = overlayRef.current;
    const overlayRect = overlay.getBoundingClientRect();
    const canvasRect = canvas.getBoundingClientRect();
    const fontSize = selectedSubtitleObj.style?.fontSize || 24;
    const position = selectedSubtitleObj.style?.position || "bottom";
    const lines = selectedSubtitleObj.text.split("\n");
    const lineHeight = fontSize * 1.3;
    const totalHeight = lines.length * lineHeight;
    const canvasWidth = settings.width;
    const canvasHeight = settings.height;
    const canvasAspect = canvasWidth / canvasHeight;
    const elementAspect = canvasRect.width / canvasRect.height;
    let actualWidth;
    let actualHeight;
    let letterboxOffsetX = 0;
    let letterboxOffsetY = 0;
    if (elementAspect > canvasAspect) {
      actualHeight = canvasRect.height;
      actualWidth = actualHeight * canvasAspect;
      letterboxOffsetX = (canvasRect.width - actualWidth) / 2;
    } else {
      actualWidth = canvasRect.width;
      actualHeight = actualWidth / canvasAspect;
      letterboxOffsetY = (canvasRect.height - actualHeight) / 2;
    }
    const displayScale = actualWidth / canvasWidth;
    let baseY;
    if (position === "top") {
      baseY = fontSize * 2;
    } else if (position === "center") {
      baseY = canvasHeight / 2 - totalHeight / 2;
    } else {
      baseY = canvasHeight - fontSize * 2 - totalHeight;
    }
    const subtitleWidth = canvasWidth * 0.8 * displayScale;
    const subtitleHeight = totalHeight * displayScale;
    const canvasOffsetX = canvasRect.left - overlayRect.left + letterboxOffsetX;
    const canvasOffsetY = canvasRect.top - overlayRect.top + letterboxOffsetY;
    const centerX = canvasOffsetX + actualWidth / 2;
    const topY = canvasOffsetY + baseY * displayScale;
    return {
      x: centerX - subtitleWidth / 2,
      y: topY,
      width: subtitleWidth,
      height: subtitleHeight,
      centerX,
      centerY: topY + subtitleHeight / 2,
      displayScale
    };
  }, [
    selectedSubtitleObj,
    settings.width,
    settings.height,
    canvasSize,
    playheadPosition
  ]);
  const handleHandleMouseDown = reactExports.useCallback(
    (e, handle) => {
      e.stopPropagation();
      e.preventDefault();
      const clip = selectedClip || clipAtPlayhead;
      if (!clip) return;
      const transform = clip.transform || {
        position: { x: 0, y: 0 },
        scale: { x: 1, y: 1 }};
      isInteractingRef.current = true;
      setInteractionMode("resize");
      setActiveHandle(handle);
      interactionStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        transform: {
          x: transform.position.x,
          y: transform.position.y,
          scaleX: transform.scale.x,
          scaleY: transform.scale.y
        }
      };
    },
    [selectedClip, clipAtPlayhead]
  );
  const handleClipMouseDown = reactExports.useCallback(
    (e) => {
      e.stopPropagation();
      e.preventDefault();
      const clip = selectedClip || clipAtPlayhead;
      if (!clip) return;
      const transform = clip.transform || {
        position: { x: 0, y: 0 },
        scale: { x: 1, y: 1 }};
      isInteractingRef.current = true;
      setInteractionMode("move");
      interactionStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        transform: {
          x: transform.position.x,
          y: transform.position.y,
          scaleX: transform.scale.x,
          scaleY: transform.scale.y
        }
      };
    },
    [selectedClip, clipAtPlayhead]
  );
  const handleTextClipMouseDown = reactExports.useCallback(
    (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (!activeTextClip) return;
      const { transform } = activeTextClip;
      isInteractingRef.current = true;
      setInteractionMode("move");
      setInteractionTargetType("text-clip");
      interactionTargetIdRef.current = activeTextClip.id;
      interactionStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        transform: {
          x: transform.position.x,
          y: transform.position.y,
          scaleX: transform.scale.x,
          scaleY: transform.scale.y
        }
      };
    },
    [activeTextClip]
  );
  const handleTextHandleMouseDown = reactExports.useCallback(
    (e, handle) => {
      e.stopPropagation();
      e.preventDefault();
      if (!activeTextClip) return;
      const { transform } = activeTextClip;
      isInteractingRef.current = true;
      setInteractionMode("resize");
      setActiveHandle(handle);
      setInteractionTargetType("text-clip");
      interactionTargetIdRef.current = activeTextClip.id;
      interactionStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        transform: {
          x: transform.position.x,
          y: transform.position.y,
          scaleX: transform.scale.x,
          scaleY: transform.scale.y
        }
      };
    },
    [activeTextClip]
  );
  const handleShapeClipMouseDown = reactExports.useCallback(
    (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (!activeShapeClip) return;
      const { transform } = activeShapeClip;
      isInteractingRef.current = true;
      setInteractionMode("move");
      setInteractionTargetType("shape-clip");
      interactionTargetIdRef.current = activeShapeClip.id;
      interactionStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        transform: {
          x: transform.position.x,
          y: transform.position.y,
          scaleX: transform.scale.x,
          scaleY: transform.scale.y
        }
      };
    },
    [activeShapeClip]
  );
  const handleShapeHandleMouseDown = reactExports.useCallback(
    (e, handle) => {
      e.stopPropagation();
      e.preventDefault();
      if (!activeShapeClip) return;
      const { transform } = activeShapeClip;
      isInteractingRef.current = true;
      setInteractionMode("resize");
      setActiveHandle(handle);
      setInteractionTargetType("shape-clip");
      interactionTargetIdRef.current = activeShapeClip.id;
      interactionStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        transform: {
          x: transform.position.x,
          y: transform.position.y,
          scaleX: transform.scale.x,
          scaleY: transform.scale.y
        }
      };
    },
    [activeShapeClip]
  );
  const handleGraphicsMouseMove = reactExports.useCallback(
    (e) => {
      if (interactionMode !== "none") {
        setHoveredGraphicClipId(null);
        return;
      }
      const clip = findGraphicClipAtPoint(e.clientX, e.clientY);
      setHoveredGraphicClipId(clip ? clip.id : null);
    },
    [interactionMode, findGraphicClipAtPoint]
  );
  const handleGraphicsClick = reactExports.useCallback(
    (e) => {
      if (interactionMode !== "none") return;
      const clip = findGraphicClipAtPoint(e.clientX, e.clientY);
      if (clip) {
        select({ type: "shape-clip", id: clip.id });
        e.stopPropagation();
      }
    },
    [interactionMode, findGraphicClipAtPoint, select]
  );
  const handleMouseMove = reactExports.useCallback(
    (e) => {
      if (interactionMode === "none" || !interactionStartRef.current) return;
      if (interactionTargetType === "text-clip" && textClipBounds && activeTextClip) {
        const deltaX2 = e.clientX - interactionStartRef.current.x;
        const deltaY2 = e.clientY - interactionStartRef.current.y;
        const { displayScale: displayScale2 } = textClipBounds;
        let newTransform2 = {};
        if (interactionMode === "move") {
          const rawX = interactionStartRef.current.transform.x + deltaX2 / displayScale2 / settings.width;
          const rawY = interactionStartRef.current.transform.y + deltaY2 / displayScale2 / settings.height;
          const halfWidth = textClipBounds.width / displayScale2 / settings.width / 2;
          const halfHeight = textClipBounds.height / displayScale2 / settings.height / 2;
          const snapped = snapCanvasPosition({
            x: rawX,
            y: rawY,
            xCandidates: [
              { value: halfWidth, guide: 0 },
              { value: 0.5, guide: 0.5 },
              { value: 1 - halfWidth, guide: 1 }
            ],
            yCandidates: [
              { value: halfHeight, guide: 0 },
              { value: 0.5, guide: 0.5 },
              { value: 1 - halfHeight, guide: 1 }
            ],
            thresholdX: 8 / displayScale2 / settings.width,
            thresholdY: 8 / displayScale2 / settings.height,
            enabled: canvasSnappingEnabled && !e.altKey
          });
          setCanvasSnapGuides({ x: snapped.guideX, y: snapped.guideY });
          newTransform2 = { position: { x: snapped.x, y: snapped.y } };
        } else if (interactionMode === "resize" && activeHandle) {
          setCanvasSnapGuides({ x: null, y: null });
          const startTransform = interactionStartRef.current.transform;
          let newScaleX = startTransform.scaleX;
          let newScaleY = startTransform.scaleY;
          const scaleDeltaX = deltaX2 / displayScale2 / 100;
          const scaleDeltaY = deltaY2 / displayScale2 / 100;
          switch (activeHandle) {
            case "e":
            case "se":
            case "ne":
              newScaleX = Math.max(0.1, startTransform.scaleX + scaleDeltaX);
              if (lockAspectRatio) newScaleY = newScaleX;
              break;
            case "w":
            case "sw":
            case "nw":
              newScaleX = Math.max(0.1, startTransform.scaleX - scaleDeltaX);
              if (lockAspectRatio) newScaleY = newScaleX;
              break;
            case "s":
              newScaleY = Math.max(0.1, startTransform.scaleY + scaleDeltaY);
              if (lockAspectRatio) newScaleX = newScaleY;
              break;
            case "n":
              newScaleY = Math.max(0.1, startTransform.scaleY - scaleDeltaY);
              if (lockAspectRatio) newScaleX = newScaleY;
              break;
          }
          newTransform2 = {
            position: { x: startTransform.x, y: startTransform.y },
            scale: { x: newScaleX, y: newScaleY }
          };
        }
        if (!rafIdRef.current) {
          rafIdRef.current = requestAnimationFrame(() => {
            const now = performance.now();
            if (now - lastStoreUpdateRef.current >= STORE_UPDATE_THROTTLE_MS && interactionTargetIdRef.current) {
              lastStoreUpdateRef.current = now;
              updateTextTransform(interactionTargetIdRef.current, newTransform2);
            }
            rafIdRef.current = null;
          });
        }
        return;
      }
      if (interactionTargetType === "shape-clip" && shapeClipBounds && activeShapeClip) {
        const deltaX2 = e.clientX - interactionStartRef.current.x;
        const deltaY2 = e.clientY - interactionStartRef.current.y;
        const { displayScale: displayScale2 } = shapeClipBounds;
        let newTransform2 = {};
        if (interactionMode === "move") {
          const rawX = interactionStartRef.current.transform.x + deltaX2 / displayScale2 / settings.width;
          const rawY = interactionStartRef.current.transform.y + deltaY2 / displayScale2 / settings.height;
          const halfWidth = shapeClipBounds.width / displayScale2 / settings.width / 2;
          const halfHeight = shapeClipBounds.height / displayScale2 / settings.height / 2;
          const snapped = snapCanvasPosition({
            x: rawX,
            y: rawY,
            xCandidates: [
              { value: halfWidth, guide: 0 },
              { value: 0.5, guide: 0.5 },
              { value: 1 - halfWidth, guide: 1 }
            ],
            yCandidates: [
              { value: halfHeight, guide: 0 },
              { value: 0.5, guide: 0.5 },
              { value: 1 - halfHeight, guide: 1 }
            ],
            thresholdX: 8 / displayScale2 / settings.width,
            thresholdY: 8 / displayScale2 / settings.height,
            enabled: canvasSnappingEnabled && !e.altKey
          });
          setCanvasSnapGuides({ x: snapped.guideX, y: snapped.guideY });
          newTransform2 = { position: { x: snapped.x, y: snapped.y } };
        } else if (interactionMode === "resize" && activeHandle) {
          setCanvasSnapGuides({ x: null, y: null });
          const startTransform = interactionStartRef.current.transform;
          let newScaleX = startTransform.scaleX;
          let newScaleY = startTransform.scaleY;
          const scaleDeltaX = deltaX2 / displayScale2 / 100;
          const scaleDeltaY = deltaY2 / displayScale2 / 100;
          switch (activeHandle) {
            case "e":
            case "se":
            case "ne":
              newScaleX = Math.max(0.1, startTransform.scaleX + scaleDeltaX);
              if (lockAspectRatio) newScaleY = newScaleX;
              break;
            case "w":
            case "sw":
            case "nw":
              newScaleX = Math.max(0.1, startTransform.scaleX - scaleDeltaX);
              if (lockAspectRatio) newScaleY = newScaleX;
              break;
            case "s":
              newScaleY = Math.max(0.1, startTransform.scaleY + scaleDeltaY);
              if (lockAspectRatio) newScaleX = newScaleY;
              break;
            case "n":
              newScaleY = Math.max(0.1, startTransform.scaleY - scaleDeltaY);
              if (lockAspectRatio) newScaleX = newScaleY;
              break;
          }
          newTransform2 = {
            position: { x: startTransform.x, y: startTransform.y },
            scale: { x: newScaleX, y: newScaleY }
          };
        }
        if (!rafIdRef.current) {
          rafIdRef.current = requestAnimationFrame(() => {
            const now = performance.now();
            if (now - lastStoreUpdateRef.current >= STORE_UPDATE_THROTTLE_MS && interactionTargetIdRef.current) {
              lastStoreUpdateRef.current = now;
              updateShapeTransform(
                interactionTargetIdRef.current,
                newTransform2
              );
            }
            rafIdRef.current = null;
          });
        }
        return;
      }
      if (!clipBounds) return;
      const clip = selectedClip || clipAtPlayhead;
      if (!clip) return;
      const deltaX = e.clientX - interactionStartRef.current.x;
      const deltaY = e.clientY - interactionStartRef.current.y;
      const { displayScale } = clipBounds;
      let newTransform = {};
      if (interactionMode === "move") {
        const rawX = interactionStartRef.current.transform.x + deltaX / displayScale;
        const rawY = interactionStartRef.current.transform.y + deltaY / displayScale;
        const halfWidth = clipBounds.width / displayScale / 2;
        const halfHeight = clipBounds.height / displayScale / 2;
        const snapped = snapCanvasPosition({
          x: rawX,
          y: rawY,
          xCandidates: [
            { value: -settings.width / 2 + halfWidth, guide: 0 },
            { value: 0, guide: 0.5 },
            { value: settings.width / 2 - halfWidth, guide: 1 }
          ],
          yCandidates: [
            { value: -settings.height / 2 + halfHeight, guide: 0 },
            { value: 0, guide: 0.5 },
            { value: settings.height / 2 - halfHeight, guide: 1 }
          ],
          thresholdX: 8 / displayScale,
          thresholdY: 8 / displayScale,
          enabled: canvasSnappingEnabled && !e.altKey
        });
        setCanvasSnapGuides({ x: snapped.guideX, y: snapped.guideY });
        newTransform = { position: { x: snapped.x, y: snapped.y } };
      } else if (interactionMode === "resize" && activeHandle) {
        setCanvasSnapGuides({ x: null, y: null });
        const startTransform = interactionStartRef.current.transform;
        let newScaleX = startTransform.scaleX;
        let newScaleY = startTransform.scaleY;
        let newX = startTransform.x;
        let newY = startTransform.y;
        const baseScaleW = clipBounds.width / displayScale / Math.max(1e-3, startTransform.scaleX);
        const baseScaleH = clipBounds.height / displayScale / Math.max(1e-3, startTransform.scaleY);
        const scaleDeltaX = deltaX / displayScale / (baseScaleW / 2);
        const scaleDeltaY = deltaY / displayScale / (baseScaleH / 2);
        switch (activeHandle) {
          case "e":
            newScaleX = Math.max(0.1, startTransform.scaleX + scaleDeltaX);
            if (lockAspectRatio) newScaleY = newScaleX;
            break;
          case "w":
            newScaleX = Math.max(0.1, startTransform.scaleX - scaleDeltaX);
            if (lockAspectRatio) newScaleY = newScaleX;
            newX = startTransform.x + deltaX / displayScale / 2;
            break;
          case "s":
            newScaleY = Math.max(0.1, startTransform.scaleY + scaleDeltaY);
            if (lockAspectRatio) newScaleX = newScaleY;
            break;
          case "n":
            newScaleY = Math.max(0.1, startTransform.scaleY - scaleDeltaY);
            if (lockAspectRatio) newScaleX = newScaleY;
            newY = startTransform.y + deltaY / displayScale / 2;
            break;
          case "se":
            if (lockAspectRatio) {
              const avgDelta = (scaleDeltaX + scaleDeltaY) / 2;
              newScaleX = Math.max(0.1, startTransform.scaleX + avgDelta);
              newScaleY = newScaleX;
            } else {
              newScaleX = Math.max(0.1, startTransform.scaleX + scaleDeltaX);
              newScaleY = Math.max(0.1, startTransform.scaleY + scaleDeltaY);
            }
            break;
          case "sw":
            if (lockAspectRatio) {
              const avgDelta = (-scaleDeltaX + scaleDeltaY) / 2;
              newScaleX = Math.max(0.1, startTransform.scaleX + avgDelta);
              newScaleY = newScaleX;
            } else {
              newScaleX = Math.max(0.1, startTransform.scaleX - scaleDeltaX);
              newScaleY = Math.max(0.1, startTransform.scaleY + scaleDeltaY);
            }
            newX = startTransform.x + deltaX / displayScale / 2;
            break;
          case "ne":
            if (lockAspectRatio) {
              const avgDelta = (scaleDeltaX - scaleDeltaY) / 2;
              newScaleX = Math.max(0.1, startTransform.scaleX + avgDelta);
              newScaleY = newScaleX;
            } else {
              newScaleX = Math.max(0.1, startTransform.scaleX + scaleDeltaX);
              newScaleY = Math.max(0.1, startTransform.scaleY - scaleDeltaY);
            }
            newY = startTransform.y + deltaY / displayScale / 2;
            break;
          case "nw":
            if (lockAspectRatio) {
              const avgDelta = (-scaleDeltaX - scaleDeltaY) / 2;
              newScaleX = Math.max(0.1, startTransform.scaleX + avgDelta);
              newScaleY = newScaleX;
            } else {
              newScaleX = Math.max(0.1, startTransform.scaleX - scaleDeltaX);
              newScaleY = Math.max(0.1, startTransform.scaleY - scaleDeltaY);
            }
            newX = startTransform.x + deltaX / displayScale / 2;
            newY = startTransform.y + deltaY / displayScale / 2;
            break;
        }
        newTransform = {
          position: { x: newX, y: newY },
          scale: { x: newScaleX, y: newScaleY }
        };
      }
      pendingTransformRef.current = {
        clipId: clip.id,
        transform: newTransform
      };
      const currentTransform = clip.transform || {
        position: { x: 0, y: 0 },
        scale: { x: 1, y: 1 }
      };
      setLiveTransform({
        position: newTransform.position || currentTransform.position,
        scale: newTransform.scale || currentTransform.scale
      });
      if (!rafIdRef.current) {
        rafIdRef.current = requestAnimationFrame(() => {
          const now = performance.now();
          if (pendingTransformRef.current && now - lastStoreUpdateRef.current >= STORE_UPDATE_THROTTLE_MS) {
            lastStoreUpdateRef.current = now;
            updateClipTransform(
              pendingTransformRef.current.clipId,
              pendingTransformRef.current.transform
            );
          }
          rafIdRef.current = null;
        });
      }
    },
    [
      interactionMode,
      activeHandle,
      clipBounds,
      selectedClip,
      clipAtPlayhead,
      updateClipTransform,
      settings.width,
      settings.height,
      canvasSnappingEnabled,
      lockAspectRatio,
      interactionTargetType,
      textClipBounds,
      activeTextClip,
      updateTextTransform
    ]
  );
  const handleMouseUp = reactExports.useCallback(() => {
    if (pendingTransformRef.current) {
      updateClipTransform(
        pendingTransformRef.current.clipId,
        pendingTransformRef.current.transform
      );
      pendingTransformRef.current = null;
    }
    setInteractionTargetType(null);
    interactionTargetIdRef.current = null;
    if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    const wasInteracting = isInteractingRef.current;
    isInteractingRef.current = false;
    setInteractionMode("none");
    setActiveHandle(null);
    interactionStartRef.current = null;
    setLiveTransform(null);
    setCanvasSnapGuides({ x: null, y: null });
    if (wasInteracting) {
      renderFrameDirectly(playheadPosition);
    }
  }, [updateClipTransform, renderFrameDirectly, playheadPosition]);
  const handleCropChange = reactExports.useCallback(
    (crop) => {
      if (cropClipId) {
        updateClipTransform(cropClipId, { crop });
      }
    },
    [cropClipId, updateClipTransform]
  );
  const handleCropComplete = reactExports.useCallback(() => {
    setCropMode(false);
  }, [setCropMode]);
  const handleCropCancel = reactExports.useCallback(() => {
    setCropMode(false);
  }, [setCropMode]);
  reactExports.useEffect(() => {
    if (interactionMode !== "none") {
      const handleGlobalMouseUp = () => {
        if (pendingTransformRef.current) {
          updateClipTransform(
            pendingTransformRef.current.clipId,
            pendingTransformRef.current.transform
          );
          pendingTransformRef.current = null;
        }
        if (rafIdRef.current) {
          cancelAnimationFrame(rafIdRef.current);
          rafIdRef.current = null;
        }
        const wasInteracting = isInteractingRef.current;
        isInteractingRef.current = false;
        setInteractionMode("none");
        setActiveHandle(null);
        interactionStartRef.current = null;
        setLiveTransform(null);
        if (wasInteracting) {
          renderFrameDirectly(playheadPosition);
        }
      };
      window.addEventListener("mouseup", handleGlobalMouseUp);
      return () => window.removeEventListener("mouseup", handleGlobalMouseUp);
    }
  }, [
    interactionMode,
    renderFrameDirectly,
    playheadPosition,
    updateClipTransform
  ]);
  const handleScrubClick = reactExports.useCallback(
    (e) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const percentage = Math.max(0, Math.min(1, x / rect.width));
      const newTime = percentage * (actualEndTime || 10);
      seekTo(newTime);
    },
    [actualEndTime, seekTo]
  );
  const handleSkipBack = reactExports.useCallback(() => {
    seekRelative(-5);
  }, [seekRelative]);
  const handleSkipForward = reactExports.useCallback(() => {
    const current = useTimelineStore.getState().playheadPosition;
    const end = actualEndTime > 0 ? actualEndTime : project.timeline.duration || 0;
    seekTo(end > 0 ? Math.min(current + 5, end) : current + 5);
  }, [seekTo, actualEndTime, project.timeline.duration]);
  const handleFullscreen = reactExports.useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    if (!document.fullscreenElement) {
      setZoomLevel(1);
      container.requestFullscreen().then(() => {
        setIsFullscreen(true);
      }).catch((err) => {
        console.error("Error entering fullscreen:", err);
      });
    } else {
      document.exitFullscreen().then(() => {
        setIsFullscreen(false);
      }).catch((err) => {
        console.error("Error exiting fullscreen:", err);
      });
    }
  }, []);
  const handleMaximize = reactExports.useCallback(() => {
    setZoomLevel(1);
    setIsMaximized((prev) => !prev);
  }, []);
  reactExports.useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);
  const progressPercentage = actualEndTime > 0 ? playheadPosition / actualEndTime * 100 : 0;
  const showResizeHandles = !isPlaying && selectedClip && clipBounds;
  const showTextClipHandles = !isPlaying && selectedTextClip && textClipBounds;
  const showShapeClipHandles = !isPlaying && selectedShapeClip && shapeClipBounds;
  const showSubtitleOverlay = !isPlaying && selectedSubtitleObj && subtitleBounds;
  const cropClip = reactExports.useMemo(() => {
    if (!cropMode || !cropClipId) return null;
    for (const track of timelineTracks) {
      const clip = track.clips.find((c) => c.id === cropClipId);
      if (clip) return clip;
    }
    return null;
  }, [cropMode, cropClipId, timelineTracks]);
  const cropMediaData = reactExports.useMemo(() => {
    if (!cropMode || !cropClipId || !cropClip) return null;
    const mediaItem = getMediaItem(cropClip.mediaId);
    if (!mediaItem) return null;
    let src = null;
    if (mediaItem.blob) {
      src = URL.createObjectURL(mediaItem.blob);
    } else if (mediaItem.originalUrl) {
      src = mediaItem.originalUrl;
    }
    if (!src) return null;
    return {
      src,
      type: mediaItem.type
    };
  }, [cropMode, cropClipId, cropClip, getMediaItem]);
  const cropVideoSrc = cropMediaData?.src ?? null;
  const cropMediaType = cropMediaData?.type ?? "video";
  const shouldShowCropMode = cropMode && cropClipId && cropClip && cropVideoSrc;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      ref: containerRef,
      "data-tour": "preview",
      tabIndex: 0,
      "aria-label": "Preview canvas",
      onKeyDown: handlePreviewKeyDown,
      onPointerDownCapture: (event) => {
        const target = event.target;
        if (!target.closest("input, textarea, select, button")) {
          containerRef.current?.focus({ preventScroll: true });
        }
      },
      className: "w-full h-full min-h-0 min-w-0 bg-stage-bg flex flex-col relative group overflow-hidden outline-none",
      children: [
        !isMaximized && !isFullscreen && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center px-3.5 py-2 border-b border-border bg-bg-1 gap-2.5 min-h-[38px] shrink-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftText, { type: "label", color: "primary", weight: "semibold", className: "text-[13px] tracking-tight text-fg m-0", children: "Player" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ml-auto flex items-center gap-1", children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "w-1.5 h-1.5 rounded-full bg-accent", title: "Live preview" }) })
        ] }),
        shouldShowCropMode && /* @__PURE__ */ jsxRuntimeExports.jsx(
          CropModeView,
          {
            clip: cropClip,
            videoSrc: cropVideoSrc,
            mediaType: cropMediaType,
            currentTime: playheadPosition,
            canvasWidth: canvasSize.width,
            canvasHeight: canvasSize.height,
            onCropChange: handleCropChange,
            onComplete: handleCropComplete,
            onCancel: handleCropCancel
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            ref: videoAreaRef,
            className: `flex-1 min-h-0 min-w-0 relative flex items-center justify-center bg-bg-1 transition-all duration-300 ${isMaximized || isFullscreen ? "p-0" : "p-[18px]"} ${zoomLevel > 1 ? "overflow-auto" : ""}`,
            onMouseMove: interactionMode !== "none" ? handleMouseMove : void 0,
            onMouseUp: handleMouseUp,
            children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                ref: overlayRef,
                className: `relative bg-[var(--screen-bg)] overflow-visible transition-all duration-300 ${isMaximized || isFullscreen ? "rounded-none ring-0 shadow-none" : isDark ? "shadow-2xl rounded-[10px] ring-1 ring-border shadow-[0_0_50px_rgba(0,0,0,0.5)]" : "rounded-[10px] ring-1 ring-border shadow-sm"}`,
                style: isMaximized || isFullscreen ? {
                  width: "100%",
                  height: "100%",
                  maxWidth: "none"
                } : {
                  width: `${previewFrameSize.width}px`,
                  height: `${previewFrameSize.height}px`,
                  maxWidth: "100%",
                  maxHeight: "100%"
                },
                onMouseMove: !isPlaying ? handleGraphicsMouseMove : void 0,
                onClick: !isPlaying ? handleGraphicsClick : void 0,
                onMouseLeave: () => setHoveredGraphicClipId(null),
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "canvas",
                    {
                      ref: canvasRef,
                      width: previewRes.width,
                      height: previewRes.height,
                      className: "w-full h-full object-contain bg-[var(--screen-bg)] rounded-[10px]",
                      style: {
                        cursor: hoveredGraphicClipId && !isPlaying ? "pointer" : "default"
                      }
                    }
                  ),
                  showCompositionGrid && !cropMode ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "div",
                    {
                      "aria-label": "Composition grid",
                      className: "pointer-events-none absolute inset-0 z-20",
                      children: [1, 2].map((line) => /* @__PURE__ */ jsxRuntimeExports.jsxs(React.Fragment, { children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "span",
                          {
                            className: "absolute inset-y-0 w-px bg-white/45 shadow-[0_0_1px_rgba(0,0,0,0.9)]",
                            style: { left: `${line / 3 * 100}%` }
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "span",
                          {
                            className: "absolute inset-x-0 h-px bg-white/45 shadow-[0_0_1px_rgba(0,0,0,0.9)]",
                            style: { top: `${line / 3 * 100}%` }
                          }
                        )
                      ] }, line))
                    }
                  ) : null,
                  showSafeMargins && !cropMode ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "div",
                    {
                      "aria-label": "Title and action safe margins",
                      className: "pointer-events-none absolute inset-0 z-20",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "absolute inset-[5%] border border-dashed border-white/60 shadow-[0_0_1px_rgba(0,0,0,0.9)]" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "absolute inset-[10%] border border-white/75 shadow-[0_0_1px_rgba(0,0,0,0.9)]" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "absolute left-[10%] top-[10%] rounded-br bg-black/55 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white/80", children: "Title safe" })
                      ]
                    }
                  ) : null,
                  canvasSnapGuides.x !== null && !cropMode ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "span",
                    {
                      "aria-hidden": "true",
                      className: "pointer-events-none absolute inset-y-0 z-30 w-px bg-accent shadow-[0_0_3px_var(--accent)]",
                      style: { left: `${canvasSnapGuides.x * 100}%` }
                    }
                  ) : null,
                  canvasSnapGuides.y !== null && !cropMode ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "span",
                    {
                      "aria-hidden": "true",
                      className: "pointer-events-none absolute inset-x-0 z-30 h-px bg-accent shadow-[0_0_3px_var(--accent)]",
                      style: { top: `${canvasSnapGuides.y * 100}%` }
                    }
                  ) : null,
                  /* @__PURE__ */ jsxRuntimeExports.jsx(ProcessingOverlay, {}),
                  motionPathMode && motionPathConfig && motionPathClip && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 pointer-events-auto z-30", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                    MotionPathOverlay,
                    {
                      config: motionPathConfig,
                      canvasWidth: settings.width,
                      canvasHeight: settings.height,
                      currentTime: playheadPosition - motionPathClip.startTime,
                      clipDuration: motionPathClip.duration,
                      onPointMove: handleMotionPathPointMove,
                      onPointAdd: handleMotionPathPointAdd,
                      onPointRemove: handleMotionPathPointRemove,
                      onControlPointMove: handleMotionPathControlPointMove,
                      disabled: isPlaying
                    }
                  ) }),
                  particleEffects.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 pointer-events-none z-20", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                    ParticleRenderer,
                    {
                      effects: particleEffects,
                      width: settings.width,
                      height: settings.height,
                      currentTime: playheadPosition,
                      isPlaying
                    }
                  ) }),
                  exportState.isExporting && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "div",
                    {
                      role: "status",
                      "aria-live": "polite",
                      className: "w-full max-w-[360px] rounded-xl border border-white/15 bg-neutral-950/95 p-5 text-white shadow-2xl",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-5 flex min-w-0 items-start gap-3", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/20 ring-1 ring-primary/40", children: /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 21, className: "animate-spin text-primary" }) }),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1 pt-0.5", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx(
                              ToolcraftText,
                              {
                                type: "label",
                                weight: "semibold",
                                display: "block",
                                className: "text-sm leading-5 text-white",
                                children: "Exporting Video"
                              }
                            ),
                            /* @__PURE__ */ jsxRuntimeExports.jsx(
                              ToolcraftText,
                              {
                                type: "supporting",
                                display: "block",
                                maxLines: 2,
                                className: "mt-1 text-xs leading-4 text-white/75",
                                children: exportState.phase || "Preparing..."
                              }
                            )
                          ] })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-4 min-w-0", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-2 flex items-center justify-between gap-3", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] font-medium text-white/80", children: "Export Progress" }),
                            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "shrink-0 font-mono text-[11px] font-semibold text-white", children: [
                              Math.round(exportState.progress),
                              "%"
                            ] })
                          ] }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-2.5 overflow-hidden rounded-full bg-white/15", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "div",
                            {
                              className: "h-full rounded-full bg-primary transition-all duration-300",
                              style: {
                                width: `${Math.min(100, Math.max(0, exportState.progress))}%`
                              }
                            }
                          ) })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          ToolcraftText,
                          {
                            type: "supporting",
                            display: "block",
                            className: "text-center text-[11px] leading-4 text-white/70",
                            children: "You can keep editing once the export finishes."
                          }
                        )
                      ]
                    }
                  ) }),
                  !cropMode && showResizeHandles && clipBounds && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "div",
                    {
                      className: "absolute pointer-events-none",
                      style: {
                        left: clipBounds.x,
                        top: clipBounds.y,
                        width: clipBounds.width,
                        height: clipBounds.height
                      },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 border-2 border-primary pointer-events-none" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-primary/80 rounded-full flex items-center justify-center cursor-move pointer-events-auto hover:bg-primary transition-colors",
                            onMouseDown: handleClipMouseDown,
                            title: "Drag to move",
                            children: /* @__PURE__ */ jsxRuntimeExports.jsx(Move, { size: 14, className: "text-white" })
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          ToolcraftButton,
                          {
                            label: lockAspectRatio ? "Unlock aspect ratio" : "Lock aspect ratio",
                            variant: "ghost",
                            className: `absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 text-[10px] rounded pointer-events-auto transition-colors ${lockAspectRatio ? "bg-primary text-white" : "bg-background-tertiary text-text-secondary border border-border hover:bg-background-elevated"}`,
                            onClick: () => setLockAspectRatio(!lockAspectRatio),
                            children: lockAspectRatio ? "🔒 Locked" : "🔓 Free"
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute -left-2 -top-2 w-4 h-4 bg-white border-2 border-primary rounded-sm cursor-nw-resize pointer-events-auto hover:bg-primary hover:border-white transition-colors",
                            onMouseDown: (e) => handleHandleMouseDown(e, "nw")
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute -right-2 -top-2 w-4 h-4 bg-white border-2 border-primary rounded-sm cursor-ne-resize pointer-events-auto hover:bg-primary hover:border-white transition-colors",
                            onMouseDown: (e) => handleHandleMouseDown(e, "ne")
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute -left-2 -bottom-2 w-4 h-4 bg-white border-2 border-primary rounded-sm cursor-sw-resize pointer-events-auto hover:bg-primary hover:border-white transition-colors",
                            onMouseDown: (e) => handleHandleMouseDown(e, "sw")
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute -right-2 -bottom-2 w-4 h-4 bg-white border-2 border-primary rounded-sm cursor-se-resize pointer-events-auto hover:bg-primary hover:border-white transition-colors",
                            onMouseDown: (e) => handleHandleMouseDown(e, "se")
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute left-1/2 -translate-x-1/2 -top-2 w-6 h-4 bg-white border-2 border-primary rounded-sm cursor-n-resize pointer-events-auto hover:bg-primary hover:border-white transition-colors",
                            onMouseDown: (e) => handleHandleMouseDown(e, "n")
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute left-1/2 -translate-x-1/2 -bottom-2 w-6 h-4 bg-white border-2 border-primary rounded-sm cursor-s-resize pointer-events-auto hover:bg-primary hover:border-white transition-colors",
                            onMouseDown: (e) => handleHandleMouseDown(e, "s")
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute top-1/2 -translate-y-1/2 -left-2 w-4 h-6 bg-white border-2 border-primary rounded-sm cursor-w-resize pointer-events-auto hover:bg-primary hover:border-white transition-colors",
                            onMouseDown: (e) => handleHandleMouseDown(e, "w")
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute top-1/2 -translate-y-1/2 -right-2 w-4 h-6 bg-white border-2 border-primary rounded-sm cursor-e-resize pointer-events-auto hover:bg-primary hover:border-white transition-colors",
                            onMouseDown: (e) => handleHandleMouseDown(e, "e")
                          }
                        )
                      ]
                    }
                  ),
                  showTextClipHandles && textClipBounds && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "div",
                    {
                      className: "absolute pointer-events-none",
                      style: {
                        left: textClipBounds.x,
                        top: textClipBounds.y,
                        width: textClipBounds.width,
                        height: textClipBounds.height
                      },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 border-2 border-cyan-500 pointer-events-none" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-cyan-500/80 rounded-full flex items-center justify-center cursor-move pointer-events-auto hover:bg-cyan-500 transition-colors",
                            onMouseDown: handleTextClipMouseDown,
                            title: "Drag to move text",
                            children: /* @__PURE__ */ jsxRuntimeExports.jsx(Move, { size: 14, className: "text-white" })
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          ToolcraftButton,
                          {
                            label: lockAspectRatio ? "Unlock aspect ratio" : "Lock aspect ratio",
                            variant: "ghost",
                            className: `absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 text-[10px] rounded pointer-events-auto transition-colors ${lockAspectRatio ? "bg-cyan-500 text-white" : "bg-background-tertiary text-text-secondary border border-border hover:bg-background-elevated"}`,
                            onClick: () => setLockAspectRatio(!lockAspectRatio),
                            children: lockAspectRatio ? "🔒 Locked" : "🔓 Free"
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute -left-2 -top-2 w-4 h-4 bg-white border-2 border-cyan-500 rounded-sm cursor-nw-resize pointer-events-auto hover:bg-cyan-500 hover:border-white transition-colors",
                            onMouseDown: (e) => handleTextHandleMouseDown(e, "nw")
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute -right-2 -top-2 w-4 h-4 bg-white border-2 border-cyan-500 rounded-sm cursor-ne-resize pointer-events-auto hover:bg-cyan-500 hover:border-white transition-colors",
                            onMouseDown: (e) => handleTextHandleMouseDown(e, "ne")
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute -left-2 -bottom-2 w-4 h-4 bg-white border-2 border-cyan-500 rounded-sm cursor-sw-resize pointer-events-auto hover:bg-cyan-500 hover:border-white transition-colors",
                            onMouseDown: (e) => handleTextHandleMouseDown(e, "sw")
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute -right-2 -bottom-2 w-4 h-4 bg-white border-2 border-cyan-500 rounded-sm cursor-se-resize pointer-events-auto hover:bg-cyan-500 hover:border-white transition-colors",
                            onMouseDown: (e) => handleTextHandleMouseDown(e, "se")
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute left-1/2 -translate-x-1/2 -top-2 w-6 h-4 bg-white border-2 border-cyan-500 rounded-sm cursor-n-resize pointer-events-auto hover:bg-cyan-500 hover:border-white transition-colors",
                            onMouseDown: (e) => handleTextHandleMouseDown(e, "n")
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute left-1/2 -translate-x-1/2 -bottom-2 w-6 h-4 bg-white border-2 border-cyan-500 rounded-sm cursor-s-resize pointer-events-auto hover:bg-cyan-500 hover:border-white transition-colors",
                            onMouseDown: (e) => handleTextHandleMouseDown(e, "s")
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute top-1/2 -translate-y-1/2 -left-2 w-4 h-6 bg-white border-2 border-cyan-500 rounded-sm cursor-w-resize pointer-events-auto hover:bg-cyan-500 hover:border-white transition-colors",
                            onMouseDown: (e) => handleTextHandleMouseDown(e, "w")
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute top-1/2 -translate-y-1/2 -right-2 w-4 h-6 bg-white border-2 border-cyan-500 rounded-sm cursor-e-resize pointer-events-auto hover:bg-cyan-500 hover:border-white transition-colors",
                            onMouseDown: (e) => handleTextHandleMouseDown(e, "e")
                          }
                        )
                      ]
                    }
                  ),
                  showShapeClipHandles && shapeClipBounds && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "div",
                    {
                      className: "absolute pointer-events-none",
                      style: {
                        left: shapeClipBounds.x,
                        top: shapeClipBounds.y,
                        width: shapeClipBounds.width,
                        height: shapeClipBounds.height
                      },
                      children: [
                        selectedShapeClip.type !== "svg" && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 border-2 border-green-500 pointer-events-none" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-green-500/80 rounded-full flex items-center justify-center cursor-move pointer-events-auto hover:bg-green-500 transition-colors",
                            onMouseDown: handleShapeClipMouseDown,
                            title: "Drag to move shape",
                            children: /* @__PURE__ */ jsxRuntimeExports.jsx(Move, { size: 14, className: "text-white" })
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          ToolcraftButton,
                          {
                            label: lockAspectRatio ? "Unlock aspect ratio" : "Lock aspect ratio",
                            variant: "ghost",
                            className: `absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 text-[10px] rounded pointer-events-auto transition-colors ${lockAspectRatio ? "bg-green-500 text-white" : "bg-background-tertiary text-text-secondary border border-border hover:bg-background-elevated"}`,
                            onClick: () => setLockAspectRatio(!lockAspectRatio),
                            children: lockAspectRatio ? "🔒 Locked" : "🔓 Free"
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute -left-2 -top-2 w-4 h-4 bg-white border-2 border-green-500 rounded-sm cursor-nw-resize pointer-events-auto hover:bg-green-500 hover:border-white transition-colors",
                            onMouseDown: (e) => handleShapeHandleMouseDown(e, "nw")
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute -right-2 -top-2 w-4 h-4 bg-white border-2 border-green-500 rounded-sm cursor-ne-resize pointer-events-auto hover:bg-green-500 hover:border-white transition-colors",
                            onMouseDown: (e) => handleShapeHandleMouseDown(e, "ne")
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute -left-2 -bottom-2 w-4 h-4 bg-white border-2 border-green-500 rounded-sm cursor-sw-resize pointer-events-auto hover:bg-green-500 hover:border-white transition-colors",
                            onMouseDown: (e) => handleShapeHandleMouseDown(e, "sw")
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute -right-2 -bottom-2 w-4 h-4 bg-white border-2 border-green-500 rounded-sm cursor-se-resize pointer-events-auto hover:bg-green-500 hover:border-white transition-colors",
                            onMouseDown: (e) => handleShapeHandleMouseDown(e, "se")
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute left-1/2 -translate-x-1/2 -top-2 w-6 h-4 bg-white border-2 border-green-500 rounded-sm cursor-n-resize pointer-events-auto hover:bg-green-500 hover:border-white transition-colors",
                            onMouseDown: (e) => handleShapeHandleMouseDown(e, "n")
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute left-1/2 -translate-x-1/2 -bottom-2 w-6 h-4 bg-white border-2 border-green-500 rounded-sm cursor-s-resize pointer-events-auto hover:bg-green-500 hover:border-white transition-colors",
                            onMouseDown: (e) => handleShapeHandleMouseDown(e, "s")
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute top-1/2 -translate-y-1/2 -left-2 w-4 h-6 bg-white border-2 border-green-500 rounded-sm cursor-w-resize pointer-events-auto hover:bg-green-500 hover:border-white transition-colors",
                            onMouseDown: (e) => handleShapeHandleMouseDown(e, "w")
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute top-1/2 -translate-y-1/2 -right-2 w-4 h-6 bg-white border-2 border-green-500 rounded-sm cursor-e-resize pointer-events-auto hover:bg-green-500 hover:border-white transition-colors",
                            onMouseDown: (e) => handleShapeHandleMouseDown(e, "e")
                          }
                        )
                      ]
                    }
                  ),
                  showSubtitleOverlay && subtitleBounds && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "div",
                    {
                      className: "absolute pointer-events-none",
                      style: {
                        left: subtitleBounds.x,
                        top: subtitleBounds.y,
                        width: subtitleBounds.width,
                        height: subtitleBounds.height
                      },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 border-2 border-yellow-500 rounded-lg pointer-events-none animate-pulse" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute -top-6 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-yellow-500 rounded text-[10px] font-medium text-black whitespace-nowrap", children: "Subtitle Selected - Edit in Inspector" })
                      ]
                    }
                  ),
                  !cropMode && !isPlaying && activeGraphicClips.map((clip) => {
                    if (clip.type === "svg") return null;
                    if (clip.id === selectedShapeClipId) return null;
                    if (clip.id !== hoveredGraphicClipId) return null;
                    const bounds = getGraphicClipDisplayBounds(clip);
                    if (!bounds) return null;
                    return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "div",
                      {
                        className: "absolute pointer-events-none z-10",
                        style: {
                          left: bounds.x,
                          top: bounds.y,
                          width: bounds.width,
                          height: bounds.height
                        },
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 border-2 border-dashed border-white/80 rounded-sm" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "div",
                            {
                              "aria-hidden": "true",
                              className: "absolute -top-6 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-black/70 rounded text-[10px] text-white whitespace-nowrap",
                              children: "Click to select"
                            }
                          )
                        ]
                      },
                      clip.id
                    );
                  })
                ]
              }
            )
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: `border-t border-border transition-all duration-300 ${isMaximized || isFullscreen ? "absolute bottom-0 left-0 right-0 z-50 bg-bg-1 backdrop-blur-sm" : "z-20 bg-bg-1"}`,
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "div",
                {
                  className: "h-1.5 bg-bg-2 cursor-pointer group hover:h-2.5 transition-all relative",
                  onClick: handleScrubClick,
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "div",
                    {
                      className: "h-full bg-accent relative pointer-events-none shadow-glow",
                      style: { width: `${progressPercentage}%` },
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity transform scale-0 group-hover:scale-100 duration-100 border border-black/20" })
                    }
                  )
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-12 px-4 flex items-center gap-3", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center gap-2", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-mono text-[13px] tabular-nums tracking-tight font-medium", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-fg-2", children: formatTime(playheadPosition) }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-fg-muted mx-1.5", children: "/" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-fg-muted", children: formatTime(actualEndTime) })
                ] }) }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-4 mx-auto", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    ToolcraftIconButton,
                    {
                      label: "Skip back 5s",
                      icon: /* @__PURE__ */ jsxRuntimeExports.jsx(SkipBack, { size: 18 }),
                      variant: "ghost",
                      size: "sm",
                      onClick: handleSkipBack,
                      className: "w-8 h-8 grid place-items-center rounded-md text-fg-2 hover:bg-hover hover:text-fg transition-colors"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    ToolcraftIconButton,
                    {
                      label: playbackLockedReason ?? (isPlaying ? "Pause" : "Play"),
                      icon: isPlaying ? /* @__PURE__ */ jsxRuntimeExports.jsx(Pause, { size: 18, fill: "currentColor" }) : playbackLockedReason ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 18, className: "animate-spin" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Play, { size: 18, fill: "currentColor", className: "ml-0.5" }),
                      variant: "ghost",
                      size: "md",
                      onClick: () => {
                        togglePlayback();
                      },
                      isDisabled: Boolean(playbackLockedReason),
                      className: `w-10 h-10 rounded-full flex items-center justify-center transition-all ${playbackLockedReason ? "bg-bg-2 text-fg-muted cursor-not-allowed" : "bg-bg-2 text-fg hover:bg-bg-3"}`
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    ToolcraftIconButton,
                    {
                      label: "Skip forward 5s",
                      icon: /* @__PURE__ */ jsxRuntimeExports.jsx(SkipForward, { size: 18 }),
                      variant: "ghost",
                      size: "sm",
                      onClick: handleSkipForward,
                      className: "w-8 h-8 grid place-items-center rounded-md text-fg-2 hover:bg-hover hover:text-fg transition-colors"
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-1.5 items-center", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    ToolcraftIconButton,
                    {
                      label: isMuted ? "Unmute" : "Mute",
                      icon: isMuted ? /* @__PURE__ */ jsxRuntimeExports.jsx(VolumeX, { size: 16 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Volume2, { size: 16 }),
                      variant: "ghost",
                      size: "sm",
                      onClick: () => setIsMuted(!isMuted),
                      className: `w-[34px] h-[34px] grid place-items-center rounded-[7px] transition-colors ${isMuted ? "bg-bg-2 text-status-error" : "bg-bg-2 text-fg-2 hover:text-fg hover:bg-bg-3"}`
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      ToolcraftButton,
                      {
                        label: "Aspect ratio",
                        variant: "ghost",
                        onClick: () => setShowAspectMenu(!showAspectMenu),
                        className: "flex items-center gap-1.5 rounded-[7px] bg-bg-2 px-[11px] py-[7px] text-[12px] font-medium text-fg-2 hover:bg-bg-3 hover:text-fg transition-colors",
                        children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Proportions, { size: 12 }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: aspectLabelFor(settings.width, settings.height) })
                        ] })
                      }
                    ),
                    showAspectMenu && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "div",
                        {
                          className: "fixed inset-0 z-40",
                          onClick: () => setShowAspectMenu(false)
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute bottom-full mb-1 left-1/2 -translate-x-1/2 bg-bg-elev border border-border rounded-md shadow-md py-1 z-50 min-w-[120px]", children: ASPECT_PRESETS.map((opt) => {
                        const isActive = settings.width === opt.width && settings.height === opt.height;
                        return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          ToolcraftButton,
                          {
                            label: `${opt.label} ${opt.width} by ${opt.height}`,
                            variant: "ghost",
                            onClick: () => {
                              void updateSettings({
                                width: opt.width,
                                height: opt.height
                              });
                              setShowAspectMenu(false);
                            },
                            className: `w-full px-3 py-1.5 text-[11px] font-mono text-left hover:bg-hover transition-colors flex items-center justify-between gap-3 ${isActive ? "text-accent" : "text-fg-2"}`,
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: opt.label }),
                              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-fg-3 text-[10px]", children: [
                                opt.width,
                                "×",
                                opt.height
                              ] })
                            ]
                          },
                          opt.label
                        );
                      }) })
                    ] })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      ToolcraftButton,
                      {
                        label: "Playback quality",
                        variant: "ghost",
                        onClick: () => setShowQualityMenu(!showQualityMenu),
                        className: "rounded-[7px] bg-bg-2 px-[11px] py-[7px] text-[12px] font-medium text-fg-2 hover:bg-bg-3 hover:text-fg transition-colors",
                        children: PREVIEW_QUALITY_OPTIONS.find((o) => o.value === playbackQuality)?.label ?? "Auto"
                      }
                    ),
                    showQualityMenu && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "div",
                        {
                          className: "fixed inset-0 z-40",
                          onClick: () => setShowQualityMenu(false)
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute bottom-full mb-1 left-1/2 -translate-x-1/2 bg-bg-elev border border-border rounded-md shadow-md py-1 z-50 min-w-[80px]", children: PREVIEW_QUALITY_OPTIONS.map((opt) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                        ToolcraftButton,
                        {
                          label: opt.label,
                          variant: "ghost",
                          onClick: () => {
                            setPlaybackQuality(opt.value);
                            setShowQualityMenu(false);
                          },
                          className: `w-full px-3 py-1.5 text-[11px] font-mono text-left hover:bg-hover transition-colors ${playbackQuality === opt.value ? "text-accent" : "text-fg-2"}`,
                          children: opt.label
                        },
                        opt.value
                      )) })
                    ] })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      ToolcraftButton,
                      {
                        label: "Preview Zoom",
                        variant: "ghost",
                        onClick: () => setShowZoomMenu(!showZoomMenu),
                        className: "flex items-center gap-1.5 rounded-[7px] bg-bg-2 px-[11px] py-[7px] text-[12px] font-medium text-fg-2 hover:bg-bg-3 hover:text-fg transition-colors",
                        children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(ZoomIn, { size: 12 }),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                            Math.round(zoomLevel * 100),
                            "%"
                          ] })
                        ] })
                      }
                    ),
                    showZoomMenu && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "div",
                        {
                          className: "fixed inset-0 z-40",
                          onClick: () => setShowZoomMenu(false)
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute bottom-full mb-1 left-1/2 -translate-x-1/2 bg-bg-elev border border-border rounded-md shadow-md py-1 z-50 min-w-[80px]", children: ZOOM_OPTIONS.map((opt) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                        ToolcraftButton,
                        {
                          label: opt.label,
                          variant: "ghost",
                          onClick: () => {
                            setZoomLevel(opt.value);
                            setShowZoomMenu(false);
                          },
                          className: `w-full px-3 py-1.5 text-[11px] font-mono text-left hover:bg-hover transition-colors ${zoomLevel === opt.value ? "text-accent" : "text-fg-2"}`,
                          children: opt.label
                        },
                        opt.value
                      )) })
                    ] })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    ToolcraftIconButton,
                    {
                      label: "Canvas snapping",
                      icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Magnet, { size: 16 }),
                      variant: "ghost",
                      size: "sm",
                      "aria-pressed": canvasSnappingEnabled,
                      onClick: () => {
                        setCanvasSnappingEnabled((enabled) => !enabled);
                        setCanvasSnapGuides({ x: null, y: null });
                      },
                      className: `w-[34px] h-[34px] grid place-items-center rounded-[7px] transition-colors ${canvasSnappingEnabled ? "bg-accent-soft text-accent" : "bg-bg-2 text-fg-2 hover:text-fg hover:bg-bg-3"}`
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    ToolcraftIconButton,
                    {
                      label: "Composition grid",
                      icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Move, { size: 16 }),
                      variant: "ghost",
                      size: "sm",
                      "aria-pressed": showCompositionGrid,
                      onClick: () => setShowCompositionGrid((visible) => !visible),
                      className: `w-[34px] h-[34px] grid place-items-center rounded-[7px] transition-colors ${showCompositionGrid ? "bg-accent-soft text-accent" : "bg-bg-2 text-fg-2 hover:text-fg hover:bg-bg-3"}`
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    ToolcraftIconButton,
                    {
                      label: "Title and action safe margins",
                      icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Proportions, { size: 16 }),
                      variant: "ghost",
                      size: "sm",
                      "aria-pressed": showSafeMargins,
                      onClick: () => setShowSafeMargins((visible) => !visible),
                      className: `w-[34px] h-[34px] grid place-items-center rounded-[7px] transition-colors ${showSafeMargins ? "bg-accent-soft text-accent" : "bg-bg-2 text-fg-2 hover:text-fg hover:bg-bg-3"}`
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    ToolcraftIconButton,
                    {
                      label: isFullscreen ? "Exit Full Screen" : "Full Screen",
                      icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Monitor, { size: 16 }),
                      variant: "ghost",
                      size: "sm",
                      onClick: handleFullscreen,
                      className: `w-[34px] h-[34px] grid place-items-center rounded-[7px] transition-colors ${isFullscreen ? "bg-accent-soft text-accent" : "bg-bg-2 text-fg-2 hover:text-fg hover:bg-bg-3"}`
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    ToolcraftIconButton,
                    {
                      label: isMaximized ? "Restore Size" : "Maximize Preview",
                      icon: isMaximized ? /* @__PURE__ */ jsxRuntimeExports.jsx(Minimize2, { size: 16 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Maximize2, { size: 16 }),
                      variant: "ghost",
                      size: "sm",
                      onClick: handleMaximize,
                      className: `w-[34px] h-[34px] grid place-items-center rounded-[7px] transition-colors ${isMaximized ? "bg-accent-soft text-accent" : "bg-bg-2 text-fg-2 hover:text-fg hover:bg-bg-3"}`
                    }
                  )
                ] })
              ] })
            ]
          }
        )
      ]
    }
  );
};

export { Preview, Preview as default };
