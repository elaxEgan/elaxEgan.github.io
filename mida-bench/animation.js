(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const canvas = el('demo'), ctx = canvas.getContext('2d', {alpha:false});
  const player = el('player'), chapters = el('chapters');
  const buttons = [...chapters.querySelectorAll('button')];
  const starts = buttons.map(b => Math.round(Number(b.dataset.seek)*1000));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let playing = !reduced.matches, visible = true, failed = false, loaded = false;
  let position = 0, last = 0, request = 0, lastKey = '', chapter = -1;
  let width, height, small, before, after, stop, states;
  function fallback() {
    if(failed) return;
    failed=true;
    cancelAnimationFrame(request);
    const image = new Image();
    image.className = 'animatedImage';
    image.alt = canvas.getAttribute('aria-label');
    image.src = 'assets/mater-demo.webp';
    canvas.replaceWith(image);
    chapters.hidden = true;
  }
  if (!ctx || !window.midaAnimation) return fallback();
  const {duration, map, evidence} = window.midaAnimation;
  const teal='#006c62', ink='#182e36', muted='#495d65', rust='#a7491c', blue='#2c6390';
  const mission='Monitor disaster impacts and support response.';
  const scene='DisasterM3 · Hurricane Harvey, 2017';
  const note='Worked example · Reference tasks and recorded tools';
  const webp = data => 'data:image/webp;base64,'+data;
  const load = async src => {
    const image=new Image();
    image.src=src;
    await image.decode();
    return image;
  };

  // Render glyphs directly at the display's pixel density, independently of the source imagery.
  function resize(entry){
    const r=canvas.getBoundingClientRect();
    if(!r.width || !r.height || failed) return;
    const density=Math.min(3,window.devicePixelRatio || 1);
    small=r.width/r.height<1.6;
    width=small?900:1600;
    height=small?780:800;
    const pixels=entry?.devicePixelContentBoxSize?.[0];
    const exact=pixels && density===window.devicePixelRatio;
    const w=exact?pixels.inlineSize:Math.round(r.width*density);
    const h=exact?pixels.blockSize:Math.round(r.height*density);
    if(canvas.width!==w || canvas.height!==h) {
      canvas.width=w;
      canvas.height=h;
    }
    ctx.setTransform(w/width,0,0,h/height,0,0);
    ctx.imageSmoothingEnabled=true;
    ctx.imageSmoothingQuality='high';
    lastKey='';
    if(loaded) draw();
  }
  function box(x,y,w,h,bg,border=null,radius=10){
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,radius);
    ctx.fillStyle=bg;
    ctx.fill();
    if(border){
      ctx.lineWidth=1.4;ctx.strokeStyle=border;ctx.stroke();
    }
  }
  function font(size,weight){
    ctx.font=weight+' '+size+'px Inter, sans-serif';
  }
  function text(str,x,y,size,weight=550,color=ink,maxWidth=width-52,align='left'){
    font(size,weight);
    const measured=ctx.measureText(str).width;
    if(measured>maxWidth) font(size*maxWidth/measured,weight);
    ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';
    ctx.fillText(str,x,y);
  }
  function tag(label,x,y,color=ink,size=25,checked=false,fill='white'){
    font(size,625);
    const w=Math.ceil(ctx.measureText(label).width)+28+(checked?34:0);
    box(x,y,w,size+18,fill,'#d8e3e1',7);
    if(checked) {
      ctx.strokeStyle=teal;ctx.lineWidth=4.5;ctx.lineCap='round';ctx.lineJoin='round';
      ctx.beginPath();ctx.moveTo(x+14,y+22);ctx.lineTo(x+20,y+28);ctx.lineTo(x+33,y+14);ctx.stroke();
    }
    text(label,x+(checked?46:14),y+size/2+9,size,625,color);
    return w;
  }
  const ease = t => t<=0?0:t>=1?1:t*t*(3-2*t);
  function fade(amount, fn) {
    if(amount<=0) return;
    ctx.save();ctx.globalAlpha*=Math.min(1,amount);fn();ctx.restore();
  }
  function clip(x,y,w,h,fn) {
    if(w<=0) return;
    ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();fn();ctx.restore();
  }
  function title(s){
    text(s,26,small?43:42,small?39:42,695,ink,width-52);
  }
  function footer(a,b){
    if(small){
      text(a,26,716,25,540,muted);
      text(b,26,751,24,510,muted);
    }else{
      text(a,26,770,21,530,muted,704);
      text(b,1574,770,21,530,muted,812,'right');
    }
  }
  function observation(image,x,y,w,h,anchor=0.71){
    const ratio=Math.max(w/image.width,h/image.height);
    const sw=w/ratio,sh=h/ratio;
    ctx.drawImage(image,(image.width-sw)/2,(image.height-sh)*anchor,sw,sh,x,y,w,h);
  }
  function missionCard(x,y,w,h){
    box(x,y,w,h,'#eaf4f0','#d4e3df');
    text('Standing mission',x+20,y+32,small?30:25,690,teal);
    if(small) text(mission,x+20,y+85,31,600,ink,w-40);
    else {
      text('Monitor disaster impacts',x+20,y+70,29,610);
      text('and support response.',x+20,y+104,29,610);
    }
  }
  function intro(t){
    title('New observations arrive after Hurricane Harvey');
    const x=26,y=80,w=small?848:1004,h=small?456:661;
    const progress=ease((t-525)/2542);
    observation(before,x,y,w,h);
    clip(x,y,w*progress,h,()=>observation(after,x,y,w,h));
    if(progress>0 && progress<1) {
      ctx.fillStyle='#fffffff0';ctx.fillRect(x+w*progress-1.5,y,3,h);
    }
    const sz=small?29:25;
    fade(ease(progress*9),()=>tag('After flooding',42,96,rust,sz));
    font(sz,625);
    const tx=x+w-44-Math.ceil(ctx.measureText('Before flooding').width);
    fade(ease((1-progress)*6),()=>tag('Before flooding',tx,96,ink,sz));
    if(small) missionCard(26,552,848,128);
    else {
      ctx.drawImage(after,1050,80,524,524);
      tag('Post-event overview',1066,96,rust);
      missionCard(1050,614,524,127);
    }
    footer(scene,note);
  }
  function selection(t){
    title('Who decides what to assess?');
    observation(after,26,80,small?848:1004,small?298:661);
    tag('Same incoming observation',42,96,rust,small?29:25);
    const x=small?26:1050,y=small?394:80,w=small?352:524;
    box(x,y,w,small?286:217,'#fff6ec','#e6ddd3');
    text('Task-specific query',x+20,y+39,small?29:27,660,rust,w-40);
    if(small) {
      text('“Assess road',46,y+110,34,660);
      text('impact.”',46,y+152,34,660);
    } else text('“Assess road impact.”',x+20,y+96,34,670);
    tag('Road impact specified',x+20,y+(small?212:137),rust,small?24:25);
    const mx=small?393:1050,my=small?394:313,mw=small?481:524;
    box(mx,my,mw,small?286:428,'#eaf4f0','#d4e3df');
    text('Standing mission',mx+20,my+35,small?29:27,675,teal);
    if(!small) {
      text('Monitor disaster impacts',mx+20,my+90,29,610);
      text('and support response.',mx+20,my+127,29,610);
    }
    text(small?'Reference assessments':'Reference assessments for this scene',mx+20,my+(small?81:184),small?27:23,545,muted,mw-40);
    ['Building damage','Flood extent','Road impact'].forEach((label,i)=>{
      fade(ease((t-4733-950*i)/360),()=>tag(label,mx+20,my+(small?108:216)+i*(small?55:61),teal,small?28:25,true));
    });
    footer(scene,note);
  }

  function evidenceScene(t){
    title('Floodwater and affected assets in the same footprint');
    const steps=[ease((t-9008)/565),ease((t-10208)/415),ease((t-11258)/415)];
    const legends=[['New floodwater','#2687c7'],['Flooded road','#ef8623'],['Building damage','#d73940']];
    const w=small?417:728,h=w*644/727, right=width-w-26,top=small?181:108;
    text('Post-event observation',26,small?131:82,small?28:25,595,ink,w);
    if(small) text('Evidence overlay',right,131,28,595);
    // All four states use the same extent and the same crop of the recorded map.
    ctx.drawImage(states[0],26,top,w,h);
    ctx.drawImage(states[0],right,top,w,h);
    let lx=small?26:right;
    steps.forEach((level,i)=>{
      const [name,color]=legends[i];
      fade(level,()=>{
        ctx.drawImage(states[i+1],right,top,w,h);
        const x=small?26+i*282:lx,y=small?604:82;
        const size=small?26:23;
        ctx.fillStyle=color;ctx.fillRect(x,y-10,20,20);
        text(name,x+29,y,size,610,ink,small?246:216);
        font(size,610);lx+=Math.ceil(ctx.measureText(name).width)+54;
      });
    });
    footer(scene,'Shading shows where tool predictions and reference masks agree.');
  }
  function stopScene(t){
    title('Same mission, no warranted assessment');
    observation(stop,26,80,small?848:1004,small?411:661,0.5);
    if(small){
      box(26,507,848,173,'#eaf4f9','#d3e1e6');
      text('MATER selection',45,548,29,660,blue);
      fade(ease((t-20283)/420),()=>text('No assessment selected',45,613,33,665,ink,462));
      fade(ease((t-21083)/420),()=>tag('Stop · 0 tool calls',559,588,blue,29));
    }else{
      missionCard(1050,80,524,168);
      box(1050,268,524,267,'#eaf4f9','#d3e1e6');
      text('MATER selection',1070,311,26,665,blue);
      fade(ease((t-20283)/420),()=>text('No assessment selected',1070,373,32,665,ink,482));
      fade(ease((t-21083)/420),()=>tag('Stop · 0 tool calls',1070,450,blue,26));
    }
    footer('RescueNet · Post-event aerial observation','Recorded MATER selection');
  }

  // The road network, scale, tracking markers and route come from the original
  // recorded detour. Decode only a short section of the zoom at a time.
  const route = document.createElement('canvas');
  route.width=map[0][3];route.height=map[0][4];
  const road=route.getContext('2d');
  const cache=new Map();
  let mapIndex=-1;
  const lastFull=map.findLastIndex(f=>f[3]===route.width && f[4]===route.height);
  function buffer(i){
    if(!cache.has(i)){
      const record={};
      record.ready=load(webp(map[i][5])).then(img=>record.img=img).catch(fallback);
      cache.set(i,record);
    }
    return cache.get(i);
  }
  function prepare(index){
    for(const k of cache.keys()) if(k>5 && (k<index-1 || k>index+6))cache.delete(k);
    for(let i=index;i<=Math.min(index+6,map.length-1);i++)buffer(i);
  }
  function paintMap(index){
    if(index===mapIndex) return;
    const first=index<=lastFull ? index : mapIndex<lastFull || mapIndex>index ? lastFull : mapIndex+1;
    prepare(first);
    for(let i=first;i<=index;i++) {
      const patch=buffer(i).img;
      if(!patch) break;
      road.drawImage(patch,map[i][1],map[i][2]);
      mapIndex=i;
    }
    if(mapIndex>=0)prepare(mapIndex);
  }
  function routeScene(t){
    title('From observed impacts to a hospital detour');
    const y=small?160:76,w=width-52,h=w*route.height/route.width;
    ctx.drawImage(route,26,y,w,h);
    const extra=ease((t-17317)/350);
    if(small) {
      text('Candidate pickup point → Memorial Hermann Hospital',26,118,28,635,blue);
      const metrics=[['Baseline','14.76 km','#61578a'],['Detour','19.82 km',teal],['Difference','+5.06 km',teal]];
      fade(ease((t-14900)/240),()=>metrics.forEach(([label,value,color],i)=>{
        fade(i===2?extra:1,()=>{
          const x=26+i*287;
          box(x,551,273,126,i===2?'#e8f5f1':'#f3f6f6');
          text(label,x+17,586,27,610,muted);
          text(value,x+17,638,35,670,color);
        });
      }));
    } else if(mapIndex>=lastFull) {
      // Keep baked-in anchors fixed. Redraw their text at screen resolution.
      box(42,90,433,43,'white','#d2dedb',7);
      text('22 flagged directed road segments',55,112,23,640,'#b63224',408);
      box(596,113,402,49,'white',blue,8);
      text('Memorial Hermann Hospital',609,138,26,640,blue,378);
      box(1111,503,338,49,'white',rust,8);
      text('Candidate pickup point',1124,528,26,640,rust,312);
      box(36,687,556,45,'#f3f6f5',null,5);
      ctx.strokeStyle='#61578a';ctx.lineWidth=5;ctx.setLineDash([10,7]);
      ctx.beginPath();ctx.moveTo(48,710);ctx.lineTo(83,710);ctx.stroke();ctx.setLineDash([]);
      text('Baseline  14.76 km',92,710,23,575);
      ctx.fillStyle=teal;ctx.fillRect(329,707,36,6);
      text('Detour  19.82 km',375,710,23,575);
      fade(extra,()=>tag('Detour +5.06 km',1312,684,teal,26,false,'#e8f5f1'));
    }
    footer('Road network © OpenStreetMap contributors · 2017 snapshot','Conditional candidate route');
  }

  const scenes=[intro,selection,evidenceScene,routeScene,stopScene];
  const transitions=[3658,8158,12908,19516,22600];
  const ends=[...starts.slice(1),duration];
  // Only request a new drawing while something is actually changing.
  const motion=[[525,3068],[4733,5094],[5683,6044],[6633,6994],
    [9008,9574],[10208,10624],[11258,11674],[17317,17668],[20283,20704],[21083,21504]];
  function draw(){
    const t=position;
    const n=starts.findLastIndex(start=>t>=start);
    if(n!==chapter){
      chapter=n;
      buttons.forEach((b,i)=>i===n?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'));
    }
    const transition=t>=transitions[n];
    if(n===3 || n===2 && transition)paintMap(Math.max(0,map.findLastIndex(f=>f[0]<=t)));
    const active=transition || motion.some(([a,b])=>t>=a && t<=b);
    const key=active ? t : n+':'+motion.filter(([a,b])=>t>b).length+':'+mapIndex;
    if(key===lastKey)return;
    lastKey=key;
    ctx.fillStyle='white';
    ctx.fillRect(0,0,width,height);
    scenes[n](t);
    if(transition){
      const amount=ease((t-transitions[n])/(ends[n]-transitions[n]));
      clip(0,0,Math.ceil(width*amount),height,()=>{
        ctx.fillStyle='white';ctx.fillRect(0,0,width,height);
        scenes[(n+1)%5](n===4?0:t);
      });
    }
    canvas.classList.add('ready');
  }
  function tick(now){
    if(last) position=(position+Math.max(0,now-last))%duration;
    last=now;
    draw();
    if(!failed)request=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(request);
    last=0;
    if(loaded && playing && visible && !document.hidden && !el('viewer').open && !failed)
      request=requestAnimationFrame(tick);
  }
  buttons.forEach((button,i)=>button.onclick=()=>{
    position=starts[i];playing=true;
    draw();sync();
  });
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(player);
  const layout=new ResizeObserver(([entry])=>resize(entry));
  try {layout.observe(canvas,{box:'device-pixel-content-box'})}
  catch {layout.observe(canvas)}
  window.addEventListener('resize',resize);
  new MutationObserver(sync).observe(el('viewer'),{attributes:true,attributeFilter:['open']});
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',()=>{playing=!reduced.matches;sync()});

  async function start(){
    prepare(0);
    const photos=['harvey-before.png','harvey-after.png','correct-stop.jpg'];
    const assets=await Promise.all([...photos.map(f=>load('assets/'+f)),...evidence.map(d=>load(webp(d)))]);
    [before,after,stop,...states]=assets;
    await Promise.all([buffer(0).ready,document.fonts.load('600 24px Inter')]);
    if(failed)return;
    paintMap(0);
    loaded=true;
    chapters.hidden=false;
    resize();sync();
  }
  start().catch(fallback);
})();
