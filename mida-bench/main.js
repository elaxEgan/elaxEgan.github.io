'use strict';
const $ = id => document.getElementById(id);

// Focus boxes use the original regions of interest in Figure 4, as percentages of each square image.
const assessments=[
  ['Building damage','damage','damage-before',[2.931, 29.297, 32.228, 37.108],
    'Look for visible damage within building footprints, such as a disrupted roof.',
    'Describe the affected footprints and visible damage. A structural safety judgment requires further inspection.'],
  ['Current landslide extent','landslide',null,[71.289, 47.853, 12.694, 21.483],
    'A landslide scar is visible in the current observation.',
    'Describe the area visible in this image. A single observation cannot establish when the slide began or whether it is still moving.'],
  ['Landslide-related change','change','change-before',[18.556, 1.56, 52.733, 96.289],
    'Paired images show a change consistent with landslide activity.',
    'Locate the change between observations. The images alone cannot establish the cause of the slide.'],
  ['Flood extent','flood','flood-before',[24.414, 15.625, 28.319, 25.392],
    'Inundation is visible within the observed area.',
    'Describe which parts of the image are inundated. Identify inferred proxies and areas outside usable coverage.'],
  ['Road impact','harvey-after','harvey-before',[62.013, 67.384, 17.578, 17.578],
    'Floodwater or debris overlaps a road or reaches its edge.',
    'Identify exposed road segments. Confirming passability requires additional evidence.'],
  ['Local road blockage','blockage',null,[0.0, 76.0, 32.5, 15.5],
    'A local obstacle, such as a fallen tree, is directly visible on the road.',
    'Locate the obstruction. Leave access along the rest of the route unresolved unless it has also been checked.']
];
let selected=4, isBefore=false;
function showTask(i,before=false){
  selected=i;isBefore=before;
  const [title,afterImage,beforeImage,,cue,scope]=assessments[i];
  [...$('tasks').children].forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
  $('taskTitle').textContent=title;
  $('cue').textContent=cue;$('scope').textContent=scope;
  $('scene').src='assets/'+(before?beforeImage:afterImage)+'.jpg';
  $('scene').alt=title+' · '+(beforeImage?(before?'before':'after'):'current view');
  $('pre').parentElement.hidden=!beforeImage;
  $('pre').parentElement.classList.toggle('lower',i===2 || i===3);
  $('pre').setAttribute('aria-pressed',String(before));
  $('post').setAttribute('aria-pressed',String(!before));
  positionROI();
}
function positionROI(){
  const [x,y,w,h]=assessments[selected][3];
  const {clientWidth:width,clientHeight:height}=$('scene');
  const side=Math.max(width,height);
  const xAnchor=x<8?0:.5;
  $('scene').style.objectPosition=(100*xAnchor)+'% 50%';
  const style=document.querySelector('.roi').style;
  style.left=((width-side)*xAnchor+side*x/100)+'px';
  style.top=((height-side)/2+side*y/100)+'px';
  style.width=(side*w/100)+'px';style.height=(side*h/100)+'px';
}
for(const [i,[name,photo]] of assessments.entries()){
  const btn=document.createElement('button');
  btn.className='taskOpt';btn.setAttribute('aria-controls','taskDetail');
  btn.innerHTML='<img loading="lazy" src="assets/'+photo+'.jpg" alt=""><span>'+name+'</span>';
  btn.onclick=()=>showTask(i);
  $('tasks').append(btn);
}
$('post').onclick=()=>showTask(selected);
$('pre').onclick=()=>showTask(selected,true);
new ResizeObserver(positionROI).observe($('scene'));
showTask(selected);

const viewer=$('viewer'),large=$('large');
function openMedia(title,image){
  $('viewerTitle').textContent=title;
  large.src=image.src;
  large.alt=image.alt;
  large.classList.remove('zoomed');
  viewer.showModal();
  viewer.querySelector('.viewBody').scrollTo(0,0);
}
$('diagram').onclick=()=>openMedia('MATER architecture',$('diagram').querySelector('img'));
document.querySelector('.taskImage .enlarge').onclick=()=>openMedia($('scene').alt,$('scene'));
$('closeViewer').onclick=()=>viewer.close();
viewer.addEventListener('click',e=>{
  const r=viewer.getBoundingClientRect();
  if(e.target===viewer && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)) viewer.close();
});
large.onclick=()=>large.classList.toggle('zoomed');

// Keep each model's three scores together when sorting Table 1.
const headings = [...document.querySelectorAll('button[data-metric]')];
const best = [1,2,3].map(k=>Math.max(...scores.map(row=>row[k])));
let currentMetric = 1, showAll = false;
function displayScores(){
  const ranked = [...scores].sort((a,b)=>b[currentMetric]-a[currentMetric]);
  const rows = showAll ? ranked : ranked.slice(0,5);
  const body = $('chart');
  body.replaceChildren();
  for(const item of rows){
    const row = body.insertRow();
    const model = document.createElement('th');
    model.scope = 'row';
    model.textContent = item[0];
    row.append(model);
    if(item[0]==='MATER') row.className='ours';
    for(const key of [2,3,1]){
      const score = row.insertCell();
      score.textContent = item[key].toFixed(2);
      if(item[key]===best[key-1]) score.className='best';
    }
  }
  for(const b of headings){
    b.parentElement.setAttribute('aria-sort',Number(b.dataset.metric)===currentMetric?'descending':'none');
    b.title = 'Rank by '+b.textContent;
  }
  $('more').textContent = showAll?'Show top 5':'Show all '+scores.length+' models';
  $('more').setAttribute('aria-expanded',String(showAll));
}
for(const b of headings) b.onclick=()=>{currentMetric=Number(b.dataset.metric);displayScores()};
$('more').onclick=()=>{
  showAll=!showAll;displayScores();
  if(!showAll && $('chart').getBoundingClientRect().top<0) $('results').scrollIntoView();
};
displayScores();
let timer;
$('copyBtn').onclick=async()=>{
  let copied=false;
  try {await navigator.clipboard.writeText($('bib').textContent);copied=true}
  catch{
    const range=document.createRange();range.selectNodeContents($('bib'));
    const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);
    try {copied=document.execCommand('copy')} catch{copied=false}
    if(copied)sel.removeAllRanges();
  }
  const text=$('copyBtn').querySelector('span');
  text.textContent=copied?'Copied!':'Text selected';
  clearTimeout(timer);timer=setTimeout(()=>{text.textContent='Copy BibTeX'},2200);
};

