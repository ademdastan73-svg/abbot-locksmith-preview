// Abbot Houston Locksmith — pirinç silindir kesiti.
// Kaydırma ilerlemesi p (0..1): anahtar girer, pimler kesme hattına oturur, göbek döner.
import * as THREE from "three";
import { RoomEnvironment } from "./vendor/three/addons/RoomEnvironment.js";

const cv = document.getElementById("lock");
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
R.setPixelRatio(Math.min(devicePixelRatio, 2));
R.toneMapping = THREE.ACESFilmicToneMapping;
R.toneMappingExposure = 1.05;
R.outputColorSpace = THREE.SRGBColorSpace;
R.localClippingEnabled = true;

const S = new THREE.Scene();
const pm = new THREE.PMREMGenerator(R);
S.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
S.environmentIntensity = 0.55;
const C = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

// ışık: verandanın sıcak ışığı + soğuk gece dolgusu
const key = new THREE.DirectionalLight(0xffc27a, 2.4); key.position.set(4, 6, 8); S.add(key);
const rim = new THREE.DirectionalLight(0x7f9cff, 0.9); rim.position.set(-7, 2, -4); S.add(rim);
const glow = new THREE.PointLight(0xffb547, 0, 9, 1.6); glow.position.set(0, 1, 2.2); S.add(glow);
S.add(new THREE.HemisphereLight(0x3a3550, 0x0b0907, 0.5));

// kesit: z>0 tarafı kesilir, içi görünür
const cut = [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.0)];

const M = {
  brass: new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 1, roughness: 0.3, clippingPlanes: cut, side: THREE.DoubleSide }),
  brassIn: new THREE.MeshStandardMaterial({ color: 0x8a6a2a, metalness: 1, roughness: 0.45, clippingPlanes: cut, side: THREE.DoubleSide }),
  plug: new THREE.MeshStandardMaterial({ color: 0xd8b25a, metalness: 1, roughness: 0.26, clippingPlanes: cut, side: THREE.DoubleSide }),
  steel: new THREE.MeshStandardMaterial({ color: 0xc4c8d0, metalness: 1, roughness: 0.22 }),
  spring: new THREE.MeshStandardMaterial({ color: 0x9aa0aa, metalness: 1, roughness: 0.35 }),
  keyM: new THREE.MeshStandardMaterial({ color: 0xd9d4c4, metalness: 1, roughness: 0.2 }),
  shear: new THREE.MeshBasicMaterial({ color: 0xffb547, transparent: true, opacity: 0.0 }),
};

const root = new THREE.Group(); S.add(root);
const LEN = 6.4, X0 = -3.2, PR = 1.0;           // göbek uzunluğu, başlangıç, yarıçap
const PX = [-2.1, -1.05, 0, 1.05, 2.1];          // pim konumları
const KL = [0.62, 0.95, 0.5, 1.12, 0.78];         // anahtar pimi boyları
const DL = 0.95, PRAD = 0.22, TOP = 3.55;         // sürücü pim boyu, pim yarıçapı, kule tavanı
const REST = -0.42;                              // anahtarsız iken anahtar piminin dibi

// gövde: yarım boru + kule (arka duvar, bölmeler, tavan)
const shell = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.62, LEN, 64, 1, true), M.brass);
shell.rotation.z = Math.PI / 2; root.add(shell);
const shellIn = new THREE.Mesh(new THREE.CylinderGeometry(PR + 0.02, PR + 0.02, LEN, 64, 1, true), M.brassIn);
shellIn.rotation.z = Math.PI / 2; root.add(shellIn);
const back = new THREE.Mesh(new THREE.BoxGeometry(5.6, TOP - 1.2, 0.4), M.brassIn);
back.position.set(0, (TOP + 1.2) / 2, -0.52); root.add(back);
for (let i = 0; i <= PX.length; i++) {
  const x = i === 0 ? -2.8 : i === PX.length ? 2.8 : (PX[i - 1] + PX[i]) / 2;
  const w = i === 0 || i === PX.length ? 0.3 : 0.5;
  const d = new THREE.Mesh(new THREE.BoxGeometry(w, TOP - 1.25, 1.2), M.brass);
  d.position.set(x, (TOP + 1.25) / 2, 0); root.add(d);
}
const cap = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.28, 1.2), M.brass);
cap.position.set(0, TOP + 0.14, 0); root.add(cap);
// ön flanş
const fl = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 1.95, 0.32, 64), M.brass);
fl.rotation.z = Math.PI / 2; fl.position.x = LEN / 2 + 0.16; root.add(fl);

// kesme hattı (ince amber çizgi, kilit açılınca parlar)
const shearLine = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.025, 0.02), M.shear);
shearLine.position.set(0, PR, 0.62); root.add(shearLine);

// göbek grubu (döner): göbek + anahtar + anahtar pimleri
const plugG = new THREE.Group(); root.add(plugG);
const plug = new THREE.Mesh(new THREE.CylinderGeometry(PR, PR, LEN, 64), M.plug);
plug.rotation.z = Math.PI / 2; plugG.add(plug);

// anahtar: profil kenarı pimlerin altında kesik
const CUT = KL.map(l => PR - l);                  // pim i altındaki anahtar üst yüksekliği
const BLADE_BOT = -0.55;
function keyTopAt(lx) {                           // anahtar-yerel x için üst kenar
  const pts = [[-2.75, BLADE_BOT + 0.25]];
  PX.forEach((x, i) => { pts.push([x - 0.22, CUT[i]]); pts.push([x + 0.22, CUT[i]]); });
  pts.push([3.0, 0.32]);
  if (lx <= pts[0][0]) return -9;
  for (let i = 1; i < pts.length; i++) if (lx <= pts[i][0]) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
    return ay + (by - ay) * (lx - ax) / (bx - ax);
  }
  return 0.32;
}
const ks = new THREE.Shape();
ks.moveTo(-2.75, BLADE_BOT);
for (let x = -2.75; x <= 3.0001; x += 0.025) ks.lineTo(x, keyTopAt(x + 1e-4) === -9 ? BLADE_BOT + 0.25 : keyTopAt(x + 1e-4));
ks.lineTo(3.4, 0.32); ks.lineTo(3.4, BLADE_BOT); ks.closePath();
const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(ks, { depth: 0.2, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), M.keyM);
blade.position.z = -0.1;
// anahtar başı (yuvarlak, delikli)
const bowS = new THREE.Shape(); bowS.absarc(0, 0, 1.15, 0, Math.PI * 2);
const hole = new THREE.Path(); hole.absarc(0.35, 0, 0.32, 0, Math.PI * 2, true); bowS.holes.push(hole);
const bow = new THREE.Mesh(new THREE.ExtrudeGeometry(bowS, { depth: 0.24, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 48 }), M.keyM);
bow.position.set(4.45, -0.1, -0.12);
const keyG = new THREE.Group(); keyG.add(blade, bow); plugG.add(keyG);

// pimler + yaylar
const pins = PX.map((x, i) => {
  const kp = new THREE.Mesh(new THREE.CylinderGeometry(PRAD, PRAD, KL[i], 32), new THREE.MeshStandardMaterial({ color: 0xe0b860, metalness: 1, roughness: 0.25, emissive: 0xffa330, emissiveIntensity: 0 }));
  // uç konik
  const tip = new THREE.Mesh(new THREE.ConeGeometry(PRAD, 0.18, 32), kp.material);
  tip.rotation.x = Math.PI; tip.position.y = -KL[i] / 2 - 0.09; kp.add(tip);
  const dp = new THREE.Mesh(new THREE.CylinderGeometry(PRAD, PRAD, DL, 32), M.steel);
  const pts = []; for (let t = 0; t <= 1; t += 1 / 160) pts.push(new THREE.Vector3(Math.cos(t * Math.PI * 2 * 7) * 0.17, t, Math.sin(t * Math.PI * 2 * 7) * 0.17));
  const sp = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 320, 0.028, 8), M.spring);
  root.add(dp, sp); plugG.add(kp);
  return { x, kp, dp, sp, L: KL[i], y: REST };
});

// ---------- durum ----------
const QP = new URLSearchParams(location.search);
let P = +(QP.get('p') || 0), PT = P, act = +(QP.get('s') ?? -1), mx = 0, my = 0, smx = 0, smy = 0;
const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

function layout() {
  const w = cv.clientWidth, h = cv.clientHeight;
  R.setSize(w, h, false); C.aspect = w / h; C.updateProjectionMatrix();
}
addEventListener("resize", layout); layout();
addEventListener("pointermove", e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });

function frame(t) {
  requestAnimationFrame(frame);
  P += (PT - P) * 0.12;
  smx += (mx - smx) * 0.05; smy += (my - smy) * 0.05;
  const narrow = innerWidth < 820;

  const rot = ease(cl((P - 0.76) / 0.16));
  // anahtar: 0.06–0.72 arası girer
  const ki = ease(cl((P - 0.06) / 0.66));
  const off = (1 - ki) * 4.8;                    // anahtar x kayması (+ dışarı)
  keyG.position.x = off;
  // pimler anahtar profilinin üstünde yürür
  pins.forEach((p, i) => {
    const lx = p.x - off;
    const top = keyTopAt(lx);
    const targetBot = Math.max(REST, top);
    p.y += (targetBot - p.y) * 0.5;
    const kpTop = p.y + p.L;
    p.kp.position.set(p.x, p.y + p.L / 2 + 0.0, 0);
    // sürücü pim anahtar piminin üstünde (göbek dönünce gövdede kalır)
    p.dp.position.set(p.x, (rot > 0.02 ? PR : kpTop) + DL / 2, 0);
    const sBot = p.dp.position.y + DL / 2, sLen = Math.max(0.2, TOP - sBot);
    p.sp.position.set(p.x, sBot, 0); p.sp.scale.set(1, sLen, 1);
    const set = Math.abs(kpTop - PR) < 0.02 && ki > 0.98;
    const on = (i <= act) || P > 0.8;
    p.kp.material.emissiveIntensity += (((set || on) && ki > 0.2 ? (i === act ? 0.9 : 0.35) : 0) - p.kp.material.emissiveIntensity) * 0.1;
  });

  // göbek döner: 0.76–0.92
  plugG.rotation.x = -rot * Math.PI / 2;
  M.shear.opacity += ((P > 0.72 ? 0.9 : 0.18) - M.shear.opacity) * 0.08;
  glow.intensity = 6 * ease(cl((P - 0.8) / 0.2));

  // kamera
  const pull = ease(cl((P - 0.86) / 0.14));
  const base = narrow ? 27 : 23;
  C.position.set(1.4 + smx * 1.6 - pull * 0.8, 2.6 - smy * 1.0 + pull * 0.4, base + pull * 2);
  C.lookAt(1.0, 1.0, 0);
  root.rotation.y = -0.22 + Math.sin(t / 2600) * 0.03 + pull * 0.12;
  root.rotation.x = 0.06;
  root.position.x = narrow ? 0 : 0;
  R.render(S, C);
}
requestAnimationFrame(frame);

window.__lock = {
  setP(v) { if (!QP.has('p')) PT = cl(v); },
  setStep(i) { if (!QP.has('s')) act = i; },
};
