/* Shared layout-independent physical input. The Cyrillic fallback also supports synthetic keys without code. */
(()=>{
'use strict';
const ru='\u0439\u0446\u0443\u043a\u0435\u043d\u0433\u0448\u0449\u0437\u0445\u044a\u0444\u044b\u0432\u0430\u043f\u0440\u043e\u043b\u0434\u0436\u044d\u044f\u0447\u0441\u043c\u0438\u0442\u044c\u0431\u044e\u0451';
const us="qwertyuiop[]asdfghjkl;'zxcvbnm,.`";
const aliases={space:' ',spacebar:' ',esc:'escape',left:'arrowleft',right:'arrowright',up:'arrowup',down:'arrowdown'};
const named={space:' ',shiftleft:'shift',shiftright:'shift',controlleft:'control',controlright:'control',altleft:'alt',altright:'alt',metaleft:'meta',metaright:'meta',numpadenter:'enter'};
const namedCodes={' ':'Space',shift:'ShiftLeft',control:'ControlLeft',alt:'AltLeft',meta:'MetaLeft',tab:'Tab',enter:'Enter',escape:'Escape',backspace:'Backspace',arrowleft:'ArrowLeft',arrowright:'ArrowRight',arrowup:'ArrowUp',arrowdown:'ArrowDown'};
function key(event){
 const physical=typeof event==='string'?'':String(event?.code||'');
 if(/^Key[A-Z]$/.test(physical))return physical.slice(3).toLowerCase();
 const c=physical.toLowerCase();
 if(named[c])return named[c];
 if(/^arrow(?:up|down|left|right)$|^(?:tab|escape|enter|backspace|delete|home|end|pageup|pagedown|insert|f\d+)$/.test(c))return c;
 const v=String(typeof event==='string'?event:event?.key||'').toLowerCase();
 const i=ru.indexOf(v);return v.length===1&&i>=0?us[i]:(aliases[v]??v);
}
function code(event){
 const physical=typeof event==='string'?'':String(event?.code||'');
 if(physical&&physical!=='Unidentified')return physical;
 const v=key(event);
 return /^[a-z]$/.test(v)?'Key'+v.toUpperCase():namedCodes[v]??( /^f\d+$/.test(v)?v.toUpperCase():'');
}
window.ArchibaldInput=Object.freeze({key,code});
})();
/* Shared local debugging menu; no network dependencies. */
(()=>{
'use strict';
let paused=false,queued=new Map(),sequence=0,stalledAt=0,pausedTime=0;
const nativeRAF=window.requestAnimationFrame.bind(window),nativeCancel=window.cancelAnimationFrame.bind(window);
function schedule(id){const item=queued.get(id);if(!item||paused)return;item.native=nativeRAF(t=>{if(paused){item.native=null;return}queued.delete(id);item.cb(t-pausedTime)})}
window.requestAnimationFrame=cb=>{const id=++sequence;queued.set(id,{cb,native:null});schedule(id);return id};
window.cancelAnimationFrame=id=>{const item=queued.get(id);if(item?.native!=null)nativeCancel(item.native);queued.delete(id)};
const names=['Мост и ворота','Галерея замка','Падение в подземелье','Подземелье: обучение','Комната механизмов','Проклятая галерея','Зал часовых механизмов','Зал лунных зеркал','Зал противовесов','Винный погреб','Забытая темница','Подземная столовая','Медная кухня','Зачарованные стеллажи','Читальный зал','Заброшенная прачечная','Зал живых доспехов','Обсерватория','Галерея шёпотов','Каминные ходы','Хрустальные виадуки','Река под рудником'];
const current=()=>Number(document.body?.dataset.activeScene||location.pathname.match(/scene(\d\d)(?:-audio)?\.html$/i)?.[1]||0);
const url=i=>'scene'+String(i).padStart(2,'0')+'-audio.html'+({3:'?from=trap',4:'?from=fall',5:'?from=dungeon',6:'?from=mechanism',7:'?from=gallery',8:'?from=clockwork',9:'?from=mirrors',10:'?from=counterweights',11:'?from=cellar',12:'?from=prison',13:'?from=dining',14:'?from=kitchen',15:'?from=library',16:'?from=reading',17:'?from=laundry',18:'?from=armor',19:'?from=observatory',20:'?from=whispers'}[i]||'');
let overlay,button,previousFocus;
function build(){
 if(overlay)return;
 const style=document.createElement('style');style.textContent='#ac-debug-menu{position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;background:rgba(10,12,16,.85);backdrop-filter:blur(5px);font:16px/1.35 system-ui;color:#f5e8ca;padding:18px;box-sizing:border-box}#ac-debug-menu[hidden]{display:none!important}.ac-menu-card{width:min(720px,100%);max-height:92vh;overflow:auto;background:#20212a;border:1px solid #b89a5d;border-radius:15px;padding:24px;box-shadow:0 12px 70px #000b}.ac-menu-card h2{color:#f3d996;font:30px Georgia;margin:0 0 5px}.ac-menu-card p{color:#c3b9a2;margin:0 0 18px}.ac-menu-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px}.ac-menu-card button,.ac-menu-card a,#ac-debug-toggle{font:inherit;border:1px solid #70634c;background:#302c29;color:#f9e9c9;border-radius:8px;padding:10px 12px;text-align:left;text-decoration:none;cursor:pointer}.ac-menu-card a[aria-current]{border-color:#f5d47d;background:#57462d}.ac-menu-card a:hover,.ac-menu-card button:hover,#ac-debug-toggle:hover{background:#554533;border-color:#e4c078}.ac-menu-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px}#ac-debug-toggle{position:fixed;top:10px;right:12px;z-index:10000;font:12px system-ui;padding:7px 10px;opacity:.82}';
 document.head.append(style);
 overlay=document.createElement('div');overlay.id='ac-debug-menu';overlay.hidden=true;overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Меню отладки');
 const card=document.createElement('section');card.className='ac-menu-card';card.innerHTML='<h2>Archibald’s Castle</h2><p>Меню отладки · выбрать любую сцену без прохождения предыдущих.</p><div class="ac-menu-grid"></div><div class="ac-menu-actions"><button type="button" data-resume>Продолжить · Esc</button><button type="button" data-restart>Начать сцену заново</button><a href="intro-audio.html">В начало игры</a></div>';
 const grid=card.querySelector('.ac-menu-grid');names.forEach((name,index)=>{let a=document.createElement('a');a.textContent=String(index+1).padStart(2,'0')+' · '+name;a.href=url(index+1);if(index+1===current())a.setAttribute('aria-current','page');grid.append(a)});
 card.addEventListener("click",e=>{const a=e.target.closest("a[href]");if(a&&window.CampaignMemory?.embedded){e.preventDefault();CampaignGo(a.href);}});overlay.append(card);card.querySelector('[data-resume]').onclick=close;card.querySelector('[data-restart]').onclick=()=>current()?CampaignGo(url(current())):location.reload();
 button=document.createElement('button');button.id='ac-debug-toggle';button.type='button';button.textContent='Esc · Меню';button.onclick=open;document.body.append(button,overlay);
}
function open(){
 if(paused)return;build();refresh();previousFocus=document.activeElement;paused=true;stalledAt=performance.now();
 for(const item of queued.values()){if(item.native!=null)nativeCancel(item.native);item.native=null}
 window.dispatchEvent(new Event('blur'));const parent=document.fullscreenElement||document.body;parent.append(overlay);overlay.hidden=false;overlay.querySelector('[data-resume]').focus({preventScroll:true});
}
function close(){
 if(!paused)return;overlay.hidden=true;pausedTime+=performance.now()-stalledAt;paused=false;
 for(const id of queued.keys())schedule(id);
 if(previousFocus&&previousFocus!==button&&previousFocus!==document.body)previousFocus.blur?.();document.activeElement?.blur?.();window.dispatchEvent(new Event('blur'));
}
window.addEventListener('keydown',e=>{if(e.code==='Escape'||e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat){paused?close():open()}return}if(paused){e.stopImmediatePropagation();if(!['Tab','Enter',' '].includes(e.key))e.preventDefault()}},true);
window.addEventListener('keyup',e=>{if(paused)e.stopImmediatePropagation()},true);
let wasFullscreen=!!document.fullscreenElement;document.addEventListener('fullscreenchange',()=>{const active=!!document.fullscreenElement;if(wasFullscreen&&!active&&!paused)open();wasFullscreen=active;if(overlay&&paused)(document.fullscreenElement||document.body).append(overlay);});
function refresh(){if(!overlay)return;overlay.querySelectorAll(".ac-menu-grid a").forEach((a,i)=>{if(i+1===current())a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});}window.ArchibaldMenu={open,close,refresh,get paused(){return paused}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',build,{once:true});else build();
})();
