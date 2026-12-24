// From lit picture to gouache: grade, find which way the forms run, brush along them, lay pigment on canvas.
// With board.cover the background stays empty, for people and animals who walk about on top of a picture.
const LUM = 'float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}float hh(vec2 p){p=mod(p,2048.);return fract(sin(dot(p,vec2(12.71,31.17)))*4375.85);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.07+3.7;a*=.5;}return s;}';
const blur = (dir, k) => `uniform sampler2D t;uniform vec2 px;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-9;i<=9;i++){float k=exp(-float(i*i)/28.);vec4 c=texture2D(t,v+float(i)*px*vec2(${dir})*3.4);s+=${k ? 'max(c.rgb-1.3,0.)' : 'c.rgb'}*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`;
export function develop(S, B, o, target) {
  const px = { value: [1 / B.w, 1 / B.h] }, T = t => ({ value: t.texture }), g0 = { value: B.g.textures[0] }, g1 = { value: B.g.textures[1] }, D = B.cover ? '#define COVER\n' : '';
  if (!B.cover) { S.pass(blur('1.,0.', true), { t: T(B.acc), px }, B.a); S.pass(blur('0.,1.', false), { t: T(B.a), px }, B.b); }
  S.pass(`${D}uniform sampler2D t,b;uniform float ex,sat,bl,con;uniform vec3 sh,hi;${LUM}void main(){vec4 a4=texture2D(t,v);vec3 c=a4.rgb;
#ifdef COVER
c/=max(a4.a,.001);
#else
c+=texture2D(b,v).rgb*bl;
#endif
c*=ex;{float m=max(c.r,max(c.g,c.b));vec3 h=c/max(m,1e-4);float t=m*(1.+m*.11)/(1.+m*.86);c=mix(h*t,c*(1.+c*.11)/(1.+c*.86),.6);}c=pow(max(c,0.),vec3(.4545));float l=lum(c);c=mix(vec3(l),c,sat);c*=mix(sh,hi,smoothstep(.08,.8,l));c=mix(c,smoothstep(0.,1.,c),con);
#ifdef COVER
gl_FragColor=vec4(max(c,0.)*a4.a,a4.a);
#else
gl_FragColor=vec4(max(c,0.),1.);
#endif
}`, { t: T(B.acc), b: T(B.b), ex: { value: o.ex ?? 1 }, sat: { value: o.sat ?? 1.05 }, con: { value: o.con ?? .35 }, bl: { value: o.bloom ?? 0.35 }, sh: { value: o.shadow || [0.96, 0.92, 1.08] }, hi: { value: o.light || [1.03, 1, 0.94] } }, B.a);
  S.pass(`uniform sampler2D t;uniform vec2 px;void main(){vec4 a=vec4(0.),b=vec4(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec4 c=texture2D(t,v+vec2(float(i),float(j))*px*1.5);float wx=float(i)*(j==0?2.:1.),wy=float(j)*(i==0?2.:1.);a+=c*wx;b+=c*wy;}gl_FragColor=vec4(dot(a,a),dot(b,b),dot(a,b),1.);}`, { t: T(B.a), px }, B.b);
  S.pass('uniform sampler2D t;uniform vec2 px;void main(){vec4 s=vec4(0.);float w=0.;for(int i=-3;i<=3;i++)for(int j=-3;j<=3;j++){float k=exp(-float(i*i+j*j)/8.);s+=texture2D(t,v+vec2(float(i),float(j))*px*2.)*k;w+=k;}gl_FragColor=s/w;}', { t: T(B.b), px }, B.c);
  // every pixel takes the calmest of eight wedges, stretched along the form
  S.pass(`uniform sampler2D t,q,g1;uniform vec2 px;uniform float R;uniform vec4 foc;${LUM}void main(){vec3 k=texture2D(q,v).rgb;float d=sqrt((k.r-k.g)*(k.r-k.g)+4.*k.b*k.b),l1=.5*(k.r+k.g+d),l2=.5*(k.r+k.g-d);vec2 e=vec2(l1-k.r,-k.b);e=length(e)>1e-6?normalize(e):vec2(0.,1.);float A=(l1+l2>1e-6)?(l1-l2)/(l1+l2):0.;
   float f=smoothstep(foc.z*.45,foc.z,distance((v-foc.xy)*vec2(px.y/px.x,1.),vec2(0.)));float ia=texture2D(g1,v).a;float det=step(1.5,ia)*step(ia,3.5);float rad=R*mix(foc.w,1.,f)*mix(1.,.28,det);float sx=rad*(1.+A*1.1),sy=rad/(1.+A*.7);mat2 M=mat2(e.x,e.y,-e.y,e.x);vec4 m[8];vec4 s[8];float n0[8];for(int i=0;i<8;i++){m[i]=vec4(0.);s[i]=vec4(0.);n0[i]=0.;}
   for(int j=-5;j<=5;j++)for(int i=-5;i<=5;i++){vec2 u=vec2(float(i),float(j))/5.;float r2=dot(u,u);if(r2>1.)continue;vec4 c=texture2D(t,v+M*(u*vec2(sx,sy))*px);float a=atan(u.y,u.x)/6.2831853*8.;for(int n=0;n<8;n++){float da=abs(mod(a-float(n)+4.,8.)-4.);float w=max(0.,1.-da*.9)*exp(-r2*1.6)+(r2<.001?.125:0.);m[n]+=c*w;s[n]+=c*c*w;n0[n]+=w;}}
   vec4 o=vec4(0.);float W=0.;for(int n=0;n<8;n++){vec4 c=m[n]/n0[n];vec4 z=abs(s[n]/n0[n]-c*c);float w=1./(1.+pow(255.*sqrt(z.r+z.g+z.b+z.a)*.55,5.));o+=c*w;W+=w;}gl_FragColor=o/W;}`, { t: T(B.a), q: T(B.c), g1, px, R: { value: o.brush || 1 }, foc: { value: [...(o.focus || [0.5, 0.5]), o.focusR ?? 0.01, o.focusK ?? 1] } }, B.b);
  // pigment, canvas and the ridges a brush leaves; relief follows the strokes. k is how many screen pixels a brush hair is wide
  S.pass(`${D}uniform sampler2D t,q;uniform vec2 px;uniform float relief,grain,vig,k1;${LUM}
   void main(){vec2 P=v/px/k1;vec4 c4=texture2D(t,v);vec3 c=c4.rgb;
#ifdef COVER
   c/=max(c4.a,.001);
#endif
   vec3 k=texture2D(q,v).rgb;float d=sqrt((k.r-k.g)*(k.r-k.g)+4.*k.b*k.b),l1=.5*(k.r+k.g+d);vec2 e=vec2(l1-k.r,-k.b);e=length(e)>1e-6?normalize(e):normalize(vec2(.8,.6));float s=0.,s2=0.;vec2 o=vec2(-1.2,1.2);for(int i=-6;i<=6;i++){float w=1.-abs(float(i))/7.;s+=vn((P+e*float(i)*2.4)/1.7)*w;s2+=vn((P+o+e*float(i)*2.4)/1.7)*w;}s=s/7.-.5;s2=s2/7.-.5;
   float cv=(vn(vec2(P.x*.9,P.y*.22))+vn(vec2(P.x*.22,P.y*.9)))*.5-.5;float br=fb(P/60.)-.5;c*=1.+(s*.22+cv*.16+br*.16)*relief;c+=(s-s2)*.14*relief;c+=(hh(P)-.5)*grain;
   vec2 b=abs(v-.5)*2.;c*=1.-vig*smoothstep(.5,1.45,length(b));
#ifdef COVER
   float a=smoothstep(.38,.62,c4.a);gl_FragColor=vec4(clamp(c,0.,1.)*a,a);
#else
   gl_FragColor=vec4(clamp(c,0.,1.),1.);
#endif
   }`, { t: T(B.b), q: T(B.c), px, relief: { value: o.relief ?? .8 }, k1: { value: o.hair || 1 }, grain: { value: o.grain ?? 0.012 }, vig: { value: o.vig ?? 0 } }, target);
}
// what may move: r leaves in the wind, g water, b sky. Softened so nothing tears at the edges
export function movers(S, B, target, spare) {
  const px = { value: [1 / target.width, 1 / target.height] };
  S.pass('uniform sampler2D g0,g1;uniform vec2 px;void main(){float a=0.,w=0.,s=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 u=v+vec2(float(i),float(j))*px*.7;float id=texture2D(g1,u).a,z=texture2D(g0,u).w;a+=step(3.5,id)*step(id,5.5)*clamp(26./max(z,1.),0.,1.);w+=step(7.5,id);s+=step(z,.001);}gl_FragColor=vec4(a,w,s,9.)/9.;}', { g0: { value: B.g.textures[0] }, g1: { value: B.g.textures[1] }, px }, spare);
  S.pass('uniform sampler2D t;uniform vec2 px;void main(){vec4 s=vec4(0.);float w=0.;float sk=1.,wa=1.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){float k=exp(-float(i*i+j*j)/4.);vec4 c=texture2D(t,v+vec2(float(i),float(j))*px*1.3);s+=c*k;w+=k;sk=min(sk,c.b);wa=min(wa,c.g);}s/=w;gl_FragColor=vec4(s.r,mix(s.g,wa,.5),sk,1.);}', { t: { value: spare.texture }, px }, target);
}
