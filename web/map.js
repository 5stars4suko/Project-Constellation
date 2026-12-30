/* Camera uses real star bounds, including labels, not an arbitrary world box. */
export function fitCamera(nodes,width,height){
  if(!nodes.length)return {scale:1,tx:width/2,ty:height/2};
  const left=Math.min(...nodes.map(n=>n.x-Math.max(70,n.size/2+15)));
  const right=Math.max(...nodes.map(n=>n.x+Math.max(70,n.size/2+15)));
  const top=Math.min(...nodes.map(n=>n.y-n.size/2-40));
  const bottom=Math.max(...nodes.map(n=>n.y+n.size/2+45));
  const scale=Math.max(.04,Math.min(1.35,(width-34)/Math.max(1,right-left),(height-50)/Math.max(1,bottom-top)));
  return {scale,tx:width/2-(left+right)/2*scale,ty:height/2-(top+bottom)/2*scale};
}
export function zoomCamera(camera,factor,x,y){
  const scale=Math.max(.04,Math.min(3.5,camera.scale*factor));
  return {scale,tx:x-(x-camera.tx)*scale/camera.scale,ty:y-(y-camera.ty)*scale/camera.scale};
}
if(typeof document!=='undefined')init();

function init(){
  const $=s=>document.querySelector(s),viewport=$('#viewport'),world=$('#world'),nodeLayer=$('#nodes'),svg=$('#edges'),list=$('#list'),detail=$('#detail'),canvas=$('#starfield'),clusters=$('#clusters');
  const rankColors={Bronze:'#be8968',Silver:'#bdc6d8',Gold:'#f8d65d',Platinum:'#55e2c5',Diamond:'#72c8ff',Nebula:'#b084fc',Celestial:'#f78bc8'};
  const visible=new Set(['network','alliance','rivalry']);
  let data={nodes:[],edges:[],total:0},selected=null,camera={scale:1,tx:0,ty:0},drag=null,debounce,request=0,initial=true,manual=false,filtersKey='',lastSize={w:0,h:0},lastResultKey='';
  let nodeIndex=new Map();
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  const fmt=n=>Number(n||0).toLocaleString();
  function avatar(n,cls='avatar'){
    const a=el('div',cls),fallback=()=>{a.textContent=n.name.slice(0,2).toUpperCase();};
    if(n.icon){const img=el('img');img.alt='';img.src=n.icon;img.loading='lazy';img.addEventListener('error',fallback,{once:true});a.append(img);}else fallback();
    return a;
  }
  function transform(){
    world.style.transform='translate('+camera.tx+'px,'+camera.ty+'px) scale('+camera.scale+')';
    viewport.classList.toggle('compact-labels',camera.scale<.58);
    $('#zoom-level').textContent=Math.round(camera.scale*100)+'%';
  }
  function fit(){manual=false;camera=fitCamera(data.nodes,viewport.clientWidth,viewport.clientHeight);transform();}
  function zoom(f,x=viewport.clientWidth/2,y=viewport.clientHeight/2){manual=true;camera=zoomCamera(camera,f,x,y);transform();}
  function paintStars(){
    const w=viewport.clientWidth,h=viewport.clientHeight,pixel=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*pixel);canvas.height=Math.round(h*pixel);
    const ctx=canvas.getContext('2d');if(!ctx||!w||!h)return;ctx.scale(pixel,pixel);
    let seed=76842;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const count=Math.min(600,Math.ceil(w*h/1050));
    for(let i=0;i<count;i++){
      const x=rnd()*w,y=rnd()*h,r=.32+rnd()*1.03,glow=rnd();
      ctx.fillStyle=glow>.94?'#dbd2ff':glow>.65?'#9ebbf4':'#a3b0d3';
      ctx.globalAlpha=.13+rnd()*.52;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
      if(glow>.975){ctx.globalAlpha=.13;ctx.beginPath();ctx.arc(x,y,r*3.8,0,Math.PI*2);ctx.fill();}
    }
    ctx.globalAlpha=1;
  }
  function updateFocus(){
    const related=new Set(selected?[selected]:[]);
    for(const edge of data.edges){if(!selected||!visible.has(edge.type))continue;if(edge.a===selected)related.add(edge.b);else if(edge.b===selected)related.add(edge.a);}
    for(const n of nodeLayer.children){const id=n.dataset.id;n.classList.toggle('selected',id===selected);n.classList.toggle('dim',!!selected&&!related.has(id));n.setAttribute('aria-pressed',String(id===selected));}
    for(const n of list.children){n.classList.toggle('selected',n.dataset.id===selected);n.setAttribute('aria-pressed',String(n.dataset.id===selected));}
    for(const line of svg.children){const {a,b,type}=line.dataset;const active=selected&&(a===selected||b===selected);line.classList.toggle('edge-hidden',!visible.has(type));line.classList.toggle('related',!!active);line.classList.toggle('dim',!!selected&&!active);}
  }
  function select(id,focus=false,fromList=false){
    const n=nodeIndex.get(id);selected=n?n.id:null;updateFocus();$('#clear-selection').hidden=!n;
    if(!n){const p=el('div','detail-empty');p.append(el('span','','\u2727'),el('h2','','Select a star'),el('p','','View a community profile, rank, alliances and invite.'));detail.replaceChildren(p);return;}
    const p=el('div','detail-profile');p.style.setProperty('--rank',rankColors[n.rank]||'#b5a1ff');
    p.append(avatar(n),el('h2','',n.name),el('p','','CON-'+n.id+' \u00b7 '+n.category));
    const tags=el('div','tag-row');for(const t of [n.hub?'Official hub':null,n.language,n.activity!=='unspecified'?n.activity:null,n.recruiting?'Recruiting':null,...(n.tags||[])].filter(Boolean))tags.append(el('span','tag',t));if(tags.childElementCount)p.append(tags);
    p.append(el('p','',n.description||'No community description provided.'));
    const meta=el('div','detail-meta');for(const [k,v] of [['Members',fmt(n.members)],['Rank',n.rank],['Ranking points',fmt(n.rp)],['Type',n.hub?'Official hub':'Community']]){const m=el('div');m.append(el('small','',k),el('strong',k==='Rank'?'rank':'',v));meta.append(m);}p.append(meta);
    for(const type of ['alliance','rivalry']){
      const links=data.edges.filter(x=>x.type===type&&(x.a===id||x.b===id));if(!links.length)continue;
      const d=el('div','detail-connections');d.append(el('strong','',type==='alliance'?'Allied communities':'Rival communities'));
      for(const edge of links){const target=nodeIndex.get(edge.a===id?edge.b:edge.a);if(target){const b=el('button','connection-button '+type,target.name+' \u2197');b.type='button';b.onclick=()=>select(target.id,true);d.append(b);}}
      p.append(d);
    }
    if(n.invite){const a=el('a','join','Join Discord server \u2197');a.href=n.invite;a.target='_blank';a.rel='noopener noreferrer';p.append(a);}else p.append(el('p','','No public invite configured.'));
    detail.replaceChildren(p);
    if(focus){manual=true;camera.scale=Math.max(camera.scale,1);camera.tx=viewport.clientWidth/2-n.x*camera.scale;camera.ty=viewport.clientHeight/2-n.y*camera.scale;transform();}
    if(fromList&&matchMedia('(max-width:680px)').matches)detail.closest('.details').scrollIntoView({block:'nearest'});
  }
  function render(shouldFit){
    const nodes=data.nodes;nodeIndex=new Map(nodes.map(n=>[n.id,n]));
    const worldWidth=Math.max(1,...nodes.map(n=>n.x+150)),worldHeight=Math.max(1,...nodes.map(n=>n.y+150));
    world.style.width=worldWidth+'px';world.style.height=worldHeight+'px';svg.setAttribute('width',worldWidth);svg.setAttribute('height',worldHeight);
    svg.replaceChildren();nodeLayer.replaceChildren();clusters.replaceChildren();list.replaceChildren();
    for(const edge of data.edges){
      const a=nodeIndex.get(edge.a),b=nodeIndex.get(edge.b);if(!a||!b)continue;
      const line=document.createElementNS('http://www.w3.org/2000/svg','line');
      for(const [k,v] of Object.entries({x1:a.x,y1:a.y,x2:b.x,y2:b.y,class:edge.type,'data-a':edge.a,'data-b':edge.b,'data-type':edge.type}))line.setAttribute(k,v);
      svg.append(line);
    }
    const groups=new Map();
    for(const n of nodes){
      if(!n.hub){if(!groups.has(n.category))groups.set(n.category,[]);groups.get(n.category).push(n);}
      const star=el('button','node'+(n.hub?' hub':''));star.type='button';star.dataset.id=n.id;star.style.left=n.x+'px';star.style.top=n.y+'px';star.style.setProperty('--size',n.size+'px');star.style.setProperty('--rank',rankColors[n.rank]||'#b5a1ff');star.setAttribute('aria-label',n.name+', '+n.rank+', '+fmt(n.members)+' members');star.title=n.name;
      star.append(avatar(n,'node-icon'),el('span','label',n.name));star.addEventListener('click',()=>select(n.id,false,true));nodeLayer.append(star);
      const item=el('button','server-item');item.type='button';item.dataset.id=n.id;item.style.setProperty('--rank',rankColors[n.rank]||'#b5a1ff');const content=el('div','server-content');content.append(el('div','name',n.name),el('small','',fmt(n.members)+' members \u00b7 '+n.rank));item.append(avatar(n),content,el('span','rank-dot'));item.addEventListener('click',()=>select(n.id,true,true));list.append(item);
    }
    for(const [category,items] of groups){const label=el('div','cluster-label',category);label.style.left=items.reduce((sum,n)=>sum+n.x,0)/items.length+'px';label.style.top=Math.min(...items.map(n=>n.y-n.size/2))-14+'px';clusters.append(label);}
    $('#total').textContent=fmt(data.total);$('#alliances').textContent=fmt(data.edges.filter(e=>e.type==='alliance').length);$('#rivalries').textContent=fmt(data.edges.filter(e=>e.type==='rivalry').length);
    $('#result-count').textContent=nodes.length+' shown'+(data.total>nodes.length?' of '+fmt(data.total)+' \u2014 refine your search':'');
    $('#last-update').textContent='Updated '+new Date(data.generated).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
    $('#empty').hidden=!!nodes.length;$('#network-status').classList.remove('offline');$('#network-status').replaceChildren(el('i'),'Live network');
    if(shouldFit)fit();else transform();select(selected);
  }
  async function load(){
    const id=++request,params=new URLSearchParams({search:$('#search').value,category:$('#category').value,rank:$('#rank').value}),key=params.toString(),changed=key!==filtersKey;
    if(initial||changed)$('#result-count').textContent='Loading communities...';
    try{
      const response=await fetch('/api/network?'+params);if(!response.ok)throw new Error('Network unavailable');const result=await response.json();if(id!==request)return;
      const resultKey=result.nodes.map(n=>n.id+':'+n.x+':'+n.y+':'+n.size).join('|');
      const shouldFit=initial||changed||(!manual&&resultKey!==lastResultKey);
      filtersKey=key;lastResultKey=resultKey;data=result;render(shouldFit);initial=false;
    }catch(err){if(id===request){$('#result-count').textContent='Network unavailable. Retrying shortly.';$('#last-update').textContent=initial?'Offline':'Showing last successful update';$('#network-status').classList.add('offline');$('#network-status').replaceChildren(el('i'),'Offline');}}
  }
  $('#search').addEventListener('input',()=>{clearTimeout(debounce);debounce=setTimeout(load,250);});
  $('#category').addEventListener('change',load);$('#rank').addEventListener('change',load);
  $('#plus').onclick=()=>zoom(1.3);$('#minus').onclick=()=>zoom(1/1.3);$('#reset').onclick=fit;$('#clear-selection').onclick=()=>select(null);
  for(const b of document.querySelectorAll('[data-edge]'))b.onclick=()=>{const type=b.dataset.edge;if(visible.has(type))visible.delete(type);else visible.add(type);b.setAttribute('aria-pressed',String(visible.has(type)));updateFocus();};
  viewport.addEventListener('wheel',e=>{e.preventDefault();const rect=viewport.getBoundingClientRect();zoom(Math.exp(-e.deltaY*.001),e.clientX-rect.left,e.clientY-rect.top);},{passive:false});
  viewport.addEventListener('keydown',e=>{if(e.target!==viewport)return;const steps={ArrowLeft:[40,0],ArrowRight:[-40,0],ArrowUp:[0,40],ArrowDown:[0,-40]};if(steps[e.key]){manual=true;camera.tx+=steps[e.key][0];camera.ty+=steps[e.key][1];transform();}else if(e.key==='+'||e.key==='=')zoom(1.3);else if(e.key==='-')zoom(1/1.3);else if(e.key==='0')fit();else if(e.key==='Escape')select(null);else return;e.preventDefault();});
  viewport.addEventListener('pointerdown',e=>{if(e.target.closest('button,.map-tools')||e.button!==0||drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,tx:camera.tx,ty:camera.ty};viewport.setPointerCapture(e.pointerId);viewport.classList.add('dragging');});
  viewport.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;manual=true;camera.tx=drag.tx+e.clientX-drag.x;camera.ty=drag.ty+e.clientY-drag.y;transform();});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])viewport.addEventListener(event,e=>{if(drag?.id===e.pointerId){drag=null;viewport.classList.remove('dragging');}});
  const resize=()=>{const w=viewport.clientWidth,h=viewport.clientHeight;if(!w||!h)return;paintStars();if(manual&&lastSize.w){camera.tx+=(w-lastSize.w)/2;camera.ty+=(h-lastSize.h)/2;transform();}else fit();lastSize={w,h};};
  new ResizeObserver(resize).observe(viewport);resize();load();setInterval(load,60000);
}
