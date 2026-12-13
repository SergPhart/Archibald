'use strict';
const byId=id=>document.getElementById(id);
const view=byId('game'),paint=view.getContext('2d',{alpha:false});
let sound=true,paused=false,ready=false,playing=false,fx=[],prev=null,lag=0,ctxAudio=null;
const cfgKey='Archibald.Galleries.01';
const session=new Castle();
let debugFrames=false;
const speeds=['turnWalk','turnRun'];
try{
 const opts=JSON.parse(localStorage.getItem(cfgKey)||'{}');
 if(Number.isFinite(opts.zoom))session.cfg.zoom=limit(opts.zoom,45,90);
 for(const k of speeds)if(Number.isFinite(opts[k]))session.cfg[k]=limit(Math.round(opts[k]),12,60);
 session.cfg.hints=opts.hints!==false;sound=opts.sound!==false;
}catch{}
function preferences(save){
 const a=session.cfg;
 byId('zoom').value=a.zoom;byId('size').textContent=a.zoom+'%';
 for(const k of speeds){byId(k).value=a[k];byId(k+'Out').textContent=a[k]+' FPS'}
 byId('audio').checked=sound;byId('hints').checked=a.hints;
 byId('waves').setAttribute('d',sound?'M16 8q3 4 0 8m3-11q6 7 0 14':'M16 9l6 6m0-6-6 6');
 if(save)try{localStorage.setItem(cfgKey,JSON.stringify({zoom:a.zoom,hints:a.hints,sound,turnWalk:a.turnWalk,turnRun:a.turnRun}))}catch{}
}
function enableAudio(){
 if(!sound)return;
 try{ctxAudio??=new AudioContext();if(ctxAudio.state==='suspended')ctxAudio.resume().catch(()=>{})}catch{}
}
function note(freq,delay,duration,gain,end=freq,type='sine'){
 if(!sound||!ctxAudio)return;
 const t=ctxAudio.currentTime+delay,vol=ctxAudio.createGain(),o=ctxAudio.createOscillator();
 o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+duration);
 vol.gain.setValueAtTime(.00001,t);vol.gain.exponentialRampToValueAtTime(gain,t+.009);
 vol.gain.exponentialRampToValueAtTime(.00001,t+duration);
 o.connect(vol);vol.connect(ctxAudio.destination);o.start(t);o.stop(t+duration+.01);
}
function events(){
 for(let [kind,x,y] of session.events.splice(0)){
  const gold=kind==='gold', wet=kind==='splash';
  if(kind==='win'){[392,494,587,784].forEach((n,i)=>note(n,i*.13,.68,.054));continue}
  if(gold){const f=660+session.coins.filter(a=>a.taken).length*55;note(f,0,.32,.048);note(f*1.5,.04,.32,.02)}
  if(wet)note(450,0,.36,.065,65,'triangle');
  if(kind==='land')note(120,0,.19,.075,36,'triangle');
  for(let i=0;i<(gold?17:wet?27:9);i++){
   fx.push({t:session.time,x,y,dx:(Math.random()-.5)*.86,dy:Math.random()*(wet?1.1:gold?.72:.3),r:Math.random()*2.2+1,color:gold?'#ffe899':wet?'#93ebff':'#e9c7969c'})
  }
 }
 fx=fx.filter(p=>session.time-p.t<.62)
}
function render(){
 const max=Math.min(2,window.devicePixelRatio||1);
 const w=limit(Math.round(view.clientWidth*max/16),60,160)*16;
 if(w!==view.width){view.width=w;view.height=w*9/16}
 paint.setTransform(w/1600,0,0,w/1600,0,0);
 draw(paint,session,session.time,fx);
 if(debugFrames){
  const g=session,t=g.lastTurn,k=g.key;
  const title=g.state==='stop'?'Остановка':g.state==='brake'?'Торможение':g.state==='turn'?'Разворот':'Кадр';
  plaque(paint,800,55,title+'   ·   '+sourceFiles[k].name+'   '+g.fr+' / '+count(k),19);
  if(t)plaque(paint,800,102,'Разворот №'+g.turnCount+'   ·   '+t.key+'.png   ·   '+t.n+' кадров   ·   '+t.rate+' FPS',18);
 }
}
function loop(ts){
 playing=false;if(!ready||paused)return;
 if(prev==null)prev=ts;lag+=Math.min(.1,(ts-prev)/1000);prev=ts;
 while(lag>=STEP){session.step(STEP);lag-=STEP}
 events();render();
 if(session.done){panel(true);return}
 schedule()
}
function schedule(){if(!playing){playing=true;requestAnimationFrame(loop)}}
function panel(on){
 if(!ready)return;
 paused=on;prev=null;session.keys.clear();session.tap=0;session.pending=0;
 byId('panel').hidden=!on;byId('tools').hidden=on;
 if(!on){schedule();return}
 const finale=session.done;
 byId('settings').hidden=finale;
 byId('headline').textContent=finale?'Дверь найдена!':'Пауза';
 byId('message').textContent=finale?'Три этажа пройдены. Монеты с лапкой — '+session.coins.filter(a=>a.taken).length+' из 6.':'Перепрыгни две ямы, взберись по канатам и найди дверь с короной на третьем этаже.';
 byId('resume').textContent=finale?'Продолжить прогулку':'Продолжить';
}
function resume(){
 if(session.done){session.place(2,FINISH-.96);session.cameraY=session.y;session.cameraX=WIDTH-1600/unitSize(session.cfg.zoom)}
 panel(false)
}
function restart(){session.reset();fx=[];panel(false)}
async function full(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}
}
function toggleAudio(){sound=!sound;preferences(true);enableAudio();note(494,0,.3,.04)}
byId('sound').onclick=toggleAudio;
byId('full').onclick=full;
byId('audio').onchange=toggleAudio;
for(const k of speeds)byId(k).oninput=e=>{
 session.cfg[k]=Number(e.target.value);preferences(true)
};
byId('zoom').oninput=e=>{
 session.cfg.zoom=Number(e.target.value);
 const w=1600/unitSize(session.cfg.zoom);
 session.cameraX=limit(session.x-w*.5,0,WIDTH-w);preferences(true);render()
};
byId('hints').onchange=e=>{session.cfg.hints=e.target.checked;preferences(true);render()};
byId('pause').onclick=()=>panel(true);
byId('resume').onclick=resume;byId('restart').onclick=restart;
const inputCodes=['KeyA','KeyD','ArrowLeft','ArrowRight','KeyW','KeyS','ArrowUp','ArrowDown','ShiftLeft','ShiftRight','Space'];
window.addEventListener('keydown',e=>{
 if(!ready||e.altKey||e.ctrlKey||e.metaKey)return;
 const k=e.code;
 if(k==='Escape'||k==='KeyP'){
  e.preventDefault();if(!e.repeat){if(paused)resume();else panel(true)}return
 }
 if(paused)return;
 if(!inputCodes.includes(k)&&!['KeyH','KeyM','KeyF','KeyR','Digit0','F2'].includes(k))return;
 e.preventDefault();if(e.repeat)return;
 enableAudio();
 if(k==='F2'){debugFrames=!debugFrames;return}
 if(k==='KeyR'){session.retry();fx=[];return}
 if(k==='Digit0'){restart();return}
 if(k==='KeyF'){full();return}
 if(k==='KeyH'){session.cfg.hints=!session.cfg.hints;preferences(true);return}
 if(k==='KeyM'){toggleAudio();return}
 session.press(k)
});
window.addEventListener('keyup',e=>session.release(e.code));
window.addEventListener('blur',()=>{if(ready&&!paused)panel(true)});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&ready&&!paused)panel(true)});
window.addEventListener('resize',()=>{if(ready)render()});
preferences(false);
loadAll().then(()=>{
 const n=fileWarnings.length;
 byId('quality').textContent=n?'Прыжки · уменьшенные листы — '+n+' из 5':'Прыжки · все листы в полном разрешении';
 byId('sheets').textContent=moves.map(k=>{
  const a=sourceFiles[k];
  return a.name+' · '+a.W+' × '+a.H+(a.reduced?' (уменьшен)':'')+(a.warning?'\n'+a.warning:'')
 }).join('\n')+(n?'\nПоложи исходные PNG рядом с index.html и обнови игру.':'');
 ready=true;render();byId('loading').hidden=true;byId('tools').hidden=false;schedule()
}).catch(e=>{byId('status').textContent='Не удалось открыть «'+e.message+'». Распакуй архив целиком и открой index.html из папки игры.'})
