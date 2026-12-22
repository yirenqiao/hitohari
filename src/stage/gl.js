import { build, COLS, ROWS, MARGIN } from "./sewing.js";
import { NX, NY, CELL } from "./sim.js";

const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform mat4 uVP;uniform vec3 uEye;uniform float uT;uniform vec2 uRes;uniform vec4 uSt[14];
const vec3 KEY=normalize(vec3(-.5,.78,-.36));
const vec3 FOG=vec3(.76,.845,.875);
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.03+7.1)*.27+vn(p*4.1+3.7)*.15+vn(p*8.3+1.3)*.08;}
vec3 tone(vec3 c){c=c/(1.+max(c-.72,0.)*.55);return pow(c,vec3(1./2.2));}
float shade(vec3 p){float s=0.;for(int i=0;i<14;i++){vec4 q=uSt[i];if(q.w<=0.)continue;vec3 d=q.xyz-p;float t=dot(d,KEY);if(t<-q.w*.5)continue;t=max(t,0.);float r=length(d-KEY*t);s=max(s,smoothstep(q.w*(1.15+t*.9),q.w*.35,r)/(1.+t*2.2));}return s;}
`;
const SURF = `
uniform sampler2D uPos,uCell;
vec4 bs(float t){float a=1.-t,t2=t*t,t3=t2*t;return vec4(a*a*a,3.*t3-6.*t2+4.,-3.*t3+3.*t2+3.*t+1.,t3)/6.;}
vec4 db(float t){float a=1.-t;return vec4(-a*a*.5,1.5*t*t-2.*t,-1.5*t*t+t+.5,.5*t*t);}
void surf(vec2 uv,out vec3 p,out vec3 du,out vec3 dv){
 vec2 g=clamp((uv+${MARGIN.toFixed(3)})/vec2(${(COLS + 2 * MARGIN).toFixed(3)},${(ROWS + 2 * MARGIN).toFixed(3)}),0.,1.)*vec2(${NX - 1}.,${NY - 1}.);
 vec2 i=floor(g),f=g-i;vec4 wx=bs(f.x),wy=bs(f.y),dx=db(f.x),dy=db(f.y);p=du=dv=vec3(0);
 for(int b=0;b<4;b++)for(int a=0;a<4;a++){vec3 t=texelFetch(uPos,clamp(ivec2(i)+ivec2(a-1,b-1),ivec2(0),ivec2(${NX - 1},${NY - 1})),0).xyz;p+=wx[a]*wy[b]*t;du+=dx[a]*wy[b]*t;dv+=wx[a]*dy[b]*t;}
}
vec4 cs(int c,int r){return texelFetch(uCell,ivec2(c,r),0);}
`;

const CLOTH_V = HEAD + SURF + `layout(location=0)in vec2 aUV;out vec2 vUV;out vec3 vP,vN,vU,vV;
void main(){vec3 p,a,b;surf(aUV,p,a,b);vUV=aUV;vP=p;vN=cross(b,a);vU=a;vV=b;gl_Position=uVP*vec4(p,1);}`;
const CLOTH_F = HEAD + SURF + `in vec2 vUV;in vec3 vP,vN,vU,vV;out vec4 o;uniform float uHover;
const float TH=30.;
// plain weave: which thread is on top, and how it bulges
void weave(vec2 u,float th,out vec2 slope,out float tone,out float fade){
 vec2 g=u*th,i=floor(g),f=g-i-.5;float over=mod(i.x+i.y,2.);vec2 w=fwidth(g);fade=clamp(1.25-max(w.x,w.y)*2.6,0.,1.);
 float across=over>.5?f.x:f.y,along=over>.5?f.y:f.x;
 vec2 s=vec2(across*2.6,along*1.5);slope=over>.5?s:s.yx;
 float id=over>.5?h1(i.x+3.)*.7+h2(i)*.3:h1(i.y+91.)*.7+h2(i+5.)*.3;
 float fib=sin((along*9.+across*7.)*3.1+id*20.)*.5+.5;
 tone=(.80+.34*id)*(1.-.62*pow(abs(across)*2.,3.))*(1.-.4*pow(abs(along)*2.,4.))*(.86+.22*fib);
}
void main(){
 vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 V=normalize(uEye-vP);
 float cut=0.,rim=0.;vec3 pc=vec3(0);float pa=0.,pe=0.;vec2 c0=floor(vUV);
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
  vec2 c=c0+vec2(x,y);if(c.x<0.||c.y<0.||c.x>${COLS - 1}.||c.y>${ROWS - 1}.)continue;
  vec4 a=cs(int(c.x),int(c.y));float id=c.y*${COLS}.+c.x;vec2 j=vec2(h1(id+.3),h1(id+8.7))-.5,q=vUV-c-.5-j*.14;
  if(a.z>.002){float an=atan(q.y,q.x);float r=a.z*(.50+.07*sin(an*2.+j.x*9.)+.045*sin(an*3.+j.y*17.));
   float f1=h1(floor(vUV.x*TH)+id*3.),f2=h1(floor(vUV.y*TH)+id*5.+40.);
   float fr=mix(f1,f2,smoothstep(-.12,.12,abs(q.x)-abs(q.y)));r-=pow(fr,3.)*.17*min(1.,a.z*1.6);
   float d=r-length(q);vec2 g=vUV*TH,gi=floor(g),gf=abs(g-gi-.5);
   float keep=step(.80+.16*a.z,h1(gi.x*1.7+id))*step(gf.x+.06*sin(vUV.y*21.+gi.x),.30);keep=max(keep,step(.90+.08*a.z,h1(gi.y*2.3+id+9.))*step(gf.y+.05*sin(vUV.x*25.+gi.y),.27));
   cut=max(cut,step(0.,d)*(1.-keep));rim=max(rim,smoothstep(-.13,0.,d));}
  if(a.w>.002){float an=(j.x)*.22;vec2 k=mat2(cos(an),-sin(an),sin(an),cos(an))*q;vec2 e=vec2(.60+j.x*.1,.58+j.y*.1)*smoothstep(0.,1.,a.w)-abs(k);
   e+=(vn(vUV*9.+id)-.5)*.03;float m=min(e.x,e.y);
   if(m>0.){pa=1.;pe=smoothstep(.05,0.,m);float t=h1(id+2.2);pc=t<.38?vec3(.10,.24,.38):t<.70?vec3(.17,.36,.50):t<.88?vec3(.29,.49,.58):vec3(.38,.55,.62);
    float st=h1(id+6.6);if(st>.55){float l=smoothstep(.30,.42,abs(fract(k.x*7.)-.5));pc=mix(pc,vec3(.74,.82,.82),l*.55);}}}
 }
 if(pa<.5&&cut>.5)discard;
 vec2 sl;float tn,fd;weave(vUV,TH,sl,tn,fd);
 vec3 T=normalize(vU),B=normalize(vV);float e=.06,w0=fbm(vUV*1.5+40.);vec2 wr=vec2(fbm((vUV+vec2(e,0))*1.5+40.)-w0,fbm((vUV+vec2(0,e))*1.5+40.)-w0)/e;
 vec3 n=normalize(N-(T*sl.x+B*sl.y)*.42*fd-(T*wr.x+B*wr.y)*.25);
 float dye=fbm(vUV*.55+3.),dy2=fbm(vUV*vec2(3.,.7)+9.);
 vec3 base=mix(vec3(.0085,.021,.064),vec3(.022,.057,.138),dye*.95+dy2*.35);
 base=mix(base,vec3(.050,.115,.21),smoothstep(.60,.9,fbm(vUV*1.3+20.))*.4);
 base=mix(base,vec3(.10,.17,.25),rim*.55*(1.-pa));
 vec3 alb=mix(base,pc*pc*.95+pc*.05,pa);alb*=mix(1.,tn*1.12,fd);
 alb*=1.-pe*.45;
 float hem=min(min(vUV.x,vUV.y),min(${COLS}.-vUV.x,${ROWS}.-vUV.y));alb*=1.-.28*smoothstep(-.2,-.24,hem)*smoothstep(-.32,-.27,hem);
 float dl=dot(n,KEY),wrap=max(0.,(dl+.28)/1.28),sh=shade(vP);
 float sky=.5+.5*n.y;vec3 L=vec3(1.16,1.10,1.0)*wrap*1.75*(1.-sh*.82)+vec3(.52,.66,.80)*sky*.62*(1.-sh*.35);
 float fz=pow(1.-max(0.,dot(n,V)),3.5);
 vec3 col=alb*L+vec3(.20,.30,.42)*fz*.22*(1.-sh*.5)+vec3(.5,.6,.7)*pow(max(0.,dot(n,normalize(KEY+V))),18.)*.022;
 if(uHover>=0.&&abs(c0.y*${COLS}.+c0.x-uHover)<.5&&hem>0.)col+=vec3(.03,.06,.085);
 if(!gl_FrontFacing)col=alb*(vec3(.55,.68,.80)*.95+vec3(.3)*wrap)*.9+vec3(.004,.008,.014);
 col=mix(col,FOG*FOG,smoothstep(4.5,14.,length(uEye-vP))*.5);
 o=vec4(tone(col),1);}`;

const THREAD_V = HEAD + SURF + `layout(location=0)in vec2 aC;layout(location=1)in vec4 aA;layout(location=2)in vec4 aB;
uniform vec4 uTitle;uniform float uSig;out float vS,vL,vM;out vec3 vC,vF,vD,vP;
void main(){
 float vis=1.,l=0.,k=aB.z,rnd=aB.w;vec3 c=vec3(.93,.95,.92);float fresh=0.,wd=.0070;
 if(k<.5){vis=step(aB.y,uTitle.x)*step(.0001,uTitle.x);fresh=smoothstep(.012,0.,uTitle.x-aB.y)*step(uTitle.x,.999);l=smoothstep(aB.y*.75+rnd*.06,aB.y*.75+rnd*.06+.17,uTitle.y);wd=.0105;}
 else if(k<1.5){int i=int(aB.x+.5);ivec2 q=ivec2(i%${COLS},i/${COLS});vec4 a=texelFetch(uCell,q,0),b=texelFetch(uCell,q+ivec2(0,${ROWS}),0);
  vis=step(aB.y,a.x)*step(.0001,a.x);fresh=smoothstep(.10,0.,a.x-aB.y)*step(a.x,.999);l=smoothstep(rnd*.72,rnd*.72+.28,a.y);
  c=mix(c,vec3(.93,.68,.06),b.x);c=mix(c,vec3(.78,.055,.075),max(b.y,smoothstep(.0,.35,a.y)*step(.001,a.y)));}
 else if(k>2.5){vis=step(aB.y,uSig)*step(.001,uSig);c=vec3(.80,.07,.09);wd=.0062;}
 else wd=.0062;
 vec2 uv=mix(aA.xy,aA.zw,aC.x);vec3 p,du,dv;surf(uv,p,du,dv);vec3 n=normalize(cross(dv,du));
 vec2 d=aA.zw-aA.xy;vec3 T=normalize(du*d.x/${((COLS + 2 * MARGIN) / (NX - 1)).toFixed(5)}+dv*d.y/${((ROWS + 2 * MARGIN) / (NY - 1)).toFixed(5)});
 float t=aC.x,arch=sin(3.14159*min(1.,max(0.,t)));p+=n*(wd*.35+arch*wd*.5);
 p+=n*fresh*.05*(1.-t);
 if(l>0.){float w=rnd*6.283;p+=n*(l*.05+sin(t*3.+w)*l*.03)+vec3(sin(w+uT*.7),0,cos(w*1.7+uT*.6))*l*.05*(t-.3);p.y-=l*l*(.5+rnd*.7);T=normalize(T+vec3(sin(w),-.8,cos(w))*l);}
 float gone=1.-smoothstep(.72,1.,l);vec4 q=uVP*vec4(p,1);vec3 E=normalize(uEye-p),side=normalize(cross(T,E));
 float px=q.w/(uRes.y*uTitle.w);wd=max(wd,px*1.05)*mix(.55,1.,sqrt(max(0.,arch))*.6+.4)*gone*vis;
 p+=side*aC.y*wd;vS=aC.y;vL=length(d)*t;vC=c;vF=E;vD=side;vP=p;vM=clamp(.0070/max(px,1e-5)*.25-.6,0.,1.);
 gl_Position=vis*gone<.01?vec4(2,2,2,1):uVP*vec4(p,1);}`;
const THREAD_F = HEAD + `in float vS,vL,vM;in vec3 vC,vF,vD,vP;out vec4 o;
void main(){float z=sqrt(max(0.,1.-vS*vS));vec3 n=normalize(vD*vS+vF*z);
 float tw=sin(vL*150.+vS*2.6),fine=sin(vL*620.+vS*9.+tw*2.);n=normalize(n+vD*tw*.35*vM);
 float dl=max(0.,(dot(n,KEY)+.35)/1.35),sh=shade(vP);
 vec3 col=vC*vC*(vec3(1.12,1.07,1.)*dl*1.15*(1.-sh*.75)+vec3(.55,.66,.78)*(.55+.45*n.y)*.55);
 col*=1.-vM*(.20*(tw*.5+.5)+.10*(fine*.5+.5));col*=.72+.28*z;o=vec4(tone(col),1);}`;

const RIBBON_V = HEAD + `layout(location=0)in vec3 aP;layout(location=1)in vec3 aT;layout(location=2)in vec4 aQ;uniform float uPx;out float vS,vL,vK;out vec3 vF,vD,vP;
void main(){vec4 q=uVP*vec4(aP,1);vec3 E=normalize(uEye-aP),s=normalize(cross(aT,E));float w=aQ.y>0.?max(aQ.y,q.w*uPx*.9):0.;vec3 p=aP+s*aQ.x*w;vS=aQ.x;vL=aQ.z;vK=aQ.w;vF=E;vD=s;vP=p;gl_Position=uVP*vec4(p,1);}`;
const RIBBON_F = HEAD + `in float vS,vL,vK;in vec3 vF,vD,vP;out vec4 o;
void main(){float z=sqrt(max(0.,1.-vS*vS));vec3 n=normalize(vD*vS+vF*z);vec3 col;
 if(vK>.5&&vK<1.5){vec3 r=reflect(-vF,n);float e=smoothstep(-.1,.5,r.y)*.75+pow(max(0.,dot(r,KEY)),40.)*2.2+smoothstep(.02,.0,abs(r.y-.08))*.2;col=vec3(.18,.21,.24)+vec3(.80,.86,.90)*e;}
 else{float tw=sin(vL*(vK>1.5?70.:150.)+vS*2.4);float dl=max(0.,(dot(n,KEY)+.35)/1.35);vec3 c=vK>1.5?vec3(.86,.89,.86):vec3(.93,.95,.92);col=c*c*(vec3(1.12,1.07,1.)*dl*1.1+vec3(.55,.66,.78)*.45)*(.84+.16*tw);}
 float f=smoothstep(3.2,8.,length(uEye-vP));col=mix(col,FOG*FOG,vK>1.5?f:0.);o=vec4(tone(col),1);}`;

const STONE_V = HEAD + `layout(location=0)in vec3 aD;uniform vec4 uS,uQ;out vec3 vO,vP;out float vR;
mat3 rot(vec3 a,float t){a=normalize(a);float c=cos(t),s=sin(t),k=1.-c;return mat3(k*a.x*a.x+c,k*a.x*a.y+s*a.z,k*a.x*a.z-s*a.y,k*a.x*a.y-s*a.z,k*a.y*a.y+c,k*a.y*a.z+s*a.x,k*a.x*a.z+s*a.y,k*a.y*a.z-s*a.x,k*a.z*a.z+c);}
void main(){vec3 d=aD;float k=uQ.w*7.;vec3 sc=vec3(1.12,.80+.16*fract(k*.37),.98);float b=sin(d.x*2.1+k)*cos(d.y*1.7+k*1.3)*.07+sin(d.z*3.1+k*.7)*.045;
 vO=d;vec3 p=rot(vec3(uQ.x,uQ.y*.4,uQ.z)+.01,uS.w*0.+uQ.w)*(d*sc*(1.+b));vR=uS.w;vP=uS.xyz+p*uS.w;gl_Position=uVP*vec4(vP,1);}`;
const STONE_F = HEAD + `in vec3 vO,vP;in float vR;out vec4 o;uniform float uSeed;uniform vec4 uS;
float v3(vec3 p){return (vn(p.xy)+vn(p.yz+11.)+vn(p.zx+23.))/3.;}
void main(){vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));vec3 g=normalize(vP-uS.xyz);n=normalize(mix(g,n,.12));if(dot(n,uEye-vP)<0.)n=-n;
 vec3 q=vO*3.+uSeed*9.;float e=.05,a=v3(q*3.);n=normalize(n-(vec3(v3(q*3.+vec3(e,0,0)),v3(q*3.+vec3(0,e,0)),v3(q*3.+vec3(0,0,e)))-a)/e*.055);
 float t=h1(uSeed*3.3);vec3 c=mix(vec3(.17,.18,.19),vec3(.33,.32,.30),t);c*=.72+.55*v3(q*2.);c=mix(c,vec3(.6,.6,.57),smoothstep(.66,.74,v3(q*14.))*.35);
 float band=abs(dot(vO,normalize(vec3(.3,1.,t-.5)))+.12+(v3(q)-.5)*.12);c=mix(c,vec3(.72,.71,.67),smoothstep(.055,.03,band)*step(.45,h1(uSeed*7.7)));
 vec3 V=normalize(uEye-vP);float dl=max(0.,(dot(n,KEY)+.15)/1.15);
 vec3 col=c*(vec3(1.2,1.12,1.)*dl*1.55+vec3(.52,.66,.80)*(.5+.5*n.y)*.6+vec3(.10,.17,.3)*max(0.,-n.y)*.5)+pow(max(0.,dot(n,normalize(KEY+V))),30.)*.10;
 col=mix(col,FOG*FOG,smoothstep(-.7,-2.6,vP.y));o=vec4(tone(col),1);}`;

const BACK_V = `#version 300 es
out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,1,1);}`;
const BACK_F = HEAD + `in vec2 v;out vec4 o;void main(){vec3 c=mix(vec3(.72,.815,.85),vec3(.885,.93,.94),smoothstep(0.,1.,v.y));c+=(vn(gl_FragCoord.xy*.7)-.5)*.012;c+=.05*exp(-dot(v-vec2(.22,.95),v-vec2(.22,.95))*4.);o=vec4(c,1);}`;

function sphere(n) {
  const v = [], id = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n * 2; i++) { const a = (j / n) * Math.PI, b = (i / n) * Math.PI; v.push(Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n * 2; i++) { const a = j * (n * 2 + 1) + i, b = a + n * 2 + 1; id.push(a, b, a + 1, a + 1, b, b + 1); }
  return [new Float32Array(v), new Uint16Array(id)];
}

export class Renderer {
  constructor(canvas, lite) {
    const gl = (this.gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" }));
    if (!gl) throw new Error("WebGL2 is not available");
    this.canvas = canvas; this.cloth = build(lite); this.cells = new Float32Array(COLS * ROWS * 2 * 4);
    const prog = (v, f) => {
      const p = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); p["s" + t] = x; }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error((gl.getProgramInfoLog(p) || "") + (gl.getShaderInfoLog(p["s" + gl.VERTEX_SHADER]) || "") + (gl.getShaderInfoLog(p["s" + gl.FRAGMENT_SHADER]) || ""));
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name.replace("[0]", ""); u[k] = gl.getUniformLocation(p, k); }
      return { p, u };
    };
    this.pr = { cloth: prog(CLOTH_V, CLOTH_F), thread: prog(THREAD_V, THREAD_F), ribbon: prog(RIBBON_V, RIBBON_F), stone: prog(STONE_V, STONE_F), back: prog(BACK_V, BACK_F) };
    const buf = (data, t = gl.ARRAY_BUFFER, use = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, data, use); return b; };
    const at = (i, n, stride = 0, off = 0, div = 0) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, off); div && gl.vertexAttribDivisor(i, div); };
    const vao = (f) => { const a = gl.createVertexArray(); gl.bindVertexArray(a); f(); gl.bindVertexArray(null); return a; };
    const gx = lite ? 120 : 216, gy = lite ? 84 : 150, g = new Float32Array((gx + 1) * (gy + 1) * 2), ix = new Uint32Array(gx * gy * 6);
    for (let j = 0, k = 0; j <= gy; j++) for (let i = 0; i <= gx; i++) { g[k++] = -MARGIN + ((COLS + 2 * MARGIN) * i) / gx; g[k++] = -MARGIN + ((ROWS + 2 * MARGIN) * j) / gy; }
    for (let j = 0, k = 0; j < gy; j++) for (let i = 0; i < gx; i++) { const a = j * (gx + 1) + i, b = a + gx + 1; ix.set([a, b, a + 1, a + 1, b, b + 1], k); k += 6; }
    this.nCloth = ix.length;
    this.vCloth = vao(() => { buf(g); at(0, 2); buf(ix, gl.ELEMENT_ARRAY_BUFFER); });
    const st = []; const seg = lite ? 5 : 8; for (let i = 0; i <= seg; i++) st.push(i / seg, -1, i / seg, 1); this.nStrip = st.length / 2;
    this.vThread = vao(() => { buf(new Float32Array(st)); at(0, 2); buf(this.cloth.data); at(1, 4, 32, 0, 1); at(2, 4, 32, 16, 1); });
    const [sv, si] = sphere(lite ? 14 : 22); this.nStone = si.length;
    this.vStone = vao(() => { buf(sv); at(0, 3); buf(si, gl.ELEMENT_ARRAY_BUFFER); });
    this.rib = new Float32Array(6000 * 10); this.vRib = vao(() => { this.bRib = buf(this.rib.byteLength, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); at(0, 3, 40, 0); at(1, 3, 40, 12); at(2, 4, 40, 24); });
    this.vNone = gl.createVertexArray();
    const tex = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, w, h); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t; };
    this.tPos = tex(NX, NY); this.tCell = tex(COLS, ROWS * 2);
    this.stones = new Float32Array(56); this.vp = new Float32Array(16); this.eye = [0, 0, 1];
    this.start = new Map(); const d = this.cloth.data;
    for (let i = 0; i < this.cloth.count; i++) { const c = d[i * 8 + 4]; if (c >= 0 && d[i * 8 + 6] === 1) { const e = this.start.get(c) || [i, 0]; e[1]++; this.start.set(c, e); } }
  }

  // where the needle is when `grow` of cell c is sewn: [u, v, du, dv]
  front(c, grow) { const [i, n] = this.start.get(c), k = (i + Math.min(n - 1, Math.max(0, Math.floor(grow * n)))) * 8, d = this.cloth.data; return [d[k + 2], d[k + 3], d[k + 2] - d[k], d[k + 3] - d[k + 1]]; }

  resize(w, h) { if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; } }

  camera({ x, y, z, dist, el, az, fov, sx = 0, sy = 0 }) {
    const asp = this.canvas.width / this.canvas.height, e = (el * Math.PI) / 180, a = (az * Math.PI) / 180;
    const f = [-Math.cos(e) * Math.sin(a), -Math.sin(e), -Math.cos(e) * Math.cos(a)], r = [Math.cos(a), 0, -Math.sin(a)];
    const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const E = (this.eye = [x - f[0] * dist, y - f[1] * dist, z - f[2] * dist]), t = Math.tan((fov * Math.PI) / 360), n = 0.03, F = 30;
    this.tan = t; this.right = r; this.up = u; this.fwd = f; this.asp = asp; this.shift = [sx, sy];
    const dot = (p) => -(p[0] * E[0] + p[1] * E[1] + p[2] * E[2]), px = 1 / (t * asp), py = 1 / t, A = -(F + n) / (F - n), B = (-2 * F * n) / (F - n), b = [-f[0], -f[1], -f[2]];
    const c = [r, u, b], m = this.vp;
    for (let i = 0; i < 4; i++) { const g = i < 3 ? [c[0][i], c[1][i], c[2][i]] : [dot(r), dot(u), dot(b)]; m[i * 4] = g[0] * px - sx * g[2]; m[i * 4 + 1] = g[1] * py - sy * g[2]; m[i * 4 + 2] = g[2] * A + (i === 3 ? B : 0); m[i * 4 + 3] = -g[2]; }
  }
  // world -> [x, y] in 0..1 of the canvas, plus depth
  project(p) { const m = this.vp, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w) * 0.5 + 0.5, 0.5 - ((m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w) * 0.5, w]; }
  // canvas point (0..1) -> world point on the plane y = h
  ray(sx, sy, h) {
    const X = (sx * 2 - 1 - this.shift[0]) * this.tan * this.asp, Y = (1 - sy * 2 - this.shift[1]) * this.tan, d = [0, 1, 2].map((i) => this.fwd[i] + this.right[i] * X + this.up[i] * Y);
    if (d[1] > -0.02) return null; const t = (h - this.eye[1]) / d[1]; return [this.eye[0] + d[0] * t, this.eye[2] + d[2] * t];
  }

  draw(s) { // s: { pos, ribbons, stones, title, sig, hover, time }
    const { gl, pr } = this, cw = this.canvas.width, ch = this.canvas.height;
    gl.viewport(0, 0, cw, ch); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tPos); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NX, NY, gl.RGBA, gl.FLOAT, s.pos);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tCell); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, COLS, ROWS * 2, gl.RGBA, gl.FLOAT, this.cells);
    this.stones.fill(0); s.stones.slice(0, 14).forEach((o, i) => this.stones.set([o.x, o.y, o.z, o.r], i * 4));
    const use = (o) => { gl.useProgram(o.p); const u = o.u; u.uVP && gl.uniformMatrix4fv(u.uVP, false, this.vp); u.uEye && gl.uniform3fv(u.uEye, this.eye); u.uT && gl.uniform1f(u.uT, s.time); u.uRes && gl.uniform2f(u.uRes, cw, ch); u.uSt && gl.uniform4fv(u.uSt, this.stones); u.uPos && gl.uniform1i(u.uPos, 0); u.uCell && gl.uniform1i(u.uCell, 1); return u; };
    gl.depthMask(false); gl.disable(gl.DEPTH_TEST); use(pr.back); gl.bindVertexArray(this.vNone); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    let u = use(pr.cloth); gl.uniform1f(u.uHover, s.hover ?? -1); gl.bindVertexArray(this.vCloth); gl.drawElements(gl.TRIANGLES, this.nCloth, gl.UNSIGNED_INT, 0);
    u = use(pr.thread); gl.uniform4f(u.uTitle, s.title[0], s.title[1], 0, 1 / this.tan / 2); gl.uniform1f(u.uSig, s.sig); gl.bindVertexArray(this.vThread); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, this.nStrip, this.cloth.count);
    u = use(pr.stone); gl.bindVertexArray(this.vStone);
    for (const o of s.stones) { gl.uniform4f(u.uS, o.x, o.y, o.z, o.r); gl.uniform4f(u.uQ, o.q[0] - 0.5, o.q[1] - 0.5, o.q[2] - 0.5, o.ax); gl.uniform1f(u.uSeed, o.q[0] + o.q[1]); gl.drawElements(gl.TRIANGLES, this.nStone, gl.UNSIGNED_SHORT, 0); }
    // ribbons: { p: [[x,y,z]...], r: radius | fn(t), kind: 0 thread, 1 steel, 2 cord }
    let n = 0; const R = this.rib, runs = [];
    for (const b of s.ribbons) {
      const from = n; let len = 0;
      b.p.forEach((p, i) => { const a = b.p[Math.max(0, i - 1)], c = b.p[Math.min(b.p.length - 1, i + 1)], T = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; if (i) len += Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]); const r = typeof b.r === "function" ? b.r(i / (b.p.length - 1)) : b.r; for (const k of [-1, 1]) if (n < 6000) R.set([...p, ...T, k, r, len / CELL, b.kind], n++ * 10); });
      runs.push([from, n - from]);
    }
    if (n) { u = use(pr.ribbon); gl.uniform1f(u.uPx, (2 * this.tan) / ch); gl.bindVertexArray(this.vRib); gl.bindBuffer(gl.ARRAY_BUFFER, this.bRib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, R.subarray(0, n * 10)); for (const [a, c] of runs) gl.drawArrays(gl.TRIANGLE_STRIP, a, c); }
    gl.bindVertexArray(null);
  }
}
