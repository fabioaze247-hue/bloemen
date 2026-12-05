
const W = 569,
  H = 932,
  TAU = Math.PI * 2,
  V3 = (x, y, z) => new THREE.Vector3(x, y, z);

const cv = document.getElementById('c');
const wrap = document.getElementById('w');
const cap = document.getElementById('cap');

const renderer = new THREE.WebGLRenderer({
  canvas: cv,
  antialias: true
});

renderer.setClearColor(0x000000);
renderer.outputEncoding = THREE.sRGBEncoding;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, W / H, 0.1, 100);

camera.position.set(0, 0, 28.5);

function fit() {
  const S = Math.min(innerWidth / W, innerHeight / H);

  wrap.style.width = cv.style.width = W * S + 'px';
  wrap.style.height = cv.style.height = H * S + 'px';

  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setSize(W * S, H * S, false);

  cap.style.fontSize = 28 * S + 'px';
}

addEventListener('resize', fit);
fit();

function R(a) {
  return function () {
    a |= 0;
    a = a + 0x6D2B79F5 | 0;

    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;

    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const ease = x =>
  x <= 0 ? 0 :
  x >= 1 ? 1 :
  1 - Math.pow(1 - x, 3);


// LIGHTS

scene.add(new THREE.AmbientLight(0xffffff, 0.55));

const key = new THREE.DirectionalLight(0xfff0f5, 1.1);
key.position.set(3, 6, 10);
scene.add(key);

const rim = new THREE.DirectionalLight(0xff5c9a, 1.2);
rim.position.set(-5, -2, -8);
scene.add(rim);

const fill = new THREE.PointLight(0xffd0e0, 0.8, 30);
fill.position.set(0, 0, 8);
scene.add(fill);


// PROCEDURAL PETAL TEXTURE

function petalTex(kind, seed) {
  const k = kind === 'pink' ? 2 : 1;
  const w = 512;
  const h = 768;

  const c = document.createElement('canvas');
  c.width = w * k;
  c.height = h * k;

  const g = c.getContext('2d');
  const r = R(seed);

  g.scale(k, k);

  const st = {
    pink: [
      [0, '#8aa82f'],
      [0.12, '#c9cd48'],
      [0.26, '#c4246a'],
      [0.55, '#d6205f'],
      [0.85, '#e2406f'],
      [1, '#f0809f']
    ],
    bud: [
      [0, '#7f9a2c'],
      [0.4, '#b9cc52'],
      [0.8, '#c9b863'],
      [1, '#d79a8a']
    ],
    leaf: [
      [0, '#1f5222'],
      [0.5, '#4f9438'],
      [1, '#a9cf58']
    ]
  }[kind];

  const gr = g.createLinearGradient(0, h, 0, 0);

  st.forEach(s => gr.addColorStop(s[0], s[1]));

  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);

  if (kind === 'pink') {
    const e = g.createLinearGradient(0, 0, w, 0);

    [
      [0, 0.4],
      [0.18, 0],
      [0.82, 0],
      [1, 0.4]
    ].forEach(s =>
      e.addColorStop(s[0], `rgba(255,200,230,${s[1]})`)
    );

    g.fillStyle = e;
    g.fillRect(0, 0, w, h);

    for (let y = h; y > h * 0.28; y -= 3) {
      const t = (h - y) / (h * 0.72);
      const wd = 28 * Math.pow(1 - t, 0.8) + 2;

      g.fillStyle = `rgba(215,232,95,${0.28 * (1 - t)})`;
      g.fillRect(w / 2 - wd * 1.8, y, wd * 3.6, 3);

      g.fillStyle = `rgba(225,240,110,${0.6 * (1 - t)})`;
      g.fillRect(w / 2 - wd * 0.6, y, wd * 1.2, 3);
    }
  }

  g.strokeStyle = kind === 'leaf'
    ? 'rgba(220,250,150,.25)'
    : 'rgba(80,0,40,.2)';

  g.lineWidth = 1.3;

  for (let n = -9; n <= 9; n++) {
    g.beginPath();
    g.moveTo(w / 2 + n * 3.4, h);

    g.quadraticCurveTo(
      w / 2 + n * 22,
      h * 0.5,
      w / 2 + n * 26,
      h * (0.02 + Math.abs(n) * 0.017)
    );

    g.stroke();
  }

  g.lineWidth = 0.5;

  for (let i = 0; i < 500; i++) {
    const n = (r() * 2 - 1) * 9;

    g.strokeStyle = r() < 0.5
      ? (kind === 'leaf'
        ? 'rgba(220,250,150,.12)'
        : 'rgba(70,0,40,.12)')
      : 'rgba(255,190,215,.1)';

    g.beginPath();

    g.moveTo(
      w / 2 + n * 3.4,
      h * (0.6 + r() * 0.4)
    );

    g.quadraticCurveTo(
      w / 2 + n * 22,
      h * 0.5,
      w / 2 + n * 26,
      h * (0.02 + Math.abs(n) * 0.017)
    );

    g.stroke();
  }

  const ns = kind === 'pink' ? 5200 : kind === 'bud' ? 400 : 0;

  for (let i = 0; i < ns; i++) {
    const x = w / 2 + (r() + r() + r() - 1.5) * 210;
    const y = h * (0.15 + 0.65 * Math.pow(r(), 1.1));
    const rad = 0.8 + r() * r() * 3.6;

    g.fillStyle = `rgba(65,0,35,${0.25 + r() * 0.45})`;

    g.beginPath();
    g.ellipse(
      x,
      y,
      rad,
      rad * (1 + r() * 0.8),
      (r() - 0.5) * 0.6,
      0,
      TAU
    );
    g.fill();

    if (r() < 0.35) {
      g.fillStyle = 'rgba(255,170,205,.22)';
      g.beginPath();
      g.arc(x - rad * 0.5, y - rad * 0.5, rad * 0.5, 0, TAU);
      g.fill();
    }
  }

  const t = new THREE.CanvasTexture(c);

  t.encoding = THREE.sRGBEncoding;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();

  return t;
}


const MAT = {};

for (const [k, n] of [
  ['pink', 3],
  ['bud', 2],
  ['leaf', 1]
]) {
  MAT[k] = [];

  for (let i = 0; i < n; i++) {
    const t = petalTex(k, i * 13 + 5);

    MAT[k].push(
      new THREE.MeshStandardMaterial({
        map: t,
        emissiveMap: t,
        emissive: 0xffffff,
        emissiveIntensity: 0.38,
        bumpMap: t,
        bumpScale: 1.2,
        roughness: 0.55,
        side: THREE.DoubleSide
      })
    );
  }
}


// PETAL GEOMETRY

function petalGeo(L, Wm, o) {
  const U = 48;
  const V = 20;

  const pos = [];
  const uv = [];
  const idx = [];

  const hw = u =>
    Wm * (
      0.06 * (1 - u) +
      Math.pow(Math.sin(Math.PI * Math.pow(u, 0.72)), 0.85)
    );

  const P = (u, v) => {
    const w = hw(u);
    const a = Math.abs(v);

    return [
      v * w + o.twist * u * u * L * 0.15,
      u * L,
      o.cup * Wm * v * v * (1 - 0.55 * u)
      - 0.05 * Wm * Math.exp(-v * v * 30) * (1 - 0.5 * u)
      + o.rip * Wm * 0.3 * Math.sin(u * 15 + o.ph) * a * a * a
      + o.rip * Wm * 0.12 * Math.sin(u * 37 + o.ph * 2) * a * a * a
      - o.curl * L * Math.pow(u, 2.4)
    ];
  };

  for (let i = 0; i <= U; i++) {
    for (let j = 0; j <= V; j++) {
      pos.push(...P(i / U, j / V * 2 - 1));
      uv.push(j / V, i / U);
    }
  }

  for (let i = 0; i < U; i++) {
    for (let j = 0; j < V; j++) {
      const a = i * (V + 1) + j;
      const b = a + 1;
      const c = a + V + 1;
      const d = c + 1;

      idx.push(a, b, c, b, d, c);
    }
  }

  const g = new THREE.BufferGeometry();

  g.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(pos, 3)
  );

  g.setAttribute(
    'uv',
    new THREE.Float32BufferAttribute(uv, 2)
  );

  g.setIndex(idx);
  g.computeVertexNormals();

  return { g, P, U };
}


function hairs(P, U, r, count, len, c1, c2) {
  const pos = [];
  const col = [];

  for (let i = 2; i <= U; i++) {
    for (const s of [-1, 1]) {
      for (let k = 0; k < count; k++) {
        const u = Math.min(
          1,
          i / U + (r() - 0.5) / U * 0.8
        );

        const a = P(u, s * (0.9 + r() * 0.09));
        const b = P(u, s * 0.78);

        let d = [
          a[0] - b[0],
          a[1] - b[1],
          a[2] - b[2]
        ];

        const n = Math.hypot(d[0], d[1], d[2]) || 1;
        d = d.map(x => x / n);

        const l = len * (0.4 + r() * 1.2);
        const j = () => (r() - 0.5) * 0.8 * l * 0.7;

        pos.push(
          a[0] - d[0] * 0.02,
          a[1] - d[1] * 0.02,
          a[2] - d[2] * 0.02,

          a[0] + d[0] * l + j(),
          a[1] + d[1] * l + j(),
          a[2] + d[2] * l + j()
        );

        col.push(...c1, ...c2);
      }
    }
  }

  const g = new THREE.BufferGeometry();

  g.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(pos, 3)
  );

  g.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(col, 3)
  );

  return new THREE.LineSegments(
    g,
    new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
}


function petalMesh(kind, L, Wm, o, r, hc, hl, c1, c2) {
  const { g, P, U } = petalGeo(L, Wm, o);

  const m = new THREE.Mesh(
    g,
    MAT[kind][Math.floor(r() * MAT[kind].length)]
  );

  m.add(hairs(P, U, r, hc, hl, c1, c2));

  return m;
}


const FIL = new THREE.MeshStandardMaterial({
  color: 0xb9d84c,
  emissive: 0x5a7a10,
  emissiveIntensity: 0.5,
  roughness: 0.5
});

const PIS = new THREE.MeshStandardMaterial({
  color: 0x8fbf45,
  emissive: 0x2f5a10,
  emissiveIntensity: 0.5,
  roughness: 0.4
});

const ANT = new THREE.MeshStandardMaterial({
  color: 0xe0802a,
  emissive: 0x8a3a00,
  emissiveIntensity: 0.7,
  roughness: 0.6
});


function makeFlower(o) {
  const r = R(o.seed);
  const G = new THREE.Group();
  const petals = [];
  const n = o.bud ? 3 : 6;

  for (let k = 0; k < n; k++) {
    const outer = o.bud || k % 2 === 0;
    const L = o.s * (2.3 + r() * 0.3) * (outer ? 1 : 0.93);

    const m = petalMesh(
      o.bud ? 'bud' : 'pink',
      L,
      L * (outer ? 0.2 : 0.29),
      {
        cup: o.bud ? 0.9 : outer ? 0.5 : 0.8,
        curl: o.bud ? 0.1 : 0.55 + r() * 0.35,
        rip: outer ? 0.4 : 0.9,
        twist: (r() - 0.5) * 0.8,
        ph: r() * 6
      },
      r,
      14,
      0.11 * o.s,
      [1, 0.75, 0.88],
      [0.95, 0.92, 1]
    );

    const pivot = new THREE.Group();
    const tilt = new THREE.Group();

    pivot.rotation.y =
      (o.bud ? k * TAU / 3 : k * TAU / 6) +
      (r() - 0.5) * 0.1;

    tilt.add(m);
    pivot.add(tilt);
    G.add(pivot);

    petals.push({
      tilt,
      m,
      open: o.bud
        ? 0.22
        : 1 + r() * 0.35 + (outer ? 0.1 : 0),
      ph: r() * 6
    });
  }

  const SG = new THREE.Group();

  if (!o.bud) {
    for (let i = 0; i < 7; i++) {
      const pis = i === 6;
      const len = o.s * (pis ? 2.9 : 2.3 + r() * 0.4);
      const a = pis ? 0 : (i - 2.5) * 0.12;

      const pts = [0, 0.33, 0.66, 1].map(t =>
        V3(
          len * (0.5 * t * t + a * t),
          len * 0.55 * t,
          len * 0.06 * Math.sin(t * 3)
        )
      );

      const cu = new THREE.CatmullRomCurve3(pts);

      SG.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(cu, 24, pis ? 0.034 : 0.022, 8),
          pis ? PIS : FIL
        )
      );

      const e = new THREE.Mesh(
        new THREE.SphereGeometry(1, 16, 12),
        pis ? PIS : ANT
      );

      e.position.copy(cu.getPoint(1));

      if (pis) {
        e.scale.setScalar(0.07);
      } else {
        e.scale.set(0.2 * o.s, 0.055, 0.055);
        e.quaternion.setFromUnitVectors(
          V3(1, 0, 0),
          cu.getTangent(1)
        );
      }

      SG.add(e);
    }

    SG.rotation.y = o.sd;
    G.add(SG);
  }

  G.userData.update = (p, t) => {
    const e = ease(p);

    for (const q of petals) {
      if (o.bud) {
        q.tilt.rotation.x = -(q.open + Math.sin(t * 0.8 + q.ph) * 0.02);
        continue;
      }

      q.tilt.rotation.x =
        -(0.12 + (q.open - 0.12) * e + Math.sin(t * 1.2 + q.ph) * 0.035 * e);

      q.m.scale.setScalar(0.25 + 0.75 * e);
      q.m.rotation.y = Math.sin(t * 0.9 + q.ph) * 0.06 * e;
    }

    SG.scale.setScalar(0.2 + 0.8 * e);
    SG.rotation.z = Math.sin(t * 1.1 + o.seed) * 0.05;
  };

  return G;
}


const root = new THREE.Group();
scene.add(root);

const base = V3(0.2, -8.6, -0.5);
const flowers = [];

const CFG = [
  {
    p: [-1.9, 3.5, -1],
    r: [1.15, 0.3, 0.55],
    s: 1.75,
    sd: 0.9,
    seed: 1,
    delay: 0
  },
  {
    p: [1.8, 0.8, 1],
    r: [1.0, -0.3, -0.9],
    s: 1.7,
    sd: -0.7,
    seed: 2,
    delay: 0.6
  },
  {
    p: [-1.5, -2.7, 0],
    r: [1.2, 0.2, 0.25],
    s: 1.65,
    sd: 2.2,
    seed: 3,
    delay: 1.2
  }
];

const stemMat = new THREE.MeshStandardMaterial({
  color: 0x2f6a2a,
  emissive: 0x0f3010,
  emissiveIntensity: 0.5,
  roughness: 0.45
});


function stem(end, sag) {
  const cu = new THREE.CatmullRomCurve3([
    base,
    V3(
      base.x + (end.x - base.x) * 0.15 + sag,
      base.y + (end.y - base.y) * 0.35,
      -0.9
    ),
    V3(
      base.x + (end.x - base.x) * 0.7,
      base.y + (end.y - base.y) * 0.75,
      -0.7
    ),
    end
  ]);

  root.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(cu, 40, 0.085, 8),
      stemMat
    )
  );
}


for (const c of CFG) {
  const f = makeFlower({
    s: c.s,
    sd: c.sd,
    seed: c.seed
  });

  f.position.set(...c.p);
  f.rotation.set(...c.r);

  root.add(f);
  flowers.push({
    f,
    delay: c.delay
  });

  stem(
    f.position.clone().add(V3(0, 0, -0.5)),
    c.p[0] * 0.1
  );
}


const bud = makeFlower({
  s: 0.9,
  bud: true,
  seed: 9
});

bud.position.set(3.4, -4.2, 0);
bud.rotation.z = Math.PI * 0.88;

root.add(bud);
stem(V3(3.4, -4.1, -0.3), 0.5);


// LEAVES

const rl = R(321);

function leaf(x, y, z, rz, rx, L, Wm) {
  const m = petalMesh(
    'leaf',
    L,
    Wm,
    {
      cup: 0.25,
      curl: 0.3,
      rip: 0.05,
      twist: 0.2,
      ph: 0
    },
    rl,
    2,
    0.08,
    [0.7, 0.95, 0.55],
    [0.9, 1, 0.8]
  );

  m.position.set(x, y, z);
  m.rotation.set(rx, 0, rz);

  root.add(m);
}

leaf(1.2, 5.4, -0.5, -0.2, 0, 3.4, 0.5);
leaf(0.1, -8.6, -0.2, 0.35, 0.2, 4.2, 0.45);
leaf(0.1, -8.6, -0.8, -0.45, 0.3, 3.8, 0.4);


// GLITCH STREAKS

{
  const r = R(77);
  const p = [];

  for (let i = 0; i < 90; i++) {
    const band = r() < 0.55;

    const x = band
      ? -0.85 + r() * 2.1
      : -5 + r() * 7.6;

    const y = band
      ? 0.3 + r() * 7.3
      : -5 + r() * 4.9;

    const l = 0.8 + r() * 2.7;

    p.push(
      x, y, -2.5,
      x + l, y, -2.5
    );
  }

  var streaks = new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.Float32BufferAttribute(p, 3)
    ),
    new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );

  root.add(streaks);
}


// INTERACTION

let drag = null;
let tx = 0;
let ty = 0;
let t0 = 0;

cv.addEventListener('pointerdown', e => {
  drag = {
    x: e.clientX,
    y: e.clientY,
    m: 0
  };

  cv.setPointerCapture(e.pointerId);
  cv.style.cursor = 'grabbing';
});

cv.addEventListener('pointermove', e => {
  if (!drag) return;

  const dx = e.clientX - drag.x;
  const dy = e.clientY - drag.y;

  tx = Math.max(-0.9, Math.min(0.9, tx + dx * 0.005));
  ty = Math.max(-0.5, Math.min(0.5, ty + dy * 0.005));

  drag.m += Math.abs(dx) + Math.abs(dy);

  drag.x = e.clientX;
  drag.y = e.clientY;
});

cv.addEventListener('pointerup', () => {
  if (drag && drag.m < 5) {
    t0 = clock.getElapsedTime();
  }

  drag = null;
  cv.style.cursor = 'grab';
});


const clock = new THREE.Clock();

function loop() {
  const t = clock.getElapsedTime();

  for (const o of flowers) {
    o.f.userData.update(
      (t - t0 - o.delay) / 3.2,
      t
    );
  }

  bud.userData.update(1, t);

  root.rotation.y += (
    (tx + Math.sin(t * 0.3) * 0.15) - root.rotation.y
  ) * 0.06;

  root.rotation.x += (
    (ty + Math.sin(t * 0.22) * 0.05) - root.rotation.x
  ) * 0.06;

  streaks.position.x = Math.sin(t * 0.4) * 0.25;

  streaks.material.opacity =
    0.1 + 0.06 * Math.sin(t * 3.1) * Math.sin(t * 1.3);

  renderer.render(scene, camera);

  requestAnimationFrame(loop);
}

loop();
