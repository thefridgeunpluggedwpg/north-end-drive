import { TUNE } from './vehicle.js';
import { DIALS, applyDrivingDials } from './driving-dials.js';

export const CAMERA = { height: 6.0, distance: 9.2, lookAhead: 6.5, follow: 100, lag: 0, stable: false };
const KEY = 'ned-feel-dials-v2'; // v1.2.0 starts everyone on the new arcade default
const state = Object.fromEntries(DIALS.map(([k]) => [k, 50]));
try {
  const s = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (s && typeof s === 'object') for (const [k] of DIALS) {
    const n = s[k];
    if (typeof n === 'number' && Number.isFinite(n)) state[k] = Math.min(100, Math.max(0, n));
  }
} catch {}

function apply(){applyDrivingDials(state,TUNE,CAMERA);}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch{}}
apply();

export const feel={open:false,isStable:()=>CAMERA.stable,throttle:()=>100,precise:()=>false};
export function feelText(){return 'NED 1.2.0 | '+DIALS.map(([k,label])=>label+'='+Math.round(state[k])).join(' | ');}

export function mountFeel(onToggle=()=>{}) {
  const gear = document.createElement('button');
  gear.id = 'feel-open'; gear.type = 'button';
  gear.setAttribute('aria-label', 'Feel settings');
  gear.setAttribute('aria-expanded', 'false');
  gear.setAttribute('aria-controls', 'feel');
  gear.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M13.5 2h5l.8 4.1 3.2 1.4 3.6-2.1 3.5 3.5-2.1 3.6 1.4 3.2 4.1.8v5l-4.1.8-1.4 3.2 2.1 3.6-3.5 3.5-3.6-2.1-3.2 1.4-.8 4.1h-5l-.8-4.1-3.2-1.4-3.6 2.1-3.5-3.5 2.1-3.6-1.4-3.2L-1 21.5"/></svg><span>Feel</span>';
  // Gear teeth: eight tapered teeth around a centre ring.
  let path = '';
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const r = (i % 4 === 1 || i % 4 === 2) ? 14 : 10.5;
    path += (i ? 'L' : 'M') + (16 + Math.cos(a) * r).toFixed(2) + ' ' + (16 + Math.sin(a) * r).toFixed(2);
  }
  gear.querySelector('svg').innerHTML = '<path fill="currentColor" fill-rule="evenodd" d="' + path + 'Z M20 16a4 4 0 1 0-8 0 4 4 0 1 0 8 0Z"/>';
  document.getElementById('hud').appendChild(gear);

  const panel=document.createElement('section');
  panel.id='feel';panel.hidden=true;
  panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','Driving feel');
  const ticks=Array.from({length:11},(_,i)=>'<line x1="0" y1="-57" x2="0" y2="'+(i===5?-46:i%5===0?-48:-51)+'" transform="rotate('+(-135+i*27)+')" class="'+(i===5?'dial-mid':'')+'"/>').join('');
  const ridges=Array.from({length:18},(_,i)=>'<rect x="-3" y="-38" width="6" height="10" rx="2" fill="#514538" transform="rotate('+i*20+')"/>').join('');
  panel.innerHTML='<i class="feel-screw s1"></i><i class="feel-screw s2"></i><i class="feel-screw s3"></i><i class="feel-screw s4"></i>'+
    '<header><div><h2>Driving feel</h2></div><button type="button" id="feel-close">Back to road</button></header>'+
    '<div class="feel-body"><svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'+
    '<radialGradient id="dial-metal" cx="35%" cy="25%" r="75%"><stop offset="0" stop-color="#f3ead5"/><stop offset=".45" stop-color="#a9a08d"/><stop offset=".7" stop-color="#e1d7bf"/><stop offset="1" stop-color="#575044"/></radialGradient>'+
    '<radialGradient id="dial-knob" cx="35%" cy="25%" r="80%"><stop offset="0" stop-color="#62574a"/><stop offset=".45" stop-color="#322b24"/><stop offset="1" stop-color="#17130f"/></radialGradient></defs></svg>'+
    '<div class="feel-dials">'+DIALS.map(([k,label,lo,hi])=>
      '<div class="feel-cell"><div class="feel-label" id="feel-label-'+k+'">'+label+'</div>'+
      '<div class="feel-dial" id="feel-'+k+'" role="slider" tabindex="0" aria-labelledby="feel-label-'+k+'" aria-valuemin="0" aria-valuemax="100" aria-orientation="horizontal" aria-describedby="feel-help">'+
      '<svg viewBox="-65 -65 130 130" aria-hidden="true"><g class="dial-ticks">'+ticks+'</g>'+
      '<circle r="44" fill="url(#dial-metal)" stroke="#30291f" stroke-width="2"/><circle cy="2" r="38" fill="#17130f"/>'+
      '<g id="feel-rotor-'+k+'"><circle r="37" fill="#211b16"/>'+ridges+
      '<circle r="31" fill="url(#dial-knob)" stroke="#0e0c09" stroke-width="1.5"/>'+
      '<rect x="-3.5" y="-33" width="7" height="23" rx="3" fill="#b34e35" stroke="#edddb9" stroke-width="1.5"/>'+
      '<circle r="5" fill="#211c16" stroke="#675b4a"/></g></svg></div>'+
      '<div class="feel-ends"><span>'+lo+'</span><span>'+hi+'</span></div></div>').join('')+
    '</div><p id="feel-help">Drag up or right to turn a dial. Double-tap to centre it.</p></div>'+
    '<footer><button type="button" id="feel-reset">Reset</button><span class="feel-saved">Paused · autosaved</span><button type="button" id="feel-copy">Copy settings</button></footer>'+
    '<textarea id="feel-text" readonly hidden aria-label="Settings to copy"></textarea>';
  document.body.appendChild(panel);
  function render(){
    for(const [k,,lo,hi] of DIALS){
      const el=panel.querySelector('#feel-'+k),n=state[k];
      el.setAttribute('aria-valuenow',String(n));
      const word=n===50?'Default':n===0?lo:n===100?hi:n<50?'Toward '+lo.toLowerCase():'Toward '+hi.toLowerCase();
      el.setAttribute('aria-valuetext',word+', '+Math.round(n)+' of 100');
      panel.querySelector('#feel-rotor-'+k).setAttribute('transform','rotate('+(-135+n*2.7)+')');
    }
    panel.querySelector('#feel-text').hidden=true;
    panel.querySelector('#feel-copy').textContent='Copy settings';
  }
  function set(k,n){
    n=Math.round(Math.min(100,Math.max(0,n)));
    if(state[k]===n)return;
    state[k]=n;apply();save();render();
  }
  for(const [k] of DIALS){
    const el=panel.querySelector('#feel-'+k);
    let drag=null,lastTap=0;
    el.addEventListener('pointerdown',e=>{
      if(drag||(e.pointerType==='mouse'&&e.button!==0))return;
      e.preventDefault();el.focus({preventScroll:true});
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:state[k],moved:false,axis:null};
      el.setPointerCapture(e.pointerId);el.classList.add('turning');
    });
    el.addEventListener('pointermove',e=>{
      if(!drag||e.pointerId!==drag.id)return;
      const dx=e.clientX-drag.x,dy=drag.y-e.clientY;
      if(Math.hypot(dx,dy)>6)drag.moved=true;
      if(!drag.moved)return;
      if(!drag.axis)drag.axis=Math.abs(dx)>Math.abs(dy)?'x':'y';
      const travel=Math.max(130,Math.min(190,el.clientWidth*1.15));
      let n=drag.start+(drag.axis==='x'?dx:dy)/travel*100;
      if(Math.abs(n-50)<=2)n=50;
      set(k,n);
    });
    const end=e=>{
      if(!drag||e.pointerId!==drag.id)return;
      if(e.type==='pointerup'&&!drag.moved){
        const now=performance.now();
        if(now-lastTap<350){set(k,50);lastTap=0;}else lastTap=now;
      }else lastTap=0;
      drag=null;el.classList.remove('turning');
    };
    for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,end);
    el.addEventListener('wheel',e=>{
      e.preventDefault();
      const delta=Math.abs(e.deltaY)>=Math.abs(e.deltaX)?-e.deltaY:e.deltaX;
      if(delta)set(k,state[k]+Math.sign(delta)*5);
    },{passive:false});
    el.addEventListener('keydown',e=>{
      let n=state[k];
      if(e.code==='ArrowUp'||e.code==='ArrowRight')n+=5;
      else if(e.code==='ArrowDown'||e.code==='ArrowLeft')n-=5;
      else if(e.code==='Home')n=0;
      else if(e.code==='End')n=100;
      else if(e.code==='Backspace'||e.code==='Delete')n=50;
      else return;
      e.preventDefault();e.stopPropagation();set(k,n);
    });
  }
  panel.querySelector('#feel-reset').addEventListener('click',()=>{
    for(const [k] of DIALS)state[k]=50;
    apply();save();render();
  });
  function toggle(open) {
    feel.open = open; panel.hidden = !open;
    gear.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('feel-open', open);
    onToggle(open);
    if (open) { render(); panel.querySelector('#feel-close').focus({ preventScroll: true }); }
    else if (document.activeElement && panel.contains(document.activeElement)) document.activeElement.blur();
  }
  gear.addEventListener('click', () => toggle(!feel.open));
  panel.querySelector('#feel-close').addEventListener('click', () => toggle(false));
  addEventListener('keydown', (e) => {
    if (feel.open && e.code === 'Escape') { e.preventDefault(); toggle(false); }
  });
  panel.querySelector('#feel-copy').addEventListener('click', async () => {
    const text = feelText(), area = panel.querySelector('#feel-text'), btn = panel.querySelector('#feel-copy');
    let ok = false;
    try {
      await Promise.race([navigator.clipboard.writeText(text), new Promise((_, reject) => setTimeout(() => reject(new Error('Clipboard timeout')), 600))]);
      ok = true;
    } catch {}
    if (!ok) {
      area.hidden = false; area.value = text; area.focus(); area.select();
      try { ok = document.execCommand('copy'); } catch {}
    }
    area.hidden = ok;
    btn.textContent = ok ? 'Copied' : 'Copy selected text';
  });
  render();
  Object.assign(window, { feel, feelText, CAMERA });
}
