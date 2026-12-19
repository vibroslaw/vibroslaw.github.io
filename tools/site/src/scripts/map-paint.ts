import {isCinema} from './archive-links';
export type Point={x:number;y:number};
export type Spot=Point&{key:string;label:string;area:boolean};
const deg=Math.PI/180;
function merc(lat:number){return Math.asinh(Math.tan(Math.min(79,Math.max(-79,lat))*deg))/deg}
function inverse(v:number){return Math.atan(Math.sinh(v*deg))/deg}
type Layer='land'|'water'|'river';
type Shape=Record<Layer,Path2D>;
export function drawMap(host:HTMLElement,lang:string,pins:Spot[],choose:(key:string)=>void){
 const pl=lang==='pl';
 const q=<T extends HTMLElement=HTMLElement>(s:string)=>host.querySelector<T>(s)!;
 const chart=q('.gm-chart'),canvas=q<HTMLCanvasElement>('canvas'),markers=q('.gm-spots');
 const status=q('.gm-status'),scale=q('.gm-scale'),ctx=canvas.getContext('2d');
 const keys=Array.from(host.querySelectorAll<HTMLButtonElement>('[data-change]'));
 let visible=new Set<string>(),current=pins[0],selected=current.key;
 let width=0,height=0,cx=19,cy=merc(51),zoom=1,frame=0,start=false,initialized=false;
 let ground:Shape|undefined;
 const min=()=>Math.max(.5,Math.min(width/364,height/273));
 const max=()=>Math.max(78,width/5.5);
 const normal=()=>Math.max(14,Math.min(width/25,height/16));
 function limit(){
  zoom=Math.max(min(),Math.min(max(),zoom));
  const edgeX=Math.max(0,180-width/zoom/2),edgeY=Math.max(0,145-height/zoom/2);
  cx=Math.max(-edgeX,Math.min(edgeX,cx));cy=Math.max(-edgeY,Math.min(edgeY,cy))
 }
 const pos=(s:Point)=>({x:width*.5+(s.x-cx)*zoom,y:height*.5-(merc(s.y)-cy)*zoom});
 function layers(){
  if(!ctx||!ground)return;
  const g=ctx,d=canvas.width/width;
  g.setTransform(d,0,0,d,0,0);
  g.clearRect(0,0,width,height);
  const tone=g.createLinearGradient(0,0,width*.88,height);
  tone.addColorStop(0,'#5b5640');tone.addColorStop(.5,'#4c4935');tone.addColorStop(1,'#30342a');
  g.save();
  const unit=zoom/100;
  g.translate(width*.5-cx*zoom,height*.5+cy*zoom);
  g.scale(unit,unit);
  g.lineJoin='round';g.lineCap='round';
  g.fillStyle=tone;
  if(isCinema()){
   g.strokeStyle='#c9ae6d27';g.lineWidth=7/unit;
   g.stroke(ground.land)
  }
  g.fill(ground.land,'evenodd');
  g.strokeStyle='#ccb988b0';g.lineWidth=.93/unit;g.stroke(ground.land);
  g.fillStyle='#153339';g.fill(ground.water,'evenodd');
  g.strokeStyle='#94b7ac98';g.lineWidth=.7/unit;g.stroke(ground.water);
  if(zoom>4){
   g.strokeStyle='#97c0b677';g.lineWidth=Math.min(1.4,zoom/32+.45)/unit;g.stroke(ground.river);
  }
  g.restore();
  g.strokeStyle='#e4d9ad20';g.lineWidth=.65;g.beginPath();
  const step=zoom>61?1:zoom>26?2:zoom>10?5:zoom>4?10:zoom>1.55?30:60;
  g.font='10px Plex, sans-serif';g.fillStyle='#f4e4bc9e';
  for(let i=-180;i<=180;i+=step){
   const {x}=pos({x:i,y:0});if(x<0||x>width)continue;
   g.moveTo(x,0);g.lineTo(x,height);
   if(x>75&&x<width-74)g.fillText(Math.abs(i)+'°'+(i<0?'W':i>0?'E':''),x+4,16)
  }
  for(let j=-75;j<=75;j++){
   if(j%step)continue;
   const {y}=pos({x:0,y:j});if(y<0||y>height)continue;
   g.moveTo(0,y);g.lineTo(width,y);
   if(y>96&&y<height-44)g.fillText(Math.abs(j)+'°'+(j<0?'S':j>0?'N':''),7,y-5)
  }
  g.stroke();
  const per=111.195*Math.cos(inverse(cy)*deg)/zoom;
  const km=[1,2,5,10,20,50,100,200,500,1000,2000,5000,10000].filter(v=>v/per<width*.24&&v/per<120).at(-1)??1;
  scale.textContent=km+' km';scale.style.width=km/per+'px';scale.hidden=false;
 }
 type Rect={x:number;y:number;w:number;h:number};
 const overlap=(a:Rect,b:Rect)=>Math.abs(a.x-b.x)*2<a.w+b.w&&Math.abs(a.y-b.y)*2<a.h+b.h;
 const buttons=new Map<string,HTMLButtonElement>();
 const groups=new Map<string,Spot[]>();
 for(const s of pins){
  const btn=document.createElement('button');btn.type='button';btn.dataset.loc=s.key;btn.hidden=true;
  const dot=document.createElement('b'),label=document.createElement('span');
  const description=document.createElement('em');description.className='ha-access';
  label.textContent=s.label;btn.append(dot,' ',label,description);
  btn.onclick=()=>{
    const nearby=groups.get(s.key)??[s];
    if(nearby.length>1){
     const span=Math.max(...nearby.map(n=>Math.hypot(n.x-s.x,merc(n.y)-merc(s.y))));
     fly(s.x,merc(s.y),Math.min(max(),Math.max(zoom*2.15,72/Math.max(.1,span))));
    }else if(s.key===selected)fly(s.x,merc(s.y),normal()*1.9);
    else choose(s.key);
  };
  buttons.set(s.key,btn);markers.append(btn)
 }
 function layout(){
  const taken:Rect[]=[{x:42,y:52,w:85,h:98},{x:width-33,y:104,w:64,h:208},{x:59,y:height-21,w:123,h:44},{x:width-69,y:height-20,w:140,h:39}];
  const dots:(Point&{s:Spot;list:Spot[]})[]=[];
  groups.clear();
  for(const s of [current,...pins.filter(t=>t.key!==selected)]){
    if(!visible.has(s.key))continue;
    const at=pos(s);
    if(at.x<17||at.x>width-17||at.y<21||at.y>height-20||at.x>width-70&&at.y<208||at.x<79&&at.y<92)continue;
    const group=dots.find(a=>Math.abs(at.x-a.x)<44&&Math.abs(at.y-a.y)<44);
    if(group){group.list.push(s);continue}
    dots.push({...at,s,list:[s]});
    taken.push({...at,w:38,h:38});
  }
  for(const dot of dots)groups.set(dot.s.key,dot.list);
  for(const [k,b] of buttons)b.hidden=!groups.has(k);
  for(const {x,y,s,list} of dots){
   const button=buttons.get(s.key)!,focus=s.key===selected,joined=list.length>1;
   button.dataset.area=String(s.area);button.dataset.group=String(joined);
   button.style.left=x+'px';button.style.top=y+'px';
   button.setAttribute('aria-pressed',String(focus));
   const desc=joined?(pl?'Przybliż grupę miejsc · ':'Zoom to places · ')+list.map(p=>p.label).join(', '):s.label;
   button.title=desc;
   const dot=button.firstElementChild!;
   dot.textContent=joined?String(list.length):'';
   const name=button.querySelector('span')!;
   const w=Math.min(width-32,(ctx?.measureText(s.label).width??s.label.length*7)*1.45+23);
   const offsets=[[0,-33],[0,33],[w/2+20,0],[-w/2-20,0]];
   const fit=offsets.find(([a,b])=>x+a>w/2+3&&x+a<width-w/2-3&&y+b>16&&y+b<height-17&&!taken.some(r=>overlap(r,{x:x+a,y:y+b,w,h:26})));
   name.hidden=!fit||joined&&!focus;
   button.lastElementChild!.textContent=joined||name.hidden?' · '+desc:'';
   if(fit&&!name.hidden){name.style.left='calc(50% + '+fit[0]+'px)';name.style.top='calc(50% + '+fit[1]+'px)';taken.push({x:x+fit[0],y:y+fit[1],w,h:26})}
  }
 }
 function paint(){if(!width||!height)return;limit();layers();layout()}
 function fly(x:number,y:number,z:number){
  cancelAnimationFrame(frame);
  const t0=performance.now(),a=cx,b=cy,h=zoom;
  const animate=isCinema()&&ground&&Math.abs(a-x)*h<width*1.8&&Math.abs(b-y)*h<height*1.8;
  function tick(now:number){
    const t=animate?1-(1-Math.min(1,(now-t0)/480))**3:1;
    cx=a+(x-a)*t;cy=b+(y-b)*t;zoom=h+(z-h)*t;paint();
    if(t<1)frame=requestAnimationFrame(tick);
  }
  tick(t0)
 }
 function centre(){fly(current.x,merc(current.y),normal())}
 function resize(){
  const w=chart.clientWidth,h=chart.clientHeight;
  if(!w||!h||w===width&&h===height)return;
  const rel=width?zoom/normal():1;
  width=w;height=h;
  const d=Math.min(devicePixelRatio||1,isCinema()?2:1.6);
  canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
  zoom=normal()*rel;paint()
 }
 function shift(key:string){
   if(key==='home')centre();
   else if(key==='0')fly(0,0,min());
   else fly(cx,cy,zoom*(key==='1'?1.7:1/1.7))
 }
 keys.forEach(b=>b.onclick=()=>shift(b.dataset.change!));
 chart.onkeydown=e=>{
  const a=({ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]} as Record<string,number[]>)[e.key];
  if(a){e.preventDefault();fly(cx+a[0]*width*.22/zoom,cy+a[1]*height*.22/zoom,zoom)}
  else if(['+','=','-','Home'].includes(e.key)){e.preventDefault();shift(e.key==='Home'?'home':e.key==='-'?'-1':'1')}
 };
 let drag:{x:number;y:number;a:number;b:number}|undefined;
 chart.onpointerdown=e=>{
  if((e.target as Element).closest('button')||!e.isPrimary||e.button!==0)return;
  cancelAnimationFrame(frame);
  drag={x:e.clientX,y:e.clientY,a:cx,b:cy};chart.setPointerCapture(e.pointerId)
 };
 chart.onpointermove=e=>{
  if(!drag||!e.isPrimary)return;
  cx=drag.a+(drag.x-e.clientX)/zoom;cy=drag.b+(e.clientY-drag.y)/zoom;
  cancelAnimationFrame(frame);frame=requestAnimationFrame(paint)
 };
 chart.onlostpointercapture=()=>drag=undefined;
 async function init(){
   if(start)return;
   start=true;
   try{
    const res=await fetch('/vh/terrain.json');if(!res.ok||!ctx)throw Error();
    const source=await res.json();
    ground={land:new Path2D(source.land),water:new Path2D(source.water),river:new Path2D(source.river)};
    status.hidden=true;
    paint()
   }catch{
    status.textContent=pl?'Brak podkładu mapy. Dostępny jest wykaz wydarzeń.':'Map background unavailable. See the event directory.';
    markers.hidden=true;keys.forEach(b=>b.hidden=true);
   }
 }
 if('IntersectionObserver' in window){
   const near=new IntersectionObserver(items=>{if(items[0].isIntersecting){near.disconnect();void init()}},{rootMargin:'240px'});
   near.observe(chart)
 }else void init();
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(resize).observe(chart);else window.addEventListener('resize',resize);
 window.addEventListener('vh:mode',paint);
 return (pin:string,scope:Set<string>,move:boolean)=>{
  selected=pin;visible=scope;current=pins.find(s=>s.key===pin)!;
  resize();
  if(!initialized){cx=current.x;cy=merc(current.y)+1.35;zoom=normal();initialized=true;paint()}
  else if(move)centre();else paint()
 }
}
