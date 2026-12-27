(()=>{'use strict';
let contexts=new Set();
function resume(){for(const ac of contexts)if(ac.state==='suspended')ac.resume().catch(()=>{});}
for(const ev of ['pointerdown','keydown','touchstart'])window.addEventListener(ev,resume,{capture:true,passive:true});
window.ArchibaldAudio={async prime(ac){contexts.add(ac);const p=ac.resume().catch(()=>{});await Promise.race([p,new Promise(r=>setTimeout(r,140))]);return ac;},resume,state:()=>[...contexts].map(a=>a.state)};
})();