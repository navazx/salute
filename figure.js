/* Figura 3D per Manubri di Casa.
   Unità = cm. X = avanti, Y = su, Z = lato destro della persona. Nelle pose la z è "verso l'esterno" e vale per entrambi i lati.
   Ogni esercizio = pose(u, bad) con u da 0 (partenza) a 1 (arrivo), più le fasi con testo e durata. */
window.Fig = (function(){
'use strict';
if (!window.THREE) return null;
const T = window.THREE;
const V = (x,y,z) => new T.Vector3(x,y,z);
const D2R = Math.PI/180;
const LEN = {th:43, sh:42, ua:29, fa:31, low:20, up:28, hip:9, shW:18};

/* ---------- utilità ---------- */
const l = (a,b,u) => Array.isArray(a) ? a.map((v,i)=>v+(b[i]-v)*u) : a+(b-a)*u;
function sl(a,b,u){ // interpola direzione e lunghezza (movimento ad arco)
  const A=V(...a), B=V(...b), la=A.length(), lb=B.length(); A.normalize(); B.normalize();
  const w=Math.acos(Math.max(-1,Math.min(1,A.dot(B)))); if (w<1e-4) return l(a,b,u);
  const r=A.multiplyScalar(Math.sin((1-u)*w)/Math.sin(w)).add(B.multiplyScalar(Math.sin(u*w)/Math.sin(w))).multiplyScalar(la+(lb-la)*u);
  return [r.x,r.y,r.z];
}
const arc = (deg,r,z) => [Math.cos(deg*D2R)*r, Math.sin(deg*D2R)*r, z||0];
const ph = (t,b,a,z,d,tip,ring) => ({t,b,a,z,d,tip,ring});

/* ---------- pose ---------- */
const HANG = {h:[3,-57,6], pole:[-1,0,.3]};
const ST = (o) => Object.assign({pel:[0,92.5,0], pitch:0, bend:0, head:0,
  leg:{w:[0,8,10], yaw:8, pole:[1,0,.15]}, arm:HANG, ax:[1,0,0]}, o||{});

const DEF = {
marcia:{ cam:[42,10], alt:true, mus:['quad'], musT:'cosce, anche, fiato',
  phases:[ph('Ginocchio su','respira normale',0,1,.42,'Alza il ginocchio fino all’altezza dell’anca','knee'), ph('Giù','respira normale',1,0,.42,'Appoggia il piede piano, schiena dritta','heel')],
  pose:(u)=>ST({pel:[0,92.3,0],
    legR:{w:l([0,8,9],[30,54,9],u), pole:[1,.2,.1], neutral:u>.04, yaw:4},
    legL:{w:[0,8,9], yaw:4, pole:[1,0,.1]},
    armL:{h:l([3,-57,5],[28,-20,0],u), pole:[-.6,-1,.2]},
    armR:{h:l([3,-57,5],[-8,-44,5],u), pole:[-1,.1,.2]}}) },

cerchi:{ zoom:true, cam:[38,10], mus:['delt'], musT:'spalle', linear:true,
  phases:[ph('Cerchi in avanti','respira normale',0,2,5,'Braccia tese: salgono da dietro e scendono davanti','palm'), ph('Cerchi all’indietro','respira normale',2,0,5,'Ora al contrario: salgono davanti e scendono dietro','palm')],
  pose:(u)=>{ const a=-90-360*u, c=Math.cos(a*D2R); return ST({arm:{h:[c*(c<0?40:57), Math.sin(a*D2R)*58, 9+(c<0?-c*34:0)], pole:[-.2,-.3,1]}}); }},

squatbw:{ cam:[38,9], mus:['quad','glute'], musT:'cosce e glutei',
  phases:[ph('In piedi','',0,0,.5,'Piedi larghi quanto le spalle, braccia avanti','foot'), ph('Scendi','inspira',0,1,2.2,'Siediti indietro come su una sedia bassa','hip'), ph('Fermo','',1,1,.5,'Talloni a terra, ginocchia verso le punte','heel'), ph('Sali','espira',1,0,1.3,'Spingi con tutto il piede','foot')],
  pose:(u)=>ST({pel:l([0,92,0],[-24,49,0],u), pitch:l(0,36,u), head:-l(0,24,u),
    leg:{w:[0,8,16], yaw:18, pole:[1,0,.38]}, arm:{h:l([54,-8,-4],[55,0,-4],u), pole:[0,-1,.5]}})},

hinge:{ cam:[22,8], mus:['ham','glute'], musT:'retro delle cosce e glutei',
  phases:[ph('In piedi','',0,0,.5,'Mani sui fianchi, ginocchia morbide','hip'), ph('Piega il busto','inspira',0,1,2.2,'Spingi il sedere indietro, schiena dritta come un’asse','back'), ph('Fermo','',1,1,.5,'Senti tirare dietro le cosce','knee'), ph('Risali','espira',1,0,1.3,'Spingi le anche in avanti','hip')],
  pose:(u)=>ST({pel:l([0,92,0],[-17,87,0],u), pitch:l(0,72,u), head:-l(0,8,u), leg:{w:[0,8,11], yaw:6, pole:[1,0,.1]},
    arm:{p:[2,8,17], pole:[-.5,.1,1]}})},

goblet:{ cam:[42,9], mus:['quad','glute'], musT:'cosce e glutei', db:'mid',
  err:'Talloni che si alzano, ginocchia in dentro e busto che cade in avanti', errRing:'heel',
  phases:[ph('In piedi','',0,0,.6,'Peso contro il petto, gomiti in basso','palm'), ph('Scendi','inspira',0,1,2.2,'Sedere indietro e in basso, petto alto','hip'), ph('Fermo','',1,1,.5,'Talloni a terra, ginocchia verso le punte','heel'), ph('Sali','espira',1,0,1.3,'Spingi con tutto il piede','foot')],
  pose:(u,b)=>ST({pel:l([0,92,0], b?[-12,55,0]:[-22,48,0],u), pitch:l(0,b?52:27,u), bend:b?l(0,18,u):0, head:-l(0,b?10:18,u),
    leg:{w:[0,b?l(8,14,u):8,16], yaw:18, down:b?l(0,30,u):0, pole:b?[1,0,l(.38,-.35,u)]:[1,0,.42]},
    arm:{c:[21,-10,5], pole:[-.1,-1,.35]}, ax:[0,1,0], off:[0,-5,0]})},

floor:{ cam:[52,32], mat:true, mus:['chest','tri'], musT:'petto e tricipiti', db:'two', lying:true,
  err:'Gomiti troppo larghi, in linea con le spalle', errRing:'elbow',
  phases:[ph('In alto','',0,0,.6,'Braccia distese sopra le spalle','palm'), ph('Scendi','inspira',0,1,2.2,'Gomiti a 45° dal busto, polsi dritti','elbow'), ph('Tocca','',1,1,.5,'I gomiti sfiorano il pavimento','elbow'), ph('Spingi','espira',1,0,1.2,'Spingi in alto e chiudi sopra le spalle','palm')],
  pose:(u,b)=>({pel:[30,11,0], pitch:-90, bend:0, head:0, leg:{w:[74,8,13], yaw:4, pole:[.2,1,.1]},
    arm:{w:l([-17,68,17], b?[-17,35,47]:[1,36,38],u), pole:b?[-.05,-.5,1]:[.7,-.6,.7]}, ax:b?[0,0,1]:l([0,0,1],[-.45,0,.9],u)})},

row:{ cam:[28,16], bench:true, mus:['lats','bi'], musT:'schiena e bicipiti', db:'R',
  err:'Schiena curva e gomito che si apre in fuori', errRing:'back',
  phases:[ph('In basso','',0,0,.6,'Braccio disteso, schiena piatta come un tavolo','back'), ph('Tira','espira',0,1,1.2,'Porta il gomito indietro, verso il fianco','elbow'), ph('Fermo','',1,1,.6,'Stringi la scapola, il busto non ruota','back'), ph('Scendi','inspira',1,0,2.2,'Torna giù piano','palm')],
  pose:(u,b)=>({pel:[-5,91,0], pitch:b?66:82, bend:b?42:0, head:b?10:-8,
    legR:{w:[-5,8,17], yaw:6, pole:[1,0,.1]}, legL:{w:[-41,49.5,10], pole:[1,-1,0], down:85},
    armL:{w:[47,45.5,16], pole:[-.6,0,.6], flat:true},
    armR:b?{h:l([2,-57,2],[-2,-22,30],u), pole:[-.1,.8,1]}:{w:l([43,40,20],[15,77,22],u), pole:[-.45,1,.12]}, ax:[1,0,0]})},

lunge:{ cam:[30,9], alt:true, mus:['quad','glute'], musT:'cosce e glutei', db:'two',
  err:'Passo corto: il ginocchio davanti va oltre la punta e il tallone si alza', errRing:'knee',
  phases:[ph('In piedi','',0,0,.5,'Piedi larghi quanto le anche','foot'), ph('Passo indietro','inspira',0,1,.8,'Un passo lungo indietro, sulla punta del piede','foot'), ph('Scendi','inspira',1,2,1.3,'Ginocchio dietro verso terra, busto dritto','knee'), ph('Fermo','',2,2,.5,'Peso sul tallone davanti','heel'), ph('Sali','espira',2,1,1.0,'Spingi con il tallone davanti','heel'), ph('Torna','espira',1,0,.7,'Riporta il piede e cambia gamba','foot')],
  pose:(u,b)=>{ const s=Math.min(1,u), d=Math.max(0,u-1), step=b?-44:-80, lift=Math.sin(Math.PI*s)*7;
    return ST({pel:l(l([0,92.3,0],b?[-14,86,0]:[-30,80,0],s), b?[-2,58,0]:[-34,52.5,0], d), pitch:l(0,b?26:4,d), bend:b?l(0,12,d):0,
      legL:{w:[0,b?l(8,13,d):8,9], yaw:3, down:b?l(0,26,d):0, pole:[1,0,.05]},
      legR:{w:l([0,8+lift,9],[step,20+lift,9],s), down:l(0,58,s), pole:[1,-.4,.05], yaw:0}}); }},

lateral:{ zoom:true, cam:[70,8], mus:['delt'], musT:'spalle', db:'two',
  err:'Busto che dondola e pesi oltre le spalle', errRing:'palm',
  phases:[ph('In basso','',0,0,.5,'Braccia ai fianchi, gomiti appena piegati','elbow'), ph('Sali','espira',0,1,1.3,'Apri le braccia di lato','elbow'), ph('Fermo','',1,1,.5,'Fermati all’altezza delle spalle','shoulder'), ph('Scendi','inspira',1,0,2.2,'Torna giù piano, senza lasciar cadere','palm')],
  pose:(u,b)=>ST({pel:[b?l(0,6,u):0,92.4,0], pitch:b?-l(0,15,u):0, arm:{h:sl([4,-56,8], b?[8,34,42]:[12,-2,54],u), pole:[-1,.15,.1]}})},

plank:{ cam:[22,14], mat:true, mus:['abs'], musT:'addome', lying:true,
  err:'Il bacino cade verso il pavimento e la schiena si inarca', errRing:'hip',
  phases:[ph('Tieni','respira normale',0,1,2,'Una linea dritta dalla testa ai talloni','back'), ph('Tieni','respira normale',1,0,2,'Addome e glutei stretti','hip')],
  pose:(u,b)=>({pel:[0,b?16:26+u*.5,0], pitch:b?95:82.6, bend:b?-32:0, head:b?-18:-2, leg:{w:[-83.5,16,9], down:90, pole:b?[0,-1,0]:[.1,-1,0]},
    arm:{w:[b?78:78,4.5,13], pole:[-.2,-1,.2], flat:true}})},

incline:{ cam:[24,12], block:true, mus:['chest','tri'], musT:'petto e tricipiti', lying:true,
  err:'Sedere in alto: il corpo non è in linea', errRing:'hip',
  phases:[ph('In alto','',0,0,.6,'Braccia distese, corpo dritto','back'), ph('Scendi','inspira',0,1,2.2,'Porta il petto verso il bordo, gomiti a 45°','elbow'), ph('Fermo','',1,1,.4,'Corpo rigido, non cadere','hip'), ph('Spingi','espira',1,0,1.3,'Spingi via il bordo','palm')],
  pose:(u,b)=>pushPose(l(37,21,u), [132,47.5,26], b?26:0)},

negative:{ cam:[24,14], mat:true, mus:['chest','tri'], musT:'petto e tricipiti', lying:true,
  err:'Bacino che cede: arriva giù prima la pancia del petto', errRing:'hip',
  phases:[ph('In alto','',0,0,.7,'Braccia distese, corpo rigido come un’asse','back'), ph('Scendi piano','inspira',0,1,4,'Conta fino a 4, gomiti a 45° dal busto','elbow'), ph('Ginocchia a terra','',1,2,.9,'Appoggia le ginocchia','knee'), ph('Torna su','espira',2,3,1.3,'Spingi dalle ginocchia: qui ti aiuti','palm'), ph('Rimettiti in linea','',3,4,.9,'Solleva le ginocchia e riparti','knee')],
  pose:(u,b)=>{ const K=[pushPose(19,[126,3,29],0), pushPose(1.8,[126,3,29],0)];
    K[2]={pel:[91.5,13,0],pitch:81.4}; K[3]={pel:[87.5,31.6,0],pitch:53.7}; K[4]=K[0];
    const an=[K[0].leg.w,K[1].leg.w,[8,11,9],[12,11,9],K[0].leg.w], dn=[71,88,84,84,71];
    const i=Math.min(3,Math.floor(u)), f=u-i;
    const p=Object.assign({},K[0],{pel:l(K[i].pel,K[i+1].pel,f), pitch:l(K[i].pitch,K[i+1].pitch,f), leg:{w:l(an[i],an[i+1],f), down:l(dn[i],dn[i+1],f), pole:[.1,-1,0]}});
    if (b){ const s=u<=1?Math.min(1,u*1.6):0; p.pel=[p.pel[0],p.pel[1]-s*Math.min(13,p.pel[1]-13),0]; p.bend=-24*s; p.pitch+=10*s; }
    return p; }},

pushup:{ cam:[24,14], mat:true, mus:['chest','tri'], musT:'petto e tricipiti', lying:true,
  err:'Bacino che cede: arriva giù prima la pancia del petto', errRing:'hip',
  phases:[ph('In alto','',0,0,.6,'Braccia distese, corpo rigido come un’asse','back'), ph('Scendi','inspira',0,1,2,'Petto verso terra, gomiti a 45° dal busto','elbow'), ph('Giù','',1,1,.3,'Petto a un palmo da terra, corpo dritto','hip'), ph('Spingi','espira',1,0,1.2,'Spingi via il pavimento restando in linea','palm')],
  pose:(u,b)=>{ const p=pushPose(l(19,1.8,u),[126,3,29],0);
    if (b){ const s=Math.min(1,u*1.6); p.pel=[p.pel[0],p.pel[1]-s*Math.min(13,p.pel[1]-13),0]; p.bend=-24*s; p.pitch+=10*s; }
    return p; }},

sumo:{ cam:[66,8], mus:['quad','glute'], musT:'glutei, interno ed esterno coscia', db:'mid',
  err:'Ginocchia che cedono verso l’interno e schiena curva', errRing:'knee',
  phases:[ph('In piedi','',0,0,.6,'Gambe larghe, punte in fuori','foot'), ph('Scendi','inspira',0,1,2.2,'Scendi dritto, ginocchia aperte','knee'), ph('Fermo','',1,1,.5,'Ginocchia sopra le punte, schiena dritta','knee'), ph('Sali','espira',1,0,1.3,'Spingi sui talloni, stringi i glutei','hip')],
  pose:(u,b)=>ST({pel:l([0,87,0], b?[-14,60,0]:[-12,52,0],u), pitch:l(0,b?38:17,u), bend:b?l(0,28,u):0, head:-l(0,12,u),
    leg:{w:[0,8,36], yaw:38, pole:b?[1,0,l(.7,-.5,u)]:[.75,0,.85]}, arm:{h:l([7,-56,-14],[9,-56,-14],u), pole:[-.3,0,1]}, ax:[0,1,0], off:[0,-6,0]})},

press:{ zoom:true, cam:[58,8], mus:['delt','tri'], musT:'spalle e tricipiti', db:'two',
  err:'Schiena inarcata e pesi che vanno in avanti', errRing:'back',
  phases:[ph('Alle spalle','',0,0,.5,'Pesi accanto alle spalle, gomiti sotto i polsi','elbow'), ph('Spingi','espira',0,1,1.3,'Dritto verso il soffitto, addome stretto','palm'), ph('Fermo','',1,1,.5,'Braccia distese sopra la testa','palm'), ph('Scendi','inspira',1,0,2.2,'Torna piano alle spalle','elbow')],
  pose:(u,b)=>ST({pel:[b?l(0,8,u):0,92,0], pitch:b?-l(0,6,u):0, bend:b?-l(0,24,u):0, head:b?10*u:0,
    arm:{h:l([7,8,13], b?[26,50,4]:[3,57.5,2],u), pole:[.35,-1,.4]}, ax:[0,0,1]})},

curl:{ zoom:true, cam:[42,8], mus:['bi'], musT:'bicipiti', db:'two',
  err:'Busto che dondola indietro e gomiti che vanno avanti', errRing:'elbow',
  phases:[ph('In basso','',0,0,.5,'Braccia distese, palmi in avanti','palm'), ph('Sali','espira',0,1,1.3,'Piega solo i gomiti','palm'), ph('Fermo','',1,1,.5,'Gomiti fermi ai fianchi','elbow'), ph('Scendi','inspira',1,0,2.2,'Scendi piano fino in fondo','palm')],
  pose:(u,b)=>{ const a=l(-84,62,u); return ST({pel:[b?l(0,8,u):0,92.2,0], pitch:b?-l(0,18,u):0,
    arm:{el:b?l([1,-29,3],[17,-23,3],u):[0,-29,3], fo:arc(b?l(-84,80,u):a,31,1.5)}, ax:[0,0,1]}); }},

tri:{ zoom:true, cam:[30,10], mus:['tri'], musT:'tricipiti', db:'mid',
  err:'Gomiti che si aprono e schiena inarcata', errRing:'elbow',
  phases:[ph('In alto','',0,0,.6,'Braccia distese sopra la testa','palm'), ph('Scendi','inspira',0,1,2.2,'Piega solo i gomiti, peso dietro la testa','elbow'), ph('Fermo','',1,1,.5,'Gomiti che puntano in alto','elbow'), ph('Sali','espira',1,0,1.3,'Distendi i gomiti senza muovere le spalle','palm')],
  pose:(u,b)=>{ const a=l(92,222,u), out=b?l(0,16,u):0; return ST({pel:[b?l(0,7,u):0,92.2,0], pitch:0, bend:b?-l(0,20,u):0, head:l(4,8,u),
    arm:{el:[l(3,3,u),27-out*.4,-4+out], fo:[Math.cos(a*D2R)*29.5, Math.sin(a*D2R)*29.5, -9.5-out]}, ax:[l(0,-.15,u),1,0], off:[l(0,-3,u),l(-5,-7,u),0]}); }},

deadbug:{ cam:[26,24], mat:true, alt:true, mus:['abs'], musT:'addome', lying:true,
  err:'La schiena si inarca e si stacca dal pavimento', errRing:'back',
  phases:[ph('Centro','inspira',0,0,.6,'Braccia verso il soffitto, ginocchia a 90°','knee'), ph('Allunga','espira',0,1,2.0,'Un braccio indietro e la gamba opposta avanti','palm'), ph('Fermo','',1,1,.6,'Zona lombare incollata a terra','back'), ph('Torna','inspira',1,0,1.6,'Torna al centro e cambia lato','knee')],
  pose:(u,b)=>({pel:[30,b?l(11,11,u):11,0], pitch:b?-l(90,104,u):-90, bend:b?l(0,24,u):0, head:b?l(0,-8,u):0,
    armR:{h:sl([0,58,0],[-56,12,3],u), pole:[.1,0,1]}, armL:{h:[0,58,0], pole:[.1,0,1]},
    legL:{w:l([73,54,9],[111,24,9],u), neutral:true, pole:[-.2,1,.05]}, legR:{w:[73,54,9], neutral:true, pole:[-.2,1,.05]}})}
};
/* corpo in linea appoggiato su mani e punte: deg = inclinazione del corpo */
function pushPose(deg, H, pike){
  const c=Math.cos(deg*D2R), s=Math.sin(deg*D2R);
  const ank=[5.5*c-13*s, 3+5.5*s+13*c], pel=[ank[0]+84.8*c, ank[1]+84.8*s];
  const p={pel:[pel[0],pel[1],0], pitch:90-deg, bend:0, head:-2, leg:{w:[ank[0],ank[1],9], down:90-deg, pole:[.1,-1,0]},
    arm:{w:H, pole:[-.75,.15,.75], flat:true}};
  if (pike){ p.pel=[pel[0]-6,pel[1]+pike,0]; p.pitch=90-deg+22; p.leg.pole=[.3,-1,0]; }
  return p;
}
const swap = p => Object.assign({},p,{armR:p.armL||p.arm, armL:p.armR||p.arm, legR:p.legL||p.leg, legL:p.legR||p.leg});

/* ---------- scheletro ---------- */
function ik(A,Tg,a,b,pole){
  const n=Tg.clone().sub(A); let d=n.length(); n.normalize();
  d=Math.max(Math.abs(a-b)+.1, Math.min(a+b-.05, d));
  const q=pole.clone().sub(n.clone().multiplyScalar(pole.dot(n))); if (q.lengthSq()<1e-6) q.set(0,0,1); q.normalize();
  const ca=Math.max(-1,Math.min(1,(a*a+d*d-b*b)/(2*a*d))), sa=Math.sqrt(1-ca*ca);
  return {mid:A.clone().addScaledVector(n,a*ca).addScaledVector(q,a*sa), end:A.clone().addScaledVector(n,d)};
}
function frame(deg){ const t=deg*D2R; return {u:V(Math.sin(t),Math.cos(t),0), f:V(Math.cos(t),-Math.sin(t),0)}; }
function solve(p){
  const J={}, pel=V(...p.pel), F0=frame(p.pitch), F1=frame(p.pitch+(p.bend||0)), FH=frame(p.pitch+(p.bend||0)+(p.head||0));
  const waist=pel.clone().addScaledVector(F0.u,LEN.low), sc=waist.clone().addScaledVector(F1.u,LEN.up);
  Object.assign(J,{pel,waist,sc,F0,F1,FH});
  J.neck=sc.clone().addScaledVector(F1.u,1); J.headC=sc.clone().addScaledVector(F1.u,5.5).addScaledVector(FH.u,13.5).addScaledVector(FH.f,2);
  for (const [k,s] of [['R',1],['L',-1]]){
    const a=p['arm'+k]||p.arm, g=p['leg'+k]||p.leg, o=v=>V(v[0],v[1],v[2]*s);
    const sh=sc.clone().addScaledVector(F1.u,-2); sh.z+=s*LEN.shW;
    const hp=pel.clone(); hp.z+=s*LEN.hip;
    let el,pm;
    if (a.el){ el=sh.clone().add(o(a.el)); pm=el.clone().add(o(a.fo)); }
    else {
      let t;
      if (a.w) t=o(a.w); else if (a.h) t=sh.clone().add(o(a.h));
      else { const b=a.c?sc:pel, Fr=a.c?F1:F0, v=a.c||a.p; t=b.clone().addScaledVector(Fr.f,v[0]).addScaledVector(Fr.u,v[1]); t.z+=s*v[2]; }
      const r=ik(sh,t,LEN.ua,LEN.fa,o(a.pole)); el=r.mid; pm=r.end;
    }
    const r=ik(hp,o(g.w),LEN.th,LEN.sh,o(g.pole));
    const shinD=r.end.clone().sub(r.mid).normalize();
    let toe;
    if (g.neutral){ const q=o(g.pole); toe=q.sub(shinD.clone().multiplyScalar(q.dot(shinD))).normalize(); }
    else { const y=(g.yaw||0)*D2R, d=(g.down||0)*D2R; toe=V(Math.cos(y)*Math.cos(d),-Math.sin(d),Math.sin(y)*s*Math.cos(d)); }
    const side=V(0,0,1); let sole; // normale verso l'alto del piede
    sole=side.clone().addScaledVector(toe,-side.dot(toe)).normalize().cross(toe).normalize();
    J[k]={sh,el,pm,hp,kn:r.mid,an:r.end,toe,sole,flat:a.flat,
      heel:r.end.clone().addScaledVector(toe,-5).addScaledVector(sole,-6), ball:r.end.clone().addScaledVector(toe,13).addScaledVector(sole,-5.3), down:g.down||0};
  }
  return J;
}
function ringPos(J0,name,sw){
  const J=sw?Object.assign({},J0,{R:J0.L,L:J0.R}):J0;
  switch(name){ case 'knee':return J.R.kn; case 'heel':return J.L.heel; case 'foot':return J.R.ball; case 'hip':return J.pel; case 'back':return J.waist;
    case 'elbow':return J.R.el; case 'palm':return J.R.pm; case 'shoulder':return J.R.sh; default:return J.pel; }
}

/* ---------- modello ---------- */
const M = {};
const lin = c => new T.Color(c).convertSRGBToLinear();
function mat(c){ return new T.MeshStandardMaterial({color:lin(c), roughness:.72, metalness:0}); }
const COL = {skin:0xC98E68, shirt:0x6F93A0, shorts:0x41606D, shoe:0xF1F0EA, soleC:0x8C9592, hair:0x3A2B23, iron:0x3A4145, grip:0xA9B2B4, pad:0x8F9C99};
const patch={chest:[],lats:[],abs:[],glute:[]};
let scene,camera,renderer,root,parts,ring,trail,floorM,matM,benchG,blockG,dbs=[],light,ok=false;
const lathe = (pts,seg) => new T.LatheGeometry(pts.map(p=>new T.Vector2(p[0],p[1])), seg||22);
const mk = (geo,m,par) => { const x=new T.Mesh(geo,m); x.castShadow=true; x.receiveShadow=true; (par||root).add(x); return x; };
function orient(o,A,B,hint){
  const y=B.clone().sub(A).normalize(), x=hint.clone().addScaledVector(y,-hint.dot(y)); if (x.lengthSq()<1e-6) x.set(y.y,-y.x,0); x.normalize();
  const z=x.clone().cross(y); o.position.copy(A); o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
}
function basisObj(o,pos,f,u){ const z=f.clone().cross(u); o.position.copy(pos); o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(f,u,z)); }
function ell(rx,ry,rz,m,par,x,y,z){ const e=mk(new T.SphereGeometry(1,20,16),m,par); e.scale.set(rx,ry,rz); e.position.set(x||0,y||0,z||0); return e; }

function buildBody(){
  parts={};
  for (const k of ['skin','shirt','shorts','shoe','soleC','hair','iron','grip','pad']) M[k]=mat(COL[k]);
  // materiali che si accendono quando il muscolo lavora
  M.thigh=mat(COL.skin); M.thighS=mat(COL.shorts); M.upper=mat(COL.skin); M.sleeve=mat(COL.shirt);
  for (const k of ['chest','lats','abs','glute']) M[k]=mat(k==='glute'?COL.shorts:COL.shirt);
  const grp=()=>{ const g=new T.Group(); root.add(g); return g; };
  // bacino + addome
  const pl=parts.pelvis=grp(); const pg=mk(lathe([[0,-9],[9,-8.5],[13.5,-4],[15.2,1],[14.8,6],[14,11]]),M.shorts,pl); pg.scale.set(.74,1,1);
  const ab=mk(lathe([[14.4,8],[13.6,14],[13.6,20],[14.2,25]]),M.abs,pl); ab.scale.set(.72,1,1);
  patch.glute.push(ell(8,8.4,7.8,M.glute,pl,-4.8,-2.5,7), ell(8,8.4,7.8,M.glute,pl,-4.8,-2.5,-7));
  patch.abs.push(ell(3.4,10.5,8.4,M.abs,pl,7.2,15.5,0));
  // torace
  const ch=parts.chest=grp(); const cg=mk(lathe([[0,-6],[12,-5.4],[14.2,-1],[15.4,7],[17.2,15],[18,20],[16.6,25],[12,28.5],[6.5,30.5],[5,31]]),M.shirt,ch); cg.scale.set(.68,1,1);
  patch.chest.push(ell(4.2,7,8.6,M.chest,ch,7.6,17,7.8), ell(4.2,7,8.6,M.chest,ch,7.6,17,-7.8));
  patch.lats.push(ell(4.4,12.5,8.4,M.lats,ch,-7.4,13,7.6), ell(4.4,12.5,8.4,M.lats,ch,-7.4,13,-7.6));
  // collo e testa
  const nk=parts.neck=grp(); mk(new T.CylinderGeometry(4.4,5.2,11,18),M.skin,nk).position.y=5;
  const hd=parts.head=grp(); ell(9.4,11.8,7.9,M.skin,hd); ell(1.9,2.3,1.5,M.skin,hd,9.5,-2,0);
  const hair=mk(new T.SphereGeometry(1,28,18,0,Math.PI*2,0,Math.PI*.5),M.hair,hd); hair.scale.set(10.6,11.2,8.9); hair.position.set(-.8,2.6,0); hair.rotation.z=.42;
  for (const s of [1,-1]){ ell(.8,1.2,.9,M.hair,hd,8.6,1.4,s*3.1); ell(1.6,2.4,1,M.skin,hd,-.5,-.6,s*8); }
  // arti
  for (const k of ['R','L']){
    const p=parts[k]={};
    p.thigh=grp(); mk(lathe([[8.6,0],[9,9],[8.2,22],[6.6,36],[6,43]]),M.thigh,p.thigh); mk(lathe([[9.2,-2],[9.8,8],[9.6,18]]),M.thighS,p.thigh);
    ell(9.3,9.3,9.3,M.thighS,p.thigh); ell(6.1,6.2,6.1,M.thigh,p.thigh,.3,43,0);
    p.shin=grp(); mk(lathe([[5.7,0],[5.8,5],[6,12],[5.1,24],[3.8,36],[3.6,42]]),M.skin,p.shin); ell(4.6,9,5.3,M.skin,p.shin,-2.2,12.5,0);
    p.foot=grp(); const f1=ell(9.6,4.2,4.5,M.shoe,p.foot,3.6,-4.2,0); ell(4.3,5.4,4,M.shoe,p.foot,-1.2,-2.4,0); const so=mk(new T.BoxGeometry(17,1.6,7.6),M.soleC,p.foot); so.position.set(3.2,-7.2,0);
    p.toe=grp(); ell(6.4,3,4.4,M.shoe,p.toe,2.2,0,0); const st=mk(new T.BoxGeometry(8,1.6,7.4),M.soleC,p.toe); st.position.set(2.4,-2.1,0);
    p.ua=grp(); mk(lathe([[5.2,0],[5.6,9],[4.8,20],[4.1,29]]),M.upper,p.ua); ell(4.1,4.2,4.1,M.upper,p.ua,0,29,0);
    ell(6.6,6.8,6.6,M.sleeve,p.ua,0,.5,0); mk(lathe([[6.5,0],[6.5,12.5]]),M.sleeve,p.ua);
    p.fa=grp(); mk(lathe([[4.1,0],[4.6,6],[3.6,17],[2.9,28.5]]),M.skin,p.fa);
    p.hand=grp(); ell(3.5,5.3,4,M.skin,p.hand,0,0,0); ell(1.4,3,1.4,M.skin,p.hand,2.2,.2,0);
  }
}
function setMuscles(list){
  const on=k=>list.includes(k); const hot=M.hotColor;
  const set=(m,base,a)=>{ m.color.copy(lin(base)); if (a) m.color.lerp(hot,.9); };
  const leg=on('quad')||on('ham'), arm=on('bi')||on('tri');
  set(M.thigh,COL.skin,leg); set(M.thighS,COL.shorts,leg); set(M.upper,COL.skin,arm); set(M.sleeve,COL.shirt,on('delt')||arm);
  for (const k of ['chest','lats','abs','glute']) patch[k].forEach(m=>m.visible=on(k)||k==='glute');
  set(M.chest,COL.shirt,on('chest')); set(M.lats,COL.shirt,on('lats')); set(M.abs,COL.shirt,on('abs')); set(M.glute,COL.shorts,on('glute'));
}
function poseBody(J){
  basisObj(parts.pelvis,J.pel,J.F0.f,J.F0.u); basisObj(parts.chest,J.waist,J.F1.f,J.F1.u);
  orient(parts.neck,J.neck,J.headC.clone().addScaledVector(J.FH.f,-2),J.FH.f); basisObj(parts.head,J.headC,J.FH.f,J.FH.u);
  for (const k of ['R','L']){
    const j=J[k], p=parts[k];
    const kneeF=j.kn.clone().sub(j.hp.clone().add(j.an).multiplyScalar(.5)); if (kneeF.lengthSq()<.5) kneeF.copy(j.toe);
    orient(p.thigh,j.hp,j.kn,kneeF); orient(p.shin,j.kn,j.an,kneeF);
    basisObj(p.foot,j.an,j.toe,j.sole);
    const tf=j.down>30?V(1,0,0):j.toe.clone(), tu=j.down>30?V(0,1,0):j.sole.clone(); basisObj(p.toe,j.ball,tf,tu);
    const elB=j.pm.clone().sub(j.el);
    orient(p.ua,j.sh,j.el,elB); orient(p.fa,j.el,j.pm,j.el.clone().sub(j.sh).negate());
    if (j.flat) orient(p.hand,j.pm,j.pm.clone().add(V(1,0,0)),V(0,1,0)); else orient(p.hand,j.pm,j.pm.clone().add(elB),V(0,0,k==='R'?-1:1));
    p.hand.scale.set(j.flat?.62:1,1,1);
  }
}
/* ---------- manubri veri: 3,5 fissi oppure manico da 1 kg + dischi ---------- */
function buildDb(kg){
  const g=new T.Group(); const cyl=(r,h,y,m)=>{ const c=mk(new T.CylinderGeometry(r,r,h,r>3?28:14),m,g); c.position.y=y; return c; };
  if (kg===3.5){ cyl(1.5,13,0,M.grip); for (const s of [1,-1]){ const c=mk(new T.CylinderGeometry(4.6,4.6,5.5,6),M.iron,g); c.position.y=s*9; } return g; }
  let rest=(kg-1)/2; const pl=[]; while(rest>=5){ pl.push(5); rest-=5; } while(rest>=2.5){ pl.push(2.5); rest-=2.5; }
  const half=8+pl.reduce((a,b)=>a+(b===5?3:2.4),0)+2.5;
  cyl(1.4,half*2,0,M.grip);
  for (const s of [1,-1]){ let y=7; cyl(2.3,1.2,s*y,M.grip); y+=.8; for (const w of pl){ const t=w===5?3:2.4; cyl(w===5?9:7,t-.3,s*(y+t/2),M.iron); y+=t; } cyl(2.6,1.8,s*(y+1),M.grip); }
  return g;
}
function setDbs(mode,kg){ dbs.forEach(d=>root.remove(d)); dbs=[]; if (!mode||!kg) return; const n=mode==='two'?2:1; for (let i=0;i<n;i++){ const d=buildDb(kg); root.add(d); dbs.push(d); } }
function poseDbs(def,p,J){
  if (!dbs.length) return; const ax=(s)=>V(p.ax[0],p.ax[1],p.ax[2]*s).normalize(), put=(d,pos,a)=>{ d.position.copy(pos); d.quaternion.setFromUnitVectors(V(0,1,0),a); };
  if (def.db==='two'){ put(dbs[0],J.R.pm,ax(1)); put(dbs[1],J.L.pm,ax(-1)); }
  else if (def.db==='R') put(dbs[0],J.R.pm,ax(1));
  else { const c=J.R.pm.clone().add(J.L.pm).multiplyScalar(.5).add(V(...(p.off||[0,0,0]))); put(dbs[0],c,ax(1)); }
}

/* ---------- scena ---------- */
function init(canvas){
  renderer=new T.WebGLRenderer({canvas, antialias:true, alpha:true, powerPreference:'low-power'});
  renderer.outputEncoding=T.sRGBEncoding; renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
  scene=new T.Scene(); root=new T.Group(); scene.add(root);
  camera=new T.PerspectiveCamera(24,1,50,3000);
  scene.add(new T.HemisphereLight(0xffffff,0x8d9a96,.78));
  light=new T.DirectionalLight(0xffffff,.62); light.position.set(90,260,170); light.castShadow=true; light.shadow.mapSize.set(1024,1024);
  const sc=light.shadow.camera; sc.left=-170; sc.right=190; sc.top=200; sc.bottom=-150; sc.near=20; sc.far=700; light.shadow.bias=-.0006; light.shadow.normalBias=.6; light.target.position.set(20,30,0); scene.add(light,light.target);
  M.hotColor=lin(0xE2560F);
  buildBody();
  floorM=new T.Mesh(new T.PlaneGeometry(1600,1600),new T.ShadowMaterial({opacity:.22})); floorM.rotation.x=-Math.PI/2; floorM.receiveShadow=true; scene.add(floorM);
  matM=mk(new T.BoxGeometry(212,1,72),M.pad,scene); matM.castShadow=false; matM.position.set(20,-.5,0);
  benchG=new T.Group(); scene.add(benchG); const seat=mk(new T.BoxGeometry(116,8,27),M.pad,benchG); seat.position.set(2,38,-12);
  for (const x of [-48,52]) for (const z of [-22,-2]){ const lg=mk(new T.BoxGeometry(4,34,4),M.iron,benchG); lg.position.set(x,17,z); }
  blockG=new T.Group(); scene.add(blockG); const bl=mk(new T.BoxGeometry(56,45,92),M.pad,blockG); bl.position.set(154,22.5,0);
  const tex=ringTex(); ring=new T.Sprite(new T.SpriteMaterial({map:tex,depthTest:false,transparent:true})); ring.renderOrder=10; scene.add(ring);
  ok=true;
}
function ringTex(){ const c=document.createElement('canvas'); c.width=c.height=128; const g=c.getContext('2d'); g.lineWidth=12; g.strokeStyle='#fff'; g.beginPath(); g.arc(64,64,52,0,7); g.stroke(); return new T.CanvasTexture(c); }

const st={id:null,kg:-1,t:0,i:0,side:0,bad:false,speed:1,playing:true,view:0,az:40,el:10,drag:0,u:0,dist:0,ctr:null,pts:null,padT:.05,padB:.2,ringCol:0x10201E};
function poseOf(id,u,bad,side){ const d=DEF[id]; let p=d.pose(u,bad); if (d.alt&&side) p=swap(p); return p; }
function collect(id){ // punti per inquadrare tutto il movimento
  const d=DEF[id], max=Math.max(...d.phases.map(x=>Math.max(x.a,x.z))), pts=[];
  for (let i=0;i<=8;i++) for (const sd of d.alt?[0,1]:[0]){ const J=solve(poseOf(id,max*i/8,false,sd));
    for (const k of ['R','L']) for (const n of d.zoom?['sh','el','pm','kn']:['sh','el','pm','kn','an','ball','heel']) pts.push([J[k][n],d.db&&n==='pm'?11:7]);
    pts.push([J.headC,13],[J.pel,13],[J.sc,9]); }
  if (d.bench) pts.push([V(-54,0,-20),4],[V(60,0,0),4]); if (d.block) pts.push([V(165,0,0),4],[V(165,45,-40),4],[V(165,45,40),4]);
  return pts;
}
function set(id,kg){
  if (!ok||!DEF[id]) return;
  const d=DEF[id];
  if (id!==st.id){ st.id=id; st.t=0; st.i=0; st.side=0; st.bad=false; st.view=0; st.drag=0; st.az=d.cam[0]; st.el=d.cam[1]; st.pts=collect(id); st.dist=0; st.kg=-1;
    matM.visible=!!d.mat; benchG.visible=!!d.bench; blockG.visible=!!d.block; setMuscles(d.mus); if(d.mat) matM.position.x=id==='plank'?0:(id==='negative'||id==='pushup')?70:28; }
  const k=d.db?kg:0; if (k!==st.kg){ st.kg=k; setDbs(d.db,k); }
}
function views(){ const d=DEF[st.id]; return d.lying?[['3/4',d.cam],['Lato',[0,6]],['Alto',[0,70]]]:[['3/4',d.cam],['Lato',[0,6]],['Fronte',[90,6]]]; }
function nextView(){ st.view=(st.view+1)%3; st.drag=0; }
function fit(aspect,snap){
  const az=st.az*D2R, el=st.el*D2R, dirV=V(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));
  const right=V(Math.cos(az),0,-Math.sin(az)), up=dirV.clone().cross(right);
  let a=1e9,b=-1e9,c=1e9,e=-1e9,f=-1e9;
  for (const [p,r] of st.pts){ const x=p.dot(right),y=p.dot(up),z=p.dot(dirV); a=Math.min(a,x-r); b=Math.max(b,x+r); c=Math.min(c,y-r); e=Math.max(e,y+r); f=Math.max(f,z); }
  const padT=st.padT, padB=st.padB, vh=(e-c)/(1-padT-padB), vw=(b-a)*1.06, tanH=Math.tan(camera.fov*D2R/2);
  const h=Math.max(vh,vw/aspect), dist=h/2/tanH+f*.5;
  const cy=(c+e)/2 - h*(padB-padT)/2, cx=(a+b)/2;
  const ctr=right.clone().multiplyScalar(cx).addScaledVector(up,cy);
  if (!st.dist||snap){ st.dist=dist; st.ctr=ctr; } else { st.dist+=(dist-st.dist)*.14; st.ctr.lerp(ctr,.14); }
  camera.aspect=aspect; camera.position.copy(st.ctr).addScaledVector(dirV,st.dist); camera.up.set(0,1,0); camera.lookAt(st.ctr); camera.updateProjectionMatrix();
}
function draw(w,h,u,snap,time){
  const d=DEF[st.id], p=poseOf(st.id,u,st.bad,st.side), J=solve(p);
  poseBody(J); poseDbs(d,p,J);
  const cur=d.phases[st.i], rn=st.bad?d.errRing:cur.ring;
  ring.position.copy(ringPos(J,rn,d.alt&&st.side)); const s=15+Math.sin((time||0)*5)*2; ring.scale.set(s,s,1); ring.material.color.copy(lin(st.bad?0xC4161C:st.ringCol));
  fit(w/h,snap); renderer.render(scene,camera);
}
function resize(w,h,dpr){ renderer.setPixelRatio(dpr); renderer.setSize(w,h,false); }
function tick(dt,w,h,now){
  if (!ok||!st.id) return null;
  const d=DEF[st.id];
  if (st.playing) st.t+=dt*st.speed;
  let cur=d.phases[st.i], guard=0;
  while (st.t>=cur.d&&guard++<20){ st.t-=cur.d; st.i++; if (st.i>=d.phases.length){ st.i=0; if (d.alt) st.side^=1; } cur=d.phases[st.i]; }
  const k=Math.min(1,st.t/cur.d), e=d.linear?k:.5-.5*Math.cos(Math.PI*k);
  const tv=views()[st.view][1], g=1-Math.pow(.001,dt*1.2);
  st.az+=(tv[0]+st.drag-st.az)*g; st.el+=(tv[1]-st.el)*g;
  draw(w,h,cur.a+(cur.z-cur.a)*e,false,now);
  return {phase:cur,k,i:st.i,bad:st.bad,err:d.err};
}
function still(id,kg,i,u,w,h,bad,view,side){ set(id,kg); st.bad=!!bad; st.i=i; st.side=side||0; st.view=view||0; const v=views()[st.view][1]; st.az=v[0]; st.el=v[1]; draw(w,h,u,true,0); }
function setHot(c){ st.hot=c; M.hotColor.copy(lin(c)); if (st.id) setMuscles(DEF[st.id].mus); }
return {DEF,init,set,tick,resize,still,setHot,nextView,views,state:st,solve,poseOf};
})();
