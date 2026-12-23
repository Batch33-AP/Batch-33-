// سبع دخوليات، لكل هوية حكايتها
{const{T,L,C,P,A,cl,sm,out,inn,mix,back,bounce,rnd,lin,raw,V,S,X,Y,cvs,load,svg,trace,poly,shapes,scenes,words}=FX;
const lay=k=>Promise.all(Object.entries(L[k]).map(async([n,s])=>[n,await svg(s)])).then(Object.fromEntries),all=k=>svg(Object.values(L[k]).join(''));
const LY=.8,cover=(w,h,u)=>u*(w+h)*1.15,big=(t)=>inn(t,0,1)*.85+cl(t)*.15;
const holeAt=(st,sh,p,rot)=>(u,w,h)=>{const[x,y]=st.px(p);return poly(shapes[sh],x,y,Math.max(1,cover(w,h,Math.pow(u,2.4))))};
const seg=(st,p,col,o=.5)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(p),3));const m=new T.LineSegments(g,new T.LineBasicMaterial({color:lin(col),transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false}));m.op=v=>{m.visible=v>.004;m.material.opacity=v};return m};
const F=f=>[`700 60px "${f}"`,`500 60px "${f}"`];
/* القلم والكود: يكتب سطراً بالحبر وسطراً بالكود، ثم يلتقي القوسان عليه وينفتحان كباب */
scenes.pen={fonts:[...F('Readex Pro'),'700 60px Amiri'],bg:['#1a2468','#080b22'],load:async()=>({l:await lay('pen'),f:await all('pen')}),make(st,{l,f}){
st.dust('#8ea0ff');const wr=st.grp(0,.3,0),q=[];{for(let i=-6;i<=6;i++)q.push(-7,i*.62-.44,-.02,7,i*.62-.44,-.02)}const rule=seg(st,q,'#5b6bd8',.35);wr.add(rule);
const a=st.text('نكتب العلم','Amiri',1.25,'#ffffff',wr,{y:.75,edge:'#ff5a47',max:3.6}),b=st.text('</> build(knowledge);','monospace',.46,'#ff8b7c',wr,{y:-.62,dir:'ltr',edge:'#fff',max:3.6});
a.renderOrder=b.renderOrder=8;const src=[...st.sample(a.cv,1700,...a.sz,0,1.05),...st.sample(b.cv,1500,...b.sz,0,-.32)],dst=st.sample(f,3200,3.6,3.6,0,LY),pt=st.parts(src,dst);pt.u.sw.value=2.6;
const g=st.grp(0,LY),L1=st.solid(l.brL,g),R1=st.solid(l.brR,g),pn=st.grp(0,0,0,g),pe=st.solid(l.pen,pn,{dep:.34}),gl=st.glow(f,g,'#5c6dff'),k1=st.ring('#8ea0ff'),k2=st.ring('#ff5a47');k1.position.y=k2.position.y=LY;const tip=st.orb('#ff5a47',.7),w=words(st,'Readex Pro','#fff','#ff5a47');
const nib=V(X(37.5),Y(94.5),0);return{T:9,H:7.7,edge:'#ff5a47',frame(t){
const o=sm(t,3.3,4.6);st.cam(mix(-.5,0,o)+Math.sin(t*.5)*.05,mix(.28,0,o),mix(.8,1,sm(t,2.8,4.4))-.05*sm(t,5,7.7),0,0,0);
const u1=sm(t,.35,1.75),u2=cl((t-2)/1.1);a.wipe(u1);b.material.uniforms.wp.value=2;b.visible=u2>0;b.material.uniforms.wp.value=2;
b.scale.x=1;const bw=b.sz[0];b.material.uniforms.op.value=1;b.material.uniforms.sw.value=-9;b.code(u2);
const bye=1-sm(t,3.15,3.5);a.op(bye);b.visible=b.visible&&bye>.01;b.material.uniforms.op.value=bye;rule.op(.35*sm(t,0,.6)*bye);
pt.op(sm(t,3.1,3.4)*(1-sm(t,4.9,5.5)));pt.u.p.value=cl((t-3.3)/1.5);
// رأس القلم يتبع السطر
const y1=1.05+Math.sin(t*17)*.13,y2=-.4+Math.abs(Math.sin(t*22))*.07,x1=a.tip,x2=-bw/2*b.fw+u2*bw*b.fw;const jump=sm(t,1.75,2.05);let px=mix(x1,x2,jump),py=mix(y1,y2,jump)+Math.sin(jump*3.14)*.5;
const lk=back(t,3.6,4.9,1.1),en=1-out(t,0,.45);px=mix(px+en*3,0,lk);py=mix(py+en*3,0,lk);const free=1-lk;
pn.position.set((px-nib.x)*free,(py-nib.y-LY)*free,.5*free+Math.sin(lk*3.14)*1.2);pn.rotation.set(-.35*free,.35*free+lk*6.283,-.32*free);pe.op(sm(t,0,.2)*(1-0));
const ln=t<1.75||t>2.02&&t<3.1;tip.visible=ln;tip.position.set(px,py,.55);tip.material.opacity=.7+.3*Math.sin(t*40);
const c=back(t,4.45,5.15,1.4),sp=inn(t,7.5,8.7)*7;L1.op(sm(t,4.45,4.6));R1.op(sm(t,4.45,4.6));L1.position.x=-(1-c)*5-sp;R1.position.x=(1-c)*5+sp;L1.rotation.y=(1-c)*1.6;R1.rotation.y=-(1-c)*1.6;
const sh=Math.exp(-Math.max(0,t-4.9)*7)*(t>4.9?1:0);g.position.x=Math.sin(t*70)*.06*sh;k1.at(t,4.9,5.8,4);k2.at(t,5,6.1,2.6);gl.op(sm(t,4.8,5.2)*(.5+.6*sh)*(1-sm(t,7.4,7.8)));
g.rotation.y=Math.sin((t-5)*1.1)*.24*sm(t,5.2,6)*(1-sm(t,7,7.6));[L1,R1,pe].forEach(s=>s.sheen(mix(-.3,1.7,sm(t,6,7.1))));w(t,5.2);if(t>7.5){pn.position.y+=inn(t,7.5,8.6)*6}},
hole:(u,w1,h1)=>{const[x,y]=st.px(V(0,LY));return poly(shapes.hex,x,y,Math.max(1,cover(w1,h1,Math.pow(u,2.2))))}}}};
/* اقرأ: كل حرف يُبنى من مكعبات، والصفحة تنفتح بكسلاً بكسلاً */
scenes.iqra={fonts:F('Noto Kufi Arabic'),bg:['#3a3310','#0c0c0c'],load:async()=>({f:await svg(L.iqra.full)}),make(st,{f}){
st.dust('#ffd21f');const g=st.grp(0,LY),cells=[],col=(c,n)=>{for(const[x,y]of c)cells.push({x:14+(x-1)*8+4,y:10+y*8+4,w:8,h:8,n,c:'#141414',z:.2})},R=(x,y,w,h)=>{const r=[];for(let i=0;i<w;i++)for(let j=0;j<h;j++)r.push([x+i,y+j]);return r};
col(R(9,0,1,8),0);col([...R(5,5,3,3).filter(([x,y])=>x!=6||y!=6),[3,7],[4,7]],1);col([...R(3,8,1,2),[2,9]],2);col(R(1,2,1,6),3);
for(const x of[5,7])cells.push({x:14+(x-1)*8+4,y:38,w:8,h:8,n:4,c:'#e5372a',z:.24});cells.push({x:20.5,y:9.5,w:11,h:4.6,n:4.6,c:'#e5372a',z:.24},{x:15.5,y:13.2,w:4.6,h:8,n:4.6,c:'#e5372a',z:.24},{x:21,y:17,w:11.5,h:4.6,n:4.6,c:'#e5372a',z:.24});
const base=[];for(let i=0;i<10;i++)for(let j=0;j<10;j++)base.push({x:i*10+5,y:j*10+5,w:10,h:10,c:'#ffd21f',z:0,d:Math.hypot(i-4.5,j-4.5)});
const mk=a=>{const m=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:'#fff',roughness:.45,metalness:.1}),a.length);a.forEach((q,i)=>m.setColorAt(i,lin(q.c)));m.frustumCulled=false;g.add(m);return m},mb=mk(base),mc=mk(cells);
const sun=new T.DirectionalLight('#fff',.8);sun.position.set(-3,6,7);st.add(sun);st.add(new T.AmbientLight('#fff',.42));const o=new T.Object3D(),white=lin('#fff6cf'),tc=new T.Color();
const face=st.solid(f,g,{n:1,dep:0});face.position.z=.42;const k=st.ring('#ffd21f');k.position.y=LY;const w=words(st,'Noto Kufi Arabic','#ffd21f','#fff');
const N=9;return{T:9,H:7.6,edge:false,frame(t){
const f1=sm(t,3.4,5);st.cam(mix(-.85,0,f1)+Math.sin(t*.6)*.04*(1-f1),mix(.62,0,f1),mix(.86,1,f1)-.05*sm(t,5.4,7.6),0,mix(.6,0,f1),0);
const wave=base.length;base.forEach((q,i)=>{const s=2.5+q.d*.11,u=back(t,s,s+.75,1.3);o.position.set(X(q.x),Y(q.y),-.15-(1-u)*6);o.rotation.set((1-u)*2.4,(1-u)*1.5,0);const e=u<=0?0:Math.min(1,u*1.5);o.scale.set(q.w*S*.985*e||1e-4,q.h*S*.985*e||1e-4,.3);o.updateMatrix();mb.setMatrixAt(i,o.matrix)});mb.instanceMatrix.needsUpdate=true;
let id=[0,0,0,0,0,0];cells.forEach((q,i)=>{const n=q.n|0,j=id[n]++,s=n<4?.15+n*.5+j*.05:3.5+j*.13,u=bounce(t,s,s+.75);o.position.set(X(q.x),Y(q.y)+(1-u)*(n<4?5.5:0),q.z+(n<4?0:(1-u)*6));o.rotation.set((1-u)*(j%2?3:-2),0,(1-u)*1.5);const e=t<s?0:1;o.scale.set(q.w*S*(n==4&&q.w!=8?1:.99)*e||1e-4,q.h*S*.99*e||1e-4,.3);o.updateMatrix();mc.setMatrixAt(i,o.matrix);if(n<4){tc.copy(white).lerp(lin(q.c),sm(t,2.7,3.6));mc.setColorAt(i,tc)}});mc.instanceMatrix.needsUpdate=true;mc.instanceColor.needsUpdate=true;
face.op(sm(t,4.9,5.3));face.sheen(mix(-.3,1.7,sm(t,6,7.2)));k.at(t,4.3,5.4,5);w(t,5.2);g.rotation.y=Math.sin((t-5.2)*1.1)*.16*sm(t,5.4,6)*(1-sm(t,7,7.6))},
hole(u,W,H){const n=W<H?8:16,c=Math.ceil(W/n)+.5,m=Math.ceil(H/c);let s='',z=1;for(let y=0;y<m;y++)for(let x=0;x<n;x++){z=(z*48271+11)%2147483647;const d=Math.hypot(x-n/2+.5,(y-m/2+.5))/Math.hypot(n/2,m/2)*.55+(z%1000)/1000*.3,e=sm(u,d,d+.15);if(e>0){const q=c*e,a=x*c+(c-q)/2,b=y*c+(c-q)/2;s+=`M${a.toFixed(1)} ${b.toFixed(1)}h${q.toFixed(1)}v${q.toFixed(1)}h${(-q).toFixed(1)}Z`}}return s}}}};
/* كتاب ينفتح على محوره */
const book=(st,p,l,col)=>{const g=st.grp(0,0,0,p),a=st.solid(l.bookL,g,{dep:.12,n:4}),b=st.solid(l.bookR,g,{dep:.12,n:4});g.a=a;g.b=b;g.open=u=>{a.rotation.y=(1-u)*1.45;b.rotation.y=-(1-u)*1.45};g.op=v=>{a.op(v);b.op(v)};return g};
/* زر التشغيل: كتاب ينفتح، تصعد منه الطاقة، تكتمل الدائرة، ثم يُضغط الزر */
scenes.power={fonts:F('Changa'),bg:['#3d0a21','#0b0106'],load:async()=>({l:await lay('power'),f:await all('power')}),make(st,{l,f}){
st.dust('#ff4d5e');const g=st.grp(0,LY),bk=book(st,g,l),ring=st.solid(l.ring,g),line=st.solid(l.line,g),gl=st.glow(f,g,'#ff4d5e'),rp=trace(P.ring,120),half=rp.length>>1,r1=st.tube(rp.slice(half),.075,'#ffd9dc',g),r2=st.tube(rp.slice(0,half+1).reverse(),.075,'#ffd9dc',g),en=st.tube([V(0,-3.6,0),V(0,Y(77),0)],.04,'#ff8a95',g,{seg:40}),up=st.tube([V(0,Y(60),.1),V(0,Y(8),.1)],.1,'#ff4d5e',g,{seg:40});
const o1=st.orb('#ff4d5e',1),o2=st.orb('#ff4d5e',1),o0=st.orb('#ffb3ba',1.6),ks=[0,1,2].map(()=>st.ring('#ff4d5e')),flash=st.orb('#ff6675',1);[o1,o2,o0].forEach(o=>g.add(o));ks.forEach(k=>k.position.set(0,LY,-.4));flash.position.set(0,LY,-1);flash.renderOrder=2;
const p0=st.sample(f,2600,3.6,3.6,0,LY),p1=p0.map(q=>{const v=q.p.clone().sub(V(0,LY,0)).normalize().multiplyScalar(3+rnd()*6);v.z=rnd()*6-1;return{p:v,c:[1,.4,.45]}}),pt=st.parts(p0,p1);pt.u.sw.value=.7;const w=words(st,'Changa','#ffe9ea','#ff4d5e');
return{T:8.8,H:7.5,edge:'#ffd9dc',frame(t){
st.cam(mix(.6,0,sm(t,.4,4))+Math.sin(t*.7)*.03,mix(.5,0,sm(t,.4,3.6)),mix(.74,1,sm(t,1.4,4))-.04*sm(t,5,7.5),0,mix(.2,0,sm(t,1,3.6)),0);
en.draw(out(t,.1,.8));en.op(1-sm(t,2.6,3.4));bk.op(sm(t,.25,.6));bk.open(back(t,.7,1.7,1.2));
o0.visible=t>.1&&t<4;o0.position.set(0,mix(mix(-3.6,Y(77),out(t,.1,.8)),Y(8),sm(t,1.6,2.3)),.15);o0.material.opacity=1-sm(t,2.3,2.7);up.draw(sm(t,1.6,2.3));up.op(1-sm(t,3.5,4));
const u=sm(t,2.2,3.5);r1.draw(u);r2.draw(u);r1.op(1-sm(t,3.7,4.1));r2.op(1-sm(t,3.7,4.1));o1.visible=o2.visible=t>2.2&&t<3.6;o1.position.copy(r1.at(u));o2.position.copy(r2.at(u));
ring.op(sm(t,3.4,3.9));line.op(sm(t,3.4,3.9));const pr=sm(t,4.1,4.4)-back(t,4.4,4.8,2.5);g.position.z=-1.1*Math.max(-.25,pr)*(t<4.8?1:0);
ks.forEach((k,i)=>k.at(t,4.42+i*.16,5.6+i*.2,5-i));flash.visible=t>4.4;flash.scale.setScalar(mix(1,22,out(t,4.4,5.4)));flash.material.opacity=.75*(1-sm(t,4.5,6.2))+.16;
pt.op(t<4.42?0:.9*(1-sm(t,5.2,6.3)));pt.u.p.value=cl((t-4.42)/1.7);const on=t<4.42?.12*sm(t,3.5,4):.55+.6*Math.exp(-(t-4.42)*3);gl.op(on*(1-sm(t,7.3,7.6)));
const dim=t<4.42?.55:1;[ring,line].forEach(s=>s.ms[s.ms.length-1].uniforms.sh.value=dim);[ring,line,bk.a,bk.b].forEach(s=>s.sheen(mix(-.3,1.7,sm(t,5.9,7))));g.rotation.y=Math.sin((t-5)*1.1)*.24*sm(t,5.2,6)*(1-sm(t,6.9,7.5));w(t,4.9);
const cr=inn(t,7.2,7.62);g.scale.set(1+cr*.3,1-cr*.9,1);if(t>7.45)gl.op(0)},
hole(u,W,H){const[,y]=st.px(V(0,LY)),a=out(u,0,.32),b=inn(u,.3,1),h=2+b*Math.max(y,H-y),x=W/2*(1-a);return`M${x} ${y-h}H${W-x}V${y+h}H${x}Z`}}}};
/* الهدهد: يطير من بعيد وينثر خلفه شبكة، ثم يحط ويفرد تاجه */
scenes.hudhud={fonts:F('Baloo Bhaijaan 2'),bg:['#4a2f22','#121215'],load:async()=>({l:await lay('hudhud'),f:await all('hudhud')}),make(st,{l,f}){
st.dust('#ffae7a');const N=5200,bird=[],h=x=>{const c=raw(x);return[c.r,c.g,c.b]},O=h('#ffa066'),Wt=h('#ffffff'),D=h('#5a4a44');
for(let i=0;i<N;i++){const k=rnd();if(k<.6){const sg=i%2?1:-1,u=Math.sqrt(rnd())*2.5,v=rnd(),ch=.95*Math.sqrt(Math.max(.05,1-Math.pow(u/2.6,3))),z=(v-.45)*ch*1.25+u*.12;bird.push({p:V(sg*(u+.12),.05,z),c:u<.5?O:(Math.floor(v*5+u*.4)%2?Wt:D),w:sg*u})}
else if(k<.82){const a=rnd()*6.28,z=rnd()*2-1,r=.3*Math.sqrt(1-z*z);bird.push({p:V(Math.cos(a)*r,Math.sin(a)*r,z*1.05),c:O})}
else if(k<.88){const a=rnd()*6.28,z=rnd()*2-1,r=.23*Math.sqrt(1-z*z);bird.push({p:V(Math.cos(a)*r,.28+Math.sin(a)*r,-1.15+z*.24),c:O})}
else if(k<.91){const u=rnd();bird.push({p:V((rnd()-.5)*.05,.24-u*.14,-1.36-u*.75),c:Wt})}
else if(k<.96){const j=rnd()*5|0,u=rnd(),a=-.15+j*.36;bird.push({p:V((rnd()-.5)*.05,.45+Math.cos(a)*u*.75,-1.1+Math.sin(a)*u*.75),c:u>.82?Wt:O})}
else{const u=rnd();bird.push({p:V((rnd()-.5)*(.3+u*.7),0,1+u*1.1),c:Math.floor(u*4)%2?Wt:D})}}
const path=new T.CatmullRomCurve3([V(-9,3.5,-22),V(3,2.6,-15),V(4.2,-.6,-8),V(-1.8,-.4,-4),V(-1.6,1.7,-1.5),V(0,LY,0)]);
const inv=new T.Matrix4(),pose=new T.Object3D(),fly=st.grp();const E=3.7,pu=t=>sm(t,0,E)*.985;const set=(t)=>{const u=pu(t),p=path.getPoint(u),q=path.getPoint(Math.min(1,u+.015));if(t>3){}fly.position.copy(p);pose.position.copy(p);const d=q.sub(p);if(d.length()>1e-4)pose.lookAt(p.clone().sub(d));fly.quaternion.copy(pose.quaternion)};
set(E);fly.updateMatrixWorld();inv.copy(fly.matrixWorld).invert();const hd=st.sample(f,N,3.6,3.6,0,LY);hd.forEach(q=>q.p.applyMatrix4(inv));const pt=st.parts(bird,hd,fly,false);pt.u.flap.value=.62;pt.u.sw.value=.7;pt.u.z.value=.034;
const nodes=[],nl=[];for(let i=1;i<20;i++){const p=path.getPoint(i/21).add(V((rnd()-.5)*2.4,(rnd()-.5)*2-.5,(rnd()-.5)*2));const o=st.orb('#ffa066',.55);o.position.copy(p);nodes.push(o)}nodes.forEach((o,i)=>{for(const j of[i+1,i+2])if(nodes[j])nl.push({i:Math.max(i,j),m:st.add(seg(st,[...o.position.toArray(),...nodes[j].position.toArray()],'#ffa066',0))})});
const g=st.grp(0,LY),head=st.solid(l.head,g),gl=st.glow(f,g,'#ff8a45'),px=X(57),py=Y(55),deg=[-128,-103,-78,-53,-28],fe=deg.map((d,i)=>{const a=st.grp(px,py,-.05*i,g),s=st.solid(l['f'+i],a,{dep:.16,n:6,ox:-px,oy:-py});a.s=s;a.r=-(d+28)*Math.PI/180;return a}),sp=deg.map(()=>st.orb('#ffae7a',.9,g)),k=st.ring('#ffae7a');const w=words(st,'Baloo Bhaijaan 2','#fff','#ff9a5c');
return{T:9.4,H:8,edge:'#ffa066',frame(t){st.cam(Math.sin(t*.5)*.06,mix(.1,0,sm(t,2,4)),1-.05*sm(t,5.5,8));set(Math.min(t,E));fly.rotateZ(Math.sin(t*1.7)*.35*(1-sm(t,2.8,3.6)));
pt.u.flap.value=.62*(1-sm(t,3.6,4.1));pt.u.p.value=cl((t-3.6)/1.3);pt.op(1-sm(t,4.8,5.3));
nodes.forEach((o,i)=>{const s=.25+i*.155,u=out(t,s,s+.4);o.material.opacity=u*(1-sm(t,4.2,5))*(.75+.25*Math.sin(t*4+i));o.visible=o.material.opacity>.01;o.scale.setScalar(.25+.4*u)});nl.forEach(q=>q.m.op(.5*sm(t,.3+q.i*.155,.7+q.i*.155)*(1-sm(t,4.1,4.9))));
head.op(sm(t,4.6,5.05));fe.forEach((a,i)=>{const s=5+i*.13,u=back(t,s,s+.55,2.2);a.rotation.z=(1-u)*(deg[i]+28-0)*Math.PI/180*1;a.s.op(sm(t,s-.05,s+.1));const e=t-s-.4;sp[i].visible=e>0&&e<.6;const th=deg[i]*Math.PI/180,R=[41,46,48,46,41][i];sp[i].position.set(X(57+R*Math.cos(th)),Y(55+R*Math.sin(th)),.3);sp[i].material.opacity=1-e/.6;sp[i].scale.setScalar(.5+e*2.4)});
k.at(t,5.1,6.4,4.4);k.position.y=LY;gl.op(.45*sm(t,5.2,6)*(1-sm(t,7.8,8.1)));[head,...fe.map(a=>a.s)].forEach(s=>s.sheen(mix(-.3,1.7,sm(t,6.5,7.6))));g.rotation.y=Math.sin((t-5.4)*1.1)*.26*sm(t,5.6,6.4)*(1-sm(t,7.4,8));g.rotation.z=-.07*Math.sin(cl((t-6.6)/.7)*6.28);w(t,5.7)},
hole:(u,W,H)=>{const[x,y]=st.px(V(X(54),LY+Y(54)));return poly(shapes.circle,x,y,Math.max(2,cover(W,H,Math.pow(u,2.6))))}}}};
/* الغرس: بذرة تسقط، يفتح الكتاب، تنمو الشجرة وتثمر، ويحضنها الدرع */
scenes.ghars={fonts:F('El Messiri'),bg:['#0d5a33','#03150b'],load:async()=>({l:await lay('ghars'),f:await all('ghars')}),make(st,{l,f}){
st.dust('#ffd35c');const g=st.grp(0,LY),sh=st.solid(l.shield,g,{dep:.3}),tr=st.grp(0,0,.2,g),bk=book(st,g,l);bk.position.z=.25;sh.position.z=-.15;sh.children.forEach((o,i)=>o.renderOrder=6+i*.1);const flat=st.solid(l.tree,g,{n:3,dep:.06}),fr=st.solid(l.fruit,g,{n:4,dep:.08});flat.position.z=.24;fr.position.z=.3;
const E=[[50,73,50,24],[50,64,28,52],[50,64,72,52],[50,50,33,35],[50,50,67,35]],cp=[0,1,2,3].map(i=>{const q=st.grp(0,0,0,tr);q.br=E.map(([,a,x,y],j)=>{if(i&&!j)return null;const o=st.tube([V(X(50),Y(a),0),V(mix(X(50),X(x),.5),mix(Y(a),Y(y),.5)-.03,0),V(X(x),Y(y),0)],.072,'#ffffff',q,{seg:30});const b=new T.Mesh(new T.SphereGeometry(.2,20,14),new T.MeshBasicMaterial({color:lin('#ffd35c'),transparent:true}));b.position.set(X(x),Y(y),0);b.renderOrder=22;q.add(b);const h=st.orb('#ffd35c',.9,q);h.position.copy(b.position);return{o,b,h}}).filter(Boolean);return q});
const sp=trace(P.shield,160),half=sp.length>>1,s1=st.tube(sp,.06,'#ffd35c',g,{seg:220}),so=st.orb('#ffd35c',1.1,g),seed=st.orb('#ffd35c',1.3,g),rs=[0,1,2].map(()=>{const r=st.ring('#ffd35c',g);r.position.y=Y(80);r.rotation.x=-1.35;return r}),gl=st.glow(f,g,'#2fd27d');
const lf=[...Array(420)].map(()=>{const a=rnd()*6.28,r=.3+rnd()*3.4;return{p:V(Math.cos(a)*r,-3.6-rnd()*2,Math.sin(a)*r),c:rnd()<.35?[1,.83,.36]:[.35,.9,.55]}}),le=lf.map(q=>({p:V(q.p.x*1.2+(rnd()-.5)*2,4.4+rnd()*2,q.p.z),c:q.c})),pt=st.parts(lf,le);pt.u.sw.value=.6;pt.u.z.value=.05;const w=words(st,'El Messiri','#fff','#ffd35c');
return{T:9.4,H:8,edge:'#ffd35c',frame(t){const f1=sm(t,3.6,5);st.cam(mix(-.9+t*.32,0,f1),mix(.34,0,f1),mix(.8,1,f1)-.05*sm(t,5.6,8),0,mix(.4,0,f1),0);
const y0=Y(77);seed.visible=t<1.5;seed.position.set(0,mix(4,y0,inn(t,0,.75)),.2);seed.material.opacity=1-sm(t,.9,1.4);rs.forEach((r,i)=>r.at(t,.72+i*.18,1.9+i*.2,2.4));bk.op(sm(t,.7,.95));bk.open(back(t,.8,1.6,1.5));
const fold=sm(t,3.7,4.7);cp.forEach((q,i)=>{q.rotation.y=i*Math.PI/4*(1-fold);q.visible=i===0?t<5.3:t<4.7;q.br.forEach((b,j)=>{const jj=i?j+1:j,s=1.3+[0,.45,.55,.95,1.05][jj]+i*.12;b.o.draw(sm(t,s,s+(jj?.7:1.2)));b.o.op((i?1-sm(t,4.3,4.7):1-sm(t,5,5.25)));const m=back(t,s+(jj?.6:1.1),s+(jj?1.05:1.6),2.4);b.b.visible=m>0;b.b.scale.setScalar(Math.max(.001,m));b.b.material.opacity=i?1-sm(t,4.3,4.7):1-sm(t,5,5.25);b.h.visible=m>0;b.h.material.opacity=.7*Math.max(0,1-fold)*Math.min(1,Math.max(0,m))})});
flat.op(sm(t,4.8,5.1));fr.op(sm(t,4.8,5.1));const u=sm(t,3.9,5);s1.draw(u);s1.op(1-sm(t,5.4,6));so.visible=t>3.9&&t<5.05;so.position.copy(s1.at(u));sh.op(sm(t,4.75,5.3));sh.position.z=-.15-(1-sm(t,4.75,5.4))*1.5;
pt.op(.85*sm(t,3,4)*(1-sm(t,7.6,8)));pt.u.p.value=cl((t-3)/5.4);gl.op(.6*sm(t,5,5.8)*(1-sm(t,7.8,8.1)));[sh,fr].forEach(s=>s.sheen(mix(-.3,1.7,sm(t,6.3,7.4))));g.rotation.y=Math.sin((t-5.4)*1.1)*.26*sm(t,5.6,6.4)*(1-sm(t,7.4,8));w(t,5.4)},
hole:holeAt(st,'shield',V(0,LY))}}};
/* البوابة: رواق من الأقواس نعبره حتى الباب المضيء */
scenes.gate={fonts:F('Alexandria'),bg:['#0c4a50','#020c0e'],load:async()=>({l:await lay('gate'),f:await all('gate')}),make(st,{l,f}){
st.s.fog=new T.Fog(lin('#0a3f45'),5,24);const g=st.grp(0,LY),ou=st.solid(l.outer,g),inn1=st.solid(l.inner,g),dr=st.solid(l.door,g,{n:4,dep:.1}),gl=st.glow(f,g,'#f29a5e'),dg=st.glow(l.door,g,'#f29a5e',3.6,3.6,34);
const fl=Y(92)+LY,ap=trace(P.arch[0],90).map(v=>V(v.x*1.75,(v.y-Y(92))*1.55+fl,0)),ar=[...Array(9)].map((_,i)=>{const q=st.grp(0,0,3+i*2.7),a=st.tube(ap,.1,'#1c6a72',q,{seg:110,o:{fog:true}}),b=st.tube(ap,.035,i%2?'#f29a5e':'#7ff5ea',q,{seg:110,o:{fog:true}});b.position.z=.1;b.renderOrder=21;q.a=a;q.b=b;q.n=[ap[0],ap[90]].map(p=>{const o=st.orb(i%2?'#f29a5e':'#7ff5ea',.8,q);o.position.copy(p);return o});return q});
const[c,x]=cvs(512,2048);x.strokeStyle='#1d7078';x.lineWidth=5;x.lineCap='round';for(let i=0;i<13;i++){const a=28+i*38;x.beginPath();x.moveTo(a,2048);let y=2048,b=a;while(y>0){y-=80+rnd()*200;x.lineTo(b,y);if(rnd()<.6){const d=rnd()<.5?-38:38;if(b+d>20&&b+d<500){b+=d;y-=38;x.lineTo(b,y)}}}x.stroke();x.fillStyle='#f29a5e';x.beginPath();x.arc(b,30+rnd()*300,9,0,7);x.fill()}
const ft=new T.CanvasTexture(c);ft.encoding=T.sRGBEncoding;ft.anisotropy=8;const floor=new T.Mesh(new T.PlaneGeometry(7,29),new T.MeshBasicMaterial({map:ft,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));floor.rotation.x=-Math.PI/2;floor.position.set(0,fl,13.6);floor.renderOrder=1;st.add(floor);
const pu=[...Array(16)].map((_,i)=>{const o=st.orb(i%3?'#7ff5ea':'#f29a5e',.42);o.lane=(-6+(i*5)%13)*.5;o.ph=rnd();return o}),dots=[[13,87],[87,64],[26.5,67],[73.5,87]].map(([a,b])=>{const o=st.orb('#7ff5ea',1.1,g);o.position.set(X(a),Y(b),.3);return o}),ray=st.orb('#f29a5e',5,g);ray.position.set(0,Y(70),-.6);ray.renderOrder=2;
const w=words(st,'Alexandria','#eafaf8','#f29a5e');return{T:9,H:7.6,edge:'#ffc79b',frame(t){const e=sm(t,0,4.1),D=st.D,z=mix(27,D,Math.pow(e,.85)),y=mix(-.5,0,sm(t,2.6,4.2));st.c.position.set(Math.sin(t*1.2)*.5*(1-e),y+Math.sin(t*2.1)*.05*(1-e),z-.05*D*sm(t,5.4,7.6));st.c.lookAt(0,mix(.25,0,sm(t,2.6,4.2)),0);st.c.rotateZ(Math.sin(t*1.1)*.05*(1-e));
ar.forEach((q,i)=>{const d=z-q.position.z,on=sm(d,17,8);const fade=(1-sm(t,3.4,4.3));q.visible=d>-.2&&fade>.01;q.b.draw(on);q.a.op(.9*fade);q.b.op(fade);q.n.forEach(o=>o.material.opacity=on*fade)});floor.material.opacity=.9*(1-sm(t,4.2,5.4));
pu.forEach(o=>{const u=(t*.55+o.ph)%1;o.position.set(o.lane,fl+.04,26-u*25);o.material.opacity=(1-sm(t,3.8,4.6))*Math.sin(u*3.14)});
ou.op(sm(t,.2,1));inn1.op(sm(t,.2,1));const du=sm(t,3.6,4.5);dr.op(.35+.65*du);dg.op(.35+.75*du*(1+.12*Math.sin(t*5)));ray.material.opacity=.1+.35*du*(1-sm(t,5.2,6.6)*.5);dots.forEach((o,i)=>{const s=4.1+i*.16;o.material.opacity=.9*sm(t,s,s+.2)*(1-sm(t,s+.3,s+1.1));o.scale.setScalar(.6+1.5*sm(t,s,s+1))});gl.op(.32*sm(t,4.4,5.2)*(1-sm(t,7.4,7.7)));
[ou,inn1].forEach(s=>s.sheen(mix(-.3,1.7,sm(t,5.9,7))));inn1.position.z=.18;dr.position.z=.05;g.rotation.y=Math.sin((t-4.9)*1.1)*.24*sm(t,5,6)*(1-sm(t,6.9,7.5));w(t,4.7)},
hole:holeAt(st,'door',V(0,LY+Y(70)))}}};
/* جمعية الحاسوب: كرة الشبكة تتجمع وتدور حتى تواجهنا أفريقيا، يُرسم الدرع، ثم ينفتح البابان */
scenes.assoc={fonts:F('Readex Pro'),bg:['#0b6b3b','#021a0e'],load:async()=>({a:await load(A)}),make(st,{a}){
const[c,g2]=cvs(664,864);g2.drawImage(a,0,0);const W=3.3,Hh=W*864/664,k=W/664,ly=.62,g=st.grp(0,ly),R=214*k,cx=(326-332)*k,cy=(432-282)*k;
const gr=(d,i)=>d[i]<90&&d[i+1]>90&&d[i+1]-d[i]>60,af=(x,y,d,i,w)=>{const X1=x*664-326,Y1=y*864-282;if(X1*X1+Y1*Y1>200*200)return false;for(const o of[6,-6,6*w,-6*w,12,-12])if(!gr(d,i+o*4))return false;return true};
const S1=st.sample(c,3000,W,Hh,0,0,af),globe=S1.map(q=>{const x=q.p.x-cx,y=q.p.y-cy;return{p:V(x,y,Math.sqrt(Math.max(0,R*R-x*x-y*y))+rnd()*.03),c:[.55,1,.72]}}),NP=150,nd=[...Array(NP)].map((_,i)=>{const y=1-2*(i+.5)/NP,r=Math.sqrt(1-y*y),t=i*2.39996;return V(Math.cos(t)*r*R,y*R,Math.sin(t)*r*R)}),ln=[];nd.forEach((p,i)=>nd.forEach((q,j)=>{if(j>i&&p.distanceTo(q)<R*.37)ln.push(...p.toArray(),...q.toArray())}));for(const p of nd)for(let i=0;i<7;i++)globe.push({p:p.clone().add(V(rnd()-.5,rnd()-.5,rnd()-.5).multiplyScalar(.05)),c:[1,1,1]});
for(let i=0;i+5<ln.length;i+=6)for(let j=0;j<4;j++){const u=rnd();globe.push({p:V(mix(ln[i],ln[i+3],u),mix(ln[i+1],ln[i+4],u),mix(ln[i+2],ln[i+5],u)),c:[.3,.75,.48]})}
const G=st.grp(cx,cy,0,g),pt=st.parts(st.cloud(globe.length,8,'#5fe39a'),globe,G);pt.u.sw.value=1.8;const net=seg(st,ln,'#7fe8ad',0);G.add(net);st.dust('#7fe8ad');
const lg=st.solid(c,g,{w:W,h:Hh,dep:.26}),m=lg.ms,clip=v=>m.forEach(q=>q.uniforms.cy.value=v);m.forEach(q=>{q.uniforms.cy={value:2};q.fragmentShader=q.fragmentShader.replace('uniform sampler2D m;','uniform sampler2D m;uniform float cy;').replace('float a=c.a*op;','float a=c.a*op;if(v.y<cy)discard;');q.needsUpdate=true});
const sp=trace(P.assoc,200,x=>(x-332)*k,y=>(432-y)*k),s1=st.tube(sp,.035,'#ffffff',g,{seg:260}),so=st.orb('#aaffcf',1.1,g),so2=st.orb('#aaffcf',1.1,g),bar=new T.Mesh(new T.PlaneGeometry(4.6,.05),new T.MeshBasicMaterial({color:lin('#c9ffe0'),transparent:true,blending:T.AdditiveBlending,depthWrite:false}));bar.renderOrder=45;bar.position.z=.4;g.add(bar);const bg=st.orb('#5fe39a',1,g);bg.position.z=.3;
const kr=st.ring('#8ff0bd');kr.position.y=ly;const t1=st.text('المكتب الأكاديمي','Readex Pro',.6,'#fff',st.s,{y:-2.15,edge:'#8ff0bd',max:3.95}),t2=st.text(FXD.sub||'هويات بصرية مقترحة','Readex Pro',.32,'#d5f7e4',st.s,{y:-2.75,edge:'#8ff0bd',wt:500});
return{T:10,H:8.7,edge:'#c9ffe0',frame(t){st.cam(0,mix(.22,0,sm(t,2.6,4.4)),mix(.72,1,sm(t,2.8,4.8))-.05*sm(t,6,8.7),0,mix(ly+cy,0,sm(t,2.8,4.6)),0);G.rotation.y=(1-out(t,.2,4.5))*-9.5;G.rotation.z=.25*(1-sm(t,2,4.2));
pt.u.p.value=cl(t/2.1);pt.op(sm(t,0,.5)*(1-sm(t,5.6,6.3)));pt.u.sx.value=-9;net.op(.38*sm(t,1.5,2.4)*(1-sm(t,5.5,6.2)));
const u=sm(t,3.9,5.1);s1.draw(u);s1.op(1-sm(t,6.2,6.8));so.visible=so2.visible=t>3.9&&t<5.15;so.position.copy(s1.at(u));so2.position.copy(s1.at(Math.max(0,u-.04)));
const v=sm(t,5.1,6.3);clip(t<5.1?2:1-v*1.02);lg.op(t>5.1?1:0);bar.visible=bg.visible=t>5.1&&t<6.35;bar.position.y=bg.position.y=Hh/2-v*Hh;bg.scale.set(6,.9,1);bg.material.opacity=.8;
kr.at(t,6.2,7.4,4.6);lg.sheen(mix(-.3,1.7,sm(t,7.1,8.2)));g.rotation.y=Math.sin((t-6.3)*1.1)*.24*sm(t,6.4,7.2)*(1-sm(t,8.1,8.7));t1.wipe(sm(t,6.2,7.2));t2.wipe(sm(t,6.6,7.5))},
hole(u,W1,H1){const a=out(u,0,.18)*H1/2+2,b=1.5+inn(u,.12,1)*W1/2;return`M${W1/2-b} ${H1/2-a}H${W1/2+b}V${H1/2+a}H${W1/2-b}Z`}}}};
}
