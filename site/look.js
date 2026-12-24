// The look of the model: time of day (day, golden hour, night), city lights that grow with the years, snow,
// living water, paper clouds on threads, distance haze, and the finishing pass (contact shading, glow, miniature blur).
// Everything on the map shares the uniforms in U, so one change of light reaches every material at once.
import * as THREE from 'three';

const clamp01 = v => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const table = (T, x) => { if (x <= T[0][0]) return T[0].slice(1); for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const k = (x - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); return T[i].slice(1).map((v, j) => lerp(T[i - 1][j + 1], v, k)); } return T[T.length - 1].slice(1); };

// the hour, as one number: 0 day, 1 golden hour, 1.5 blue hour, 2 night. Moving between them plays the sunset.
const HOURS = [
  { h: 0, sun: 0xfff6e6, sunI: 2.55, dir: [-38, 50, 21], sky: 0xffffff, gnd: 0x9d988f, hemi: 1.35, fog: 0xd9d5cc, bg: [0xdcd9d2, 0xc9c5bd, 0xb9b5ad], refl: 0xe9f1f5, night: 0 },
  { h: 1, sun: 0xffc98e, sunI: 4.9, dir: [-58, 24, 2], sky: 0xb4c6f7, gnd: 0xbfa79a, hemi: 1.2, fog: 0xf0d0ae, bg: [0xf4dcc0, 0xe0bd9c, 0xbd9a86], refl: 0xffdcb4, night: 0.1 },
  { h: 1.3, sun: 0xff7a4a, sunI: 0.7, dir: [-62, 7, 16], sky: 0xa9a5d8, gnd: 0x7a5a66, hemi: 0.95, fog: 0xa8879a, bg: [0xb497a6, 0x857292, 0x5c5478], refl: 0xd29ab0, night: 0.5 },
  { h: 1.3001, sun: 0x9db4ff, sunI: 0.0, dir: [-24, 50, 26], sky: 0xa9a5d8, gnd: 0x7a5a66, hemi: 0.95, fog: 0xa8879a, bg: [0xb497a6, 0x857292, 0x5c5478], refl: 0xd29ab0, night: 0.5 },
  { h: 1.55, sun: 0x9db4ff, sunI: 0.35, dir: [-24, 50, 26], sky: 0x6a78bd, gnd: 0x3a3350, hemi: 0.82, fog: 0x4a5080, bg: [0x5a608f, 0x3f456e, 0x2b2f4e], refl: 0x6d79b4, night: 0.8 },
  { h: 2, sun: 0xa9bcff, sunI: 0.5, dir: [-24, 50, 26], sky: 0x43589a, gnd: 0x1a1a2e, hemi: 0.54, fog: 0x141a2e, bg: [0x181e36, 0x0f1322, 0x080a13], refl: 0x33427a, night: 1 },
];
const C1 = new THREE.Color(), C2 = new THREE.Color();
const mixHex = (a, b, k, out) => out.copy(C1.setHex(a)).lerp(C2.setHex(b), k);

// how the city was lit, by year: [share of windows lit, lamp r, g, b, strength]. Candles and whale oil; gas street lamps
// from the 1820s; electric light from Edison's Pearl Street station (September 4, 1882); sodium and LED later.
const LIGHTS = [
  [1609, 0.0, 1.0, 0.52, 0.20, 0.0], [1625, 0.05, 1.0, 0.52, 0.20, 0.22], [1800, 0.10, 1.0, 0.55, 0.22, 0.32], [1827, 0.12, 1.0, 0.60, 0.27, 0.42],
  [1882, 0.17, 1.0, 0.64, 0.31, 0.56], [1890, 0.20, 1.0, 0.70, 0.40, 0.72], [1915, 0.28, 1.0, 0.75, 0.45, 0.95], [1945, 0.33, 1.0, 0.78, 0.50, 1.05],
  [1965, 0.38, 1.0, 0.80, 0.55, 1.15], [1980, 0.40, 1.0, 0.72, 0.40, 1.2], [2010, 0.42, 1.0, 0.76, 0.46, 1.25], [2020, 0.42, 1.0, 0.86, 0.66, 1.25],
];

// Manhattan below 39th Street, which lost its power on October 29, 2012: a few blocks at a time as uPowR.x goes from 0 to 1
const LOWER = `float lowerM(vec2 p){ vec2 c=floor(p*1.55+.37); float o=fract(sin(dot(c,vec2(12.99,78.23)))*4375.85); return 1.-smoothstep(-.03,.05,min(min(min(min(min(min(dot(p,vec2(-0.4378,-0.8991))-(-4.5405),dot(p,vec2(-0.9989,0.0460))-(-0.6293)),dot(p,vec2(-0.9944,0.1054))-(-0.4810)),dot(p,vec2(-0.3555,0.9347))-(0.3756)),dot(p,vec2(0.9153,0.4028))-(-2.9934)),dot(p,vec2(0.9791,-0.2036))-(-3.4132)),dot(p,vec2(0.9467,-0.3222))-(-3.8150)))*step(o*.96+.02,uPowR.x); }`;
export function createLook({ renderer, scene, camera, controls, ST, MOBILE, W, H }) {
  // ---------- shared uniforms ----------
  const noiseTex = makeNoise();
  const U = {
    uNight: { value: 0 }, uSnow: { value: 0 }, uRain: { value: 0 }, uFall: { value: 0 }, uTime: { value: 0 }, uDist: { value: 30 }, uSunD: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color(1, 1, 1) }, uSkyC: { value: new THREE.Color(1, 1, 1) },
    uLit: { value: 0.2 }, uLampC: { value: new THREE.Color(1, 0.7, 0.4) }, uLampI: { value: 1 }, uPowR: { value: new THREE.Vector4(0, 0, -99, 0) },
    uCloudA: { value: 1 }, uCloudO: { value: new THREE.Vector2() }, uNoise: { value: noiseTex }, uSea: { value: blank(THREE.RedFormat) }, uBuiltT: { value: blank(THREE.RedFormat) }, uHalfM: { value: new THREE.Vector2(W / 2, H / 2) },
    uFogCol: { value: new THREE.Color(1, 1, 1) }, uFogR: { value: new THREE.Vector2(50, 400) }, uWaterQ: { value: 1 },
  };
  function blank(format) { const t = new THREE.DataTexture(new Uint8Array([0]), 1, 1, format); t.needsUpdate = true; return t; }
  function makeNoise() {   // a tiling noise tile: slopes in red and green (for waves), height in blue (clouds, drifts), specks in alpha
    const N = 256, hgt = new Float32Array(N * N); let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (const [cells, amp] of [[8, 1], [16, 0.55], [32, 0.3], [64, 0.14]]) {
      const g = Float32Array.from({ length: cells * cells }, rnd), s = N / cells;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const fx = x / s, fy = y / s, i = Math.floor(fx), j = Math.floor(fy); let u = fx - i, v = fy - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
        const q = (a, b) => g[((j + b) % cells) * cells + ((i + a) % cells)];
        hgt[y * N + x] += amp * ((q(0, 0) * (1 - u) + q(1, 0) * u) * (1 - v) + (q(0, 1) * (1 - u) + q(1, 1) * u) * v);
      }
    }
    let lo = 1e9, hi = -1e9; for (const h of hgt) { lo = Math.min(lo, h); hi = Math.max(hi, h); }
    const d = new Uint8Array(N * N * 4), at = (x, y) => (hgt[((y + N) % N) * N + ((x + N) % N)] - lo) / (hi - lo);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (y * N + x) * 4; d[k] = 128 + (at(x + 1, y) - at(x - 1, y)) * 900; d[k + 1] = 128 + (at(x, y + 1) - at(x, y - 1)) * 900; d[k + 2] = at(x, y) * 255; d[k + 3] = rnd() * 255; }
    const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  }

  // ---------- GLSL shared by the terrain, buildings, models and lines ----------
  const head = `uniform float uFall,uRain,uNight,uSnow,uTime,uDist,uLit,uLampI,uCloudA,uWaterQ; uniform vec3 uSunD,uSunC,uSkyC,uLampC; uniform vec4 uPowR; uniform vec2 uCloudO; uniform sampler2D uNoise;
${LOWER}
float powerAt(vec2 p){ return uPowR.w>1.5 ? lowerM(p) : uPowR.w>.5 ? smoothstep(uPowR.z-1.6,uPowR.z+1.6,distance(p,uPowR.xy)) : 1.; }
float cloudShade(vec2 p){ return 1.-.26*uCloudA*smoothstep(.5,.74,texture2D(uNoise,p*.011+uCloudO).b); }
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// windows too small to draw one by one: light them in groups that grow with distance, so a far tower sparkles instead of glowing like a lamp
float farWin1(vec2 q,float l,float share,float sd){ vec2 c=floor(q/exp2(l)); float h=h12(c+l*17.+sd); return step(1.-share,h)*(.45+1.1*fract(h*37.))*mix(1.,.62,min(1.,l*.2))+share*min(.5,l*.09); }
float farWin(vec2 q,float share,float sd){ float lv=max(0.,log2(max(fwidth(q.x),fwidth(q.y))*2.7)), l0=floor(lv); return mix(farWin1(q,l0,share,sd),farWin1(q,l0+1.,share,sd),smoothstep(.25,.75,lv-l0)); }`;
  const terrain = {
    head: head + `
uniform sampler2D uSea,uBuiltT; uniform vec2 uHalfM; float wat=0.,seaD=0.; vec2 waveG=vec2(0.); vec3 cityGlow=vec3(0.);
vec2 seaUV(vec2 p){ return (p+uHalfM)/(2.*uHalfM); }
vec2 lampCell(vec2 p,float cs){ vec2 r=vec2(p.x*.875-p.y*.485,p.x*.485+p.y*.875); vec2 c=r/cs,i=floor(c),f=fract(c)-.5; float h=h12(i+1.3); vec2 j=vec2(h12(i+3.1),h12(i+7.7))-.5; float d=length(f-j*.66);
  float cr=mix(.055,.17,smoothstep(1.2,6.,uDist)); vec2 af=abs(f); return vec2((smoothstep(cr,cr*.25,d)*1.9+(.2+.3*(1.-smoothstep(1.2,6.,uDist)))*exp(-d*d*20.))*(1.-smoothstep(.34,.5,max(af.x,af.y)))*step(.42,h)*(.12+1.5*h*h*h),1.); }`,
    // runs once the map's own colour is known (diffuseColor); scanCov is how much a scanned survey covers it
    map: `{ vec2 pk=vec2(vXZ.x,-vXZ.y); vec2 su=seaUV(pk); seaD=texture2D(uSea,su).r; float sa=max(fwidth(seaD),.0035); wat=smoothstep(-sa,sa,seaD);
  if(wat>.004){
    float oc=log2(36./max(uDist,.3)), o0=floor(oc), fr=oc-o0; float s0=.2*exp2(o0);
    vec2 a=texture2D(uNoise,pk*s0+vec2(uTime*.011,uTime*.006)).rg+texture2D(uNoise,pk*s0*2.1-vec2(uTime*.013,-uTime*.009)).rg-1.;
    vec2 b=texture2D(uNoise,pk*s0*2.+vec2(uTime*.011,uTime*.006)).rg+texture2D(uNoise,pk*s0*4.2-vec2(uTime*.013,-uTime*.009)).rg-1.;
    waveG=mix(a,b,fr);
    if(uRain>.01){ vec2 rq=pk*26./max(1.,uDist*.35); float rt=uTime*2.2; vec2 rc=floor(rq); float rh=h12(rc+floor(rt+h12(rc)*7.)*3.1); vec2 rf=fract(rq)-.5-(vec2(h12(rc+1.7),h12(rc+5.3))-.5)*.6; float rr=length(rf), rp=fract(rt+h12(rc)*7.); waveG+=uRain*step(.45,rh)*(1.-rp)*smoothstep(.09,0.,abs(rr-rp*.42))*normalize(rf+1e-4)*.9; }   // rings where the drops land
    float deep=smoothstep(0.,1.1,seaD);
    vec3 wc=mix(vec3(.50,.655,.70),vec3(.245,.42,.535),deep);          // paper-blue shallows to deeper channel
    float keep=1.-scanCov*.42;
    float lum=dot(diffuseColor.rgb,vec3(.3333));
    diffuseColor.rgb=mix(diffuseColor.rgb,wc*mix(1.,clamp(lum/.52,.45,1.15),.85),.72*wat*keep);
    // water-lining: the engraver's fine lines that follow the shore, drifting slowly out
    float sp=clamp(uDist*.0085,.012,.3); float ph=pow(max(seaD,0.)/sp,.78); float ln=abs(fract(ph-uTime*.045)-.5)*2.; float fw=max(fwidth(ph)*2.2,.12);
    float line=smoothstep(1.-fw,1.,ln)*exp(-ph*.27)*(1.-smoothstep(.55,1.1,fwidth(ph)*2.));
    diffuseColor.rgb*=1.-line*.3*wat*(1.-scanCov*.8);
    diffuseColor.rgb*=1.+(waveG.x+waveG.y)*.11*wat;
  }
  if(uSnow>.002){ float dr=texture2D(uNoise,pk*.9).b*.55+texture2D(uNoise,pk*5.1).b*.45; float sn=uSnow*(1.-wat)*mix(smoothstep(.62-.5*uSnow,.8-.3*uSnow,dr),1.,uSnow*.55); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.89,.94),sn*.8); }
  if(uFall>.01){ float gr=clamp((diffuseColor.g-max(diffuseColor.r,diffuseColor.b))*9.,0.,1.)*(1.-wat); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.g*vec3(1.28,.86,.42),gr*uFall*.75*(.55+.75*texture2D(uNoise,pk*2.3).b)); }   // parks turn in autumn
  diffuseColor.rgb*=(1.-.2*uRain*(1.-wat))*cloudShade(pk);   // wet ground is darker
  if(uNight>.01){   // street lamps and lit blocks, wherever the city has been built up by this year
    float bd=texture2D(uBuiltT,su).r*(1.-wat); float pw=powerAt(pk)*uLampI*smoothstep(.2,.85,uNight); diffuseColor.rgb*=1.-.42*uNight; float clump=.35+1.3*smoothstep(.3,.75,texture2D(uNoise,pk*.23).b);
    float o=max(0.,log2(uDist/6.5)); float f0=floor(o),k=o-f0; float cs=.046*exp2(f0);
    float g=mix(lampCell(pk,cs).x,lampCell(pk,cs*2.).x,k);
    cityGlow=uLampC*uLampC*(bd*clump*(g*1.35+.028+.012*smoothstep(12.,60.,uDist)))*pw;
    if(wat>.01&&seaD<1.2){   // lights shimmering in the water off the shore
      vec2 vw=pk-vec2(cameraPosition.x,-cameraPosition.z); float vl=length(vw); vec2 n=vw/max(vl,1e-3); float low=vl/length(vec3(vw,cameraPosition.y));   // low: 1 when looking across the water, 0 straight down
      float reach=clamp(uDist*.014,.07,.42), far=reach*2.6, hit=-1.; for(int i=1;i<=6;i++){ float s=far*float(i)/6.; if(texture2D(uSea,seaUV(pk+n*s)).r<-.012){ hit=s; break; } }
      if(hit>0.){ float a=hit-far/6., b=hit; for(int i=0;i<4;i++){ float m=.5*(a+b); if(texture2D(uSea,seaUV(pk+n*m)).r<-.012) b=m; else a=m; } hit=b; }
      float bl=hit>0.?texture2D(uBuiltT,seaUV(pk+n*(hit+.1))).r*exp(-hit/reach):0.; float ax=atan(vw.x,vw.y)*vl/max(1.,uDist*.09);   // across the view, in steps that suit the zoom
      float st=texture2D(uNoise,vec2(ax*1.35,.13)).b*.55+texture2D(uNoise,vec2(ax*3.7,.57)).b*.45; float rip=.55+.45*sin((vl*62./max(1.,uDist*.14))+waveG.x*9.-uTime*1.1);
      float hz=texture2D(uBuiltT,su).r*exp(-seaD/(reach*.55));
      cityGlow+=uLampC*uLampC*pw*wat*vec3(.52,.36,.19)*(bl*smoothstep(.44,.7,st)*(.4+.6*rip)*(.35+.75*low)+hz*.16); }
  } }`,
    // runs after lighting: glints, sky reflection and the city's own light
    light: `if(wat>.004){ vec3 nw=normalize(vec3(-waveG.x*.34,1.,waveG.y*.34)); vec3 nv=normalize((viewMatrix*vec4(nw,0.)).xyz); vec3 vd=normalize(vViewPosition); vec3 ld=normalize((viewMatrix*vec4(uSunD,0.)).xyz);
  float hl=max(dot(nv,normalize(vd+ld)),0.); float sp=pow(hl,150.)*1.5+pow(hl,24.)*.07; float fr=.03+.97*pow(1.-max(dot(nv,vd),0.),4.);
  outgoingLight=mix(outgoingLight,uSkyC,fr*.8*wat*(1.-scanCov*.4)); outgoingLight+=uSunC*sp*wat*(1.-scanCov*.4); }
outgoingLight+=cityGlow;`,
  };

  // Extra touches for the built-in materials: snow on whatever faces up, windows and lamps that light at night,
  // and a soft floodlight for models that should stay readable in the dark.
  //   lamp: always-on bulbs, brighter at night · win: windows, a share of them lit · flood: 0..1 floodlight · em: uses the "lit part" flag of merged models
  function patch(mat, o = {}) {
    const prev = Object.prototype.hasOwnProperty.call(mat, 'onBeforeCompile') ? mat.onBeforeCompile : null;
    const prevKey = Object.prototype.hasOwnProperty.call(mat, 'customProgramCacheKey') ? mat.customProgramCacheKey() : (prev ? prev.toString() : '');
    mat.onBeforeCompile = (sh, r) => {
      if (prev) prev(sh, r);
      for (const k of ['uFall', 'uRain', 'uNight', 'uSnow', 'uTime', 'uDist', 'uLit', 'uLampI', 'uCloudA', 'uWaterQ', 'uSunD', 'uSunC', 'uSkyC', 'uLampC', 'uPowR', 'uCloudO', 'uNoise']) sh.uniforms[k] = U[k];
      const wp = o.win || o.em || o.lamp || o.neck || o.grid || o.leaf;
      if (wp) sh.vertexShader = 'varying vec3 vLkP;\n' + (o.em ? 'varying float vEm;\n' : '') + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>${o.em ? '\n#ifdef USE_COLOR_ALPHA\n vEm=color.w<-1.5?2.:color.w<-.5?1.:0.;\n#else\n vEm=0.;\n#endif' : ''}
{ vec4 lw=vec4(transformed,1.);
#ifdef USE_INSTANCING
 lw=instanceMatrix*lw;
#endif
 vLkP=(modelMatrix*lw).xyz; }${o.grid ? '\n vGN=normalize(mat3(modelMatrix)*normal);' : ''}`);
      if (o.grid) sh.vertexShader = 'varying vec3 vGN;\n' + sh.vertexShader;
      let f = head + (wp ? '\nvarying vec3 vLkP;' : '') + (o.em ? '\nvarying float vEm;' : '') + (o.grid ? '\nvarying vec3 vGN;' : '') + '\n' + sh.fragmentShader;
      f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ float up=dot(normalize(normal),(viewMatrix*vec4(0.,1.,0.,0.)).xyz); float sn=uSnow*smoothstep(.35,.75,up)*${(o.snow ?? 1).toFixed(2)}; ${o.leaf ? 'if(uFall>.01){ float fh=texture2D(uNoise,vLkP.xz*7.+.31).b, lum=dot(diffuseColor.rgb,vec3(.3,.6,.1))*3.6; vec3 ac=mix(vec3(.74,.42,.07),vec3(.62,.13,.05),smoothstep(.42,.6,fh)); ac=mix(ac,vec3(.70,.24,.05),smoothstep(.3,.36,fh)*(1.-smoothstep(.42,.5,fh))); diffuseColor.rgb=mix(diffuseColor.rgb,ac*clamp(lum,.6,1.25),uFall*(.82+.14*fh)); } ' : ''}diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.91,.95),sn*.9); }`);
      let e = '';
      if (o.flood) e += `totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.8,.56)*${o.flood.toFixed(3)}*uNight*min(1.2,uLampI+.35)*${wp ? 'powerAt(vec2(vLkP.x,-vLkP.z))' : '1.'};\n`;
      if (o.pane) e += `{ float pw=${wp ? 'powerAt(vec2(vLkP.x,-vLkP.z))' : '1.'}; totalEmissiveRadiance+=uLampC*uLampC*uNight*uLampI*pw*${(+o.pane).toFixed(2)}; diffuseColor.a*=1.+.9*uNight; }\n`;
      if (o.thin) e += `totalEmissiveRadiance+=diffuseColor.rgb*uSunC*${o.thin.toFixed(2)}*(1.-uNight)*.5;\n`;   // canvas lets some daylight through
      if (o.lamp) e += `{ float pw=powerAt(vec2(vLkP.x,-vLkP.z))${o.blink != null ? `*(.12+.88*step(.5,fract(uTime*1.15+${(+o.blink).toFixed(2)})))` : ''}; totalEmissiveRadiance+=vec3(${(o.glow || [1, 0.66, 0.28]).map(v => v.toFixed(3)).join(',')})*(.2+${(o.gain ?? (o.glow ? 5 : 7.5)).toFixed(2)}*uNight*uNight)*pw; diffuseColor.rgb=mix(diffuseColor.rgb*.35,diffuseColor.rgb,pw); }\n`;
      if (o.win) e += `{ vec3 c=floor(vLkP*vec3(230.,200.,230.)+.5); float hh=h12(c.xz+c.y*17.3); float on=step(1.-min(.92,max(uLit,.17)*${(o.win === true ? 1.7 : o.win).toFixed(2)}),hh); totalEmissiveRadiance+=uLampC*uLampC*on*(.55+.9*fract(hh*37.))*uNight*max(uLampI,.62)*powerAt(vec2(vLkP.x,-vLkP.z)); }\n`;
      if (o.grid) e += `{ float wl=1.-step(.35,abs(vGN.y)); vec2 q=vec2((vLkP.z*vGN.x-vLkP.x*vGN.z)*1000./2.9,vLkP.y*1000./4.6), g=fract(q), ci=floor(q); float aa=clamp(1.6-max(fwidth(q.x),fwidth(q.y))*2.2,0.,1.); float w=step(.24,g.x)*step(g.x,.76)*step(.26,g.y)*step(g.y,.82)*wl;
  diffuseColor.rgb*=1.-.62*w*aa-.17*(1.-aa)*wl; float hh=h12(ci), pw=powerAt(vec2(vLkP.x,-vLkP.z)); totalEmissiveRadiance+=uLampC*uLampC*uNight*uLampI*pw*mix(farWin(q,uLit*1.1,3.)*.62*wl,w*step(1.-uLit*1.35,hh)*(.9+1.2*fract(hh*31.)),aa); }\n`;
      if (o.neck) e += `{ float q=fract((vLkP.x+vLkP.z*.73)*19.); totalEmissiveRadiance+=vec3(1.,.9,.68)*smoothstep(.36,.16,abs(q-.5))*uNight*max(0.,uLampI-.45)*2.4*powerAt(vec2(vLkP.x,-vLkP.z)); }\n`;
      if (o.em) e += `if(vEm>.5) totalEmissiveRadiance+=vec3(1.,.74,.40)*uNight*(vEm>1.5?5.5:1.25)*max(.5,uLampI);\n`;
      f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + e);
      sh.fragmentShader = f;
    };
    const key = 'look|' + JSON.stringify(o) + '|' + prevKey; mat.customProgramCacheKey = () => key;
    return mat;
  }
  // haze for the hand-written line shaders
  const lineFog = { u: { uFogCol: U.uFogCol, uFogR: U.uFogR, uNight: U.uNight, uPowR: U.uPowR, uSnow: U.uSnow },
    vHead: 'varying float vFogZ;', v: 'vFogZ=-(modelViewMatrix*vec4(p,1.)).z;',
    fHead: 'uniform vec3 uFogCol; uniform vec2 uFogR; uniform float uNight; uniform vec4 uPowR; varying float vFogZ; ' + LOWER + ' float powL(vec2 p){ return uPowR.w>1.5 ? lowerM(p) : uPowR.w>.5 ? smoothstep(uPowR.z-1.6,uPowR.z+1.6,distance(p,uPowR.xy)) : 1.; }',
    // colours in these shaders are written as display values: make them linear, add haze, then let three.js encode
    f: `gl_FragColor.rgb=pow(max(gl_FragColor.rgb,0.),vec3(2.2)); gl_FragColor.rgb=mix(gl_FragColor.rgb,uFogCol,smoothstep(uFogR.x,uFogR.y,vFogZ));\n#include <colorspace_fragment>` };

  // ---------- lights ----------
  const hemi = new THREE.HemisphereLight(0xffffff, 0x9d988f, 1.35); scene.add(hemi);
  scene.fog = new THREE.Fog(0xd9d5cc, 60, 600);
  const L = { h: 0, from: 0, to: 0, t: 1, dur: 1, mode: 'day', override: null, drift: 0, snow: 0, snowTo: 0, storm: 0, stormTo: 0, rain: 0, rainTo: 0, fog: 0, fogTo: 0, fall: 0, fallTo: 0, blue: 0, blueTo: 0, near: 0, moveUntil: 0, dirty: true, lastH: -1, sun: null, sunDir: new THREE.Vector3(-38, 50, 21).normalize(), quality: 'high', clouds: true };
  const HR = { day: 0, gold: 1, dusk: 1.34, night: 2 };
  const css = document.documentElement.style, hex = c => '#' + c.getHexString();
  const cA = new THREE.Color(), cSun = new THREE.Color(), fogC = new THREE.Color(), WHITE = new THREE.Color(0xe4e8ee), GREY = new THREE.Color(0x8b93a3);
  let sunLight = null, onSun = null;
  function bindSun(light, cb) { sunLight = light; onSun = cb; }
  function goTo(h, dur) { if (Math.abs(h - L.h) < 1e-3) { L.to = L.from = h; L.t = 1; return; } L.from = L.h; L.to = h; L.t = 0; L.dur = dur ?? 1.6 + 2.6 * Math.abs(h - L.h) / 2; }
  function setLight(mode, dur) { L.mode = mode; L.drift = 0; if (!L.override && mode !== 'drift') goTo(HR[mode], dur); }
  function setSnow(on, storm = false) { L.snowTo = on ? 1 : 0; L.stormTo = storm ? 1 : 0; }
  function setRain(on) { L.rainTo = on ? 1 : 0; }
  function setFog(v) { L.fogTo = +v || 0; }
  function setFall(on) { L.fallTo = on ? 1 : 0; }
  // a moment can borrow the light (and the weather) and gives them back when it ends
  function borrow(o) {
    L.blueTo = (o && o.blue) || 0;
    if (o) { if (!L.override) L.saved = { snow: L.snowTo, storm: L.stormTo, rain: L.rainTo, fog: L.fogTo, fall: L.fallTo }; L.override = o; if (o.light) goTo(HR[o.light], o.dur ?? 3); if (o.snow != null || o.rain != null || o.fog != null || o.fall != null) { setSnow(o.snow, o.storm); setRain(o.rain); setFog(o.fog); setFall(o.fall); } }
    else if (L.override) { L.override = null; U.uPowR.value.w = 0; setSnow(L.saved.snow, L.saved.storm); setRain(L.saved.rain); setFog(L.saved.fog); setFall(L.saved.fall); if (L.mode !== 'drift') goTo(HR[L.mode], 2.2); }
  }
  function applyHour(h) {
    let i = 1; while (i < HOURS.length - 1 && h > HOURS[i].h) i++;
    const a = HOURS[i - 1], b = HOURS[i], k = clamp01((h - a.h) / (b.h - a.h));
    const s = L.snow, st = L.storm, rn = L.rain, fg = L.fog; U.uRain.value = rn;
    const night = lerp(a.night, b.night, k); U.uNight.value = night;
    const dir = [0, 1, 2].map(j => lerp(a.dir[j], b.dir[j], k)); L.sunDir.set(...dir).normalize(); U.uSunD.value.copy(L.sunDir);
    mixHex(a.sun, b.sun, k, cSun); const si = lerp(a.sunI, b.sunI, k) * (1 - 0.25 * s) * (1 - 0.7 * st) * (1 - 0.72 * rn) * (1 - 0.5 * fg);
    if (sunLight) { sunLight.color.copy(cSun); sunLight.intensity = si; }
    U.uSunC.value.copy(cSun).multiplyScalar(Math.min(1.6, si) * (night > 0.6 ? 0.9 : 1));
    mixHex(a.sky, b.sky, k, hemi.color); mixHex(a.gnd, b.gnd, k, hemi.groundColor); hemi.intensity = lerp(a.hemi, b.hemi, k) * (1 + 0.12 * s + 0.75 * st + 0.42 * rn + 0.3 * fg); if (rn > 0) { hemi.color.lerp(cA.setHex(0xa3bad4).multiplyScalar(1 - night * 0.75), 0.8 * rn); hemi.groundColor.lerp(cA.setHex(0x6c7683).multiplyScalar(1 - night * 0.75), 0.7 * rn); }
    mixHex(a.refl, b.refl, k, U.uSkyC.value);
    mixHex(a.fog, b.fog, k, fogC); if (s > 0) fogC.lerp(cA.copy(WHITE).lerp(GREY, st * 0.12).multiplyScalar(1 - night * 0.86), 0.55 * s + 0.3 * st); if (rn > 0) fogC.lerp(cA.setHex(0x9aa5b1).multiplyScalar(1 - night * 0.88), 0.7 * rn); if (fg > 0) fogC.lerp(cA.setHex(0xe3e6e6).multiplyScalar(1 - night * 0.86), 0.5 * fg * (1 - 0.6 * clamp01(1 - Math.abs(h - 1) * 2)));
    const bl = L.blue * (1 - night); if (bl > 0) fogC.lerp(cA.setHex(0xb4d3ea), bl);   // a clear blue sky, for one morning
    scene.fog.color.copy(fogC); U.uFogCol.value.copy(fogC);
    for (let j = 0; j < 3; j++) { mixHex(a.bg[j], b.bg[j], k, cA); if (s > 0) cA.lerp(fogC, (0.35 + 0.3 * st) * s); if (rn > 0) cA.lerp(fogC, 0.62 * rn); if (fg > 0) cA.lerp(fogC, 0.75 * fg); if (bl > 0) cA.lerp(new THREE.Color([0x4f95d6, 0x7fb6e4, 0xb4d3ea][j]), bl); css.setProperty('--bg' + j, hex(cA)); }
    document.body.classList.toggle('dark', night > 0.45); L.night = night;
    U.uCloudA.value = (1 - night) * (1 - st) * (L.clouds ? 1 : 0);
    if (onSun) onSun(L.sunDir);
  }

  // ---------- paper clouds hanging on threads, seen from far enough away ----------
  const clouds = [];
  function buildClouds() {
    const rnd = (() => { let s = 91; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
    const puff = new THREE.IcosahedronGeometry(1, 1), thread = new THREE.LineBasicMaterial({ color: 0x8a857a, vertexColors: true, transparent: true, opacity: 0.5 });
    for (let c = 0; c < (MOBILE ? 6 : 10); c++) {
      const g = new THREE.Group(), n = 5 + Math.floor(rnd() * 4), mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true, transparent: true, opacity: 0, emissive: 0xffffff, emissiveIntensity: 0.12 });
      for (let i = 0; i < n; i++) { const m = new THREE.Mesh(puff, mat), u = (i / (n - 1) - 0.5), r = (0.55 + rnd() * 0.45) * (1 - Math.abs(u) * 0.9); m.scale.set(r * 1.25, r * 0.62, r); m.position.set(u * 3.2, (1 - Math.abs(u) * 1.6) * 0.32 + rnd() * 0.1, (rnd() - 0.5) * 0.8); m.rotation.y = rnd() * 6; m.castShadow = true; g.add(m); }
      const tg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.6, 0), new THREE.Vector3(0, 7, 0)]); tg.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 1, 0.8, 1, 1, 1, 0], 4)); const th = new THREE.Line(tg, thread); g.add(th);
      const s = 0.62 + rnd() * 0.75; g.scale.setScalar(s); g.visible = false; scene.add(g);
      clouds.push({ g, mat, th, x: (rnd() - 0.5) * W * 0.96, z: ((c + 0.5) / (MOBILE ? 6 : 10) - 0.5) * H * 0.94, y: 3.0 + rnd() * 2.2, v: 0.05 + rnd() * 0.05, r: 2.2 * s, bob: rnd() * 6 });
    }
  }
  const seg = new THREE.Vector3(), cp = new THREE.Vector3(), q0 = new THREE.Vector3();
  function updateClouds(t, dt, dist) {
    const want = L.clouds && !ST.flat && dist > 15 && L.quality !== 'fast'; if (!clouds.length) { if (!want) return; buildClouds(); }
    const far = smooth(15, 27, dist) * (1 - 0.85 * L.storm) * (ST.flat || !L.clouds || L.quality === 'fast' ? 0 : 1);
    seg.copy(controls.target).sub(camera.position); const len = seg.length(); seg.divideScalar(len);
    for (const c of clouds) {
      c.x += c.v * dt * 1.6; if (c.x > W * 0.48) c.x = -W * 0.48;
      cp.set(c.x, c.y + Math.sin(t * 0.25 + c.bob) * 0.08, c.z); c.g.position.copy(cp);
      const u = Math.max(0, Math.min(len, q0.copy(cp).sub(camera.position).dot(seg))); const d = q0.copy(camera.position).addScaledVector(seg, u).distanceTo(cp);   // clear of the line of sight
      const op = far * smooth(c.r * 1.1, c.r * 2.4 + dist * 0.05, d) * smooth(-W * 0.48, -W * 0.4, c.x) * (1 - smooth(W * 0.4, W * 0.48, c.x));
      c.g.visible = op > 0.02; c.mat.opacity = op * 0.94 * (1 - 0.7 * L.fog); c.mat.color.setScalar(1 - 0.38 * L.rain); c.mat.emissiveIntensity = 0.12 * (1 - L.night); c.th.visible = op > 0.5 && L.night < 0.4;
      for (const m of c.g.children) if (m.isMesh) m.castShadow = op > 0.35;
    }
  }

  // ---------- rain: short slanting strokes, fixed to the world like the snow ----------
  let rainLn = null; const rainU = { uC: { value: new THREE.Vector3() }, uS: { value: 1 }, uT: { value: 0 }, uA: { value: 0 }, uN: U.uNight };
  function buildRain() {
    const N = MOBILE ? 1100 : 3400, p = new Float32Array(N * 6), r = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) { const q = [Math.random(), Math.random(), Math.random()], a = Math.random(); for (let e = 0; e < 2; e++) { p.set(q, (i * 2 + e) * 3); r[(i * 2 + e) * 2] = a; r[(i * 2 + e) * 2 + 1] = e; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.BufferAttribute(r, 2));
    rainLn = new THREE.LineSegments(g, new THREE.ShaderMaterial({ uniforms: rainU, transparent: true, depthWrite: false,
      vertexShader: `uniform vec3 uC; uniform float uS,uT,uA; attribute vec2 aR; varying float vA;
void main(){ vec3 sz=vec3(uS,uS*.7,uS), dir=vec3(.13,-1.,.05); vec3 w=uC+(fract(position+dir*uT*(.95+.5*aR.x)-uC/sz)-.5)*sz; w.y+=uS*.18; w-=dir*uS*(.014+.02*aR.x)*aR.y;
 vec4 mv=viewMatrix*vec4(w,1.); gl_Position=projectionMatrix*mv; vA=uA*(1.-aR.y)*(.25+.45*aR.x)*smoothstep(0.,uS*.1,-mv.z); }`,
      fragmentShader: 'uniform float uN; varying float vA; void main(){ gl_FragColor=vec4(mix(vec3(.30,.35,.41),vec3(.34,.38,.46),uN),vA); }' }));
    rainLn.frustumCulled = false; rainLn.renderOrder = 6; scene.add(rainLn);
  }

  // ---------- falling snow: flakes fixed to the world, wrapping round the view ----------
  let snowPts = null; const snowU = { uC: { value: new THREE.Vector3() }, uS: { value: 1 }, uT: { value: 0 }, uA: { value: 0 }, uStorm: { value: 0 }, uPx: { value: 1 }, uN: U.uNight };
  function buildSnow() {
    const N = MOBILE ? 1500 : 5200, p = new Float32Array(N * 3), r = new Float32Array(N); for (let i = 0; i < N; i++) { p[i * 3] = Math.random(); p[i * 3 + 1] = Math.random(); p[i * 3 + 2] = Math.random(); r[i] = Math.random(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.BufferAttribute(r, 1));
    snowPts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: snowU, transparent: true, depthWrite: false,
      vertexShader: `uniform vec3 uC; uniform float uS,uT,uA,uStorm,uPx; attribute float aR; varying float vA;
void main(){ vec3 sz=vec3(uS,uS*.7,uS); float sp=.05+.05*aR; vec3 wind=vec3(.03+.42*uStorm*(.8+.4*aR),-sp*(1.+uStorm*1.4),.012+.16*uStorm);
 vec3 b=position+wind*uT+vec3(sin(uT*1.3+aR*40.)*.006,0.,cos(uT*1.1+aR*50.)*.006); vec3 w=uC+(fract(b-uC/sz)-.5)*sz; w.y+=uS*.18;
 vec4 mv=viewMatrix*vec4(w,1.); gl_Position=projectionMatrix*mv; float keep=step(aR,.3+.7*uStorm); gl_PointSize=keep*uPx*(1.3+2.6*aR*aR)*clamp(uS*.75/max(.05,-mv.z),.6,2.2);
 vA=uA*(.6+.4*aR)*(1.+.3*uStorm)*smoothstep(0.,uS*.12,-mv.z)*keep; }`,
      fragmentShader: `uniform float uN; varying float vA; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.18,d)*vA; if(a<.01) discard; vec3 c=mix(vec3(1.),vec3(.72,.78,.95),uN); gl_FragColor=vec4(c,a*.92);\n#include <colorspace_fragment>\n}` }));
    snowPts.frustumCulled = false; snowPts.renderOrder = 9; scene.add(snowPts);
  }

  // ---------- autumn: a few big leaves tumbling down, only when you are close enough to see trees ----------
  let leafPts = null; const leafU = { uC: { value: new THREE.Vector3() }, uS: { value: 1 }, uT: { value: 0 }, uA: { value: 0 }, uPx: { value: 1 }, uN: U.uNight };
  function buildLeaves() {
    const N = MOBILE ? 170 : 420, p = new Float32Array(N * 3), r = new Float32Array(N * 2); for (let i = 0; i < N; i++) { p.set([Math.random(), Math.random(), Math.random()], i * 3); r[i * 2] = Math.random(); r[i * 2 + 1] = Math.random(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.BufferAttribute(r, 2));
    leafPts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: leafU, transparent: true, depthWrite: false,
      vertexShader: `uniform vec3 uC; uniform float uS,uT,uA,uPx; attribute vec2 aR; varying float vA; varying vec2 vR; varying float vT;
void main(){ vec3 sz=vec3(uS,uS*.62,uS); vec3 b=position+vec3(.022+.012*aR.y,-(.03+.022*aR.x),.008)*uT+vec3(sin(uT*.9+aR.x*40.)*.018,sin(uT*1.8+aR.y*30.)*.004,cos(uT*.7+aR.y*50.)*.014); vec3 w=uC+(fract(b-uC/sz)-.5)*sz; w.y+=uS*.2;
 vec4 mv=viewMatrix*vec4(w,1.); gl_Position=projectionMatrix*mv; gl_PointSize=uPx*(6.+7.*aR.y)*clamp(uS*.6/max(.05,-mv.z),.5,1.9); vA=uA*smoothstep(uS*.03,uS*.16,-mv.z); vR=aR; vT=uT; }`,
      fragmentShader: `uniform float uN; varying float vA; varying vec2 vR; varying float vT; void main(){ vec2 q=gl_PointCoord-.5; float a=vT*(.8+vR.x*1.6)+vR.y*6.28; q=mat2(cos(a),sin(a),-sin(a),cos(a))*q; float fl=.35+.65*abs(cos(vT*(1.6+vR.y)+vR.x*9.)); q.y/=fl;
 float d=length(vec2(q.x*(1.+.6*q.x),q.y*2.1)); float al=smoothstep(.47,.40,d)*vA; if(al<.02) discard; vec3 c=vR.x<.34?vec3(.80,.47,.08):vR.x<.67?vec3(.74,.25,.06):vec3(.60,.12,.05); c*=(.82+.3*fl)*(1.-.62*uN)*(1.-.35*smoothstep(.05,.0,abs(q.y))*step(abs(q.x),.36)); gl_FragColor=vec4(c,al);\n#include <colorspace_fragment>\n}` }));
    leafPts.frustumCulled = false; leafPts.renderOrder = 8; scene.add(leafPts);
  }

  // ---------- traffic at night: headlights one way, tail lights the other, on avenues and expressways ----------
  let traffic = null; const trU = { uYear: { value: 1900 }, uWidth: { value: 0.1 }, ...lineFog.u, uTime: U.uTime, uDist: U.uDist };
  function setTraffic(lines, groundY) {   // lines: [{ pts: [[x, y]…], o, c, w }]
    const pos = [], perp = [], side = [], dist = [], life = [], wd = [], idx = []; let v = 0;
    for (const ln of lines) {
      const P = []; for (let i = 0; i < ln.pts.length - 1; i++) { const a = ln.pts[i], b = ln.pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.25)); for (let k = 0; k < n; k++) P.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } P.push(ln.pts[ln.pts.length - 1]);
      let d = (v * 0.37) % 5;
      P.forEach((p, i) => {
        const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; let dx = b[0] - a[0], dz = -(b[1] - a[1]); const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; if (i) d += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]);
        for (const s of [-1, 1]) { pos.push(p[0], 0, -p[1]); perp.push(-dz, dx); side.push(s); dist.push(d); life.push(ln.o, ln.c); wd.push(ln.w); v++; }
        if (i < P.length - 1) { const q = v - 2; idx.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); }
      });
    }
    const g = new THREE.BufferGeometry(), A = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); A('position', pos, 3); A('aPerp', perp, 2); A('aSide', side, 1); A('aDist', dist, 1); A('aLife', life, 2); A('aW', wd, 1); g.setIndex(idx);
    traffic = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...trU, uMask: maskU.uMask, uMaskH: maskU.uMaskH }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `uniform float uYear,uWidth; attribute vec2 aPerp,aLife; attribute float aSide,aDist,aW; varying float vS,vD,vL; varying vec2 vM; ${lineFog.vHead}
void main(){ vec3 p=position; p.x+=aPerp.x*aSide*uWidth*aW*.5; p.z+=aPerp.y*aSide*uWidth*aW*.5; p.y+=.014; vS=aSide; vD=aDist; vL=clamp((uYear-aLife.x)/12.,0.,1.)*step(uYear,aLife.y); vM=vec2(p.x,-p.z); ${lineFog.v} gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
      fragmentShader: `uniform float uTime,uDist; uniform vec4 uMask; uniform vec3 uMaskH; varying float vS,vD,vL; varying vec2 vM; ${lineFog.fHead}
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float car(float sp,float dir,float lane){ float x=vD/sp+dir*uTime*.055/sp*max(1.,uDist*.16)*.9; float i=floor(x),f=fract(x)-.5; float on=step(.42,h1(i+dir*31.)); float o=(h1(i+9.)-.5)*.5; float dx=(f-o)*2.6, dy=(vS-lane)*1.5; return on*(exp(-(dx*dx*7.+dy*dy*4.))+.0); }
void main(){ if(vL<=0.) discard;
 float o=max(0.,log2(uDist/2.5)),f0=floor(o),k=o-f0,sp=.055*exp2(f0);
 float a=mix(car(sp,1.,.5),car(sp*2.,1.,.5),k), b=mix(car(sp,-1.,-.5),car(sp*2.,-1.,-.5),k);
 vec3 c=(vec3(1.,.9,.7)*a+vec3(1.,.16,.08)*b)*vL*uNight*(1.-smoothstep(uFogR.x,uFogR.y,vFogZ)); if(max(c.r,c.g)<.01) discard; gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` }));
    traffic.frustumCulled = false; traffic.renderOrder = 1; traffic.visible = false; traffic.userData.groundY = groundY; scene.add(traffic); groundTraffic();
  }
  function groundTraffic() { for (const m of [traffic, streets]) { if (!m) continue; const p = m.geometry.attributes.position, gy = m.userData.groundY; for (let i = 0; i < p.count; i++) p.setY(i, Math.max(0, gy(p.getX(i), -p.getZ(i)))); p.needsUpdate = true; } }
  // the Manhattan grid as real streets, for close-ups: roadway, sidewalks, lane marks, and lamps at night
  let streets = null; const stU = { uYear: { value: 1900 }, uStA: { value: 0 } };
  function setStreets(lines, groundY) {   // lines: [{ segs: [[x0, y0, x1, y1]…], built, major }]
    const pos = [], nor = [], perp = [], sd = [], idx = []; let v = 0;
    for (const g of lines) for (const [x0, y0, x1, y1] of g.segs) {
      const l = Math.hypot(x1 - x0, y1 - y0); if (l < 1e-4) continue; const n = Math.max(1, Math.ceil(l / 0.12)), dx = (x1 - x0) / l, dy = (y1 - y0) / l;
      for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; for (const s of [-1, 1]) { pos.push(x, 0, -y); nor.push(0, 1, 0); perp.push(-dy * s, -dx * s); sd.push(s, l * i / n + x0 * 7.3, g.major ? 0.0305 : 0.0183, g.built); v++; } if (i < n) { const q = v - 2; idx.push(q, q + 2, q + 1, q + 2, q + 3, q + 1); } }
    }
    const g = new THREE.BufferGeometry(), A = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); A('position', pos, 3); A('normal', nor, 3); A('aPerp', perp, 2); A('aSt', sd, 4); g.setIndex(idx);
    const mat = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U, stU, { uMask: maskU.uMask, uMaskH: maskU.uMaskH });
      sh.vertexShader = 'attribute vec2 aPerp; attribute vec4 aSt; varying vec4 vSt; varying vec2 vPk;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position; transformed.xz+=aPerp*aSt.z*.5; transformed.y+=.0016; vSt=aSt; vPk=vec2(transformed.x,-transformed.z);');
      sh.fragmentShader = head + '\nuniform float uYear,uStA; uniform vec4 uMask; uniform vec3 uMaskH; varying vec4 vSt; varying vec2 vPk;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{ if(uYear<vSt.w) discard;
  float a=abs(vSt.x), m=vSt.y*1000., fw=fwidth(a)*1.2; float walk=smoothstep(.70-fw,.70+fw,a); vec3 road=mix(vec3(.60,.55,.48),vec3(.50,.49,.48),smoothstep(1880.,1920.,uYear)); vec3 c=mix(road,vec3(.86,.83,.77),walk);
  c*=1.-.25*smoothstep(fw*1.6,0.,abs(a-.70)); float fl=fwidth(m); float ln=smoothstep(.035+fw,.035,a)*step(.5,fract(m/9.))*smoothstep(1915.,1925.,uYear)*(1.-smoothstep(.8,3.,fl)); c=mix(c,vec3(.93,.88,.70),ln*.75);
  diffuseColor.rgb=pow(c,vec3(2.2)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.87,.92),uSnow*mix(.62,.9,walk)); diffuseColor.a=uStA; }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ float m=vSt.y*1000., q=(fract(m/38.)-.5)*38., w=vSt.z*500.; float d=length(vec2(q,(abs(vSt.x)-.74)*w)); float gl=exp(-d*d*.022)*.55+smoothstep(1.7,.4,d)*2.2; totalEmissiveRadiance+=uLampC*uLampC*gl*uLampI*smoothstep(.2,.85,uNight)*powerAt(vPk)*step(1826.,uYear); }`);
    };
    streets = new THREE.Mesh(g, mat); streets.receiveShadow = !MOBILE; streets.frustumCulled = false; streets.renderOrder = 0.5; streets.visible = false; streets.userData.groundY = groundY; scene.add(streets); groundTraffic();
  }
  let maskU = { uMask: { value: new THREE.Vector4() }, uMaskH: { value: new THREE.Vector3() } };

  // ---------- the finishing pass ----------
  const SZ = new THREE.Vector2(), quad = new THREE.PlaneGeometry(2, 2), qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), qScene = new THREE.Scene(), qMesh = new THREE.Mesh(quad); qMesh.frustumCulled = false; qScene.add(qMesh);
  const vs = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', base = { vertexShader: vs, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending };
  const bright = new THREE.ShaderMaterial({ ...base, uniforms: { t: { value: null }, uPx: { value: new THREE.Vector2() } }, fragmentShader: `uniform sampler2D t; uniform vec2 uPx; varying vec2 vUv;
vec3 b(vec2 o){ vec3 c=min(texture2D(t,vUv+o*uPx).rgb,vec3(9.)); float m=max(c.r,max(c.g,c.b)); return c*smoothstep(.34,.95,m); }
void main(){ gl_FragColor=vec4((b(vec2(-1.,-1.))+b(vec2(1.,-1.))+b(vec2(-1.,1.))+b(vec2(1.,1.)))*.25,1.); }` });
  const blur = new THREE.ShaderMaterial({ ...base, uniforms: { t: { value: null }, uD: { value: new THREE.Vector2() } }, fragmentShader: `uniform sampler2D t; uniform vec2 uD; varying vec2 vUv;
void main(){ vec3 c=texture2D(t,vUv).rgb*.227; c+=(texture2D(t,vUv+uD*1.385).rgb+texture2D(t,vUv-uD*1.385).rgb)*.316; c+=(texture2D(t,vUv+uD*3.231).rgb+texture2D(t,vUv-uD*3.231).rgb)*.0703; gl_FragColor=vec4(c,1.); }` });
  const aoMat = new THREE.ShaderMaterial({ ...base, uniforms: { tDepth: { value: null }, uRes: { value: new THREE.Vector2() }, uNear: { value: 0.05 }, uFar: { value: 600 }, uR: { value: 10 }, uW: { value: 0.3 }, uFocusZ: { value: 10 } }, fragmentShader: `uniform sampler2D tDepth; uniform vec2 uRes; uniform float uNear,uFar,uR,uW,uFocusZ; varying vec2 vUv;
float linZ(vec2 uv){ float d=texture2D(tDepth,uv).x; return uNear*uFar/(uFar-d*(uFar-uNear)); }
void main(){   // a spot is darker when its surroundings, taken in opposite pairs, stand nearer the eye than it does
 float z=linZ(vUv), oc=0.; if(z<uFar*.5){ vec2 c=mod(floor(gl_FragCoord.xy),4.); float n=(mod(c.x*5.+c.y*3.,16.)+.5)/16.; float R=clamp(uR*uFocusZ/z,1.5,30.);
  for(int i=0;i<8;i++){ float a=(float(i)+n)*.3927, r=R*(.18+.82*fract(n*3.+float(i)*.618)); vec2 o=vec2(cos(a),sin(a))*r/uRes; float z1=linZ(vUv+o), z2=linZ(vUv-o); float d=z-.5*(z1+z2); float rg=1.-smoothstep(uW*1.1,uW*3.2,max(abs(z-z1),abs(z-z2))); oc+=clamp(d/uW,-.22,1.)*rg; } oc/=8.; }
 gl_FragColor=vec4(clamp(oc*.5+.25,0.,1.),min(z/uFar,1.),0.,1.); }` });
  const aoBlur = new THREE.ShaderMaterial({ ...base, uniforms: { t: { value: null }, uPx: { value: new THREE.Vector2() }, uW: { value: 0.001 } }, fragmentShader: `uniform sampler2D t; uniform vec2 uPx; uniform float uW; varying vec2 vUv;
void main(){ vec2 c=texture2D(t,vUv).rg; float s=0.,w=0.; for(int i=0;i<4;i++) for(int j=0;j<4;j++){ vec2 q=texture2D(t,vUv+(vec2(float(i),float(j))-1.5)*uPx).rg; float k=exp(-abs(q.y-c.y)/uW)+.02; s+=q.x*k; w+=k; } gl_FragColor=vec4(s/w,c.y,0.,1.); }` });
  const half = new THREE.ShaderMaterial({ ...base, uniforms: { t: { value: null }, uPx: { value: new THREE.Vector2() } }, fragmentShader: `uniform sampler2D t; uniform vec2 uPx; varying vec2 vUv;
void main(){ vec4 c=vec4(0.); for(int i=0;i<4;i++) for(int j=0;j<4;j++) c+=min(texture2D(t,vUv+(vec2(float(i),float(j))-1.5)*uPx),vec4(5.)); gl_FragColor=c/16.; }` });
  const fin = new THREE.ShaderMaterial({ ...base,
    uniforms: { t: { value: null }, tH: { value: null }, tAO: { value: null }, tDepth: { value: null }, tB1: { value: null }, tB2: { value: null }, uRes: { value: new THREE.Vector2() }, uBloom: { value: 0 }, uAO: { value: 0 }, uAmt: { value: 0 }, uFocus: { value: 0.5 }, uFocusZ: { value: 10 }, uNear: { value: 0.05 }, uFar: { value: 600 }, uDeep: { value: 0 }, uFg: { value: 0 }, uFgC: { value: new THREE.Color() }, uFgG: { value: new THREE.Color() }, uFgH: { value: new THREE.Vector4() }, uCamM: { value: new THREE.Matrix4() }, uTan: { value: new THREE.Vector2() }, uNoise: U.uNoise },
    defines: { TAPS: MOBILE ? 12 : 24 },
    fragmentShader: `uniform sampler2D t,tH,tAO,tDepth,tB1,tB2,uNoise; uniform mat4 uCamM; uniform vec2 uRes,uTan; uniform vec3 uFgC,uFgG; uniform vec4 uFgH; uniform float uFg; uniform float uBloom,uAO,uAmt,uFocus,uFocusZ,uNear,uFar,uDeep; varying vec2 vUv;
float linZ(vec2 uv){ float d=texture2D(tDepth,uv).x; return uNear*uFar/(uFar-d*(uFar-uNear)); }
float coc(vec2 uv){ if(uDeep<.5){ float d=abs(uv.y-uFocus); return smoothstep(.07,.49,d)*(uv.y>uFocus?1.15:.9); } return clamp(abs(1.-uFocusZ/linZ(uv))*1.8-.06,0.,1.); }
// low fog: thick at the water, thinning upward, in slow banks. uFgH: layer height, density, size of the banks, time
float fogN(vec2 p){ return texture2D(uNoise,p*uFgH.z+vec2(uFgH.w*.0021,uFgH.w*.0007)).b*.62+texture2D(uNoise,p*uFgH.z*2.7-vec2(uFgH.w*.0016,-uFgH.w*.0012)).b*.38; }
float fogAt(vec2 uv){ float z=linZ(uv); vec3 o=uCamM[3].xyz, d=mat3(uCamM)*vec3((uv.x*2.-1.)*uTan.x,(uv.y*2.-1.)*uTan.y,-1.); vec3 e=o+d*min(z,uFar*.9); float h=uFgH.x, dy=e.y-o.y, L=length(e-o);
 float ea=exp(-max(o.y,0.)/h), eb=exp(-max(e.y,0.)/h); float I=abs(dy)<h*.02?ea*L:abs(ea-eb)*h*L/abs(dy);
 vec3 nd=normalize(e-o); float back=h*1.1/max(abs(nd.y),.06); float n=.6*fogN(e.xz)+.4*fogN((e-nd*min(back,L*.5)).xz); return 1.-exp(-I*uFgH.y*(.12+2.3*smoothstep(.36,.72,n))); }
void main(){ vec4 c=texture2D(t,vUv);
 if(uAO>.01){ float oc=texture2D(tAO,vUv).r*2.-.5; c.rgb*=1.-uAO*clamp(oc*1.75,-.09,.72); }
 float r=uAmt*coc(vUv);
 if(r>=.35){ vec4 acc=c; float ws=1.; for(int i=0;i<TAPS;i++){ float a=float(i)*2.39996, rr=sqrt((float(i)+.5)/float(TAPS))*r; vec2 o=vUv+vec2(cos(a),sin(a))*rr/uRes; float w=uDeep>.5?mix(.15,1.,coc(o)):1.; acc+=texture2D(tH,o)*w; ws+=w; } vec4 bl=acc/ws; c=mix(c,bl,smoothstep(.35,3.,r)); }
 if(uFg>.004){ float f=fogAt(vUv)*uFg; vec3 gl=uFgG*max(dot(texture2D(tB2,vUv).rgb,vec3(.6)),0.); c.rgb=mix(c.rgb,(uFgC+gl)*c.a,f); }
 if(uBloom>.001){ vec3 b=texture2D(tB1,vUv).rgb*.68+texture2D(tB2,vUv).rgb*1.25; c.rgb+=b*uBloom; c.a=max(c.a,min(1.,max(b.r,max(b.g,b.b))*uBloom)); c.rgb=mix(c.rgb,1.-exp(-c.rgb*1.25),.55*uBloom); }
 float al=clamp(c.a,0.,1.); vec4 o=linearToOutputTexel(vec4(c.rgb/max(al,.004),1.)); gl_FragColor=vec4(o.rgb*al,al); }` });   // edges against the backdrop are partly see-through: encode the colour first, then fade it
  let RT = null, B = [], AO = [], HB = null, ok = true;
  function targets() {
    renderer.getDrawingBufferSize(SZ);
    const type = L.night > 0.05 ? THREE.HalfFloatType : THREE.UnsignedByteType;
    if (!RT || RT.width !== SZ.x || RT.height !== SZ.y || RT.texture.type !== type) {
      if (RT) { RT.depthTexture.dispose(); RT.dispose(); [...B, ...AO, HB].forEach(b => b && b.dispose()); }
      RT = new THREE.WebGLRenderTarget(SZ.x, SZ.y, { samples: L.quality === 'fast' ? 0 : MOBILE ? 2 : 4, depthTexture: new THREE.DepthTexture(SZ.x, SZ.y), type, colorSpace: type === THREE.UnsignedByteType ? THREE.SRGBColorSpace : THREE.NoColorSpace });
      const mk = k => new THREE.WebGLRenderTarget(Math.max(8, Math.round(SZ.x / k)), Math.max(8, Math.round(SZ.y / k)), { depthBuffer: false, type: THREE.HalfFloatType });
      const u = Math.max(1, renderer.getPixelRatio()); B = [mk(3 * u), mk(3 * u), mk(9 * u), mk(9 * u)]; HB = mk(3); AO = [mk(1.5 * Math.min(u, 1.35)), mk(1.5 * Math.min(u, 1.35))];
    }
  }
  const pass = (mat, to) => { qMesh.material = mat; renderer.setRenderTarget(to); renderer.render(qScene, qCam); };
  function render(blurPx) {
    if (L.sharp) blurPx = 0;
    const ao = !MOBILE && L.quality === 'high' && !ST.flat ? 0.85 : 0, bloom = smooth(0.08, 0.7, L.night || 0) * 0.95;
    const fog = L.fog > 0.004 && !ST.flat ? L.fog : 0;
    if (!ok || (ao < 0.01 && bloom < 0.01 && blurPx < 0.5 && !fog)) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
    try {
      targets();
      const sh = renderer.shadowMap.needsUpdate; renderer.setRenderTarget(RT); renderer.clear(); renderer.render(scene, camera); if (sh) renderer.shadowMap.needsUpdate = false;
      if (bloom > 0.01) {
        bright.uniforms.t.value = RT.texture; bright.uniforms.uPx.value.set(0.75 / B[0].width, 0.75 / B[0].height); pass(bright, B[0]);
        const bl = (a, b, k) => { blur.uniforms.t.value = a.texture; blur.uniforms.uD.value.set(k / a.width, 0); pass(blur, b); blur.uniforms.t.value = b.texture; blur.uniforms.uD.value.set(0, k / a.height); pass(blur, a); };
        bl(B[0], B[1], 1); blur.uniforms.t.value = B[0].texture; blur.uniforms.uD.value.set(0, 0); pass(blur, B[2]); bl(B[2], B[3], 1); bl(B[2], B[3], 1.8);
      }
      const u = fin.uniforms, dist = camera.position.distanceTo(controls.target);
      if (blurPx >= 0.5) { half.uniforms.t.value = RT.texture; half.uniforms.uPx.value.set(1 / SZ.x, 1 / SZ.y); pass(half, HB); }
      u.tH.value = HB.texture;
      if (ao > 0.01) {
        const a = aoMat.uniforms; a.tDepth.value = RT.depthTexture; a.uRes.value.set(AO[0].width, AO[0].height); a.uNear.value = camera.near; a.uFar.value = camera.far; a.uFocusZ.value = dist; a.uW.value = dist * 0.0085; a.uR.value = 0.0085 * AO[0].height / (2 * Math.tan(camera.fov * Math.PI / 360)); pass(aoMat, AO[0]);
        aoBlur.uniforms.t.value = AO[0].texture; aoBlur.uniforms.uPx.value.set(1 / AO[0].width, 1 / AO[0].height); aoBlur.uniforms.uW.value = dist * 0.02 / camera.far; pass(aoBlur, AO[1]);
      }
      u.t.value = RT.texture; u.tAO.value = AO[1].texture; u.tDepth.value = RT.depthTexture; u.tB1.value = B[0].texture; u.tB2.value = B[2].texture; u.uRes.value.copy(SZ); u.uBloom.value = bloom; u.uAO.value = ao * (1 - 0.45 * L.night) * (1 - 0.6 * fog);
      u.uFg.value = fog; if (fog) { const h = Math.max(0.016, Math.min(0.24, 0.012 + dist * 0.015)), T2 = Math.tan(camera.fov * Math.PI / 360); u.uFgH.value.set(h, 0.34 / h, Math.max(0.05, Math.min(1.3, 1.1 / dist)), U.uTime.value * Math.max(1, Math.min(5, 4 / dist))); u.uCamM.value.copy(camera.matrixWorld); u.uTan.value.set(T2 * camera.aspect, T2); u.uFgC.value.copy(scene.fog.color).multiplyScalar(1.02); u.uFgG.value.copy(U.uLampC.value).multiplyScalar(bloom * 1.6); }
      u.uFocusZ.value = dist; u.uNear.value = camera.near; u.uFar.value = camera.far; u.uDeep.value = MOBILE ? 0 : 1; u.uAmt.value = blurPx;
      q0.copy(controls.target).project(camera); u.uFocus.value = Math.min(0.85, Math.max(0.15, q0.y * 0.5 + 0.5));
      renderer.setRenderTarget(null); qMesh.material = fin; renderer.render(qScene, qCam);
    } catch (e) { console.warn('finishing pass unavailable', e); ok = false; renderer.setRenderTarget(null); renderer.render(scene, camera); }
  }

  // ---------- each frame ----------
  function update(now, dt) {
    const t = now / 1000, dist = camera.position.distanceTo(controls.target);
    { const n = L.near || Math.max(0.004, Math.min(0.05, dist * 0.045)); if (Math.abs(n - camera.near) > camera.near * 0.04) { camera.near = n; camera.updateProjectionMatrix(); } }   // lets you get right up to the miniatures
    U.uTime.value = t % 3600; U.uDist.value = dist; U.uCloudO.value.set(t * 0.0011, t * 0.0004);
    if (L.mode === 'drift' && !L.override && L.t >= 1) {   // a whole day in two minutes: day, sunset, night, dawn
      L.drift += dt; const c = L.drift % 120, h = c < 40 ? 0 : c < 62 ? 2 * smooth(40, 62, c) : c < 98 ? 2 : 2 * (1 - smooth(98, 118, c)); L.h = L.h + (h - L.h) * Math.min(1, dt * 1.5); L.dirty = true;
    } else if (L.t < 1) { L.t = Math.min(1, L.t + dt / L.dur); const e = L.t * L.t * (3 - 2 * L.t); L.h = L.from + (L.to - L.from) * e; L.dirty = true; }
    const ap = (k, to, r) => { const v = L[k]; if (v === to) return; const n = Math.abs(to - v) < 0.004 ? to : v + (to - v) * Math.min(1, dt * r); L[k] = n; L.dirty = true; };
    ap('blue', L.blueTo, 0.6); ap('snow', L.snowTo, L.stormTo ? 0.5 : 0.8); ap('storm', L.stormTo, 1.2); ap('rain', L.rainTo, 0.9); ap('fog', L.fogTo, 0.7); ap('fall', L.fallTo, 1.1); U.uFall.value = L.fall;
    U.uSnow.value = L.snow;
    const lt = table(LIGHTS, ST.year); U.uLit.value = lt[0]; U.uLampC.value.setRGB(lt[1], lt[2], lt[3]); U.uLampI.value = lt[4] * (L.lampK ?? 1);
    if (L.dirty) { applyHour(L.h); L.dirty = false; L.moved = true; } else L.moved = false;
    const st = L.storm, n0 = lerp(1.55, 0.35, st), f0 = lerp(10, 2.7, st); scene.fog.near = dist * n0; scene.fog.far = dist * lerp(f0, f0 * 0.8, L.snow) + 3; U.uFogR.value.set(scene.fog.near, scene.fog.far);
    if (ST.flat) { scene.fog.near = 900; scene.fog.far = 2000; U.uFogR.value.set(900, 2000); }
    updateClouds(t, dt, dist);
    if (L.snow > 0.02 || snowPts) { if (!snowPts) buildSnow(); snowPts.visible = L.snow > 0.02 && !ST.flat; snowU.uC.value.copy(controls.target).lerp(camera.position, 0.35); snowU.uS.value = Math.max(0.5, dist * 1.5); snowU.uT.value = t % 2000; snowU.uA.value = L.snow; snowU.uStorm.value = st; snowU.uPx.value = renderer.getPixelRatio() * (innerWidth < 700 ? 1.1 : 1.35); }
    if (L.rain > 0.02 || rainLn) { if (!rainLn) buildRain(); rainLn.visible = L.rain > 0.02 && !ST.flat; rainU.uC.value.copy(controls.target).lerp(camera.position, 0.45); rainU.uS.value = Math.max(0.35, dist * 1.15); rainU.uT.value = t % 2000; rainU.uA.value = L.rain; }
    if (L.fall > 0.02 || leafPts) { if (!leafPts) buildLeaves(); const near = 1 - smooth(5, 11, dist); leafPts.visible = L.fall * near > 0.02 && !ST.flat; leafU.uC.value.copy(controls.target).lerp(camera.position, 0.5); leafU.uS.value = Math.max(0.22, dist * 1.05); leafU.uT.value = t % 2000; leafU.uA.value = L.fall * near; leafU.uPx.value = renderer.getPixelRatio() * (innerWidth < 700 ? 0.85 : 1); }
    if (streets) { const a = 1 - smooth(3.6, 6.5, dist); streets.visible = a > 0.02 && ST.layers.grid !== false && ST.year > 1811 && !ST.flat; stU.uYear.value = ST.year; stU.uStA.value = a; }
    if (traffic) { traffic.visible = L.night > 0.05 && ST.layers.trains !== false && ST.year > 1903 && !ST.flat; trU.uYear.value = ST.year; trU.uWidth.value = Math.max(0.03, Math.min(0.5, dist * 0.0062)); }
  }
  function blackout(c) { if (!c) { U.uPowR.value.w = 0; return; } U.uPowR.value.set(c[0], c[1], c[2], c[3] ?? 1); }

  return { U, L, head, terrain, patch, lineFog, bindSun, setLight, setSnow, setRain, setFog, setFall, borrow, blackout, setTraffic, setStreets, groundTraffic, setMask: u => { maskU = u; }, update, render, applyNow: () => { applyHour(L.h); }, goTo,
    setQuality(q) { if (q === L.quality) return; L.quality = q; if (RT) { RT.depthTexture.dispose(); RT.dispose(); [...B, ...AO, HB].forEach(b => b && b.dispose()); RT = null; } }, setClouds(v) { L.clouds = v; L.dirty = true; }, bg: () => css.getPropertyValue('--bg1') || '#c9c5bd' };
}
