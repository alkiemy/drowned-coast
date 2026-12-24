import * as T from 'three'
import type { Reef } from './land.ts'
import { clamp, type Terrain } from './island.ts'

// Two height channels let waves break on the rocks as well as the terrain.
// The second is a wider footprint for the shallow-water color.
function coast(reefs: Reef[], ground: Terrain) {
  const n = 512,
    span = 44,
    step = span / n
  const pixels = new Uint8Array(n * n * 4)
  const byte = (height: number) => Math.round(clamp((height + 6) / 9) * 255)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * step - span / 2,
        z = (j + 0.5) * step - span / 2
      const index = (j * n + i) * 4
      pixels[index] = pixels[index + 1] = byte(ground(x, z))
      pixels[index + 3] = 255
    }
  for (const { x, z, w, h, y } of reefs) {
    const a = (x + span / 2) / step - 0.5,
      b = (z + span / 2) / step - 0.5,
      r = Math.ceil((w + 2) / step)
    for (let j = Math.floor(b) - r; j <= b + r; j++)
      for (let i = Math.floor(a) - r; i <= a + r; i++) {
        const d = Math.hypot(i - a, j - b) * step
        const k = (j * n + i) * 4
        pixels[k] = Math.max(pixels[k], byte(y + h * (1.2 - 1.28 * (d / w) ** 2) - Math.max(0, d - w) * 6))
        pixels[k + 1] = Math.max(pixels[k + 1], byte(y + h * 0.48 - d * 0.94 - Math.max(0, d - w) * 2))
      }
  }
  const map = new T.DataTexture(pixels, n, n)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
export function makeSea(reefs: Reef[], ground: Terrain) {
  const mat = new T.ShaderMaterial({
    uniforms: { heightMap: { value: coast(reefs, ground) }, time: { value: 0 } },
    transparent: true,
    vertexShader: `
      varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader: `
      uniform sampler2D heightMap;
      uniform float time;
      varying vec3 world;
      float hash(vec2 p) {
        vec3 p3=fract(vec3(p.xyx)*.1031);
        p3+=dot(p3,p3.yzx+33.33);
        return fract((p3.x+p3.y)*p3.z);
      }
      float noise(vec2 st){
        vec2 i=floor(st),f=fract(st);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec2 p=world.xz;
        float t=time*.39;
        float n=noise(p*1.5+vec2(t,-t));
        float f=noise(p*vec2(2.,6.)-t);
        float l=noise(p*.39+t*.18);
        vec2 shift=vec2(n-.5,f-.5)*.18;
        vec2 bed=texture2D(heightMap,.5+(p+shift)/44.).rg*9.-6.;
        float depth=world.y-bed.x;
        float d=length(p*vec2(1.,1.29))+world.y*2.04;
        float shoal=1.-smoothstep(5.7,10.1,d+l*1.15);
        float swell=noise(p*vec2(.64,2.)-vec2(t*.1,t*.55));
        float shallows=max(shoal,.69*(1.-smoothstep(.1,1.26,world.y-bed.y)));
        vec3 deep=mix(vec3(.025,.14,.265),vec3(.035,.375,.55),clamp(1.31-.06*d+l*.22,0.,1.));
        vec3 col=mix(deep,vec3(.045,.78,.785),shallows);
        col+=vec3(.006,.086,.098)*(.71*swell+f*.28+.64*l-.9);
        float surf=(1.-smoothstep(.03,.52,depth))*(.62+.25*f);
        float foam=1.-smoothstep(.058,.153,depth+.16*sin(3.*t+n*6.)+.14*(f-.5));
        col=mix(col,vec3(.42,.97,.94),surf*.72);
        col=mix(col,vec3(.76,1.,.99),foam*.88);
        // Wind breaks a second, thinner line of foam over the shelf.
        float lip=depth+.075*sin(4.*t+7.*n)+.068*(f-.5);
        float lace=1.-smoothstep(.017,.072,abs(lip-.264));
        float crest=smoothstep(.26,.65,swell+.3*f-.18);
        col=mix(col,vec3(.79,1.,.978),.7*lace*crest);
        col+=vec3(.007,.044,.054)*(smoothstep(.54,.68,swell)-.5);
        float ripples=noise(p*vec2(1.05,10.)+vec2(.48*t,-t)+swell*.45);
        col+=vec3(.122,.272,.313)*smoothstep(.757,.849,ripples)*(.25+.53*swell);
        col+=vec3(.67,.78,.88)*smoothstep(.904,.99,ripples)*(.37+.64*n);
        float glint=smoothstep(.834,.923,ripples)*smoothstep(.41,.82,n);
        col=mix(col,vec3(1.,.99,.794),glint);
        gl_FragColor=vec4(col,mix(.84,1.,clamp(depth*.75+foam+1.-shoal,0.,1.)));
      }`,
  })
  const sea = new T.Mesh(new T.PlaneGeometry(180, 180), mat)
  sea.rotation.x = -Math.PI / 2
  sea.renderOrder = -2
  return sea
}
