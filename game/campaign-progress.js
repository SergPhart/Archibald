(()=>{'use strict';
function next(n){return n>=22?null:n>=2&&n<=4?5:n+1}
function threshold(n,s){if(!s)return false;const x=s.p?.x??s.x??0,k=s.k?.x??0,world=s.constants?.WORLD??s.constants?.world??s.worldWidth??4344;
 switch(n){
 case 2:case 3:case 4:return s.scene==='dungeon'&&x>=world*.48;
 case 5:return !!s.gateTriggered||x>=world*.45;
 case 6:return x>=world*.52;
 case 7:return !!s.rodePlatform||x>=world*.45;
 case 8:return s.turns>=3||x>=world*.48;
 case 9:return s.charge>=.25||x>=world*.47;
 case 10:return !!s.keyDropped||x>=world*.57;
 case 11:return x>=2200||!!s.chainPulled;
 case 12:return !!s.quiet&&x>=2000;
 case 13:return x>=2000||k>=2500;
 case 14:return x>=2200||k>=2700;
 case 15:return !!s.gearCollected||x>=2400;
 case 16:return !!s.floatFree&&x>=world*.55||!!s.solved;
 case 17:return s.rings?.length>=2||!!s.solved;
 case 18:return !!s.gearCollected&&x>=world*.55||!!s.solved;
 case 19:return !!s.pipeOpen||!!s.solved;
 case 20:return x>=world*.48||!!s.cleaned||!!s.solved;
 case 21:return !!s.ready&&s.running&&s.ratio>=.65;
 default:return false;
 }}
function state(w,n){if(n>=21)return w.MinecartProgress?.();if(n>=2&&n<=4)return w.dungeonTest?.state();if(n===6){let d=w.scene06Debug;return d&&{...d.state,worldWidth:d.layout?.width??4344};}return w['scene'+String(n).padStart(2,'0')+'Test']?.state();}
function reached(w,n){try{return threshold(n,state(w,n));}catch{return false;}}
window.CampaignProgress={next,threshold,state,reached};
})();