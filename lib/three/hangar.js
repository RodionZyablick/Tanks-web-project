import * as T from 'three';
import { env, post, renderer, sun } from './render';
import { fit, orbit, run } from './stage';
import { build } from './tank';
import { blot, canvasTex, rnd } from './texture';

export function hangar(canvas, { calm, number, model, progress, dots }) {
  const gone = new AbortController();
  const r = renderer(canvas),
    fx = post(r),
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(30, 1, 0.1, 100),
    tank = build(model, number),
    st = { yaw: Math.PI + 0.62 };
  const BG = new T.Color('#090a14');
  scene.background = BG;
  scene.fog = new T.Fog('#090a14', 16, 34);
  r.toneMappingExposure = 1.15;
  scene.environment = env(r, '#2b2e44', '#0a0b12', [
    [0, 14, 0, 4, 16, '#fff', 7],
    [-13, 6, 6, 3, 10, '#ffd9bd', 6],
    [13, 5, 4, 3, 10, '#c4d2ff', 5],
  ]);
  const key = sun(scene, '#fff3e6', 2.4, 4, 11, 6);
  // Кольцо света за танком и вращающийся диск под ним
  const neon = new T.MeshBasicMaterial({ fog: false }),
    ring = new T.Mesh(new T.TorusGeometry(4.3, 0.045, 12, 160), neon);
  ring.position.set(0, 2.5, -4.6);
  const thin = new T.Mesh(new T.TorusGeometry(4.75, 0.012, 8, 160, 4.4), neon);
  thin.position.copy(ring.position);
  const back = new T.PointLight('#fff', 26, 30, 1.5);
  back.position.set(0, 5.5, -5);
  scene.add(ring, thin, back);
  const groove = canvasTex(1024, (g, s) => {
    g.fillStyle = '#1a1b22';
    g.fillRect(0, 0, s, s);
    for (let q = 60; q < s / 2; q += 5) {
      g.strokeStyle = q % 60 < 5 ? 'rgba(0,0,0,.9)' : `rgba(${q % 2 ? 90 : 60},${q % 2 ? 92 : 62},110,.5)`;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(s / 2, s / 2, q, 0, 7);
      g.stroke();
    }
    g.fillStyle = 'rgba(210,215,255,.5)';
    for (let i = 0; i < 72; i++) {
      g.save();
      g.translate(s / 2, s / 2);
      g.rotate((i / 72) * 6.2832);
      g.fillRect(s / 2 - 34, -1.5, i % 6 ? 10 : 24, 3);
      g.restore();
    }
  });
  const RT = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType }),
    RU = { refl: { value: RT.texture }, res: { value: new T.Vector2(1, 1) } };
  const mirror = (mat, k) => {
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, RU);
      s.fragmentShader =
        'uniform sampler2D refl;uniform vec2 res;\n' +
        s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `vec2 ru=gl_FragCoord.xy/res;vec3 rc=vec3(0.);for(int i=-3;i<=3;i++)rc+=texture2D(refl,ru+vec2(float(i)*.0009,float(i)*.0026)).rgb;outgoingLight+=rc/7.*${k};\n#include <opaque_fragment>`,
        );
    };
    return mat;
  };
  const ft = canvasTex(1024, (g, s) => {
    g.fillStyle = '#2b2d36';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 160; i++)
      blot(g, rnd() * s, rnd() * s, 20 + rnd() * 130, i % 2 ? 'rgba(10,10,14,.3)' : 'rgba(110,114,130,.12)');
    g.strokeStyle = 'rgba(8,8,12,.8)';
    g.lineWidth = 4;
    g.strokeRect(0, 0, s, s);
  });
  ft.repeat.set(12, 12);
  const floor = new T.Mesh(
    new T.PlaneGeometry(60, 60),
    mirror(
      new T.MeshStandardMaterial({
        map: ft,
        bumpMap: ft,
        roughness: 0.45,
        metalness: 0.3,
        envMapIntensity: 0.35,
      }),
      '.32',
    ),
  );
  floor.rotation.x = -Math.PI / 2;
  const disc = new T.Mesh(
    new T.CircleGeometry(4.4, 96),
    mirror(
      new T.MeshStandardMaterial({
        map: groove,
        bumpMap: groove,
        roughness: 0.55,
        metalness: 0.5,
        envMapIntensity: 0.5,
      }),
      '.42',
    ),
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.012;
  const rim = new T.Mesh(new T.RingGeometry(4.4, 4.445, 128), neon);
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = 0.02;
  floor.receiveShadow = disc.receiveShadow = true;
  const flat = [floor, disc, rim];
  scene.add(...flat, tank.root);
  tank.root.position.y = 0.01;
  orbit(canvas, st, gone.signal);
  r.shadowMap.autoUpdate = false;
  let odd = false,
    e = 0,
    yaw = st.yaw;
  const v = new T.Vector3();
  const spots = { turret: [-0.2, 0.75, 0], gun: [2.6, 0.1, 0], hull: [-1.6, 1.6, 0], run: [0.4, 0.5, 1.6] };
  const stop = run(canvas, r, fx, (dt, t) => {
    fit(r, cam, canvas, (w, h) =>
      w > 900
        ? [0.19, 0, Math.max(18.5, (30 * h) / w)]
        : [0, 0.16, 13.5 * Math.max(1.25, ((1.1 + e * 0.35) * h) / w)],
    );
    const k = 1 - Math.exp(-dt * 5);
    e += (progress() - e) * k;
    if (!calm) st.yaw += Math.cos(t * 0.35) * dt * 0.07;
    yaw += (st.yaw - yaw) * k;
    tank.root.rotation.y = yaw;
    disc.rotation.z = yaw;
    if (!calm) thin.rotation.z = t * 0.25;
    tank.parts.hull.position.y = e * 1.05;
    tank.parts.turret.position.y = 1.68 + e * 2.05;
    tank.parts.gun.position.x = 1.22 + e * 0.95;
    tank.parts.turret.rotation.y = 0;
    scene.fog.near = cam.userData.d * 0.95;
    scene.fog.far = cam.userData.d + 18;
    cam.position.set(0, 3.2 + e * 0.9, cam.userData.d);
    cam.lookAt(0, 1.2 + e * 0.95, 0);
    cam.updateMatrixWorld();
    // Отражение: та же сцена, перевёрнутая через плоскость пола
    const w = canvas.width,
      h = canvas.height;
    if (RT.width !== w >> 1 || RT.height !== h >> 1) RT.setSize(w >> 1, h >> 1);
    RU.res.value.set(w, h);
    if ((odd = !odd)) {
      const mir = [tank.root, ring, thin];
      flat.forEach((o) => (o.visible = false));
      scene.background = null;
      key.position.y = -11;
      mir.forEach((o) => {
        o.scale.y = -1;
        o.position.y *= -1;
      });
      r.setRenderTarget(RT);
      r.setClearColor(0, 1);
      r.clear();
      r.render(scene, cam);
      mir.forEach((o) => {
        o.scale.y = 1;
        o.position.y *= -1;
      });
      key.position.y = 11;
      scene.background = BG;
      flat.forEach((o) => (o.visible = true));
    } else r.shadowMap.needsUpdate = true;
    fx.render(scene, cam, t);
    spots.gun[0] = canvas.clientWidth > 900 ? 2.6 : 0.7;
    for (const n in spots) {
      v.set(...spots[n]);
      tank.parts[n].localToWorld(v);
      v.project(cam);
      if (dots[n])
        dots[n].style.transform =
          `translate(${((v.x + 1) / 2) * canvas.clientWidth}px,${((1 - v.y) / 2) * canvas.clientHeight}px)`;
    }
  });
  const tint = (rgb) => {
    const c = new T.Color().setRGB(...rgb, T.SRGBColorSpace);
    back.color.copy(c);
    neon.color.copy(c).multiplyScalar(2.4);
    tank.tint(c);
  };
  tint([0.55, 0.6, 1]);
  return {
    glow: tank.glow,
    tint,
    dispose: () => {
      gone.abort();
      RT.dispose();
      stop();
    },
  };
}
