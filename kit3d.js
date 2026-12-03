// Сахналарға арналған ортақ «премиум» материалдар мен көмекшілер (шыны, металл, жарқырау, түтіктер).
import * as THREE from 'three';
import { mat, label, fade, clamp01, seg, smooth, lerp } from './core3d.js';

export { THREE };

/* ---------- Материалдар ---------- */
// Жартылай мөлдір шыны: ортаның шағылысуымен ғана «қымбат» көрінеді
export const glass = (color, opacity = 0.28, o = {}) => mat(THREE.MeshPhysicalMaterial, {
  color, opacity, roughness: o.roughness ?? 0.08, metalness: o.metalness ?? 0.05,
  clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: o.env ?? 1.3,
  emissive: o.emissive ?? color, emissiveIntensity: o.ei ?? 0.12, side: o.side ?? THREE.FrontSide, depthWrite: false
});
export const metal = (color = 0x1b262c, o = {}) => mat(THREE.MeshStandardMaterial, {
  color, roughness: o.roughness ?? 0.42, metalness: o.metalness ?? 0.72, opacity: o.opacity ?? 1, envMapIntensity: o.env ?? 1
});
// Жарқыраған (bloom алатын) бет: g > 1 — HDR
export const glowing = (color, g = 1.5, opacity = 1) => {
  const m = mat(THREE.MeshBasicMaterial, { color, opacity, depthWrite: false });
  m.color.multiplyScalar(g);
  return m;
};
export const lineMat = (color, opacity = 0.5) => mat(THREE.LineBasicMaterial, { color, opacity, depthWrite: false });

/* ---------- Математика ---------- */
export const bump = (f, k, w = 0.5) => clamp01(1 - Math.abs(f - k) / w);
export const ramp = (f, a, b) => smooth(seg(f, a, b));
export const hash = (i, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
export const rad = THREE.MathUtils.degToRad;

/* ---------- Геометрия көмекшілері ---------- */
// Екі нүктені жоғары көтерілген доғамен қосатын қисық
export function arcCurve(a, b, lift = 0.8) {
  const mid = new THREE.Vector3((a.x + b.x) / 2, Math.max(a.y, b.y) + lift, (a.z + b.z) / 2);
  return new THREE.CatmullRomCurve3([a.clone(), mid, b.clone()]);
}
// Жіңішке түтік; draw(mesh, k) арқылы біртіндеп сызылады
export function tube(curve, r, material, seg = 48) {
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, seg, r, 6, false), material);
  m.userData.total = m.geometry.index.count;
  return m;
}
export function draw(mesh, k) {
  const n = Math.floor(mesh.userData.total * clamp01(k) / 3) * 3;
  mesh.geometry.setDrawRange(0, n);
  mesh.visible = n > 0;
}
export function ringLine(r, color, opacity = 0.5, seg = 128) {
  const pts = [];
  for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)); }
  return new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), lineMat(color, opacity));
}

/* ---------- Жазулар: step маңында көрінеді ---------- */
export function stepLabels(parent) {
  const list = [];
  return {
    // step — қадам нөмірі немесе [a, b] аралығы; opt: true (бекітпеу) немесе { noPin, parent }
    add(step, html, pos, cls = 'min', color, opt = false) {
      const o = typeof opt === 'object' ? opt : { noPin: opt };
      const l = label(html, cls);
      l.position.set(pos[0], pos[1], pos[2]);
      if (!o.noPin && !Array.isArray(step) && pos[1] >= 1.3 && Math.abs(pos[0]) < 1.2) l.userData.pinTop = true;   // жоғарыдағы тақырып жазу кадрда бекітіледі
      if (color) l.element.style.setProperty('--c', color);
      (o.parent || parent).add(l);
      list.push({ l, step });
      return l;
    },
    update(f) {
      list.forEach(({ l, step }) => {
        const v = Array.isArray(step) ? clamp01(Math.min(f - (step[0] - 0.42), (step[1] + 0.42) - f) * 2.4) : clamp01(1 - Math.abs(f - step) * 2.4);
        fade(l, v);
      });
    }
  };
}

// Қадамдар арасында S.form-ды жүргізу: таймлайн (k-1 → k)
export function formTimeline(tl, S, K, D, steps) {
  for (let k = 1; k < steps; k++) tl.add(S, { form: [k - 1, k], duration: D, ease: 'inOutSine' }, K(k - 1));
}
export { lerp, clamp01, seg, smooth, fade, mat, label };
