(()=>{'use strict';
let decoded;
async function prepare(ac){
 const buf=await ac.decodeAudioData(Uint8Array.from(atob(window.DungeonMusicData),c=>c.charCodeAt(0)).buffer);
 let n=buf.length,rate=buf.sampleRate,fade=Math.min(Math.round(rate*.75),Math.floor(n/5)),len=n-fade,total=0,peak=0,count=0;
 const smooth=ac.createBuffer(buf.numberOfChannels,len,rate);
 for(let c=0;c<buf.numberOfChannels;c++){
  const input=buf.getChannelData(c),out=smooth.getChannelData(c);
  for(let i=0;i<fade;i++){const t=i/(fade-1);out[i]=input[len+i]*(1-t)+input[i]*t}
  out.set(input.subarray(fade,len),fade);
  for(let i=0;i<len;i+=3){total+=out[i]*out[i];peak=Math.max(peak,Math.abs(out[i]));count++}
 }
 const rms=Math.sqrt(total/count);
 decoded={buf:smooth,rms,peak,target:Math.min(.22,.011/Math.max(.018,rms),.08/Math.max(.05,peak))};return decoded;
}
function start(ac,master){
 if(!decoded)return null;
 const s=ac.createBufferSource(),g=ac.createGain();s.buffer=decoded.buf;s.loop=true;g.gain.value=0;s.connect(g).connect(master);s.start();
 g.gain.setTargetAtTime(decoded.target,ac.currentTime+.35,.65);
 let stopped=false;return {status:()=>({gain:g.gain.value,target:decoded.target,rms:decoded.rms,seconds:decoded.buf.duration,stopped}),stop:()=>{if(stopped)return;stopped=true;g.gain.setTargetAtTime(0,ac.currentTime,.12);try{s.stop(ac.currentTime+.8)}catch{}}};
}
window.DungeonMusic={prepare,start};
})();