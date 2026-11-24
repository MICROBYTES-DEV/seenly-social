class Canvas2DFallbackRenderer {
  type = "canvas2d";
  canvas;
  ctx = null;
  width;
  height;
  deviceLostCallbacks = [];
  layers = [];
  pendingEffects = /* @__PURE__ */ new WeakMap();
  constructor(config) {
    this.width = config.width;
    this.height = config.height;
    this.canvas = new OffscreenCanvas(config.width, config.height);
  }
  async initialize() {
    try {
      this.ctx = this.canvas.getContext("2d");
      return this.ctx !== null;
    } catch {
      return false;
    }
  }
  isSupported() {
    return true;
  }
  destroy() {
    this.ctx = null;
    this.deviceLostCallbacks = [];
    this.layers = [];
  }
  beginFrame() {
    if (!this.ctx) return;
    this.ctx.clearRect(0, 0, this.width, this.height);
    this.layers = [];
  }
  renderLayer(layer) {
    this.layers.push(layer);
  }
  async endFrame() {
    if (!this.ctx) {
      throw new Error("Canvas2D context not initialized");
    }
    for (const layer of this.layers) {
      await this.renderLayerToCanvas(layer);
    }
    return createImageBitmap(this.canvas);
  }
  async renderLayerToCanvas(layer) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const { transform, opacity, borderRadius } = layer;
    let image;
    if (layer.texture instanceof ImageBitmap) {
      image = layer.texture;
    } else {
      return;
    }
    ctx.save();
    ctx.globalAlpha = opacity * transform.opacity;
    const effects = this.pendingEffects.get(image) ?? layer.effects;
    ctx.filter = buildCanvasFilter(effects);
    ctx.globalCompositeOperation = resolveCompositeOperation(effects);
    const centerX = this.width / 2 + transform.position.x;
    const centerY = this.height / 2 + transform.position.y;
    ctx.translate(centerX, centerY);
    ctx.rotate(transform.rotation * Math.PI / 180);
    ctx.scale(transform.scale.x, transform.scale.y);
    const drawX = -image.width * transform.anchor.x;
    const drawY = -image.height * transform.anchor.y;
    if (borderRadius > 0) {
      ctx.beginPath();
      this.roundRect(
        ctx,
        drawX,
        drawY,
        image.width,
        image.height,
        borderRadius
      );
      ctx.clip();
    }
    ctx.drawImage(image, drawX, drawY);
    ctx.restore();
  }
  roundRect(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + width - r, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + r);
    ctx.lineTo(x + width, y + height - r);
    ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    ctx.lineTo(x + r, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
  createTextureFromImage(image) {
    return image;
  }
  releaseTexture(_texture) {
  }
  applyEffects(texture, effects) {
    if (texture instanceof ImageBitmap) {
      this.pendingEffects.set(
        texture,
        effects.filter((effect) => effect.enabled)
      );
    }
    return texture;
  }
  onDeviceLost(callback) {
    this.deviceLostCallbacks.push(callback);
  }
  async recreateDevice() {
    return true;
  }
  resize(width, height) {
    this.width = width;
    this.height = height;
    this.canvas.width = width;
    this.canvas.height = height;
  }
  getMemoryUsage() {
    return this.width * this.height * 4;
  }
  getDevice() {
    return null;
  }
}
function readNumber(value, fallback) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}
function buildCanvasFilter(effects) {
  const filters = [];
  for (const effect of effects) {
    if (!effect.enabled) continue;
    const params = effect.params;
    switch (effect.type) {
      case "brightness":
        filters.push(`brightness(${1 + readNumber(params.value, 0) / 100})`);
        break;
      case "contrast":
        filters.push(`contrast(${readNumber(params.value, 1)})`);
        break;
      case "saturation":
        filters.push(`saturate(${readNumber(params.value, 1)})`);
        break;
      case "grayscale":
        filters.push(`grayscale(${readNumber(params.amount, 1)})`);
        break;
      case "sepia":
        filters.push(`sepia(${readNumber(params.amount, 1)})`);
        break;
      case "invert":
        filters.push(`invert(${readNumber(params.amount, 1)})`);
        break;
      case "hue":
        filters.push(`hue-rotate(${readNumber(params.rotation, 0)}deg)`);
        break;
      case "blur":
        filters.push(`blur(${Math.max(0, readNumber(params.radius, 0))}px)`);
        break;
      case "shadow":
        filters.push(
          `drop-shadow(${readNumber(params.offsetX, 0)}px ${readNumber(params.offsetY, 0)}px ${Math.max(0, readNumber(params.blur, 0))}px ${typeof params.color === "string" ? params.color : "#000000"})`
        );
        break;
    }
  }
  return filters.length > 0 ? filters.join(" ") : "none";
}
function resolveCompositeOperation(effects) {
  const blend = effects.find((effect) => effect.enabled && effect.type === "blend");
  const mode = blend?.params.mode;
  if (typeof mode !== "string" || mode === "normal") return "source-over";
  if (mode === "add" || mode === "linear-dodge") return "lighter";
  const supported = /* @__PURE__ */ new Set([
    "multiply",
    "screen",
    "overlay",
    "darken",
    "lighten",
    "color-dodge",
    "color-burn",
    "hard-light",
    "soft-light",
    "difference",
    "exclusion",
    "hue",
    "saturation",
    "color",
    "luminosity"
  ]);
  return supported.has(mode) ? mode : "source-over";
}

export { Canvas2DFallbackRenderer };
