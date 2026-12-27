import * as T from 'three';

const M = T.MathUtils;

export function env(renderer, top, low, lamps) {
  const s = new T.Scene(),
    g = new T.SphereGeometry(20, 32, 16),
    c = [],
    a = new T.Color(top),
    b = new T.Color(low),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const q = b.clone().lerp(a, M.smoothstep(p.getY(i), -6, 14));
    c.push(q.r, q.g, q.b);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  for (const [x, y, z, w, h, col, k] of lamps) {
    const o = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(k), side: T.DoubleSide }),
    );
    o.position.set(x, y, z);
    o.lookAt(0, 0, 0);
    s.add(o);
  }
  const pm = new T.PMREMGenerator(renderer),
    t = pm.fromScene(s, 0.03).texture;
  pm.dispose();
  return t;
}
export function renderer(canvas) {
  const r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.PCFSoftShadowMap;
  r.toneMapping = T.ACESFilmicToneMapping;
  return r;
}
// Постобработка: свечение ярких мест, виньетка и плёночное зерно
export function post(r) {
  const ok = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float');
  const rt = (s = 0) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: s });
  const main = rt(),
    a = [rt(), rt()],
    b = [rt(), rt()],
    cam = new T.Camera(),
    sc = new T.Scene(),
    quad = new T.Mesh(new T.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  sc.add(quad);
  const mat = (fs, u) =>
    new T.ShaderMaterial({
      uniforms: u,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: 'varying vec2 v;' + fs,
    });
  const bright = mat(
    'uniform sampler2D t;void main(){vec3 c=clamp(texture2D(t,v).rgb,0.,12.);float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.95,2.2,l),1.);}',
    { t: { value: null } },
  );
  const blur = mat(
    'uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.38).rgb+texture2D(t,v-d*1.38).rgb)*.316;c+=(texture2D(t,v+d*3.23).rgb+texture2D(t,v-d*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}',
    { t: { value: null }, d: { value: new T.Vector2() } },
  );
  const out = mat(
    `uniform sampler2D t,g1,g2;uniform float time,power,soft;uniform vec2 px;
    // FXAA: сцена ещё в широком диапазоне яркости, поэтому на время сглаживания её сжимаем
    vec3 s(vec2 o){vec3 c=texture2D(t,v+o*px).rgb;return c/(1.+max(c.r,max(c.g,c.b)));}
    float l(vec3 c){return sqrt(dot(c,vec3(.299,.587,.114)));}
    vec3 aa(){vec3 m=s(vec2(0.));float a=l(s(vec2(-1.,-1.))),b=l(s(vec2(1.,-1.))),c=l(s(vec2(-1.,1.))),d=l(s(vec2(1.,1.))),e=l(m),lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d)));
    vec3 k=m;
    if(hi-lo>max(.02,hi*.08)){vec2 g=vec2(c+d-a-b,a+c-b-d);g=vec2(g.x,g.y);float z=max((a+b+c+d)*.03,.008);g=clamp(g/(min(abs(g.x),abs(g.y))+z),-8.,8.);
    vec3 p=.5*(s(g*-.1667)+s(g*.1667)),w=p*.5+.25*(s(g*-.5)+s(g*.5));float n=l(w);k=n<lo||n>hi?p:w;}
    return k/max(1.-max(k.r,max(k.g,k.b)),.001);}
    void main(){vec2 q=v-.5;vec3 c=(soft>.5?aa():texture2D(t,v).rgb)+(texture2D(g1,v).rgb*.55+texture2D(g2,v).rgb*.8)*power;c*=1.-dot(q,q)*.75;gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy+time,vec2(12.9898,78.233)))*43758.5453)-.5)*.022;}`,
    {
      t: { value: main.texture },
      g1: { value: a[0].texture },
      g2: { value: b[0].texture },
      time: { value: 0 },
      power: { value: 1 },
      soft: { value: 0 },
      px: { value: new T.Vector2() },
    },
  );
  const draw = (m, to) => {
    quad.material = m;
    r.setRenderTarget(to);
    r.render(sc, cam);
  };
  const soft = (p, src, w, h) => {
    blur.uniforms.t.value = src;
    blur.uniforms.d.value.set(1 / w, 0);
    draw(blur, p[1]);
    blur.uniforms.t.value = p[1].texture;
    blur.uniforms.d.value.set(0, 1 / h);
    draw(blur, p[0]);
  };
  let W = 0,
    H = 0;
  return {
    power: out.uniforms.power,
    // Сколько отсчётов на пиксель; без них края сглаживает последний проход
    smooth(samples) {
      main.samples = samples;
      main.dispose();
      out.uniforms.soft.value = samples ? 0 : 1;
    },
    render(scene, cm, time) {
      if (!ok) {
        r.setRenderTarget(null);
        r.render(scene, cm);
        return;
      }
      const w = r.domElement.width,
        h = r.domElement.height;
      if (w !== W || h !== H) {
        W = w;
        H = h;
        main.setSize(w, h);
        out.uniforms.px.value.set(1 / w, 1 / h);
        a.forEach((q) => q.setSize(w >> 2, h >> 2));
        b.forEach((q) => q.setSize(w >> 4, h >> 4));
      }
      r.setRenderTarget(main);
      r.render(scene, cm);
      const sh = r.shadowMap.autoUpdate;
      r.shadowMap.autoUpdate = false;
      bright.uniforms.t.value = main.texture;
      draw(bright, a[0]);
      soft(a, a[0].texture, w >> 2, h >> 2);
      soft(b, a[0].texture, w >> 4, h >> 4);
      soft(b, b[0].texture, w >> 4, h >> 4);
      out.uniforms.time.value = time % 10;
      draw(out, null);
      r.shadowMap.autoUpdate = sh;
    },
  };
}
export function sun(scene, col, k, x, y, z) {
  const l = new T.DirectionalLight(col, k);
  l.position.set(x, y, z);
  l.castShadow = true;
  l.shadow.mapSize.set(2048, 2048);
  l.shadow.bias = -0.0004;
  l.shadow.normalBias = 0.03;
  Object.assign(l.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 40 });
  scene.add(l);
  return l;
}
