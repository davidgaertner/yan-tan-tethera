'use strict';
{
const $=i=>document.getElementById(i),cv=$('c'),v=$('v'),D=DATA,W=960,H=720;
const gl=cv.getContext('webgl',{antialias:false,alpha:false,preserveDrawingBuffer:!!window.TEST});
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
document.documentElement.style.setProperty('--base',`rgb(${D.base.map(Math.round)})`);

/* The head's three fixed points (two eyes, nose) for any turn y and tilt p.
   Every picture is carried from its own three points to the ones wanted now. */
const vm=y=>{y=Math.min(Math.abs(y),.75);return D.c[0]*y*y+D.c[1]*y+D.c[2]};
const tri=(y,p)=>{const e=D.NL/vm(y),n=D.NL*(1+.16*p),cx=W/2-y*e*.42,ey=D.EY+p*10;return[cx-e/2,ey,cx+e/2,ey,cx+y*e,ey+n]};
const affine=(s,d)=>{ // maps s-triangle to d-triangle, as [a,b,c,d,tx,ty]
  const x1=s[2]-s[0],y1=s[3]-s[1],x2=s[4]-s[0],y2=s[5]-s[1],k=1/(x1*y2-x2*y1),X1=d[2]-d[0],Y1=d[3]-d[1],X2=d[4]-d[0],Y2=d[5]-d[1];
  const a=(X1*y2-X2*y1)*k,c=(X2*x1-X1*x2)*k,b=(Y1*y2-Y2*y1)*k,e=(Y2*x1-Y1*x2)*k;return[a,b,c,e,d[0]-a*s[0]-c*s[1],d[1]-b*s[0]-e*s[1]]};

const VS='attribute vec2 a;varying vec2 q;void main(){q=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
const FS=`precision highp float;varying vec2 q;
uniform sampler2D V,A,B,C,D,R,S;uniform vec2 res,cen,ptr;uniform float film,breath,seed,hole,rmix,lid;uniform vec3 base;
uniform vec4 m[6],bw;uniform vec2 o[6];uniform float hasV,fade;
vec2 mv(int i,vec2 p,float k){vec2 r;
 if(i==0)r=mat2(m[0].xy,m[0].zw)*p+o[0];else if(i==1)r=mat2(m[1].xy,m[1].zw)*p+o[1];else if(i==2)r=mat2(m[2].xy,m[2].zw)*p+o[2];
 else if(i==3)r=mat2(m[3].xy,m[3].zw)*p+o[3];else if(i==4)r=mat2(m[4].xy,m[4].zw)*p+o[4];else r=mat2(m[5].xy,m[5].zw)*p+o[5];
 return mix(p,r,k)/vec2(960.,720.);}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+seed)*43758.5453);}
void main(){float s=max(res.x/960.,res.y/720.);vec2 px=vec2(q.x,1.-q.y)*res;
 vec2 p=(px-res*.5)/s;p=p/(1.+breath)+cen;
 float d=length((p-vec2(480.,360.))*vec2(1.,.92)),k=1.-smoothstep(210.,470.,d);
 vec3 c=base;
 if(film<1.){vec3 a=bw.x*texture2D(A,mv(0,p,k)).rgb+bw.y*texture2D(B,mv(1,p,k)).rgb+bw.z*texture2D(C,mv(2,p,k)).rgb+bw.w*texture2D(D,mv(3,p,k)).rgb;
  if(hole>0.){vec2 t=(px-ptr)/s;float ang=atan(t.y,t.x),r=length(t)*(1.+.05*sin(ang*3.+seed*.0)+.03*sin(ang*7.+1.));float w=1.-smoothstep(hole*.55,hole,r);
   vec2 u=mv(4,p,1.),z=mv(5,p,1.);vec2 e=smoothstep(vec2(0.),vec2(.06),u)*smoothstep(vec2(0.),vec2(.06),1.-u),f=smoothstep(vec2(0.),vec2(.06),z)*smoothstep(vec2(0.),vec2(.06),1.-z);
   vec3 ra=mix(a,texture2D(R,u).rgb,e.x*e.y),rb=mix(a,texture2D(S,z).rgb,f.x*f.y);a=mix(a,mix(ra,rb,rmix),w);}
  c=a;}
 if(film>0.&&hasV>.5)c=mix(c,texture2D(V,p/vec2(960.,720.)).rgb,film);
 c=mix(base,c,fade);c+=(h(floor(px*.75))-.5)*.035;gl_FragColor=vec4(c,1.);}`;
const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.error('ERROR',gl.getShaderInfoLog(x));return x};
const P=gl.createProgram();gl.attachShader(P,sh(gl.VERTEX_SHADER,VS));gl.attachShader(P,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(P);gl.useProgram(P);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const al=gl.getAttribLocation(P,'a');gl.enableVertexAttribArray(al);gl.vertexAttribPointer(al,2,gl.FLOAT,false,0,0);
const U=n=>gl.getUniformLocation(P,n),L={};for(const n of['res','cen','ptr','film','breath','seed','hole','rmix','base','m','bw','o','hasV','fade'])L[n]=U(n);
['V','A','B','C','D','R','S'].forEach((n,i)=>gl.uniform1i(U(n),i));
const tex=src=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const[a,b]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,a,b);
  if(src)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,src);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array([109,107,92]));return t};
const blank=tex(null),vt=tex(null);let hasV=0;
const sheet=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u}); // several pictures in one file
const cc=document.createElement('canvas');cc.width=W;cc.height=H;const cx=cc.getContext('2d');
const cut=(i,x,y)=>{cx.drawImage(i,x*W,y*H,W,H,0,0,W,H);return tex(cc)};

const Y=D.yaws,PI=[-1,0,1],poses={},one=[];
const key=(i,j)=>i+'_'+j;
const loadPoses=Promise.all(Y.map((y,i)=>sheet(`turn-${i}.jpg`).then(s=>PI.forEach((p,j)=>poses[key(i,j)]=cut(s,0,j)))));
const loadOnes=async()=>{for(let k=0;k*6<D.ones.length;k++){try{const s=await sheet(`sheep-${k}.jpg`);for(let j=0;j<6;j++){const r=D.ones[k*6+j];if(r)one.push({t:cut(s,j%2,j>>1),tri:r.t,y:r.y})}}catch(e){}}};

/* sound */
let ac,master,voiceG,loopG,loopSrc,knock,soundOn=true;
const audio=async()=>{if(ac)return;try{ac=new(window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.connect(ac.destination);voiceG=ac.createGain();voiceG.connect(master);loopG=ac.createGain();loopG.gain.value=0;loopG.connect(voiceG);
  const dec=async u=>ac.decodeAudioData(await(await fetch(u)).arrayBuffer());
  dec('knock.mp3').then(b=>knock=b).catch(()=>{});const b=await dec('voice.mp3');loopSrc=b;}catch(e){}};
let loopNode;const startLoop=()=>{if(!ac||!loopSrc||loopNode)return;loopNode=ac.createBufferSource();loopNode.buffer=loopSrc;loopNode.loop=true;loopNode.loopStart=D.loop[0];loopNode.loopEnd=D.loop[1];loopNode.connect(loopG);loopNode.start(0,D.loop[0])};
const tick=(vol=.6)=>{if(!ac||!knock)return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=knock;s.playbackRate.value=.94+Math.random()*.12;g.gain.value=vol;s.connect(g);g.connect(master);s.start()};

/* state */
let live=false,shown=false,apart=null,beat=0,mode='wait',t0=0,gaze0=0,cur={y:0,p:0},vel={y:0,p:0},ptr={x:0,y:0,last:-1e9},down=false,hole=0,ri=-1,rj=-1,rt=0,rmix=1,fade=1,keys={x:0,y:0},frozen=null,wakeAt=0;
const now=()=>performance.now()/1000;
const size=()=>{const r=Math.min(devicePixelRatio||1,1.5),w=Math.round(innerWidth*r),h=Math.round(innerHeight*r);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;gl.viewport(0,0,w,h)}return r};
const near=()=>{const c=one.map((o,i)=>[Math.abs(o.y-cur.y)+Math.random()*.16,i]).filter(a=>a[1]!==ri&&a[1]!==rj).sort((a,b)=>a[0]-b[0]);return c.length?c[0][1]:-1};
const YM=Y[Y.length-1];
function wander(t){ // looks at you first, then away, and back
  const a=sm((t-7)/6),s=Math.sin((t-7)*.23)*.8+Math.sin((t-7)*.11+.4)*.35;return{y:a*clamp(s,-1,1)*YM*.82,p:a*.75*Math.sin((t-7)*.17)}}
function draw(film,T,stage){ // stage: waking, the stack of photographs coming apart, 0 to 3
  const r=size(),y=clamp(cur.y,-YM,YM),p=clamp(cur.p,-1,1),Td=tri(y,p);
  let i=0;while(i<Y.length-2&&y>Y[i+1])i++;const fy=sm(clamp((y-Y[i])/(Y[i+1]-Y[i]),0,1)),j=p<0?0:1,fp=sm(p-PI[j]);
  const Q=[[i,j,(1-fy)*(1-fp)],[i+1,j,fy*(1-fp)],[i,j+1,(1-fy)*fp],[i+1,j+1,fy*fp]],M=[],O=[],w=[];
  const put=(k,t,src)=>{const a=affine(Td,src);M.push(a[0],a[1],a[2],a[3]);O.push(a[4],a[5]);gl.activeTexture(gl.TEXTURE0+k);gl.bindTexture(gl.TEXTURE_2D,t||blank)};
  if(stage&&film<=0){for(let k=0;k<4;k++){put(k+1,apart[k],Td);w.push(Math.max(0,1-Math.abs(stage-k)))}}
  else Q.forEach((q,k)=>{put(k+1,poses[key(q[0],q[1])],tri(Y[q[0]],PI[q[1]]));w.push(q[2])});
  put(5,one[rj]&&one[rj].t,one[rj]?one[rj].tri:Td);put(6,one[ri]&&one[ri].t,one[ri]?one[ri].tri:Td);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,stage?apart[0]:vt);if(stage)hasV=1;
  if(film>0&&!stage&&v.readyState>1){try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,v);hasV=1}catch(e){}}
  gl.uniform4fv(L.m,M);gl.uniform2fv(L.o,O);gl.uniform4fv(L.bw,w);
  gl.uniform2f(L.res,cv.width,cv.height);gl.uniform2f(L.cen,480,cv.width/cv.height>1.34?338:360);gl.uniform2f(L.ptr,ptr.x*r,ptr.y*r);
  gl.uniform1f(L.film,film);gl.uniform1f(L.breath,(1-film)*(.012-.012*Math.cos(T*.628)));gl.uniform1f(L.seed,(T*24|0)%97*1.37);
  gl.uniform1f(L.hole,hole*Math.max(210,.0));gl.uniform1f(L.rmix,rmix);gl.uniform1f(L.hasV,hasV);gl.uniform1f(L.fade,fade);gl.uniform3f(L.base,D.base[0]/255,D.base[1]/255,D.base[2]/255);
  gl.drawArrays(gl.TRIANGLES,0,3)}
let pt=now();
function step(dt,T){
  let film=1;
  if(mode==='film'){const t=v.currentTime;film=1-sm((t-D.turn)/5);live=film<=0;if(t>D.turn&&!gaze0)gaze0=T;if(t>D.end-6)startLoop();v.volume=1-.8*hole
    if(loopG)loopG.gain.value=sm((t-(D.end-5))/5)*.9*(1-.8*hole);if(v.ended||t>D.end-.4){mode='gaze'}}
  if(mode==='gaze'){film=0;live=true}
  if(mode==='gaze'||(mode==='film'&&gaze0)){
    const g=T-gaze0;let q=wander(g);
    if(g>5&&T-ptr.last<9){const R=Math.max(innerWidth,innerHeight)*.5;q={y:clamp((ptr.x-innerWidth/2)/R*1.1,-1,1)*YM,p:clamp((ptr.y-innerHeight*.45)/R*1.6,-1,1)}}
    const k=down?1.2:2.2;vel.y+=(k*k*(q.y-cur.y)-2*k*vel.y)*dt;vel.p+=(k*k*(q.p-cur.p)-2*k*vel.p)*dt;cur.y+=vel.y*dt;cur.p+=vel.p*dt;
    // left alone, it now and then lets a single photograph through
    const idle=T-ptr.last>9,au=live&&!down&&idle&&g>20&&(g-20)%23<4.6;
    if(au){const r=Math.max(innerWidth/W,innerHeight/H);ptr.x=innerWidth/2;ptr.y=innerHeight/2+(360-338)*r}
    const on=(down||au)&&live&&one.length>1;
    if(on&&hole<.02&&T-rt>.4){ri=near();rj=ri;rmix=1;rt=T;tick()}
    if(on&&T-rt>1.9){rj=ri;ri=near();rmix=0;rt=T;tick()}
    rmix=Math.min(1,rmix+dt/.7);hole+=((on?1:0)-hole)*(1-Math.exp(-dt*(on?2.4:1.5)));if(!on&&hole<.004)hole=0;
    if(loopG&&mode==='gaze')loopG.gain.value=.9*(1-.8*hole)}
  return film}
function frame(){const T=now(),dt=Math.min(.05,T-pt);pt=T;
  if(!window.TEST){if(mode==='film'||mode==='gaze'){const f=step(dt,T);draw(f,T)}else if(mode==='wait'){draw(1,T)}
    else if(mode==='waking'){const w=T-wakeAt,long=shown&&apart,len=long?9:4,k=Math.exp(-dt*2.5);
      const g=soundOn?Math.max(0,1-w/(long?5:4)):0;if(voiceG)voiceG.gain.value=g;v.volume=g;hole*=k;cur.y*=k;cur.p*=k;
      if(long){fade=1-sm((w-6)/3);if(w<2)draw(sm(w/2),T,1e-6);else draw(0,T,clamp((w-2)*.62,1e-6,3));
        if(w>3&&w<8.4&&T>beat){tick(.35+.05*w);beat=T+.09*Math.exp((w-3)*.5)}} // the count, slowing down again
      else{fade=1-w/4;draw(v.ended||gaze0?1-sm((v.currentTime-D.turn)/5):1,T)}
      if(w>=len){mode='over';fade=0;draw(0,T);v.pause();if(loopNode){try{loopNode.stop()}catch(e){}loopNode=null}$('end').classList.add('on');$('again').focus({preventScroll:true})}}}
  requestAnimationFrame(frame)}
requestAnimationFrame(frame);

/* controls */
const setSound=on=>{soundOn=on;v.muted=!on;if(master)master.gain.value=on?1:0;$('snd').textContent=on?'Sound off':'Sound on';$('snd').setAttribute('aria-pressed',on)};
const begin=()=>{if(mode!=='wait'&&mode!=='over')return;audio();if(ac&&ac.resume)ac.resume();if(master)master.gain.value=soundOn?1:0;if(loopG)loopG.gain.value=0;if(voiceG)voiceG.gain.value=1;
  v.volume=1;v.muted=!soundOn;v.currentTime=0;hasV=0;const p=v.play();if(p)p.catch(()=>{v.muted=true;v.play().catch(()=>{})});
  mode='film';gaze0=0;live=false;shown=false;fade=1;cur={y:0,p:0};vel={y:0,p:0};hole=0;down=false;$('begin').classList.add('gone');$('begin').disabled=true;$('end').classList.remove('on')};
$('begin').onclick=begin;$('again').onclick=begin;
$('snd').onclick=()=>setSound(!soundOn);
$('wake').onclick=()=>{if(mode==='film'||mode==='gaze'){mode='waking';shown=live;down=false;document.body.style.cursor='';wakeAt=now();beat=0;$('ui').classList.remove('on');$('wake').blur()}};
let uiT;const ui=()=>{if(mode!=='film'&&mode!=='gaze')return;$('ui').classList.add('on');clearTimeout(uiT);uiT=setTimeout(()=>$('ui').classList.remove('on'),2600)};
const at=e=>{ptr.x=e.clientX;ptr.y=e.clientY;ptr.last=now();document.body.style.cursor=live&&(mode==='gaze'||mode==='film')?'none':''};
addEventListener('pointermove',e=>{at(e);if(!down)ui()});
addEventListener('pointerdown',e=>{if(e.target.closest('button,a,main'))return;at(e);down=true;ui()});
for(const n of['pointerup','pointercancel','blur'])addEventListener(n,()=>down=false);
addEventListener('contextmenu',e=>{if(live&&!e.target.closest('a'))e.preventDefault()});
addEventListener('keydown',e=>{const on=live&&(mode==='gaze'||mode==='film');const k={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!on)return;
  if(k){if(now()-ptr.last>9){ptr.x=innerWidth/2;ptr.y=innerHeight*.45}ptr.x=clamp(ptr.x+k[0]*innerWidth*.08,0,innerWidth);ptr.y=clamp(ptr.y+k[1]*innerHeight*.08,0,innerHeight);ptr.last=now();e.preventDefault()}
  if(e.key===' '&&!e.target.closest('button')){if(now()-ptr.last>9){ptr.x=innerWidth/2;ptr.y=innerHeight*.45}ptr.last=now();down=true;e.preventDefault()}});
addEventListener('keyup',e=>{if(e.key===' ')down=false});
let hid=false;document.addEventListener('visibilitychange',()=>{if(document.hidden){hid=mode==='film';if(hid)v.pause();if(ac)ac.suspend()}else{if(hid&&mode==='film')v.play().catch(()=>{});if(ac)ac.resume()}});

/* credits */
$('cr').onclick=async()=>{const m=$('credits');m.hidden=false;$('end').classList.remove('on');$('begin').hidden=true;document.body.className='credits';document.body.style.cursor='';scrollTo(0,0);
  if(!m.firstChild){const el=(n,t,p=m)=>{const x=document.createElement(n);if(t)x.textContent=t;p.append(x);return x};
    const h=el('h1','Credits');h.tabIndex=-1;D.notes.forEach(t=>el('p',t));el('h2','The photographs');const q=el('p',D.lic),pp=el('p');pp.id='people';
    try{const R=await(await fetch('people.json')).json();for(const[n,u,l]of R){const a=el('a',n,pp);if(/^https:\/\/www\.(inaturalist\.org|flickr\.com)\//.test(u))a.href=u;a.title=l;a.target='_blank';a.rel='noopener'}}catch(e){pp.textContent='The list of names did not load. Go back and try again.'}
    const b=el('button','Back');b.id='back';b.onclick=()=>{m.hidden=true;document.body.className='dream';$('end').classList.add('on');$('cr').focus()}}
  m.querySelector('h1').focus()};

/* loading */
const film=async()=>{const r=await fetch('count.mp4');if(!r.ok)throw 0;const total=D.bytes,part=[];let n=0;const rd=r.body.getReader();
  for(;;){const{done,value}=await rd.read();if(done)break;part.push(value);n+=value.length;$('go').textContent=Math.min(99,Math.round(n/total*100))+'%'}
  v.src=URL.createObjectURL(new Blob(part,{type:'video/mp4'}));v.load();await new Promise(ok=>{v.addEventListener('canplay',ok,{once:true});v.addEventListener('error',ok,{once:true});setTimeout(ok,8000)})};
const vid=film().catch(()=>{v.src='count.mp4';v.load()});
Promise.all([loadPoses.catch(()=>{}),vid]).then(()=>{$('begin').disabled=false;$('go').textContent='Begin';window.READY=true;sheet('apart.jpg').then(s=>{apart=[0,1,2,3].map(j=>cut(s,j%2,j>>1))}).catch(()=>{});loadOnes().then(()=>window.ONES=true)});
window.DREAM={async film(t){await new Promise(r=>{v.addEventListener('seeked',r,{once:true});v.currentTime=t});const f=1-sm((t-D.turn)/5);cur={y:0,p:0};draw(f,t)},
  pose(y,p,h=0,x=0,z=0,k=0){cur={y,p};hole=h;ptr.x=x;ptr.y=z;ri=rj=k;rmix=1;draw(0,3)},state:()=>({live,apart:!!apart,fade,mode,cur,hole,gaze0,t:v.currentTime,one:one.length})};
}
