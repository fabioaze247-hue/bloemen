
const W = 569, H = 932, TAU = Math.PI * 2;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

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

const camera = new THREE.PerspectiveCamera(
    35, W / H, 0.1, 100
);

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

const clamp = (x, a, b) =>
    Math.max(a, Math.min(b, x));

scene.add(new THREE.AmbientLight(0xffffff, 0.5));

const key = new THREE.DirectionalLight(0xfff0f0, 1.1);
key.position.set(3, 6, 10);
scene.add(key);

const rim = new THREE.DirectionalLight(0xff4d6d, 1.3);
rim.position.set(-5, -2, -8);
scene.add(rim);

const fill = new THREE.PointLight(0xffd0d8, 0.8, 30);
fill.position.set(0, 0, 8);
scene.add(fill);

// Velvet petal textures

const PAL = {
    crimson: ['#2a0108', '#7c0a22', '#b01430', '#d94560'],
    magenta: ['#3a0420', '#8a0f4a', '#c4206a', '#ee5a96'],
    coral: ['#4a0f0a', '#a82a1c', '#e0502e', '#f59a6a'],
    leaf: ['#173f1a', '#2f6f2c', '#4f9a38', '#7fbf4a']
};

function tex(kind, seed) {
    const k = kind === 'leaf' ? 1 : 2;
    const w = 512, h = 768;
    const c = document.createElement('canvas');

    c.width = w * k;
    c.height = h * k;

    const g = c.getContext('2d');
    const r = R(seed);
    const p = PAL[kind];

    g.scale(k, k);

    const gr = g.createLinearGradient(0, h, 0, 0);

    [0, 0.3, 0.72, 1].forEach((s, i) => {
        gr.addColorStop(s, p[i]);
    });

    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);

    if (kind !== 'leaf') {
        const e = g.createLinearGradient(0, 0, 0, h * 0.16);

        e.addColorStop(0, 'rgba(255,200,215,.38)');
        e.addColorStop(1, 'rgba(255,200,215,0)');

        g.fillStyle = e;
        g.fillRect(0, 0, w, h * 0.16);
    }

    g.lineWidth = 1;

    for (let n = -12; n <= 12; n++) {
        g.strokeStyle = kind === 'leaf'
            ? 'rgba(200,240,150,.22)'
            : 'rgba(30,0,10,.2)';

        g.beginPath();
        g.moveTo(w / 2 + n * 5, h);

        g.quadraticCurveTo(
            w / 2 + n * 20,
            h * 0.55,
            w / 2 + n * 21,
            h * (0.04 + Math.abs(n) * 0.012)
        );

        g.stroke();
    }

    for (let i = 0; i < 4500; i++) {
        g.fillStyle = r() < 0.5
            ? 'rgba(0,0,0,.07)'
            : 'rgba(255,200,210,.06)';

        g.fillRect(
            r() * w,
            r() * h,
            1 + r() * 2,
            2 + r() * 5
        );
    }

    const t = new THREE.CanvasTexture(c);

    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();

    return t;
}

const MAT = {};

['crimson', 'magenta', 'coral', 'leaf'].forEach((kd, i) => {
    const t = tex(kd, i * 7 + 3);

    MAT[kd] = new THREE.MeshStandardMaterial({
        map: t,
        emissiveMap: t,
        emissive: 0xffffff,
        emissiveIntensity: 0.3,
        bumpMap: t,
        bumpScale: 0.6,
        roughness: 0.75,
        side: THREE.DoubleSide
    });
});

// Petal / leaf grid geometry

function petalGeo(L, Wm, o) {
    const U = 40, V = 18;
    const pos = [], uv = [], idx = [];

    const hw = o.leaf
        ? u => Wm * Math.pow(
            Math.max(0, Math.sin(Math.PI * Math.pow(u, 0.8))), 0.8
        )
        : u => Wm * Math.pow(
            Math.max(0, Math.sin(Math.PI * (0.12 + 0.88 * u))), 0.5
        );

    const P = (u, v) => {
        const a = Math.abs(v);
        const w = hw(u) * (1 + (o.ser || 0) * Math.abs(Math.sin(u * 28)));
        const rl = Math.max(0, (u - 0.72) / 0.28);

        return [
            v * w,
            u * L,
            o.cup * Wm * v * v * (1 - 0.3 * u)
            - (o.groove || 0) * Wm * Math.exp(-v * v * 25)
            + o.rip * Wm * 0.15 * Math.sin(u * 9 + o.ph) * a * a * a
            - o.roll * L * 0.35 * rl * rl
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

    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();

    return g;
}

const stemMat = new THREE.MeshStandardMaterial({
    color: 0x2f6a2a,
    emissive: 0x0f3010,
    emissiveIntensity: 0.5,
    roughness: 0.45
});

const thornMat = new THREE.MeshStandardMaterial({
    color: 0x7a2a22,
    emissive: 0x2a0a08,
    emissiveIntensity: 0.5,
    roughness: 0.5
});

const thornGeo = new THREE.ConeGeometry(0.06, 0.24, 6);

function makeRose(o) {
    const r = R(o.seed);
    const G = new THREE.Group();
    const ps = [];
    const N = o.n || 34;
    const s = o.s;

    for (let i = 0; i < N; i++) {
        const t = i / (N - 1);

        const L = s * (0.9 + 1.1 * t) * (0.9 + r() * 0.2);
        const Wm = s * (0.55 + 0.8 * t) * (0.9 + r() * 0.2);

        const m = new THREE.Mesh(
            petalGeo(L, Wm, {
                cup: 1.5 - 1 * t,
                roll: 0.15 + 0.95 * t,
                rip: 0.5 + t,
                ph: r() * 6
            }),
            MAT[o.kind]
        );

        const pivot = new THREE.Group();
        const tilt = new THREE.Group();

        pivot.rotation.y = i * 2.39996;

        tilt.position.set(
            0,
            -s * 0.45 * t,
            -s * (0.05 + 0.55 * t)
        );

        tilt.add(m);
        pivot.add(tilt);
        G.add(pivot);

        ps.push({
            tilt,
            m,
            t,
            tb: 0.05 + 1.15 * Math.pow(t, 1.3) + (r() - 0.5) * 0.08,
            ph: r() * 6
        });
    }

    // Sepals

    for (let k = 0; k < 5; k++) {
        const m = new THREE.Mesh(
            petalGeo(s * 1.3, 0.16 * s, {
                leaf: true,
                cup: 0.4,
                rip: 0,
                ph: 0,
                roll: 0
            }),
            MAT.leaf
        );

        const pv = new THREE.Group();
        const tl = new THREE.Group();

        pv.rotation.y = k * TAU / 5 + 0.3;

        tl.position.set(0, -s * 0.5, -0.1 * s);
        tl.rotation.x = -2.0;

        tl.add(m);
        pv.add(tl);
        G.add(pv);
    }

    const rc = new THREE.Mesh(
        new THREE.SphereGeometry(1, 16, 12),
        stemMat
    );

    rc.scale.set(0.4 * s, 0.5 * s, 0.4 * s);
    rc.position.y = -0.45 * s;

    G.add(rc);

    G.userData.update = (p, tm) => {
        for (const q of ps) {
            const e = ease(p * 1.6 - q.t * 0.6);

            q.tilt.rotation.x = -(
                0.04 +
                (q.tb - 0.04) * e +
                Math.sin(tm * 1.1 + q.ph) * 0.02 * e
            );

            q.m.scale.setScalar(0.3 + 0.7 * e);
        }
    };

    return G;
}

// Main rose group

const root = new THREE.Group();
scene.add(root);

const base = V3(0.2, -8.6, -0.5);
const rs = R(99);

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

    root.add(new THREE.Mesh(
        new THREE.TubeGeometry(cu, 40, 0.09, 8),
        stemMat
    ));

    // Thorns

    for (let i = 0; i < 10; i++) {
        const p = cu.getPoint(0.08 + 0.8 * rs());

        const d = V3(
            rs() - 0.5,
            (rs() - 0.3) * 0.5,
            rs() - 0.5
        ).normalize();

        const th = new THREE.Mesh(thornGeo, thornMat);

        th.position.copy(p).addScaledVector(d, 0.08);
        th.quaternion.setFromUnitVectors(V3(0, 1, 0), d);

        root.add(th);
    }

    // Compound leaves

    for (const [t, side] of [[0.32, 1], [0.58, -1]]) {
        const G = new THREE.Group();
        const p = cu.getPoint(t);

        [[0, 1.8, 0.55], [0.8, 1.3, 0.42], [-0.8, 1.3, 0.42]]
            .forEach(([a, L, Wm], i) => {

                const m = new THREE.Mesh(
                    petalGeo(L, Wm, {
                        leaf: true,
                        cup: 0.3,
                        groove: 0.2,
                        ser: 0.07,
                        rip: 0.1,
                        ph: i,
                        roll: 0
                    }),
                    MAT.leaf
                );

                m.rotation.z = a;
                m.position.set(0, i ? 0.6 : 0, 0);

                G.add(m);
            });

        G.position.copy(p);
        G.rotation.set(0.5, side * 0.4, -side * 1.0);

        root.add(G);
    }
}

// Rose configurations

const CFG = [
    {
        p: [-2.2, 3.6, -1],
        r: [1.15, 0.3, 0.55],
        s: 1.25,
        kind: 'crimson',
        seed: 1,
        delay: 0
    },
    {
        p: [2.0, 0.9, 1],
        r: [1.0, -0.3, -0.9],
        s: 1.2,
        kind: 'magenta',
        seed: 2,
        delay: 0.6
    },
    {
        p: [-1.6, -2.8, 0],
        r: [1.2, 0.2, 0.25],
        s: 1.2,
        kind: 'coral',
        seed: 3,
        delay: 1.2
    }
];

const roses = [];

for (const c of CFG) {
    const f = makeRose({
        s: c.s,
        kind: c.kind,
        seed: c.seed
    });

    f.position.set(...c.p);
    f.rotation.set(...c.r);

    root.add(f);
    roses.push({
        f,
        delay: c.delay
    });

    stem(
        f.position.clone().add(V3(0, 0, -0.6)),
        c.p[0] * 0.1
    );
}

// Small rose bud

const bud = makeRose({
    s: 0.7,
    n: 14,
    kind: 'crimson',
    seed: 9
});

bud.position.set(3.5, -3.4, 0.2);
bud.rotation.z = -0.4;

root.add(bud);

stem(V3(3.5, -3.5, -0.1), 0.5);

roses.push({
    f: bud,
    delay: 1.8
});

// Glitch streaks

const streaks = (() => {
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

    const l = new THREE.LineSegments(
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

    root.add(l);

    return l;
})();

// Mouse / touch interaction

let drag = null;
let tx = 0;
let ty = 0;
let t0 = 0;

const clock = new THREE.Clock();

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

    tx = clamp(tx + dx * 0.005, -0.9, 0.9);
    ty = clamp(ty + dy * 0.005, -0.5, 0.5);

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

// Animation loop

function loop() {
    const t = clock.getElapsedTime();

    for (const o of roses) {
        o.f.userData.update(
            (t - t0 - o.delay) / 3.4,
            t
        );
    }

    root.rotation.y += (
        tx + Math.sin(t * 0.3) * 0.15 - root.rotation.y
    ) * 0.06;

    root.rotation.x += (
        ty + Math.sin(t * 0.22) * 0.05 - root.rotation.x
    ) * 0.06;

    streaks.position.x = Math.sin(t * 0.4) * 0.25;

    streaks.material.opacity =
        0.1 + 0.06 * Math.sin(t * 3.1) * Math.sin(t * 1.3);

    renderer.render(scene, camera);

    requestAnimationFrame(loop);
}

loop();
