// Interactive globe in the "Global footprint" section. globeSurface draws the planet on
// one canvas; routes, pins and labels go on a second one over it. The
// market list beside it is plain HTML and offers the same choices by keyboard.
import { HUB, PARTNERS, type NetworkNode } from '../data/exportNetwork';
import { focusRotation, project, shortestYawDelta, slerp, toVector, type Rotation, type Vec3 } from './globe';
import { createSurface, RADIUS, type Surface } from './globeSurface';

const DEG = Math.PI / 180;
const ARC_STEPS = 48;
const PITCH_LIMIT = 82 * DEG;
const AUTO_SPIN = 0.000055; // radians per millisecond
const FOCUS_MS = 720;
const HOME: Rotation = focusRotation(HUB.lon, 14); // hub in view, tilted to show Asia and Europe

const COLOR = {
  route: 'rgba(255, 190, 158, 0.72)',
  routeActive: '#ffffff',
  pin: '#ffb594',
  pinActive: '#ffffff',
  hub: '#94c784',
  label: '#f3e9df',
  halo: '#1a0f0a',
};

const hubVector = toVector(HUB.lon, HUB.lat);

const nameCount = (name: string) => PARTNERS.filter((n) => n.name === name).length;

// Each arc is sampled once; only the projection changes per frame.
const routes = PARTNERS.map((node) => {
  const end = toVector(node.lon, node.lat);
  const angle = Math.acos(Math.min(1, hubVector.x * end.x + hubVector.y * end.y + hubVector.z * end.z));
  const lift = 0.04 + 0.17 * (angle / Math.PI); // longer routes rise higher, never past the canvas
  const points: Vec3[] = [];
  for (let i = 0; i <= ARC_STEPS; i += 1) {
    const t = i / ARC_STEPS;
    const v = slerp(hubVector, end, t);
    const h = 1 + lift * Math.sin(Math.PI * t);
    points.push({ x: v.x * h, y: v.y * h, z: v.z * h });
  }
  // two US pins share a name, so those also show the region
  const label = nameCount(node.name) > 1 ? `${node.name}, ${node.region}` : node.name;
  return { node, end, points, label };
});

type Box = { x1: number; y1: number; x2: number; y2: number };
type Hit = { node: NetworkNode; x: number; y: number; box?: Box };

export function initNetworkGlobe(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>('[data-net-stage]')!;
  const canvas = root.querySelector<HTMLCanvasElement>('[data-net-canvas]')!;
  const planet = root.querySelector<HTMLCanvasElement>('[data-net-planet]')!;
  const list = root.querySelector<HTMLElement>('[data-net-list]')!;
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-net-market]')];
  const cards = [...root.querySelectorAll<HTMLElement>('[data-net-card]')];
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  let surface: Surface | null = null;
  let size = 0;
  let rotation: Rotation = { ...HOME };
  let selected: string | null = null;
  let hovered: string | null = null;
  let resting = false; // pointer or keyboard focus on the globe holds the spin
  let onScreen = false;
  let frame = 0;
  let last = 0;
  let glide: { from: Rotation; yaw: number; pitch: number; start: number } | null = null;
  let hits: Hit[] = [];

  /* ---------- Drawing ---------- */

  const traceRoute = (points: Vec3[], r: number, c: number) => {
    ctx.beginPath();
    let drawing = false;
    for (const v of points) {
      const p = project(v, rotation);
      // hidden only while it is both behind the globe and inside its outline
      if (p.z <= 0 && p.x * p.x + p.y * p.y <= 1) {
        drawing = false;
        continue;
      }
      if (drawing) ctx.lineTo(c + p.x * r, c + p.y * r);
      else ctx.moveTo(c + p.x * r, c + p.y * r);
      drawing = true;
    }
  };

  const dot = (x: number, y: number, r: number, fill: string) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  };

  const draw = (now: number) => {
    const c = size / 2;
    const r = size * RADIUS;
    const isActive = (id: string) => id === selected || id === hovered;

    ctx.clearRect(0, 0, size, size);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    surface?.draw(rotation);

    // routes, the active one last so it sits on top
    for (const route of [...routes].sort((a, b) => Number(isActive(a.node.id)) - Number(isActive(b.node.id)))) {
      const active = isActive(route.node.id);
      traceRoute(route.points, r, c);
      ctx.strokeStyle = active ? COLOR.routeActive : COLOR.route;
      ctx.lineWidth = active ? 2.2 : 1.15;
      if (active && !reduced.matches) {
        ctx.setLineDash([7, 6]);
        ctx.lineDashOffset = -now * 0.02; // runs outward from Malaysia
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // pins
    hits = [];
    for (const { node, end } of routes) {
      const p = project(end, rotation);
      if (p.z <= 0.02) continue;
      const x = c + p.x * r;
      const y = c + p.y * r;
      const active = isActive(node.id);
      ctx.globalAlpha = active ? 1 : 0.6 + 0.4 * p.z;
      dot(x, y, active ? 6.4 : 5, COLOR.halo);
      dot(x, y, active ? 5 : 3.7, active ? COLOR.pinActive : COLOR.pin);
      ctx.globalAlpha = 1;
      hits.push({ node, x, y });
    }

    // Malaysia
    const h = project(hubVector, rotation);
    const hx = c + h.x * r;
    const hy = c + h.y * r;
    if (h.z > 0) {
      if (!reduced.matches) {
        const t = (now % 2400) / 2400;
        ctx.beginPath();
        ctx.arc(hx, hy, 6 + 15 * t, 0, Math.PI * 2);
        ctx.globalAlpha = 0.8 * (1 - t);
        ctx.strokeStyle = COLOR.hub;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      dot(hx, hy, 7.5, COLOR.halo);
      dot(hx, hy, 6, COLOR.hub);
    }

    // Labels: Malaysia, then the active market, then list order. A label that would
    // overlap one already placed is left out.
    const placed: Box[] = [];
    const font = size < 420 ? 11 : 12.5;
    ctx.font = `600 ${font}px Inter, system-ui, sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = COLOR.halo;

    const label = (text: string, x: number, y: number, fill: string): Box | undefined => {
      const w = ctx.measureText(text).width;
      for (const side of x < c ? [1, -1] : [-1, 1]) {
        const x1 = side === 1 ? x + 11 : x - 11 - w;
        const box = { x1: x1 - 3, y1: y - font * 0.75, x2: x1 + w + 3, y2: y + font * 0.75 };
        if (box.x1 < 0 || box.x2 > size) continue;
        if (placed.some((b) => box.x1 < b.x2 && box.x2 > b.x1 && box.y1 < b.y2 && box.y2 > b.y1)) continue;
        placed.push(box);
        ctx.strokeText(text, x1, y);
        ctx.fillStyle = fill;
        ctx.fillText(text, x1, y);
        return box;
      }
      return undefined;
    };

    if (h.z > 0.15) label(HUB.name, hx, hy, COLOR.hub);
    for (const route of [...routes].sort((a, b) => Number(isActive(b.node.id)) - Number(isActive(a.node.id)))) {
      const hit = hits.find((i) => i.node === route.node);
      if (!hit || project(route.end, rotation).z < 0.25) continue;
      hit.box = label(route.label, hit.x, hit.y, isActive(route.node.id) ? '#ffffff' : COLOR.label);
    }
  };

  /* ---------- Loop: runs only while on screen; with reduced motion, only on change ---------- */

  const tick = (now: number) => {
    frame = 0;
    const dt = Math.min(64, now - last);
    last = now;
    if (glide) {
      const t = reduced.matches ? 1 : Math.min(1, Math.max(0, now - glide.start) / FOCUS_MS);
      const eased = 1 - (1 - t) ** 3;
      rotation = { yaw: glide.from.yaw + glide.yaw * eased, pitch: glide.from.pitch + glide.pitch * eased };
      if (t === 1) glide = null;
    } else if (!selected && !hovered && !resting && !reduced.matches) {
      rotation.yaw += dt * AUTO_SPIN;
    }
    draw(now);
    if (glide || !reduced.matches) schedule();
  };

  const schedule = () => {
    if (!frame && onScreen && size) frame = requestAnimationFrame(tick);
  };

  const glideTo = (target: Rotation) => {
    glide = {
      from: { ...rotation },
      yaw: shortestYawDelta(rotation.yaw, target.yaw),
      pitch: target.pitch - rotation.pitch,
      start: performance.now(),
    };
    schedule();
  };

  /* ---------- Selection ---------- */

  const select = (id: string | null) => {
    selected = id;
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.netMarket === id)));
    cards.forEach((card) => (card.hidden = card.dataset.netCard !== id));
    const node = PARTNERS.find((n) => n.id === id);
    glideTo(node ? focusRotation(node.lon, node.lat) : HOME);
  };

  const hover = (id: string | null) => {
    if (hovered === id) return;
    hovered = id;
    schedule();
  };

  buttons.forEach((button) => {
    const id = button.dataset.netMarket!;
    button.addEventListener('click', () => {
      select(selected === id ? null : id);
      // on phones the globe sits above the list; bring it back if it scrolled away
      if (selected && stage.getBoundingClientRect().top < 0) {
        stage.scrollIntoView({ block: 'start', behavior: reduced.matches ? 'auto' : 'smooth' });
      }
    });
    button.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && hover(id));
    button.addEventListener('pointerleave', () => hover(null));
  });

  const close = () => {
    const button = buttons.find((b) => b.dataset.netMarket === selected);
    select(null);
    button?.focus({ preventScroll: true });
  };

  cards.forEach((card) => card.querySelector('[data-net-close]')!.addEventListener('click', close));
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && selected) close();
  });

  /* ---------- Pointer and keyboard on the globe ---------- */

  let drag: { id: number; x: number; y: number; moved: number } | null = null;

  const hitAt = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const reach = e.pointerType === 'mouse' ? 12 : 22;
    const near = hits
      .map((h) => ({ h, d: Math.hypot(h.x - x, h.y - y) }))
      .filter((i) => i.d <= reach)
      .sort((a, b) => a.d - b.d)[0];
    const labelled = hits.find((h) => h.box && x >= h.box.x1 && x <= h.box.x2 && y >= h.box.y1 && y <= h.box.y2);
    return (near?.h ?? labelled)?.node;
  };

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || drag) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
    canvas.setPointerCapture(e.pointerId);
    glide = null;
    resting = true;
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!drag) {
      if (e.pointerType !== 'mouse') return;
      const node = hitAt(e);
      hover(node?.id ?? null);
      canvas.style.cursor = node ? 'pointer' : '';
      return;
    }
    if (e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    if (drag.moved < 5) return;
    // the surface follows the pointer at any globe size
    const speed = 1 / (size * RADIUS);
    rotation = {
      yaw: rotation.yaw + dx * speed,
      pitch: Math.min(PITCH_LIMIT, Math.max(-PITCH_LIMIT, rotation.pitch + dy * speed)),
    };
    schedule();
  });

  canvas.addEventListener('pointerup', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const clicked = drag.moved < 5;
    drag = null;
    if (e.pointerType !== 'mouse') resting = false;
    const node = clicked ? hitAt(e) : undefined;
    if (!node) return;
    select(node.id);
    // show the matching row without moving the page
    const row = buttons.find((b) => b.dataset.netMarket === node.id)!;
    list.scrollTop += row.getBoundingClientRect().top - list.getBoundingClientRect().top - 8;
  });

  // the browser took the gesture over, e.g. to scroll the page on a phone
  canvas.addEventListener('pointercancel', () => {
    drag = null;
    resting = false;
  });

  canvas.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse') resting = true;
  });
  canvas.addEventListener('pointerleave', () => {
    if (drag) return;
    resting = false;
    hover(null);
  });

  canvas.addEventListener('keydown', (e) => {
    const step = 8 * DEG;
    const move: Record<string, [number, number]> = {
      ArrowLeft: [step, 0],
      ArrowRight: [-step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    const m = move[e.key];
    if (!m) return;
    e.preventDefault();
    glide = null;
    resting = true;
    rotation = {
      yaw: rotation.yaw + m[0],
      pitch: Math.min(PITCH_LIMIT, Math.max(-PITCH_LIMIT, rotation.pitch + m[1])),
    };
    schedule();
  });
  canvas.addEventListener('blur', () => (resting = false));

  /* ---------- Size and visibility ---------- */

  const fit = () => {
    size = canvas.clientWidth;
    if (!size) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    surface?.resize(size, dpr);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(performance.now()); // resizing clears the canvas, so repaint at once
    schedule();
  };
  new ResizeObserver(fit).observe(canvas);

  createSurface(planet, fit).then((s) => {
    surface = s;
    fit();
    planet.classList.add('is-ready');
  });

  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (!onScreen) {
      cancelAnimationFrame(frame);
      frame = 0;
      return;
    }
    last = performance.now();
    schedule();
  }).observe(canvas);

  document.fonts?.ready.then(schedule);
  reduced.addEventListener('change', schedule);
}
