// Камера-рельстер: әр қадамға позиция, бағыт нүктесі, көру бұрышы және қисаю беріледі; арасы сплайн.
import * as THREE from 'three';
const lerp = (a, b, t) => a + (b - a) * t;

// keys: [{ pos:[x,y,z], look:[x,y,z], fov, roll }] — қадам санына тең болуы керек
export function createRig(camera, keys) {
  const N = keys.length;
  const pCurve = new THREE.CatmullRomCurve3(keys.map(k => new THREE.Vector3(...k.pos)), false, 'catmullrom', 0.5);
  const lCurve = new THREE.CatmullRomCurve3(keys.map(k => new THREE.Vector3(...(k.look ?? [0, 0, 0]))), false, 'catmullrom', 0.5);
  const p = new THREE.Vector3(), l = new THREE.Vector3();
  return {
    // f — қадам индексі (0…N-1, бөлшек болуы мүмкін); extra: қосымша ығысу (тышқан параллаксы)
    apply(f, extra = null) {
      const t = N > 1 ? Math.max(0, Math.min(1, f / (N - 1))) : 0;
      pCurve.getPoint(t, p); lCurve.getPoint(t, l);
      if (extra) p.add(extra);
      camera.position.copy(p);
      camera.lookAt(l);
      const i = Math.min(N - 2, Math.floor(f)), r = Math.max(0, Math.min(1, f - i));
      const a = keys[Math.max(0, i)], b = keys[Math.min(N - 1, i + 1)];
      const fov = lerp(a.fov ?? 35, b.fov ?? 35, r), roll = lerp(a.roll ?? 0, b.roll ?? 0, r);
      if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
      if (roll) camera.rotateZ(roll);
    }
  };
}
