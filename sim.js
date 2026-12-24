// ---------- Patang bazi physics core (SI units; x = right, y = downwind, z = up; origin = flyer's hand) ----------
const ZEN=2.4;
const RHO=1.18, G=9.81, NSEG=24, H=0.001, ROOF=10, INCH=0.0254;
const V3={
 add:(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],
 dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
 cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
 len:a=>Math.hypot(a[0],a[1],a[2]),
 unit:a=>{const l=Math.hypot(a[0],a[1],a[2])||1e-9;return[a[0]/l,a[1]/l,a[2]/l]},
 mix:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

// Outlines: right half, nose to tail, in half-widths, wing tips at y=0. Q = quadratic curve [ctrl, end].
const KITES={
 patang:{name:'Patang',ur:'پتنگ',sizes:[['3.5 githi',27.2],['4 githi',31.1],['4.5 githi',35],['5 githi',38.9]],def:2,
  path:[[0,-.86],['Q',.07,-.6,.26,-.435],['Q',.72,-.435,1,0],['Q',.76,.38,.42,.42],[.87,.475],['Q',.68,.83,.3,.83],[0,.83]],bow:-.435,
  paper:.026,spar:.030,cn:1.04,drag:.045,flex:1.5,unst:.32,turn:1.1,damp:1,iner:1,sticks:0,tassel:0,note:'Round wings, all-rounder. Turns as soon as the dor loosens.'},
 gudda:{name:'Gudda',ur:'گڈا',sizes:[['Adha tawa',23.3],['Ponna tawa',28.6],['1 tawa',33],['Dairh tawa',40.4]],def:2,
  path:[[0,-.90],['Q',.62,-.50,1,0],[.556,.32],[.74,.47],['Q',.42,.80,0,.80]],bow:-.62,
  paper:.030,spar:.038,cn:1.12,drag:.055,flex:2.3,unst:.16,turn:.78,damp:1.25,iner:1.1,trim:.008,sticks:0,tassel:0,note:'Stiff kaman and a wide patta. Heavy pull, steady, slow to turn.'},
 pari:{name:'Pari',ur:'پری',sizes:[['Small',22],['Medium',28],['Large',34]],def:1,
  path:[[0,-1],['Q',.56,-.50,1,0],[0,1]],bow:-.55,
  paper:.024,spar:.026,cn:1.0,drag:.045,flex:1.8,unst:.24,turn:.95,damp:1,iner:1,sticks:0,tassel:1,note:'Even, square cut with a phundna. The tail keeps the nose honest.'},
 machar:{name:'Machar',ur:'مچھر',sizes:[['Small',18],['Medium',23],['Large',28]],def:1,
  path:[[0,-.97],['Q',.55,-.55,1,0],[0,1.70]],bow:-.55,
  paper:.023,spar:.021,cn:.95,drag:.030,flex:1.2,unst:.30,turn:1.15,damp:.9,iner:.9,trim:-.018,sticks:0,tassel:.8,note:'Long below the wings. Slips through the air: the fastest in a straight line.'},
 lakhnau:{name:'Lakhnau-kat',ur:'لکھنؤ کاٹ',sizes:[['Small',22],['Medium',28],['Large',33]],def:1,
  path:[[0,-.90],['Q',.62,-.48,1,0],[.23,.77],[.30,.93],['Q',.12,.97,0,.97]],bow:-.6,
  paper:.023,spar:.024,cn:1.02,drag:.045,flex:1.3,unst:.44,turn:1.12,damp:.7,iner:1.6,sticks:1,tassel:0,note:'Small sticks at the bottom carry the spin through. The kumeri king.'}
};
function flat(path){const o=[];let p=null;for(const s of path){if(s[0]==='Q'){for(let i=1;i<=8;i++){const t=i/8,a=1-t;o.push([a*a*p[0]+2*a*t*s[1]+t*t*s[3],a*a*p[1]+2*a*t*s[2]+t*t*s[4]])}p=[s[3],s[4]]}else{o.push([s[0],s[1]]);p=s}}return o}
for(const k of Object.values(KITES)){k.poly=flat(k.path);let a=0;for(let i=1;i<k.poly.length;i++)a+=(k.poly[i][0]+k.poly[i-1][0])*(k.poly[i][1]-k.poly[i-1][1]);
 k.areaU=Math.abs(a);k.top=k.poly[0][1];k.bot=Math.max(...k.poly.map(p=>p[1]));
 let m=0;for(let i=1;i<k.poly.length;i++){const p=k.poly[i-1],q=k.poly[i];m+=(p[0]+q[0])*(q[1]-p[1])*(p[1]*(2*p[0]+q[0])+q[1]*(p[0]+2*q[0]))/(3*(p[0]+q[0]||1))}
 k.xa=(m/a-k.top)/(k.bot-k.top)}                       // centre of paper area, from the nose
// Cotton dor: 28-count yarn = 21.1 tex per taar, about 3.5 N per taar
const MANJHA={tez:['Tez manjha',1.35],med:['Medium manjha',1],halka:['Halka manjha',.65],sada:['Sada, no manjha',.12]};
function dor(taar,manjha){const sharp=MANJHA[manjha][1],mu=taar*21.1e-6*(sharp>.2?1.25:1);
 return{taar,manjha,sharp,mu,dia:Math.sqrt(4*mu/(Math.PI*900)),brk:taar*3.5,EA:taar*60}}

class Wind{
 constructor(kmh=14,gust=.25){this.kmh=kmh;this.gust=gust;this.t=0;this.g=0;this.a=0;this.rnd=mulberry(7)}
 step(dt){this.t+=dt;const n=()=>(this.rnd()+this.rnd()+this.rnd()-1.5)*1.6;
  this.g+=(-this.g/2.2)*dt+n()*Math.sqrt(dt)*.95;this.a+=(-this.a/7)*dt+n()*Math.sqrt(dt)*.28;
  const v=this.kmh/3.6*Math.max(.05,1+this.gust*this.g),an=this.gust*this.a*.5;this.vx=v*Math.sin(an);this.vy=v*Math.cos(an)}
 at(z,out){const s=Math.pow(Math.max(z+ROOF,1.5)/ROOF,.2);out[0]=this.vx*s;out[1]=this.vy*s;out[2]=0;return out}
}
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

class Flyer{
 constructor(o){ // {type,size,dor,tow,bridle,balance,hand,L,elev,az}
  Object.assign(this,{hand:[0,0,0],L:35,elev:.6,az:0,tow:.38,bridle:.5,balance:0},o);
  const k=this.k=KITES[this.type],w=this.w=k.sizes[this.size][1]*INCH,hw=w/2;
  this.area=k.areaU*hw*hw;this.C=(k.bot-k.top)*hw;this.d=dor(...this.dor);
  const mp=k.paper*this.area+.002,mt=k.spar*w*this.C*.75,mb=k.spar*w*w*.75,ms=k.sticks*.007*w*w/.5,ml=k.tassel*.005*w/.6;
  this.m=mp+mt+mb+ms+ml;const xb=(k.bow*.6-k.top)/(k.bot-k.top);
  this.cg=(mp*k.xa+mt*.5+mb*xb+ms*.93+ml)/this.m;           // balance point worked out from paper, bamboo, sticks and tassel
  this.St=k.tassel*.010*w/.6;                               // drag area of the phundna
  this.mEff=this.m+.26*(8/3)*RHO*Math.pow(this.area/Math.PI,1.5);
  this.arm=0;this.armV=0;this.stroke=-1;this.pull=0;this.steer=0;this.reel=0;
  this.psi=.05;this.om=0;this.beta=.1;this.cut=-1;this.down=false;this.T=new Float64Array(NSEG);this.tens=0;
  this.wear=new Float32Array(4000);this.maxWear=0;this.alpha=0;this.assist=true;this.dir=0;this.goal=null;this.kum=null;this.spins=0;
  const dir=[Math.sin(this.az)*Math.cos(this.elev),Math.cos(this.az)*Math.cos(this.elev),Math.sin(this.elev)];
  this.p=[];this.v=[];for(let i=0;i<=NSEG;i++){this.p.push(V3.add(this.hand,dir,this.L*i/NSEG));this.v.push([0,0,0])}
  this.f=this.p.map(()=>[0,0,0]);this.im=new Float64Array(NSEG+1);
  this._d=Array.from({length:NSEG},()=>[0,0,0]);this._a=new Float64Array(NSEG);this._b=new Float64Array(NSEG);this._c=new Float64Array(NSEG);this._l=new Float64Array(NSEG);this._on=new Uint8Array(NSEG);
 }
 tunka(){if(this.stroke<0||this.stroke>.2)this.stroke=0}
 get kite(){return this.p[NSEG]}
 get rest(){return Math.max(2,this.L-this.arm)}
 hands(dt){ // reel and arm
  const T=this.tens;let want=0;if(this.kum&&this.kum.t<.3&&this.pull===0)want=7*T/(T+.6); // kumeri starts by letting go
  if(this.pull>0)want=-6*clamp(1-T/34,0,1);           // khich: hand-over-hand, limited by strength
  else if(this.pull<0)want=10*T/(T+.6);                    // dheel: the kite itself must take the line
  const lim=.72*this.d.brk;if(T>lim)want=Math.max(want,0)+(T-lim)*.9;      // bare hands let the line slip before it snaps
  this.reel+=(want-this.reel)*Math.min(1,dt/.05);
  this.L=clamp(this.L+this.reel*dt,7,160);if(this.L<=7||this.L>=160)this.reel=0;
  if(this.stroke>=0){this.stroke+=dt;const s=this.stroke,A=1.25*clamp(1-T/45,.2,1); // tunka: quick arm pull, softer return
   this.arm=s<.11?A*Math.sin(s/.11*Math.PI/2):A*Math.max(0,1-(s-.11)/.3);if(s>.41){this.stroke=-1;this.arm=0}}
 }
 // metres right of ghar: the line straight downwind of this flyer
 gharX(wind){const k=this.kite,h=this.hand,a=wind.dir||0;return(k[0]-h[0])*Math.cos(a)-(k[1]-h[1])*Math.sin(a)}
 kumeri(dir){if(this.cut<0&&!this.kum)this.kum={dir:dir||(this.psi>=0?1:-1),turn:0,t:0}}
 pilot(wind,dt){ // steer: -1..1. dir = the player's left/right.
  if(this.kum){const k=this.kum;this.want=null;k.t+=dt;k.turn+=this.om*dt;this.steer=k.dir;
   if(k.turn*k.dir>2*Math.PI-Math.abs(this.om)*.16){this.spins++;this.kum=null;this.lastKum={t:k.t,ok:true};this.tunka()}
   else if(k.t>2.6){this.kum=null;this.lastKum={t:k.t,ok:false}}return}
  let want;this.want=null;if(!this.dir)this.hold=0;
  if(this.goal){const K=this.kite,d=V3.add(this.goal,K,-1),v=this.v[NSEG],l=V3.len(d)+1e-6;
   want=Math.atan2(V3.dot(d,this.rt)-.25*V3.dot(v,this.rt),V3.dot(d,this.eu)+.12*l-.1*V3.dot(v,this.eu))}
  else if(!this.assist){this.steer=this.dir;return}
  else if(this.dir){this.hold=(this.hold||0)+dt;want=this.dir*(1.2+clamp((this.hold-.55)*1.5,0,1.35))} // short press: slide across. Long press: the nose carries on over into a dive
  else want=clamp(-this.gharX(wind)/Math.max(12,this.L)*4,-.9,.9);
  this.want=want;
 }
 step(wind,dt){
  const N=NSEG,p=this.p,v=this.v,f=this.f,len=this.rest/N,d=this.d,mn=d.mu*len,W=[0,0,0];
  for(let i=1;i<=N;i++){const F=f[i];wind.at(p[i][2],W);
   // line: weight + drag across the line
   const a=p[i-1],b=p[Math.min(N,i+1)],t=V3.unit([b[0]-a[0],b[1]-a[1],b[2]-a[2]]),r=[W[0]-v[i][0],W[1]-v[i][1],W[2]-v[i][2]],rt=V3.dot(r,t);
   const q=[r[0]-rt*t[0],r[1]-rt*t[1],r[2]-rt*t[2]],c=.5*RHO*1.1*d.dia*len*V3.len(q)*(i===N?.5:1);
   F[0]+=c*q[0];F[1]+=c*q[1];F[2]+=c*q[2]-mn*G*(i===N?.5:1);this.im[i]=1/(i===N?this.mEff:mn)}
  this.aero(wind,dt);this.im[0]=0;
  for(let i=1;i<=N;i++){const k=this.im[i]*dt;for(let j=0;j<3;j++){v[i][j]+=f[i][j]*k;f[i][j]=0}}
  // line tension: direct tridiagonal solve, segments can only pull
  const D=this._d,A=this._a,B=this._b,Cc=this._c,l=this._l,on=this._on,gam=len/d.EA/(dt*dt);
  const C0=this._C||(this._C=new Float64Array(N));
  for(let i=0;i<N;i++){const x=p[i+1],y=p[i],e=D[i];for(let j=0;j<3;j++)e[j]=x[j]+v[i+1][j]*dt-y[j]-v[i][j]*dt;const L=V3.len(e);e[0]/=L;e[1]/=L;e[2]/=L;C0[i]=L-len;on[i]=(C0[i]>0||this.T[i]>0)&&i!==this.cut?1:0}
  for(let pass=0;pass<4;pass++){
   for(let i=0;i<N;i++){if(!on[i]){A[i]=0;B[i]=1;Cc[i]=0;l[i]=0;continue}
    B[i]=this.im[i]+this.im[i+1]+gam;A[i]=i>0&&on[i-1]?-this.im[i]*V3.dot(D[i],D[i-1]):0;Cc[i]=i<N-1&&on[i+1]?-this.im[i+1]*V3.dot(D[i],D[i+1]):0;l[i]=C0[i]}
   for(let i=1;i<N;i++){const m=A[i]/B[i-1];B[i]-=m*Cc[i-1];l[i]-=m*l[i-1]}
   l[N-1]/=B[N-1];for(let i=N-2;i>=0;i--)l[i]=(l[i]-Cc[i]*l[i+1])/B[i];
   let bad=0;for(let i=0;i<N;i++)if(on[i]&&l[i]<0){on[i]=0;bad=1}if(!bad)break}
  for(let i=0;i<N;i++){const s=on[i]?Math.max(0,l[i]):0;this.T[i]=s/(dt*dt);for(let j=0;j<3;j++){const q=s*D[i][j]/dt;if(i>0)v[i][j]+=q*this.im[i];v[i+1][j]-=q*this.im[i+1]}}
  for(let i=1;i<=N;i++)for(let j=0;j<3;j++)p[i][j]+=v[i][j]*dt;
  const tk=this.T[N-1];this.tens+=(this.T[0]-this.tens)*.02;this.tk=(this.tk||0)+(tk-(this.tk||0))*.02;
 }
 aero(wind,dt){
  const N=NSEG,p=this.p,kp=p[N],kv=this.v[N],k=this.k,A=this.area,C=this.C;
  const u=V3.unit(V3.add(kp,p[N-2],-1)),W=wind.at(kp[2],[0,0,0]),va=V3.add(W,kv,-1),V=V3.len(va)+1e-6;
  let eu=V3.add([0,0,1],u,-u[2]);eu=V3.unit(eu);const rt=V3.cross(u,eu),cs=Math.cos(this.psi),sn=Math.sin(this.psi);
  const e=[0,1,2].map(j=>cs*eu[j]+sn*rt[j]),qh=[0,1,2].map(j=>cs*rt[j]-sn*eu[j]),cb=Math.cos(this.beta),sb=Math.sin(this.beta);
  const s=[0,1,2].map(j=>cb*e[j]-sb*u[j]),n=[0,1,2].map(j=>cb*u[j]+sb*e[j]);
  const sa=V3.dot(n,va)/V,c=-V3.dot(s,va)/V,as=Math.abs(sa),Cn=k.cn*2.6*sa/(1+1.15*as),Q=.5*RHO*V*V*A;
  const F=this.f[N],Fn=Q*Cn/(1+(this.tk||0)/(k.flex*28)),dr=.5*RHO*V*(A*k.drag+this.St);
  F[0]+=Fn*n[0]+dr*va[0];F[1]+=Fn*n[1]+dr*va[1];F[2]+=Fn*n[2]+dr*va[2]-this.m*G;
  // pitch about the kunni knot: centre of pressure (Rayleigh flat plate) against tow point
  const tow=k.xa-.5+this.tow+(k.trim||0),xcp=k.xa-.75*c/(4+Math.PI*as),hb=.3*C,gx=this.cg-tow,arm=1-tow;
  const M=Fn*C*(xcp-tow)-this.m*G*(n[2]*C*gx+s[2]*hb)+.5*RHO*V*this.St*V3.dot(va,n)*C*arm;
  const Db=.5*RHO*(V+1.2)*A*C*C*(.22+.7*this.bridle);
  this.beta=clamp(this.beta+M/Db*dt,-.6,1.15);
  // yaw: tension bends the kaman, the bow gives dihedral, dihedral gives direction. Slack = flat = spins.
  const tk=this.tk||0,bow=tk/(tk+k.flex*this.w/.85),stab=1.15*bow-k.unst;this.bow=bow;
  if(this.want!=null){const e=this.want-this.psi;this.steer=clamp(Math.atan2(Math.sin(e),Math.cos(e))*2.6-this.om*.16,-1,1)} // hand correction, every substep
  const side=V3.dot(va,qh),free=this.kum?.35:this.goal||this.dir?.2:1; // a flyer who works the dor overrides the kite's own steadiness
  let tq=-.5*RHO*V*C*side*(A*.34*stab*(.4+.6*free)+this.St*arm*1.3)
   -this.m*G*C*gx*sn*Math.max(.15,eu[2])*.6
   -(.03+.10*bow)*.5*RHO*V*V*A*C*sn*ZEN*free      // line pull and sag keep the nose toward the zenith under tension
   +(this.steer*k.turn*(1-.35*bow)*(this.kum?.40:.62)+this.balance*.05)*.5*RHO*(V*V*.75+4)*A*C;
  tq-=.5*RHO*(V+1.2)*(A*k.damp*(.15+.10*this.bridle)+this.St*arm*arm*1.3)*C*C*this.om;
  const I=(this.m*.075*k.iner+this.mEff*.02)*C*C;this.om=clamp(this.om+tq/I*dt,-22,22);this.psi+=this.om*dt;
  if(this.psi>Math.PI)this.psi-=2*Math.PI;if(this.psi<-Math.PI)this.psi+=2*Math.PI;
  this.alpha=Math.asin(clamp(sa,-1,1));this.V=V;this.n=n;this.s=s;this.u=u;this.qh=qh;this.eu=eu;this.rt=rt;this.va=va;this.lift=Fn*n[2];
 }
 pointAt(s){const i=clamp(Math.floor(s),0,NSEG-1);return V3.mix(this.p[i],this.p[i+1],s-i)}
 get lamak(){const a=this.p[0],b=this.kite,u=V3.unit(V3.add(b,a,-1));let m=0;for(let i=1;i<NSEG;i++){const r=V3.add(this.p[i],a,-1),d=V3.len(V3.add(r,u,-V3.dot(r,u)));if(d>m)m=d}return m}
 q(s){return(1-s/NSEG)*this.rest}                         // metres of line between this point and the kite
}

// ---------- paicha: contact and winding between two lines (a = you, b = rival) ----------
class Paicha{
 constructor(a,b){Object.assign(this,{a,b,on:false,N:0,Ns:0,slip:0,time:0,winner:null,hook:false,k:0,cool:0,off:0,tw:0,wal:0,crossed:false});this.th=this.ang();this.tw=this.pv(this.th-this.hang())}
 pv(x){return Math.atan2(Math.sin(x),Math.cos(x))}
 frameAt(){const u=V3.unit(V3.add(V3.unit(V3.add(this.a.kite,this.a.hand,-1)),V3.unit(V3.add(this.b.kite,this.b.hand,-1))));const e=V3.unit(V3.add([0,0,1],u,-u[2]));return[V3.cross(u,e),e]}
 ang(){const[r,e]=this.F=this.frameAt(),d=V3.add(this.a.kite,this.b.kite,-1);this.rel=[V3.dot(d,r),V3.dot(d,e)];return Math.atan2(this.rel[1],this.rel[0])}
 hang(){const[r,e]=this.F,d=V3.add(this.a.hand,this.b.hand,-1);return Math.atan2(V3.dot(d,e),V3.dot(d,r))}
 // Twist of the two lines about each other. Half a turn = crossed. A full turn (out over the rival, back under to ghar) = one wal.
 wind(dt){if(this.a.cut>=0||this.b.cut>=0)return;const h=this.hang(),t=this.ang(),raw=this.pv(t-h-this.tw);if(V3.len([...this.rel,0])>.25)this.tw+=raw;
  if(!this.on){this.off+=dt;if(this.slid||this.off>4){this.tw=this.pv(this.tw);this.off=0;if(this.slid)this.slips=(this.slips||0)+1;this.slid=false}}else this.off=0;
  const w=Math.abs(this.tw)/(2*Math.PI);this.crossed=this.on||w>.42;
  if(this.on){if(!this.hook&&w>.62)this.hook=true;else if(this.hook&&w<.52)this.hook=false}else{this.hook=false;if(w>.7&&this.engage(0,30))this.hook=true} // wound lines cannot stay apart
  this.wal=this.hook?Math.max(1,Math.round(w)):0}
 static closest(p0,p1,q0,q1){const d1=V3.add(p1,p0,-1),d2=V3.add(q1,q0,-1),r=V3.add(p0,q0,-1),a=V3.dot(d1,d1),e=V3.dot(d2,d2),f=V3.dot(d2,r),c=V3.dot(d1,r),b=V3.dot(d1,d2),den=a*e-b*b;
  if(den<1e-7*a*e)return null;return[(b*f-c*e)/den,(a*f-b*c)/den]}
 find(th){let best=null;const A=this.a.p,B=this.b.p;for(let i=0;i<NSEG;i++)for(let j=0;j<NSEG;j++){
  const lim=(this.a.rest+this.b.rest)/NSEG+th;if(Math.abs(A[i][0]-B[j][0])>lim||Math.abs(A[i][1]-B[j][1])>lim||Math.abs(A[i][2]-B[j][2])>lim)continue;
  const r=Paicha.closest(A[i],A[i+1],B[j],B[j+1]);if(!r||r[0]<0||r[0]>1||r[1]<0||r[1]>1)continue;
  const x=V3.mix(A[i],A[i+1],r[0]),y=V3.mix(B[j],B[j+1],r[1]),g=V3.len(V3.add(y,x,-1));if(g<th&&(!best||g<best.g))best={i,j,s:i+r[0],t:j+r[1],g,x,y}}return best}
 engage(side,th=.3){const h=this.find(th);if(!h)return false;const n=this.norm(h.i,h.j),g=V3.dot(V3.add(h.y,h.x,-1),n);
  this.side=side||(g>=0?1:-1);this.under=this.side>0;this.ln=n;this.s=h.s;this.t=h.t;this.on=true;this.qa=this.a.q(h.s);this.qb=this.b.q(h.t);this.ra=this.rb=0;this.time=0;this.pt=h.x;return true}
 // unit normal of the crossing, pointing up. side +1: rival's line lies above yours.
 norm(i,j){const A=this.a.p,B=this.b.p;let n=V3.unit(V3.cross(V3.add(A[i+1],A[i],-1),V3.add(B[j+1],B[j],-1)));return n[2]<0?[-n[0],-n[1],-n[2]]:n}
 step(dt){
  this.N=0;if(this.a.cut>=0||this.b.cut>=0){this.on=false;return}
  if(!this.on){this.cool-=dt;if(++this.k%4===0&&this.cool<=0)this.engage(0,.22);if(!this.on)return}
  const nn=(i,j)=>{const n=this.norm(i,j);if(this.ln&&V3.dot(n,this.ln)<0){n[0]=-n[0];n[1]=-n[1];n[2]=-n[2]}this.ln=n;return n};
  const a=this.a,b=this.b,la=a.rest/NSEG,lb=b.rest/NSEG;let i=clamp(Math.floor(this.s),0,NSEG-1),j=clamp(Math.floor(this.t),0,NSEG-1);
  const r=Paicha.closest(a.p[i],a.p[i+1],b.p[j],b.p[j+1]);
  if(r){const mv=16*dt;this.s+=clamp(i+r[0]-this.s,-mv/la,mv/la);this.t+=clamp(j+r[1]-this.t,-mv/lb,mv/lb)}  // crossing slides along both lines
  const top=NSEG-.15;
  if(this.s>=NSEG||this.t>=NSEG||this.s<=0||this.t<=0){if(!this.hook&&(this.s>=NSEG||this.t>=NSEG)){this.on=false;this.cool=.25;this.slid=true;return}   // slipped off past a kite
   this.s=clamp(this.s,.05,top);this.t=clamp(this.t,.05,top)}                                                    // a wal catches at the kunni instead
  i=Math.floor(this.s);j=Math.floor(this.t);const u=this.s-i,w=this.t-j;this.time+=dt;
  const x=V3.mix(a.p[i],a.p[i+1],u),y=V3.mix(b.p[j],b.p[j+1],w),d=V3.add(y,x,-1),n0=nn(i,j);this.pt=x;
  const qa=a.q(this.s),qb=b.q(this.t),kf=dt/.15,cl=v=>clamp(v/dt,-25,25);this.ra+=(cl(qa-this.qa)-this.ra)*kf;this.rb+=(cl(qb-this.qb)-this.rb)*kf;this.qa=qa;this.qb=qb;
  let n=n0,side=this.side,g=V3.dot(d,n)*side;
  if(this.hook){const l=V3.len(d);if(l<1e-5)return;n=V3.unit(d);side=-1;g=-l}             // wound together: held from every side
  else if(g>2.5){this.on=false;this.cool=.1;return}
  const relax=()=>{this.Ns*=1-dt*20;this.slip*=1-dt*20};if(g>=0){relax();return}
  const mn=Math.min(a.d.mu*la,b.d.mu*lb),kc=.22*mn/(dt*dt),vr=V3.dot(V3.add(V3.mix(b.v[j],b.v[j+1],w),V3.mix(a.v[i],a.v[i+1],u),-1),n)*side;
  const N=clamp(-g*kc-vr*.25*mn/dt,0,2+Math.max(0,this.time)*40>60?60:2+this.time*40);this.N=N;this.Ns+=(N-this.Ns)*.02;
  const ta=V3.unit(V3.add(a.p[i+1],a.p[i],-1)),tb=V3.unit(V3.add(b.p[j+1],b.p[j],-1));
  const sl=[0,1,2].map(k=>this.ra*ta[k]-this.rb*tb[k]),S=V3.len(sl);this.slip+=(S-this.slip)*.02;
  const mu=.18+.12*(a.d.sharp+b.d.sharp)/2,grip=N+this.wal*.15*(a.T[i]+b.T[j])/2;             // each wal squeezes the lines together
  const fr=Math.min(mu*grip,S*mn*.15/dt)/(S+1e-6);
  for(let k=0;k<3;k++){const Fa=-n[k]*side*N-fr*sl[k],Fb=-Fa;a.f[i][k]+=Fa*(1-u);a.f[i+1][k]+=Fa*u;b.f[j][k]+=Fb*(1-w);b.f[j+1][k]+=Fb*w}
  // wear: rubbing work, shared over whatever length of each line passes through (5 cm cells)
  const E=this.time<.5?0:grip*S*dt*WEAR,ca=clamp(qa/.05|0,0,3999),cb=clamp(qb/.05|0,0,3999);
  a.wear[ca]+=E*b.d.sharp*9/a.d.taar;b.wear[cb]+=E*a.d.sharp*9/b.d.taar;a.hereWear=a.wear[ca];b.hereWear=b.wear[cb];
  const ga=a.d.brk*(1-a.wear[ca])<=a.T[i],gb=b.d.brk*(1-b.wear[cb])<=b.T[j];
  if(ga||gb){this.on=false;this.at=x;if(ga){a.cut=i;a.T[i]=0}if(gb){b.cut=j;b.T[j]=0}this.winner=ga&&gb?'both':ga?'b':'a'}
 }
}
const WEAR=.10;
// chattar: the other line has caught this kite close under its kunni, so its flying angle is lost
function chattar(P,who){const q=who==='a'?P.qa:P.qb;return P.on&&P.Ns>.35&&q<5}

// ---------- a pilot that flies a wal: out over the rival, down the far side, back under to ghar ----------
class WalPilot{
 constructor(P,me){this.P=P;this.f=me;this.o=me===P.a?P.b:P.a;this.st=0;this.t=0;this.w=1;const x=this.o.kite[0]-me.kite[0];this.s=Math.sign(this.o.hand[0]-me.hand[0]||x||1)}
 step(dt,wind){const f=this.f,o=this.o,P=this.P;this.t+=dt;f.assist=true;const[r,e]=P.F;
  const d=V3.add(f.kite,o.kite,-1),R=V3.dot(d,r)*this.s,U=V3.dot(d,e);let tr,tu;f.pull=0;
  if(this.st===0){tr=Math.min(R,-3);tu=5;if(this.t<.05)this.w=U>-4?1:-1;if(U>2.6||(this.w>0&&this.t>2.2)||this.t>10||f.L>125){this.w=1;this.nx()}}                       // gain height
  if(this.st===1){tr=9;tu=this.w<0?Math.min(U,-3):5;if(R<0)this.v=U>=0?1:-1;if(R>5||this.t>6)this.nx()}                // cross his ghar
  if(this.st===2){tr=6;tu=-8*(this.v||1);if(U*(this.v||1)<-3.5||this.t>4)this.nx()}            // go round the far side
  if(this.st===3){tr=-10;tu=-5*(this.v||1);if(P.hook||R<-6||this.t>4){f.goal=null;f.pull=0;return true}} // and home again
  f.goal=V3.add(V3.add(o.kite,r,tr*this.s),e,tu);const up=tu>0;f.pull=f.tens<15&&f.L>22&&up&&this.t%.6<.35?1:0;if(this.st===0&&this.w<0)f.pull=f.tens>2.5&&this.t%1<.45?-1:0; // rival's dor is overhead: give line until you are above it
  return f.cut>=0||o.cut>=0||f.down}
 nx(){this.st++;this.t=0}
}

class World{
 constructor(w){this.wind=w;this.f=[];this.px=null}
 step(dt=1/60){this.wind.step(dt);for(const f of this.f){f.hands(dt);f.pilot(this.wind,dt)}if(this.px)this.px.wind(dt);
  const n=Math.round(dt/H),h=dt/n;for(let i=0;i<n;i++){if(this.px)this.px.step(h);for(const f of this.f)f.step(this.wind,h)}
  for(const f of this.f){
   if(f.kite[2]<-ROOF+.5)f.down=true;
   for(const q of f.p)if(q[2]<-ROOF)q[2]=-ROOF;
   if(f.cut<0)for(let i=0;i<NSEG;i++)if(f.T[i]>f.d.brk){f.cut=i;f.snapped=true;break}
  }
 }
}
if(typeof module!=='undefined')module.exports={KITES,MANJHA,dor,Wind,Flyer,Paicha,WalPilot,World,V3,NSEG,chattar,clamp};
