import * as T from 'three';
import { MOOD } from './moods';
import { flight, LAST, REST } from './path';
import { env, post, renderer, sun } from './render';
import { fit, orbit, run } from './stage';
import { build } from './tank';
import { blot, canvasTex, rnd } from './texture';

const M = T.MathUtils;

export function field(canvas, { calm, number, model, tour = false, onBoom, onDrive }) {
  const gone = new AbortController();
  const r = renderer(canvas),
    fx = post(r),
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(32, 1, 0.1, 220),
    tank = build(model, number),
    st = { yaw: REST, ax: 0, ay: 0, way: 0 };
  scene.fog = new T.Fog('#000', 14, 78);
  scene.background = new T.Color('#000');
  const key = sun(scene, '#fff', 1, 0, 1, 0),
    fill = new T.DirectionalLight('#fff', 1);
  fill.position.set(4, 5, 9);
  scene.add(fill, key.target);
  // Небо: градиент, облака, звёзды и далёкие вспышки артиллерии
  const U = {
    top: { value: new T.Color() },
    mid: { value: new T.Color() },
    hor: { value: new T.Color() },
    star: { value: 0 },
    time: { value: 0 },
    bang: { value: new T.Vector2() },
  };
  const sky = new T.Mesh(
    new T.SphereGeometry(150, 48, 32),
    new T.ShaderMaterial({
      uniforms: U,
      side: T.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader:
        'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 p;uniform vec3 top,mid,hor;uniform float star,time;uniform vec2 bang;
    float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
    float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float fb(vec2 q){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(q);q=mat2(.8,.6,-.6,.8)*q*2.03+7.1;a*=.5;}return s;}
    void main(){vec3 d=normalize(p);float y=max(d.y,0.);vec3 c=mix(hor,mid,smoothstep(0.,.2,y));c=mix(c,top,smoothstep(.12,.62,y));
    vec2 q=d.xz/(y+.16)*1.1;float cl=smoothstep(.46,.82,fb(q+vec2(time*.012,0.)));c=mix(c,mix(hor*.75,mid*.55,smoothstep(.02,.35,y)),cl*.6);
    vec2 g=vec2(atan(d.x,-d.z)*70.,d.y*90.),i=floor(g);float s=step(.985,h(i))*smoothstep(.42,.0,length(fract(g)-.5));c+=s*star*(1.-cl)*smoothstep(.08,.3,y)*(1.2+.8*sin(time*2.+h(i.yx)*40.));
    float az=atan(d.x,-d.z)-bang.x;c+=vec3(1.,.55,.28)*bang.y*exp(-az*az*26.-y*y*70.)*2.2;
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`,
    }),
  );
  sky.renderOrder = 5;
  scene.add(sky);
  const gg = new T.PlaneGeometry(200, 160, 130, 104);
  gg.rotateX(-Math.PI / 2);
  const p = gg.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      d = M.smoothstep(Math.hypot(x, z), 5, 20);
    p.setY(
      i,
      -0.03 +
        d * (Math.sin(x * 0.16) * 0.7 + Math.cos(z * 0.19 + x * 0.07) * 0.7) +
        Math.sin(x * 2.7 + z) * Math.cos(z * 3.1) * 0.035,
    );
  }
  gg.computeVertexNormals();
  const gt = canvasTex(1024, (g, s) => {
    g.fillStyle = '#c3c8cc';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 420; i++)
      blot(g, rnd() * s, rnd() * s, 12 + rnd() * 70, i % 3 ? 'rgba(74,66,60,.3)' : 'rgba(240,244,248,.55)');
    for (let i = 0; i < 16000; i++) {
      g.fillStyle = i % 2 ? 'rgba(40,34,30,.26)' : 'rgba(255,255,255,.38)';
      g.fillRect(rnd() * s, rnd() * s, 2, 2);
    }
  });
  gt.repeat.set(17, 14);
  const ground = new T.Mesh(
    gg,
    new T.MeshStandardMaterial({ map: gt, bumpMap: gt, bumpScale: 5, roughness: 0.82 }),
  );
  ground.receiveShadow = true;
  scene.add(ground);
  // Лес
  const pos = [],
    col = [],
    dk = new T.Color('#1b2628'),
    wh = new T.Color('#aebbc4');
  for (let k = 0; k < 8; k++) {
    const y = 0.7 + k * 0.72,
      R = 1.35 * (1 - k / 8.6),
      n = 9,
      rim = Array.from({ length: n }, (_, i) => {
        const a = (i / n) * 6.283 + k,
          q = R * (0.62 + rnd() * 0.5);
        return [Math.cos(a) * q, y - rnd() * 0.3, Math.sin(a) * q];
      });
    for (let i = 0; i < n; i++) {
      const p = rim[i],
        q = rim[(i + 1) % n];
      pos.push(0, y + 1.25, 0, ...q, ...p);
      const w = rnd() * 0.5;
      for (const m of [0.1, w, w]) {
        const c = dk.clone().lerp(wh, m);
        col.push(c.r, c.g, c.b);
      }
    }
  }
  const fir = new T.BufferGeometry();
  fir.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  fir.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  fir.computeVertexNormals();
  const bark = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T.DoubleSide }),
    o3 = new T.Object3D();
  // Две рощи отдельно: та, что за спиной у камеры, тогда не рисуется вовсе
  const grove = (count, depth) => {
    const wood = new T.InstancedMesh(fir, bark, count);
    for (let i = 0; i < count; i++) {
      const k = 0.55 + rnd() * 0.75;
      o3.position.set((rnd() - 0.5) * 130, -0.9, depth());
      o3.scale.set(k, k * (1 + rnd() * 0.35), k);
      o3.rotation.y = rnd() * 6;
      o3.updateMatrix();
      wood.setMatrixAt(i, o3.matrix);
    }
    scene.add(wood);
    return wood;
  };
  const wood = grove(480, () => -24 - Math.pow(rnd(), 0.8) * 34);
  grove(160, () => 34 + rnd() * 26);
  scene.add(tank.root);

  const dot = canvasTex(64, (g) => blot(g, 32, 32, 32, '#fff'));
  // Фары: свет, видимый луч и блик на стекле
  const beamG = new T.CylinderGeometry(0.09, 1.7, 9, 40, 1, true);
  beamG.rotateZ(Math.PI / 2);
  beamG.translate(4.5, 0, 0);
  const beamM = new T.ShaderMaterial({
    uniforms: { k: { value: 1 } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader:
      'varying float a,e;void main(){vec4 q=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);a=uv.y;e=abs(dot(n,normalize(-q.xyz)));gl_Position=projectionMatrix*q;}',
    fragmentShader:
      'varying float a,e;uniform float k;void main(){gl_FragColor=vec4(vec3(1.,.86,.62)*pow(clamp(a,0.,1.),3.)*pow(clamp(e,0.,1.),2.2)*k*.15,1.);}',
  });
  const halos = [];
  for (const s of [-1, 1]) {
    const c = new T.Mesh(beamG, beamM);
    c.position.set(2.7, 1.36, s);
    c.rotation.z = -0.075;
    tank.parts.hull.add(c);
    const h = new T.Sprite(
      new T.SpriteMaterial({
        map: dot,
        color: new T.Color(5, 4, 2.6),
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    h.position.set(2.78, 1.36, s);
    h.scale.setScalar(0.42);
    tank.parts.hull.add(h);
    halos.push(h);
  }
  const lamp = new T.SpotLight('#ffdba6', 0, 34, 0.5, 0.85, 1.3);
  lamp.position.set(3.7, 1.35, 0);
  lamp.target.position.set(12, -0.3, 0);
  tank.parts.hull.add(lamp, lamp.target);
  // Снег, в теме «Угли» вместо него поднимаются искры пожара
  const n = 1100,
    sp = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) sp.set([(rnd() - 0.5) * 26, rnd() * 10, (rnd() - 0.5) * 20 + 2], i * 3);
  const sg = new T.BufferGeometry();
  sg.setAttribute('position', new T.BufferAttribute(sp, 3));
  // Хлопья двигает видеокарта: процессор только передаёт время
  const drift = { time: { value: 0 }, up: { value: -1 }, sway: { value: 0.25 } };
  const snowM = new T.PointsMaterial({
    map: dot,
    size: 0.12,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
  });
  snowM.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { dTime: drift.time, dUp: drift.up, dSway: drift.sway });
    shader.vertexShader =
      'uniform float dTime,dUp,dSway;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `float id=position.x*7.3+position.z*3.1;
        vec3 transformed=position;
        transformed.y=mod(position.y+dUp*dTime*(.7+fract(id)*.64),10.);
        transformed.x=mod(position.x+13.+dTime*.5-cos(dTime+id)*dSway,26.)-13.;`,
      );
  };
  const snow = new T.Points(sg, snowM);
  snow.frustumCulled = false;
  scene.add(snow);
  // Дым
  const puff = canvasTex(128, (g) => {
    for (let i = 0; i < 26; i++)
      blot(g, 34 + rnd() * 60, 34 + rnd() * 60, 14 + rnd() * 20, 'rgba(255,255,255,.16)');
  });
  const smoke = Array.from({ length: 60 }, () => {
    const o = new T.Sprite(
      new T.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0 }),
    );
    o.userData = { l: 0, v: new T.Vector3() };
    scene.add(o);
    return o;
  });
  const emit = (pos, v, life, size, col, op, hot = 0) => {
    const o = smoke.find((q) => q.userData.l <= 0);
    if (!o) return;
    o.position.copy(pos);
    o.material.color.set(col);
    o.material.rotation = rnd() * 6;
    o.userData = { l: life, L: life, v, size, op, hot, base: new T.Color(col) };
  };
  // Искры выстрела
  const SN = 150,
    xp = new Float32Array(SN * 3).fill(-99),
    xv = Array.from({ length: SN }, () => new T.Vector3()),
    xg = new T.BufferGeometry();
  xg.setAttribute('position', new T.BufferAttribute(xp, 3));
  const sparks = new T.Points(
    xg,
    new T.PointsMaterial({
      map: dot,
      size: 0.11,
      color: new T.Color(7, 2.8, 0.8),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  sparks.frustumCulled = false;
  scene.add(sparks);
  // Снежная волна по земле, трассер и вспышка
  const wave = new T.Mesh(
    new T.RingGeometry(0.55, 1, 64),
    new T.MeshBasicMaterial({
      color: '#e9eeff',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  wave.rotation.x = -Math.PI / 2;
  wave.position.y = 0.12;
  scene.add(wave);
  const tr = new T.Mesh(
    new T.CylinderGeometry(0.035, 0.035, 2.6, 8),
    new T.MeshBasicMaterial({ color: new T.Color(9, 4, 1.4), fog: false }),
  );
  tr.visible = false;
  scene.add(tr);
  const star = canvasTex(256, (g, s) => {
    g.translate(s / 2, s / 2);
    for (let i = 0; i < 16; i++) {
      const l = 60 + rnd() * 66,
        w = 6 + rnd() * 9,
        q = g.createLinearGradient(0, 0, l, 0);
      q.addColorStop(0, '#fff');
      q.addColorStop(1, 'transparent');
      g.fillStyle = q;
      g.rotate(6.283 / 16 + rnd() * 0.15);
      g.beginPath();
      g.moveTo(0, -w);
      g.lineTo(l, 0);
      g.lineTo(0, w);
      g.fill();
    }
    blot(g, 0, 0, 58, '#fff');
  });
  const flash = new T.PointLight('#ffb060', 0, 22, 1.5),
    fire = new T.Sprite(
      new T.SpriteMaterial({
        map: star,
        color: new T.Color(9, 4.6, 1.8),
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        opacity: 0,
      }),
    );
  scene.add(flash, fire);
  let kick = 0,
    load = 0,
    idle = 0,
    shell = 0,
    wv = 1,
    sl = 0,
    boom = 2;
  const at = new T.Vector3(),
    dir = new T.Vector3(),
    up = new T.Vector3(0, 1, 0),
    sv = () => new T.Vector3((rnd() - 0.5) * 1.4, rnd() * 0.9, (rnd() - 0.5) * 1.4);
  const shoot = () => {
    if (load > 0) return false;
    load = 1.1;
    kick = 1;
    tank.root.updateMatrixWorld(true);
    tank.muzzle.getWorldPosition(at);
    dir.set(1, 0, 0).transformDirection(tank.muzzle.matrixWorld);
    flash.position.copy(at);
    fire.position.copy(at);
    fire.material.rotation = rnd() * 6;
    shell = 0.45;
    tr.quaternion.setFromUnitVectors(up, dir);
    tr.position.copy(at);
    wv = 0;
    wave.position.set(at.x, 0.12, at.z);
    sl = 1.3;
    for (let i = 0; i < 26; i++)
      emit(
        at.clone().addScaledVector(dir, rnd() * 0.5),
        dir
          .clone()
          .multiplyScalar(0.6 + rnd() * 3.4)
          .add(sv()),
        1.3 + rnd() * 1.5,
        0.8 + rnd() * 1.4,
        i % 3 ? '#c9c5c4' : '#7d7974',
        0.8,
        i < 12 ? 1 : 0,
      );
    for (let i = 0; i < SN; i++) {
      xp.set([at.x, at.y, at.z], i * 3);
      xv[i]
        .copy(dir)
        .multiplyScalar(2 + rnd() * 11)
        .add(sv().multiplyScalar(2.6));
    }
    return true;
  };
  orbit(canvas, st, gone.signal);
  const hero = canvas.closest('.hero') ?? canvas.parentElement;
  hero.addEventListener(
    'pointermove',
    (e) => {
      const b = hero.getBoundingClientRect();
      st.ax = ((e.clientX - b.left) / b.width) * 2 - 1;
      st.ay = ((e.clientY - b.top) / b.height) * 2 - 1;
    },
    { signal: gone.signal },
  );
  let m = MOOD.dusk,
    fresh = true,
    pose = '';
  const envs = {};
  const mood = (name) => {
    m = MOOD[name] || MOOD.dusk;
    U.top.value.set(m.top);
    U.mid.value.set(m.mid);
    U.hor.value.set(m.hor);
    U.star.value = m.star;
    scene.fog.color.set(m.fog);
    key.color.set(m.sun);
    key.intensity = m.k;
    fill.color.set(m.fill);
    fill.intensity = m.fk;
    r.toneMappingExposure = m.exp;
    const [a, b, c, d] = m.env;
    scene.environment = envs[name] ||= env(r, a, b, [
      [-12, 5, -8, 14, 5, c, 5],
      [8, 13, 6, 12, 8, d, 2.2],
    ]);
    lamp.intensity = 110 * m.lamp;
    beamM.uniforms.k.value = m.lamp;
    halos.forEach((h) => (h.material.opacity = Math.min(1, m.lamp + 0.15)));
    snow.material.color.set(m.flake).multiplyScalar(m.up ? 3 : 1);
    snow.material.size = m.up ? 0.075 : 0.12;
    snow.material.blending = m.up ? T.AdditiveBlending : T.NormalBlending;
    snow.material.needsUpdate = true;
    drift.up.value = m.up ? 1 : -1;
    drift.sway.value = m.up ? 0.8 : 0.25;
    fresh = true;
  };
  mood('dusk');
  let cx = 0,
    cy = 0,
    yaw = st.yaw,
    way = 0,
    gone0 = 0;
  const shot = { pos: new T.Vector3(), at: new T.Vector3(), off: [0, 0] },
    zero = new T.Vector3();
  r.shadowMap.autoUpdate = false;
  const stop = run(canvas, r, fx, (dt, t) => {
    const k = 1 - Math.exp(-dt * 4);
    cx += (st.ax - cx) * k;
    cy += (st.ay - cy) * k;
    way += (st.way - way) * (1 - Math.exp(-dt * 6));
    // В пролёте танк возвращается в исходный поворот, иначе камера покажет не ту деталь
    const free = tour ? 1 - M.smoothstep(way, 0, 0.5) : 1,
      home = REST + Math.round((st.yaw - REST) / 6.2832) * 6.2832;
    yaw += (home + (st.yaw - home) * free - yaw) * Math.min(1, k * 1.6);
    load -= dt;
    kick = Math.max(0, kick - dt * 2.4);
    const go = way * (tour ? 1.5 : 2.6);
    onDrive?.(Math.min(1, Math.abs(go - gone0) / Math.max(dt, 0.001) / 2.5));
    gone0 = go;
    tank.root.rotation.y = yaw;
    tank.root.position.set(Math.cos(yaw) * go, 0, -Math.sin(yaw) * go);
    tank.drive(go);
    tank.root.rotation.z = (calm ? 0 : Math.sin(t * 17) * 0.0009) + Math.sin(kick * Math.PI) * 0.022;
    tank.parts.turret.rotation.y = -cx * 0.5 * free;
    tank.parts.gun.rotation.z = M.clamp(-cy * 0.09 * free + 0.03, -0.05, 0.14);
    tank.barrel.position.x = -Math.pow(kick, 2) * 0.5;
    const sh = calm ? 0 : kick * kick * 0.06;
    const narrow = canvas.clientWidth / canvas.clientHeight <= 1.1;
    flight(tour ? way : 0, narrow, shot);
    fit(r, cam, canvas, () => shot.off);
    const rise = tour ? 0 : way,
      base = tour ? tank.root.position : zero;
    cam.position
      .copy(shot.pos)
      .add(base)
      .add(at.set(cx * 0.9 * free, rise * 3.4 - cy * 0.35 * free, -rise * 2));
    cam.position.x += (rnd() - 0.5) * sh;
    cam.position.y += (rnd() - 0.5) * sh;
    cam.lookAt(shot.at.x + base.x, shot.at.y + rise * 0.8, shot.at.z + base.z);
    // Тень пересчитывается, только когда танк сменил позу
    key.target.position.copy(tank.root.position);
    key.position.set(...m.pos).add(tank.root.position);
    // Заполняющий свет идёт за камерой, чтобы ближняя сторона танка не проваливалась в черноту
    if (tour) {
      const lift = 1 - free;
      fill.position.set(4, 5, 9).lerp(at.copy(cam.position).sub(base).setY(5), lift);
      fill.intensity = m.fk * (1 + lift * 0.7);
    }
    const now = [yaw, go, tank.parts.turret.rotation.y, tank.parts.gun.rotation.z, kick]
      .map((v) => v.toFixed(3))
      .join();
    if (fresh || now !== pose) {
      r.shadowMap.needsUpdate = true;
      pose = now;
      fresh = false;
    }
    cam.updateMatrixWorld();
    const lit = !calm && kick > 0.82 ? (kick - 0.82) / 0.18 : 0;
    flash.intensity = lit * 190;
    fire.material.opacity = !calm && kick > 0.8 ? 1 : 0;
    fire.scale.setScalar(3.4 * kick);
    tr.visible = !calm && (shell -= dt) > 0;
    if (tr.visible) tr.position.addScaledVector(dir, dt * 60);
    if (wv < 1 && !calm) {
      wv = Math.min(1, wv + dt * 1.5);
      wave.scale.setScalar(0.5 + 4 * (1 - Math.pow(1 - wv, 3)));
      wave.material.opacity = 0.3 * (1 - wv);
    }
    if (sl > 0 && !calm) {
      sl -= dt;
      for (let i = 0; i < SN; i++) {
        const v = xv[i];
        v.y -= dt * 7;
        v.multiplyScalar(1 - dt * 1.4);
        if (xp[i * 3 + 1] > 0.03) {
          xp[i * 3] += v.x * dt;
          xp[i * 3 + 1] += v.y * dt;
          xp[i * 3 + 2] += v.z * dt;
        }
      }
      sparks.material.opacity = Math.max(0, Math.min(1, sl));
      xg.attributes.position.needsUpdate = true;
    } else sparks.material.opacity = 0;
    if (!calm) {
      U.time.value = t;
      U.bang.value.y *= Math.exp(-dt * 5);
      if ((boom -= dt) < 0) {
        boom = 1.6 + rnd() * 4;
        U.bang.value.set((rnd() - 0.5) * 1.1, m.star ? 0.5 + rnd() * 0.5 : 0);
        onBoom?.(U.bang.value.x);
      }
      drift.time.value += dt;
      if ((idle -= dt) < 0) {
        idle = 0.16;
        tank.root.updateMatrixWorld(true);
        for (const s of [-0.3, 0.3])
          emit(
            tank.root.localToWorld(new T.Vector3(-3.35, 1.3, s)),
            new T.Vector3(0.3 + rnd() * 0.3, 0.55 + rnd() * 0.3, -0.2),
            1.8,
            0.5,
            '#6a6b74',
            0.22,
          );
      }
    }
    for (const o of smoke) {
      const u = o.userData;
      if (u.l > 0) {
        u.l -= dt;
        const a = 1 - u.l / u.L;
        o.position.addScaledVector(u.v, dt);
        u.v.multiplyScalar(1 - dt * 1.7);
        u.v.y += dt * 0.25;
        o.scale.setScalar(u.size * (0.4 + a * 1.9));
        o.material.opacity = Math.max(0, u.op * (1 - a) * Math.min(1, a * 12));
        if (u.hot) {
          const q = Math.max(0, 1 - a * 5);
          o.material.color.copy(u.base);
          o.material.color.r += q * 5;
          o.material.color.g += q * 2;
          o.material.color.b += q * 0.5;
        }
      }
      o.visible = u.l > 0;
    }
    fx.render(scene, cam, t);
  });
  return {
    shoot,
    travel: (value) => {
      st.way = calm ? 0 : M.clamp(value, 0, tour ? LAST : 1);
    },
    mood,
    dispose: () => {
      gone.abort();
      stop();
    },
  };
}
