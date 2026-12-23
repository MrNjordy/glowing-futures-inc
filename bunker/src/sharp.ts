import Phaser from 'phaser';
import { quietFor } from './timing';

// How the game is drawn on a phone, and on a computer whose screen has several dots to a px.
// On anything else none of this is used, and everything is drawn just as it always was.
//
// - Sharpness: such a screen has several dots to each page px. The picture is drawn with
//   up to two dots to a px (what the rooms' own art holds at a phone's zoom). Everything in
//   the game still counts in page px: only the last step, where the graphics card is told
//   which part of the screen to draw on, is scaled up.
// - Light: the lamps are added up once a frame in a small picture of the light alone, and
//   everything lit takes its light from that, instead of adding up ten lamps for every dot
//   of everything drawn. It follows Phaser's own sums, so it looks the same.
// - Brightness (src/screen.ts) is a last wash over the picture, instead of the page
//   filtering all of it every frame.
// - If it can't keep up, the picture is drawn a step less sharp, and if that doesn't
//   help (so it wasn't the drawing), it goes back and stays.
//
// ?sharp=1..3 sets the sharpness and leaves it there (?sharp=1 is how it used to be drawn).

const asked = Number(new URLSearchParams(location.search).get('sharp')) || 0;
const pixels = ['px', 'player'].some((k) => new URLSearchParams(location.search).has(k)); // (the pixel look has its own grid)

const small = (w: number, h: number) => Math.min(w, h) <= 600;
/** A phone: a small screen that can be touched. (Some phones say they have a mouse too, and some browsers disguise the screen's size, so either sign will do.) */
export const phone = navigator.maxTouchPoints > 0
  && (small(screen.width, screen.height) || (matchMedia('(hover: none) and (pointer: coarse)').matches && small(innerWidth, innerHeight)));

/** How to make a canvas that will be read back: on a phone, fetching it from the graphics card holds everything up, so it's kept out of there. */
export const forReading: CanvasRenderingContext2DSettings | undefined = phone ? { willReadFrequently: true } : undefined;

const MOST = 2, STEP = 0.8, LEAST = 1;
let sharp = pixels ? 1 : asked ? Phaser.Math.Clamp(asked, 0.5, 3) : Math.max(1, Math.min(MOST, devicePixelRatio));
/** Dots drawn to each page px. */
export const sharpness = () => sharp;

let wash = 1;
/** Brightness, 1 as drawn; false if the page has to do it itself. */
export function setWash(v: number) { if (phone) wash = v; return phone; }

/** Before the game is made: phones' graphics cards take "medium" precision at its word, which is too coarse to place the dots of a big picture, or a lamp's light. */
export function setupShaders() {
  if (!phone || !window.WebGLRenderingContext) return;
  const P = WebGLRenderingContext.prototype, source = P.shaderSource;
  P.shaderSource = function (s, text) {
    const fine = this.getShaderPrecisionFormat(this.FRAGMENT_SHADER, this.HIGH_FLOAT);
    source.call(this, s, fine && fine.precision > 0 ? text.replace('precision mediump float', 'precision highp float') : text);
  };
}

/** Once the game is ready, before its first room. */
export function setupSharpness(game: Phaser.Game) {
  if (!phone && sharp === 1) return;
  const r = game.renderer as Phaser.Renderer.WebGL.WebGLRenderer;
  if (!r.gl) return;
  scaleUp(game, r);
  const lights = r.pipelines;
  lights.remove('Light2D');
  lights.add('Light2D', new SoftLight(game));
  // Phaser asks whether each new picture can be drawn on, and the answer only comes once the
  // graphics card has caught up: felt at every doorway. They're all plain ones, which always can.
  r.gl.checkFramebufferStatus = () => r.gl.FRAMEBUFFER_COMPLETE;
  // The wash: the picture times something (up to 2).
  const gl = r.gl, up = r.addBlendMode([gl.DST_COLOR, gl.ONE], gl.FUNC_ADD), down = r.addBlendMode([gl.ZERO, gl.SRC_COLOR], gl.FUNC_ADD);
  r.on(Phaser.Renderer.Events.POST_RENDER, () => {
    if (wash === 1) return;
    const v = Math.round(255 * (wash > 1 ? Math.min(1, wash - 1) : wash));
    const p = r.pipelines.setMulti() as Phaser.Renderer.WebGL.Pipelines.MultiPipeline;
    r.setBlendMode(wash > 1 ? up : down);
    p.drawFillRect(0, 0, r.width + 1, r.height + 1, (v << 16) | (v << 8) | v, 1);
    r.flush(); r.setBlendMode(0);
  });
  if (!asked && !pixels) keepUp(game);
}

// ---------- sharpness ----------

let refit = () => {};

function scaleUp(game: Phaser.Game, r: Phaser.Renderer.WebGL.WebGLRenderer) {
  const { gl } = r, { canvas } = game;
  let onScreen = true; // (not into a picture of a room, or the light)
  const kx = () => canvas.width / r.width, ky = () => canvas.height / r.height;
  const bind = gl.bindFramebuffer.bind(gl), view = gl.viewport.bind(gl), cut = gl.scissor.bind(gl);
  gl.bindFramebuffer = (t, f) => { onScreen = !f; bind(t, f); };
  gl.viewport = (x, y, w, h) => onScreen ? view(Math.round(x * kx()), Math.round(y * ky()), Math.round(w * kx()), Math.round(h * ky())) : view(x, y, w, h);
  gl.scissor = (x, y, w, h) => {
    if (!onScreen) return cut(x, y, w, h);
    const x0 = Math.floor(x * kx()), y0 = Math.floor(y * ky());
    cut(x0, y0, Math.ceil((x + w) * kx()) - x0, Math.ceil((y + h) * ky()) - y0);
  };
  // Phaser measures up from the bottom of the canvas: in page px too.
  Object.defineProperty(gl, 'drawingBufferHeight', { configurable: true, get: () => r.height });
  refit = () => {
    const { width, height } = game.scale.baseSize;
    if (!width || !height) return;
    canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
    canvas.width = Math.round(width * sharp); canvas.height = Math.round(height * sharp);
    r.resize(width, height);
  };
  // (Phaser has just made the canvas one dot to a px.)
  game.scale.on(Phaser.Scale.Events.RESIZE, refit);
  refit();
}

// ---------- keeping up ----------

const SLOW = 20.5; // ms a frame: under about 49 a second

function keepUp(game: Phaser.Game) {
  let last = 0, took: number[] = [], before = 0, was = 0, done = false, hold = performance.now() + 3000;
  game.events.on(Phaser.Core.Events.PRE_STEP, () => {
    const now = performance.now(), ms = now - last;
    last = now;
    // Not while a room is being made ready, or just after coming back to the page.
    if (done || ms > 250 || !quietFor(600)) { if (ms > 250) { took = []; hold = now + 1000; } return; }
    if (now < hold) return;
    took.push(ms);
    if (took.length < 90) return;
    took.sort((a, b) => a - b);
    const usual = took.slice(0, 80).reduce((a, b) => a + b, 0) / 80; // (leaving out the odd hitch)
    took = [];
    if (was && usual > before * 0.93) { sharp = was; done = true; } // no better for it
    else if (usual <= SLOW || sharp <= LEAST) { was = 0; return; }
    else { was = sharp; before = usual; sharp = Math.max(LEAST, sharp * STEP); }
    // Before this frame is drawn, so nothing flashes.
    hold = now + 500; refit();
  });
}

// ---------- light ----------

const CELL = 6; // page px to a dot of the light's picture
const VERT = `precision highp float;
attribute vec2 at;
varying vec2 p;
void main() { p = at * 0.5 + 0.5; gl_Position = vec4(at, 0.0, 1.0); }`;
/** The lamps over the screen: the same sums as Phaser's Light2D for something flat, in the room's own px. */
const sums = (n: number) => `precision highp float;
uniform vec4 uView;            // left, bottom, width, height (up is minus)
uniform vec3 uAmbient;
uniform vec4 uLamp[${n}];      // x, y, radius, intensity
uniform vec3 uTint[${n}];
uniform float uLift, uTop;
uniform int uCount;
varying vec2 p;
void main() {
  vec3 sum = uAmbient;
  vec2 at = vec2(uView.x + p.x * uView.z, uView.y - p.y * uView.w);
  for (int i = 0; i < ${n}; i++) {
    if (i >= uCount) break;
    vec2 d = uLamp[i].xy - at;
    float far = dot(d, d) + uLift * uLift;
    sum += uTint[i] * (uLift * inversesqrt(far) * uLamp[i].w * clamp(1.0 - far / (uLamp[i].z * uLamp[i].z), 0.0, 1.0));
  }
  gl_FragColor = vec4(sum / uTop, 1.0);
}`;
const LIT = (top: number) => `precision highp float;
uniform vec2 uOne;             // one over the size of what's being drawn on, in its dots
uniform sampler2D uMainSampler;
uniform sampler2D uNormSampler; // (here: the light's picture)
varying vec2 outTexCoord;
varying float outTintEffect;
varying vec4 outTint;
void main() {
  vec4 texel = vec4(outTint.bgr * outTint.a, outTint.a);
  vec4 t = texture2D(uMainSampler, outTexCoord), c = t * texel;
  if (outTintEffect == 1.0) c.rgb = mix(t.rgb, texel.rgb, t.a);
  else if (outTintEffect == 2.0) c = texel;
  gl_FragColor = vec4(c.rgb * texture2D(uNormSampler, gl_FragCoord.xy * uOne).rgb * ${top.toFixed(1)}, c.a);
}`;

type Manager = { active: boolean; ambientColor: { r: number; g: number; b: number }; getLights(c: Phaser.Cameras.Scene2D.Camera): { light: Phaser.GameObjects.Light }[] };

class SoftLight extends Phaser.Renderer.WebGL.Pipelines.LightPipeline {
  private own?: { program: WebGLProgram; tri: WebGLBuffer; tex: WebGLTexture; fb: WebGLFramebuffer; at: Record<string, WebGLUniformLocation | null>; half: number; w: number; h: number };
  private map = { webGLTexture: null as WebGLTexture | null };
  private many: number;
  private lamp: Float32Array; private tone: Float32Array;

  constructor(game: Phaser.Game) {
    const gl = (game.renderer as Phaser.Renderer.WebGL.WebGLRenderer).gl;
    // Finer steps of light if the card can; else 256 of them, up to four times full.
    super({ game, name: 'Light2D', fragShader: LIT(SoftLight.half(gl) ? 1 : 4) } as Phaser.Types.Renderer.WebGL.WebGLPipelineConfig);
    this.many = (game.renderer.config as unknown as { maxLights: number }).maxLights;
    this.lamp = new Float32Array(this.many * 4); this.tone = new Float32Array(this.many * 3);
    game.canvas.addEventListener('webglcontextlost', () => { this.own = undefined; });
  }
  /** Half floats, smoothed, and able to be drawn on. */
  private static half(gl: WebGLRenderingContext) { return SoftLight.fine ??= SoftLight.tryHalf(gl); }
  private static fine?: number;
  private static tryHalf(gl: WebGLRenderingContext) {
    const ext = gl.getExtension('OES_texture_half_float');
    if (!ext || !gl.getExtension('OES_texture_half_float_linear') || !gl.getExtension('EXT_color_buffer_half_float')) return 0;
    const tex = gl.createTexture()!, fb = gl.createFramebuffer()!, had = gl.getParameter(gl.TEXTURE_BINDING_2D) as WebGLTexture | null;
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 4, 4, 0, gl.RGBA, ext.HALF_FLOAT_OES, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, had); gl.deleteTexture(tex); gl.deleteFramebuffer(fb);
    return ok ? ext.HALF_FLOAT_OES : 0;
  }

  private make() {
    const { gl } = this, half = SoftLight.half(gl);
    const program = gl.createProgram()!;
    for (const [kind, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, sums(this.many)]] as const) {
      const s = gl.createShader(kind)!; gl.shaderSource(s, text); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error('[bunker] light: ' + gl.getShaderInfoLog(s));
      gl.attachShader(program, s);
    }
    gl.bindAttribLocation(program, 0, 'at'); gl.linkProgram(program);
    const tri = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, tri); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at: Record<string, WebGLUniformLocation | null> = {};
    for (const u of ['uView', 'uAmbient', 'uLamp', 'uTint', 'uLift', 'uTop', 'uCount']) at[u] = gl.getUniformLocation(program, u);
    const tex = gl.createTexture()!, fb = gl.createFramebuffer()!;
    this.map.webGLTexture = tex;
    return this.own = { program, tri, tex, fb, at, half, w: 0, h: 0 };
  }

  /** Before a camera draws: the light over what it shows. */
  onRender(scene: Phaser.Scene, camera: Phaser.Cameras.Scene2D.Camera) {
    const lm = (scene.sys as unknown as { lights?: Manager }).lights, on = this as unknown as { lightsActive: boolean };
    on.lightsActive = !!lm?.active;
    if (!lm?.active) return;
    const { gl, renderer } = this, r = renderer as Phaser.Renderer.WebGL.WebGLRenderer;
    const target = (r as unknown as { currentFramebuffer: { webGLFramebuffer: WebGLFramebuffer } | null }).currentFramebuffer;
    const list = lm.getLights(camera), n = list.length, m = camera.worldView;
    list.forEach(({ light: l }, i) => {
      this.lamp.set([l.x, l.y, l.radius, l.intensity], i * 4); this.tone.set([l.color.r, l.color.g, l.color.b], i * 3);
    });

    r.pipelines.clear();
    const o = this.own ?? this.make(), w = Math.max(8, Math.ceil(r.width / CELL)), h = Math.max(8, Math.ceil(r.height / CELL));
    gl.activeTexture(gl.TEXTURE0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, o.fb);
    if (o.w !== w || o.h !== h) {
      o.w = w; o.h = h;
      gl.bindTexture(gl.TEXTURE_2D, o.tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, o.half || gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.tex, 0);
    }
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.viewport(0, 0, w, h); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.STENCIL_TEST); gl.disable(gl.BLEND);
    gl.useProgram(o.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, o.tri); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform4f(o.at.uView, m.x, m.y + m.height, m.width, m.height);
    gl.uniform3f(o.at.uAmbient, lm.ambientColor.r, lm.ambientColor.g, lm.ambientColor.b);
    gl.uniform4fv(o.at.uLamp, this.lamp); gl.uniform3fv(o.at.uTint, this.tone);
    // (How high the lamps hang, as Phaser has it: a twentieth of the screen's short side.)
    gl.uniform1f(o.at.uLift, Math.min(this.width, this.height) * 0.05);
    gl.uniform1f(o.at.uTop, o.half ? 1 : 4); gl.uniform1i(o.at.uCount, n);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target?.webGLFramebuffer ?? null);
    gl.enable(gl.SCISSOR_TEST);
    r.pipelines.rebind();

    this.set1i('uMainSampler', 0); this.set1i('uNormSampler', 1);
    const s = target ? 1 : 0;
    this.set2f('uOne', 1 / (s ? r.width : r.canvas.width), 1 / (s ? r.height : r.canvas.height));
  }
  /** Nothing here has bumps of its own: the light's picture goes where those would. */
  getNormalMap() { return this.map as unknown as Phaser.Renderer.WebGL.Wrappers.WebGLTextureWrapper; }
  setNormalMapRotation() { /* (flat) */ }
}
