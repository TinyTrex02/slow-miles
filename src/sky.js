// Sky, light, sea and weather. Each climate has its own look and they blend as you ride.
import * as THREE from 'three';
import { BIOMES, biomeMix, roadAt, sOfBiome, lerp, noise } from './world.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const P = BIOMES.map((b, i) => {
  const k = b.sky, h = roadAt(sOfBiome(i + .5)).h - .45, e = k.el * Math.PI / 180;
  return { ...k, top: new THREE.Color(k.top), hor: new THREE.Color(k.hor), sunC: new THREE.Color(k.sun), dir: V(Math.sin(h) * Math.cos(e), Math.sin(e), Math.cos(h) * Math.cos(e)),
    rain: b.id === 'city' ? 1 : 0, flakes: { snow: 1, blossom: .55, plains: .2, pines: .12, desert: .2, coast: .08, city: 0 }[b.id],
    flakeC: new THREE.Color({ snow: '#ffffff', blossom: '#ffb7cb', plains: '#fff1c4', pines: '#dfe8dc', desert: '#e8b98a', coast: '#ffd9b0', city: '#8899bb' }[b.id]), fall: { snow: 1.6, blossom: .9, desert: .1 }[b.id] ?? .15 };
});
export class Sky {
  constructor(scene, uni) {
    this.scene = scene; this.uni = uni; this.time = uni.time;
    this.now = { top: new THREE.Color(), hor: new THREE.Color(), sunC: new THREE.Color(), dir: V(0, 1, 0), flakeC: new THREE.Color(), night: 0, rain: 0, flakes: 0, fall: 1, fog: 0, clouds: 0, power: 1, hemi: 1 };
    const n = this.now;
    this.u = { top: { value: n.top }, hor: { value: n.hor }, sunC: { value: n.sunC }, dir: { value: n.dir }, night: { value: 0 }, clouds: { value: 0 }, t: uni.time };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(9000, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.u,
      vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader: `varying vec3 d;uniform vec3 top,hor,sunC,dir;uniform float night,clouds,t;
        float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.05+vec2(13.1,7.7);a*=.5;}return s;}
        float f3(vec2 p){float s=0.,a=.5;for(int i=0;i<3;i++){s+=a*n(p);p=p*2.05+vec2(13.1,7.7);a*=.5;}return s+.0625;}
        void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,1.-exp(-y*4.2));
          float s=max(dot(v,dir),0.);
          c+=sunC*(pow(s,6.)*.09+pow(s,60.)*.35)*(1.-night*.8);
          c+=sunC*mix(smoothstep(.99965,.99985,s)*14.,smoothstep(.99982,.99990,s)*5.,night);
          if(v.y>0.01){vec2 q=v.xz/(v.y+.13)*1.25+vec2(t*.006,t*.003);float w=fb(q),w2=f3(q+dir.xz*.16);
            float cov=smoothstep(1.-clouds-.02,1.-clouds+.26,w*1.12)*smoothstep(.01,.13,v.y);
            float lit=clamp(.62+(w-w2)*3.2,0.,1.); vec3 cl=mix(mix(top,hor,.55)*.82,mix(vec3(1.),sunC,.35)*1.08,lit); cl=mix(cl,hor*.75,night*.85); cl+=sunC*pow(s,9.)*.3*(1.-night);
            c=mix(c,cl,cov*.88);
            vec3 g=floor(v*230.);float st=step(.9972,h(g.xy+g.z*17.3));c+=st*night*(1.-cov)*.7*smoothstep(.05,.3,v.y);}
          gl_FragColor=vec4(c,1.);}` }));
    this.dome.frustumCulled = false; this.dome.renderOrder = 10 /* drawn after the land so hidden sky costs nothing */; scene.add(this.dome);
    scene.fog = new THREE.FogExp2('#ffffff', .0003);
    this.sun = new THREE.DirectionalLight('#fff', 2); const sc = this.sun.shadow; this.sun.castShadow = true; sc.mapSize.set(2048, 2048); Object.assign(sc.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 420 }); sc.bias = -.0006; sc.normalBias = .12;
    this.hemi = new THREE.HemisphereLight('#fff', '#887', 1); scene.add(this.sun, this.sun.target, this.hemi);
    // sea
    const wm = new THREE.MeshStandardMaterial({ color: '#1f4d63', roughness: .22, metalness: .1 });
    wm.onBeforeCompile = s => { s.uniforms.uT = uni.time; s.uniforms.uHor = this.u.hor; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform float uT;uniform vec3 uHor;')
        .replace('#include <normal_fragment_maps>', `vec2 q=vW.xz;float fd=1./(1.+length(vViewPosition)*.004);vec2 g=vec2(cos(q.x*.21+q.y*.09+uT*1.1)+.7*cos(q.x*.63-q.y*.37+uT*1.9)+.5*cos(q.x*1.7+q.y*1.1+uT*2.6),cos(q.y*.24-q.x*.07+uT)+.7*cos(q.y*.71+q.x*.29+uT*1.7)+.5*cos(q.y*1.9-q.x*.8+uT*2.9))*.055*fd; normal=normalize((viewMatrix*vec4(-g.x,1.,-g.y,0.)).xyz);`)
        .replace('#include <opaque_fragment>', 'float fr=pow(1.-max(dot(normalize(vViewPosition),normal),0.),3.);outgoingLight=mix(outgoingLight,uHor,.12+.75*fr);\n#include <opaque_fragment>'); };
    this.sea = new THREE.Mesh(new THREE.PlaneGeometry(26000, 26000).rotateX(-Math.PI / 2), wm); scene.add(this.sea);
    // drifting things: snow, petals, pollen, dust
    const NP = 2600, a = new Float32Array(NP * 3); for (let i = 0; i < a.length; i++) a[i] = Math.random();
    const box = (extra, vs, fs, geo, Kind) => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: uni.time, cam: { value: V(0, 0, 0) }, fall: { value: 1 }, amt: { value: 0 }, col: { value: new THREE.Color() }, vel: { value: V(0, 0, 0) }, ...extra }, vertexShader: vs, fragmentShader: fs }); const o = new Kind(geo, m); o.frustumCulled = false; o.renderOrder = 5; scene.add(o); return o; };
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(a, 3));
    this.flakes = box({ off: { value: 0 } }, `uniform float t,amt,off;uniform vec3 cam;varying float al;void main(){vec3 S=vec3(46.,22.,46.);vec3 p=position*S;p.y-=off*(.7+position.x*.6);p.x+=sin(t*.7+position.z*40.)*1.4+t*.5;p.z+=cos(t*.5+position.x*40.)*1.4;
      p=mod(p-cam,S)-S*.5+cam;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;float ds=-v.z;al=step(fract(position.x*91.7),amt)*smoothstep(23.,12.,ds)*smoothstep(.6,2.,ds);gl_PointSize=clamp(90./ds,1.5,16.);}`,
      `uniform vec3 col;varying float al;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(col,al*smoothstep(.5,.2,r)*.85);if(gl_FragColor.a<.02)discard;}`, fg, THREE.Points);
    const NRn = 1500, ra = new Float32Array(NRn * 6), rb = new Float32Array(NRn * 2); for (let i = 0; i < NRn; i++) { const p = [Math.random(), Math.random(), Math.random()]; ra.set(p, i * 6); ra.set(p, i * 6 + 3); rb[i * 2 + 1] = 1; }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(ra, 3)); rg.setAttribute('e', new THREE.BufferAttribute(rb, 1));
    this.rain = box({}, `attribute float e;uniform float t,amt;uniform vec3 cam,vel;varying float al;void main(){vec3 S=vec3(26.,16.,26.);vec3 p=position*S;p.y-=t*(19.+position.x*6.);p=mod(p-cam,S)-S*.5+cam;p-=e*(vec3(0.,-1.,0.)*.75+vel*.022);vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;al=(1.-e*.8)*amt*smoothstep(13.,5.,-v.z);}`,
      `uniform vec3 col;varying float al;void main(){gl_FragColor=vec4(.68,.75,.92,al*.42);}`, rg, THREE.LineSegments);
  }
  update(f, pos, cam, vel, dt) {
    const [i, j, w] = biomeMix(f, .16), a = P[i], b = P[j], n = this.now, u = this.u;
    for (const k of ['top', 'hor', 'sunC', 'flakeC', 'dir']) n[k].copy(b[k]).lerp(a[k], w); n.dir.normalize();
    for (const k of ['night', 'rain', 'flakes', 'fall', 'fog', 'clouds', 'power', 'hemi']) n[k] = lerp(b[k], a[k], w);
    u.night.value = n.night; u.clouds.value = n.clouds; this.dome.position.copy(cam); 
    this.scene.fog.color.copy(n.hor); this.scene.fog.density = n.fog;
    this.sun.color.copy(n.sunC); this.sun.intensity = n.power; this.sun.position.copy(pos).addScaledVector(n.dir, 180); this.sun.target.position.copy(pos);
    this.hemi.color.copy(n.top).lerp(n.hor, .5); this.hemi.groundColor.copy(n.hor).multiplyScalar(.5); this.hemi.intensity = n.hemi * (n.night > .5 ? 1.8 : 1);
    this.sea.position.set(pos.x, 0, pos.z);
    const fl = this.flakes.material.uniforms; fl.cam.value.copy(cam); fl.amt.value = n.flakes; fl.col.value.copy(n.flakeC); fl.off.value = (fl.off.value + n.fall * dt) % 22000; this.flakes.visible = n.flakes > .01;
    const r = this.rain.material.uniforms; r.cam.value.copy(cam); r.amt.value = n.rain; r.vel.value.copy(vel); this.rain.visible = n.rain > .02;
    const wet = this.uni; wet.wet.value = Math.min(1, n.rain * 1.3); wet.snow.value = (i === 2 ? w : j === 2 ? 1 - w : 0); wet.refl.value.copy(n.hor).multiplyScalar(1.15);
  }
}
