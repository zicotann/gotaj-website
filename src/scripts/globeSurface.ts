// Globe surface: the lit sphere, solid land with real coastlines, and a fine grain of
// dots over the land. Drawn with WebGL so tens of thousands of dots stay smooth. Where
// WebGL is missing, a plainer version is drawn on a 2D canvas.
//
// land-mask.png is Natural Earth 1:50m land (public domain) as an equirectangular
// 1440x720 image, white for land.
import maskUrl from '../assets/land-mask.png?url';
import { project, type Rotation, type Vec3 } from './globe';

export const RADIUS = 0.4; // globe radius as a share of the canvas width

const DOT_SPACING = 2.5; // CSS px between dots at the centre of the globe

type Mask = { width: number; height: number; land: (v: Vec3) => boolean };

const loadMask = async (): Promise<{ image: HTMLImageElement; mask: Mask }> => {
  const image = new Image();
  image.src = maskUrl;
  await image.decode();
  const { naturalWidth: width, naturalHeight: height } = image;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0);
  const { data } = ctx.getImageData(0, 0, width, height);
  const land = (v: Vec3) => {
    const x = Math.min(width - 1, Math.floor((Math.atan2(v.x, v.z) / (2 * Math.PI) + 0.5) * width));
    const y = Math.min(height - 1, Math.floor((0.5 - Math.asin(v.y) / Math.PI) * height));
    return data[(y * width + x) * 4] > 127;
  };
  return { image, mask: { width, height, land } };
};

// Dots sit on a sunflower spiral, nudged a little: evenly spaced everywhere, with no rows
// or columns to read as pixels.
const landDots = (total: number, mask: Mask): number[] => {
  const golden = Math.PI * (3 - Math.sqrt(5));
  const jitter = 0.9 / Math.sqrt(total);
  const out: number[] = [];
  for (let i = 0; i < total; i += 1) {
    const y = Math.max(-1, Math.min(1, 1 - (2 * i + 1) / total + (Math.random() - 0.5) * jitter));
    const r = Math.sqrt(1 - y * y);
    const a = i * golden + ((Math.random() - 0.5) * jitter) / Math.max(r, 0.05);
    const v = { x: r * Math.sin(a), y, z: r * Math.cos(a) };
    if (mask.land(v)) out.push(v.x, v.y, v.z, Math.random());
  }
  return out;
};

const LIGHT = 'normalize(vec3(-0.55, 0.62, 0.56))';

const SPHERE_VS = `
attribute vec2 corner;
varying vec2 p;
uniform float radius;
void main() {
  p = corner / (2.0 * radius);
  gl_Position = vec4(corner, 0.0, 1.0);
}`;

const SPHERE_FS = `
precision highp float;
varying vec2 p;
uniform sampler2D mask;
uniform vec4 turn; // cos yaw, sin yaw, cos pitch, sin pitch
uniform float px;  // one device pixel, in globe radii
const vec3 WARM = vec3(0.93, 0.52, 0.36);

float grain(vec2 c) { return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  float d = length(p);
  vec3 light = ${LIGHT};
  float side = max(dot(p / max(d, 0.001), normalize(light.xy)), 0.0);

  // soft air glow outside the lit edge
  float air = exp(-(max(d, 1.0) - 1.0) * 17.0) * (0.05 + 0.3 * side * side) * smoothstep(1.24, 1.05, d);
  vec4 glow = vec4(WARM * air, air * 0.6);

  float inside = 1.0 - smoothstep(1.0 - px, 1.0 + px, d);
  if (inside <= 0.0) { gl_FragColor = glow; return; }

  vec3 n = vec3(p, sqrt(max(0.0, 1.0 - d * d)));
  float lit = smoothstep(-0.35, 1.0, dot(n, light));

  // undo the turn to find this pixel on the map
  float y = n.y * turn.z + n.z * turn.w;
  float z1 = -n.y * turn.w + n.z * turn.z;
  float x = n.x * turn.x - z1 * turn.y;
  float z = n.x * turn.y + z1 * turn.x;
  vec2 uv = vec2(atan(x, z) / 6.2831853 + 0.5, 0.5 - asin(clamp(y, -1.0, 1.0)) / 3.1415927);
  float land = smoothstep(0.35, 0.65, texture2D(mask, uv).r);

  vec3 sea = mix(vec3(0.075, 0.043, 0.03), vec3(0.29, 0.165, 0.12), lit);
  vec3 soil = mix(vec3(0.17, 0.11, 0.08), vec3(0.4, 0.27, 0.2), lit);
  vec3 color = mix(sea, soil, land);

  float rim = pow(1.0 - n.z, 3.0);
  color += WARM * rim * side * 0.42;
  color += (grain(gl_FragCoord.xy) - 0.5) * 0.035;

  gl_FragColor = mix(glow, vec4(color, 1.0), inside);
}`;

const DOT_VS = `
attribute vec4 dot_; // position on the globe, then a random number
uniform vec4 turn;
uniform float radius;
uniform float size;
varying vec4 tint;
varying float soft;
void main() {
  float x = dot_.x * turn.x + dot_.z * turn.y;
  float z1 = -dot_.x * turn.y + dot_.z * turn.x;
  float y = dot_.y * turn.z - z1 * turn.w;
  float z = dot_.y * turn.w + z1 * turn.z;
  float lit = smoothstep(-0.35, 1.0, dot(vec3(x, y, z), ${LIGHT}));
  float s = size * mix(0.75, 1.0, max(z, 0.0)) * mix(0.8, 1.2, dot_.w);
  float a = smoothstep(0.0, 0.3, z) * mix(0.35, 0.95, lit) * mix(0.65, 1.0, fract(dot_.w * 7.0));
  tint = vec4(mix(vec3(0.5, 0.37, 0.29), vec3(0.8, 0.63, 0.5), lit), a);
  soft = 1.0 / s;
  gl_PointSize = s + 1.0;
  gl_Position = z > 0.0 ? vec4(x * 2.0 * radius, y * 2.0 * radius, 0.0, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}`;

const DOT_FS = `
precision mediump float;
varying vec4 tint;
varying float soft;
void main() {
  float a = tint.a * (1.0 - smoothstep(0.5 - soft, 0.5, length(gl_PointCoord - 0.5)));
  gl_FragColor = vec4(tint.rgb * a, a);
}`;

const link = (gl: WebGLRenderingContext, vs: string, fs: string): WebGLProgram => {
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Globe shader failed to link');
  return program;
};

export type Surface = { resize: (size: number, dpr: number) => void; draw: (rotation: Rotation) => void };

const webglSurface = (canvas: HTMLCanvasElement, gl: WebGLRenderingContext, image: HTMLImageElement, mask: Mask): Surface => {
  const sphere = link(gl, SPHERE_VS, SPHERE_FS);
  const dots = link(gl, DOT_VS, DOT_FS);

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const dotBuffer = gl.createBuffer();

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const at = (program: WebGLProgram, name: string) => gl.getUniformLocation(program, name);
  const corner = gl.getAttribLocation(sphere, 'corner');
  const dot = gl.getAttribLocation(dots, 'dot_');
  const u = {
    sphereTurn: at(sphere, 'turn'),
    sphereRadius: at(sphere, 'radius'),
    px: at(sphere, 'px'),
    dotTurn: at(dots, 'turn'),
    dotRadius: at(dots, 'radius'),
    dotSize: at(dots, 'size'),
  };

  let count = 0;
  let builtFor = 0;
  let width = 0;
  let scale = 1;

  return {
    resize(size, dpr) {
      width = size;
      scale = dpr;
      canvas.width = canvas.height = Math.round(size * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      // keep the same spacing on screen at any globe size
      if (Math.abs(size - builtFor) < builtFor * 0.08) return;
      builtFor = size;
      const total = Math.round((4 * Math.PI * (size * RADIUS) ** 2) / DOT_SPACING ** 2);
      const data = new Float32Array(landDots(total, mask));
      count = data.length / 4;
      gl.bindBuffer(gl.ARRAY_BUFFER, dotBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    },
    draw({ yaw, pitch }) {
      const turn = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)] as const;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(sphere);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.enableVertexAttribArray(corner);
      gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
      gl.uniform4f(u.sphereTurn, ...turn);
      gl.uniform1f(u.sphereRadius, RADIUS);
      gl.uniform1f(u.px, 1 / (width * scale * RADIUS));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.useProgram(dots);
      gl.bindBuffer(gl.ARRAY_BUFFER, dotBuffer);
      gl.enableVertexAttribArray(dot);
      gl.vertexAttribPointer(dot, 4, gl.FLOAT, false, 0, 0);
      gl.uniform4f(u.dotTurn, ...turn);
      gl.uniform1f(u.dotRadius, RADIUS);
      gl.uniform1f(u.dotSize, 1.55 * scale);
      gl.drawArrays(gl.POINTS, 0, count);
    },
  };
};

const flatSurface = (canvas: HTMLCanvasElement, mask: Mask): Surface => {
  const ctx = canvas.getContext('2d')!;
  const data = landDots(24000, mask);
  let width = 0;
  return {
    resize(size, dpr) {
      width = size;
      canvas.width = canvas.height = Math.round(size * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    },
    draw(rotation) {
      const c = width / 2;
      const r = width * RADIUS;
      const body = ctx.createRadialGradient(c - r * 0.4, c - r * 0.45, 0, c, c, r * 1.2);
      body.addColorStop(0, '#54362a');
      body.addColorStop(1, '#1d110c');
      ctx.clearRect(0, 0, width, width);
      ctx.beginPath();
      ctx.arc(c, c, r, 0, Math.PI * 2);
      ctx.fillStyle = body;
      ctx.fill();
      ctx.fillStyle = 'rgba(224, 204, 182, 0.85)';
      const s = r * 0.0105;
      for (let i = 0; i < data.length; i += 4) {
        const p = project({ x: data[i], y: data[i + 1], z: data[i + 2] }, rotation);
        if (p.z > 0.04) ctx.fillRect(c + p.x * r - s / 2, c + p.y * r - s / 2, s, s);
      }
    },
  };
};

/** `onReset` runs if the graphics card drops the page and the surface has to be rebuilt. */
export const createSurface = async (canvas: HTMLCanvasElement, onReset: () => void): Promise<Surface> => {
  const { image, mask } = await loadMask();
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false });
  if (!gl) return flatSurface(canvas, mask);

  const surface = webglSurface(canvas, gl, image, mask);
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => {
    Object.assign(surface, webglSurface(canvas, gl, image, mask));
    onReset();
  });
  return surface;
};
