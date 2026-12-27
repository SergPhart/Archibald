(()=>{'use strict';
let ac,master,bus,motion,music,air,voice,landed=false,enabled=false,loading=false,bufs={};
const state=()=>window.dungeonTest?.state();
window.dungeonTest?.manualFall(true);
const gate=document.createElement('button');gate.textContent='♪ Начать падение со звуком';gate.style.cssText='position:fixed;z-index:10001;top:50%;left:50%;transform:translate(-50%,-50%);padding:16px 21px;background:#30251a;color:#ffe8b7;border:1px solid #bba06c;border-radius:12px;font:18px system-ui;cursor:pointer;display:none';document.body.append(gate);
const waiting=setInterval(()=>{if(document.querySelector('#scene-loading-art')?.hidden){clearInterval(waiting);gate.click()}},50);
function cropFall(buf){
 const n=buf.length,sr=buf.sampleRate,block=Math.floor(sr*.025),d=buf.getChannelData(0),env=[];let peak=0;for(let i=0;i<n;i+=block){let r=0;for(let j=i;j<Math.min(n,i+block);j++)r+=d[j]*d[j];r=Math.sqrt(r/block);env.push(r);peak=Math.max(peak,r)}
 let a=env.findIndex((v,i)=>v>Math.max(.012,peak*.15)&&env[i+1]>peak*.09);if(a<0)a=0;let start=Math.max(0,(a-2)*block),end=Math.min(n,start+Math.floor(sr*2.35));
 for(let k=a+22;k<Math.min(env.length-5,Math.floor(end/block));k++){if(env.slice(k,k+5).every(v=>v<peak*.045)){end=k*block;break}}
 const size=end-start, out=ac.createBuffer(buf.numberOfChannels,size,sr);for(let c=0;c<buf.numberOfChannels;c++){const src=buf.getChannelData(c),dst=out.getChannelData(c);for(let i=0;i<size;i++){const f=Math.min(1,i/(sr*.035),(size-1-i)/(sr*.20));dst[i]=src[start+i]*Math.max(0,f)}}return out;
}
function play(name,amp,rate=1){let b=bufs[name];if(!b)return null;let s=ac.createBufferSource(),g=ac.createGain();s.buffer=b.buf;s.playbackRate.value=rate;g.gain.value=amp/b.peak;s.connect(g).connect(bus);s.start();return {s,g}}
gate.onclick=async()=>{if(loading||enabled)return;loading=true;gate.textContent='Подготовка звука…';try{
 ac=new AudioContext();await ArchibaldAudio.prime(ac);master=ac.createGain();master.gain.value=.65;master.connect(ac.destination);bus=ac.createGain();bus.connect(master);
 await Promise.all(['fall_air','fallvoice','hay_land'].map(async name=>{let b=await ac.decodeAudioData(Uint8Array.from(atob(window.Scene02AudioData[name]),c=>c.charCodeAt(0)).buffer);if(name==='fallvoice')b=cropFall(b);let peak=0;for(let i=0;i<b.numberOfChannels;i++)for(let a of b.getChannelData(i))peak=Math.max(peak,Math.abs(a));bufs[name]={buf:b,peak:Math.max(.05,peak)}}));
 await DungeonMusic.prepare(ac);motion=await GameMotionAudio.create(ac,bus);
 enabled=true;window.dungeonTest.manualFall(false);gate.style.display='none';air=play('fall_air',.15);voice=play('fallvoice',.20,1.04);if(voice&&voice.s.buffer.duration>2.2)voice.s.stop(ac.currentTime+2.2);
 }catch(e){gate.textContent='Не удалось подготовить звук';console.error(e)}finally{loading=false}};
setInterval(()=>{if(!enabled)return;const d=state();if(!landed&&d?.fallVisual?.impactAge>=0){landed=true;try{for(const t of [air,voice])if(t){t.g.gain.setTargetAtTime(0,ac.currentTime,.025);t.s.stop(ac.currentTime+.13)}}catch{}play('hay_land',.30);music=DungeonMusic.start(ac,master)}motion?.dungeonUpdate(d);if(d?.done)music?.stop()},50);
document.addEventListener('visibilitychange',()=>{if(ac&&master)master.gain.setTargetAtTime(document.hidden?0:.65,ac.currentTime,.08)});
window.Scene03SoundStatus=()=>({enabled,landed,music:music?.status()||null,motion:motion?.status()||null,fallTime:state()?.fallTime});
})();
