/* TikuvCAD Professional CAD Workbench — millimetre model, SVG renderer */
(function(root){
'use strict';
var G=root.TikuvCADGeometry;if(!G)return;
var state={tool:'select',items:[],selected:null,pending:[],undo:[],redo:[],zoom:1,pan:{x:0,y:0},seq:1,snap:true,hiddenItems:{},referenceImage:null,calibrationPoints:null};
var el=function(id){return document.getElementById(id);},NS='http://www.w3.org/2000/svg';
function clone(v){return JSON.parse(JSON.stringify(v));}
function snap(){state.undo.push(JSON.stringify(state.items));if(state.undo.length>80)state.undo.shift();state.redo=[];}
function mm(n){return (Math.round(n*10)/10).toFixed(1);}
function svgEl(tag,attrs){var n=document.createElementNS(NS,tag);Object.keys(attrs||{}).forEach(function(k){n.setAttribute(k,attrs[k]);});return n;}
function screenPoint(e){var s=el('cadSvg'),p=s.createSVGPoint();p.x=e.clientX;p.y=e.clientY;var q=p.matrixTransform(s.getScreenCTM().inverse());return G.point(q.x,q.y);}
function pathFor(it){if(!it)return null;if(it.type==='line')return[it.a,it.b];if(it.type==='poly')return it.p;if(it.type==='polygon')return it.p.concat([it.p[0]]);if(it.type==='curve'){var out=[];for(var i=0;i<=60;i++)out.push(G.cubic(it.p[0],it.p[1],it.p[2],it.p[3],i/60));return out;}if(it.type==='bezierPath')return G.flattenBezierPath(it.segments,.05);return null;}
function pathD(it){return it.segments.map(function(s){return s.type==='L'?'L '+s.p1.x+' '+s.p1.y:'C '+s.p1.x+' '+s.p1.y+' '+s.p2.x+' '+s.p2.y+' '+s.p3.x+' '+s.p3.y;}).join(' ');}
function mapBezierPath(it,fn){it.segments.forEach(function(s){if(s.type==='L'){s.p0=fn(s.p0);s.p1=fn(s.p1);}else{s.p0=fn(s.p0);s.p1=fn(s.p1);s.p2=fn(s.p2);s.p3=fn(s.p3);}});}
function itemColor(it,index){
 if(it.id===state.selected)return '#ff665f';
 var palette=['#45d6c5','#f5c451','#72b7ff','#d28cff','#ff9d70','#a6df72','#f18ab6','#91d6df'];
 return palette[index%palette.length];
}
function updateLayers(){
 var box=el('cadLayers');if(!box)return;
 box.innerHTML='';
 if(!state.items.length){var empty=document.createElement('div');empty.className='cad-layer-empty';empty.textContent='Andozani CADga oling yoki detal chizing';box.appendChild(empty);return;}
 var actions=document.createElement('div');actions.className='cad-layer-actions';
 [['Barchasini ko‘rsatish',false],['Barchasini yashirish',true]].forEach(function(action){
  var btn=document.createElement('button');btn.type='button';btn.textContent=action[0];
  btn.addEventListener('click',function(){state.items.forEach(function(it){state.hiddenItems[it.id]=action[1];});draw();});
  actions.appendChild(btn);
 });
 box.appendChild(actions);
 state.items.forEach(function(it,index){
  var row=document.createElement('div');row.className='cad-layer-row'+(it.id===state.selected?' selected':'');
  var visible=document.createElement('input');visible.type='checkbox';visible.checked=!state.hiddenItems[it.id];visible.setAttribute('aria-label','Detalni ko‘rsatish');
  visible.addEventListener('change',function(){state.hiddenItems[it.id]=!visible.checked;draw();});
  var swatch=document.createElement('i');swatch.style.setProperty('--layer-color',itemColor(it,index));
  var name=document.createElement('input');name.type='text';name.maxLength=48;name.className='cad-layer-name';
  name.value=it.label||({line:'Chiziq',curve:'Egri chiziq',bezierPath:'Andoza detali',polygon:'Yopiq detal',poly:'Kontur',point:'Nuqta',notch:'Kertik',grainline:'Tanda chizig‘i'}[it.type]||'Detal');
  name.setAttribute('aria-label','Detal nomi');
  name.addEventListener('change',function(){var value=name.value.trim();if(!value){name.value=it.label||'Detal';return;}snap();it.label=value;draw();});
  var id=document.createElement('small');id.textContent=it.id;
  row.appendChild(visible);row.appendChild(swatch);row.appendChild(name);row.appendChild(id);
  row.addEventListener('click',function(e){if(e.target===visible||e.target===name)return;state.selected=it.id;draw();updateProps();});
  box.appendChild(row);
 });
}
function updateSeamOptions(){['cadSeamA','cadSeamB'].forEach(function(id){var s=el(id),old=s.value;s.innerHTML='';state.items.forEach(function(it){if(pathFor(it)){var o=document.createElement('option');o.value=it.id;o.textContent=it.id+' · '+({line:'Chiziq',poly:'Ochiq kontur',polygon:'Yopiq kontur',curve:'Egri chiziq'}[it.type]||'Detal');s.appendChild(o);}});if(Array.prototype.some.call(s.options,function(o){return o.value===old;}))s.value=old;});}
function checkSeams(){var a=state.items.find(function(it){return it.id===el('cadSeamA').value;}),b=state.items.find(function(it){return it.id===el('cadSeamB').value;}),tol=Number(el('cadSeamTol').value);if(!a||!b||a.id===b.id||!Number.isFinite(tol)||tol<0){el('cadStatus').textContent='Ikki xil chokni va to‘g‘ri ruxsat qiymatini tanlang';return;}function seamLength(it){if(it.type==='curve')return G.cubicLengthAdaptive(it.p[0],it.p[1],it.p[2],it.p[3]);if(it.type==='bezierPath')return G.pathSegmentsLength(it.segments);return G.polylineLength(pathFor(it));}var r=G.compareSeams(seamLength(a),seamLength(b),tol);el('cadStatus').textContent=(r.ok?'CHOKLAR MOS':'CHOKLAR MOS EMAS')+' · 1-chok '+mm(r.lengthA)+' mm · 2-chok '+mm(r.lengthB)+' mm · farq '+mm(r.difference)+' mm · ruxsat '+mm(tol)+' mm';}
function draw(){
 var s=el('cadSvg');if(!s)return;
 s.innerHTML='';
 var defs=svgEl('defs');var pat=svgEl('pattern',{id:'cadGrid',width:'10',height:'10',patternUnits:'userSpaceOnUse'});pat.appendChild(svgEl('path',{d:'M 10 0 L 0 0 0 10',fill:'none',stroke:'#263c50','stroke-width':'.35'}));defs.appendChild(pat);
 var big=svgEl('pattern',{id:'cadBigGrid',width:'100',height:'100',patternUnits:'userSpaceOnUse'});big.appendChild(svgEl('rect',{width:'100',height:'100',fill:'url(#cadGrid)'}));big.appendChild(svgEl('path',{d:'M 100 0 L 0 0 0 100',fill:'none',stroke:'#3b566b','stroke-width':'1'}));defs.appendChild(big);s.appendChild(defs);
 var bg=svgEl('rect',{x:-5000,y:-5000,width:10000,height:10000,fill:'url(#cadBigGrid)'});s.appendChild(bg);
 var group=svgEl('g',{transform:'translate('+state.pan.x+' '+state.pan.y+') scale('+state.zoom+')'});s.appendChild(group);
 if(state.referenceImage){
 var iw=state.referenceImage.widthMm,ih=iw*state.referenceImage.height/state.referenceImage.width;
 var image=svgEl('image',{x:0,y:0,width:iw,height:ih,href:state.referenceImage.data,'xlink:href':state.referenceImage.data,opacity:state.referenceImage.opacity||.35,preserveAspectRatio:'none'});
 image.style.pointerEvents='none';group.appendChild(image);
 }
 state.items.forEach(function(it,index){
  if(state.hiddenItems[it.id])return;
  var a={fill:'none',stroke:itemColor(it,index),'stroke-width':it.id===state.selected?2.2:1.35,'vector-effect':'non-scaling-stroke','data-id':it.id};
  var n;
  if(it.type==='point'){n=svgEl('circle',{cx:it.p.x,cy:it.p.y,r:1.5,fill:'#0f766e',stroke:'#fff','stroke-width':'.5','data-id':it.id});}
  else if(it.type==='line'){n=svgEl('line',Object.assign(a,{x1:it.a.x,y1:it.a.y,x2:it.b.x,y2:it.b.y}));}
  else if(it.type==='curve'){n=svgEl('path',Object.assign(a,{d:'M '+it.p[0].x+' '+it.p[0].y+' C '+it.p[1].x+' '+it.p[1].y+' '+it.p[2].x+' '+it.p[2].y+' '+it.p[3].x+' '+it.p[3].y}));}
  else if(it.type==='bezierPath'){var first=it.segments[0].p0;n=svgEl('path',Object.assign(a,{d:'M '+first.x+' '+first.y+' '+pathD(it)+(it.closed?' Z':'')}));}
  else if(it.type==='poly'){n=svgEl('polyline',Object.assign(a,{points:it.p.map(function(p){return p.x+','+p.y;}).join(' ')}));}
  else if(it.type==='notch'){var a0=it.angle||0,dx=Math.cos(a0)*2.5,dy=Math.sin(a0)*2.5;n=svgEl('line',Object.assign(a,{x1:it.p.x-dy,y1:it.p.y+dx,x2:it.p.x+dy,y2:it.p.y-dx,stroke:'#d97706','stroke-width':'1.6'}));}
  else if(it.type==='grainline'){n=svgEl('g',Object.assign({},a,{fill:'none',stroke:'#0e7490'}));n.appendChild(svgEl('line',{x1:it.a.x,y1:it.a.y,x2:it.b.x,y2:it.b.y,'stroke-width':'1.3'}));var ang=Math.atan2(it.b.y-it.a.y,it.b.x-it.a.x),hx=it.b.x,hy=it.b.y;n.appendChild(svgEl('path',{d:'M '+hx+' '+hy+' l '+(-5*Math.cos(ang-.45))+' '+(-5*Math.sin(ang-.45))+' M '+hx+' '+hy+' l '+(-5*Math.cos(ang+.45))+' '+(-5*Math.sin(ang+.45)),stroke:'#0e7490','stroke-width':'1.3'}));}
  else if(it.type==='polygon'){n=svgEl('polygon',Object.assign(a,{points:it.p.map(function(p){return p.x+','+p.y;}).join(' '),fill:it.id===state.selected?'rgba(224,82,82,.08)':'rgba(15,118,110,.035)'}));}
  if(n){n.style.cursor='pointer';group.appendChild(n);}
 });
 if(state.pending.length){state.pending.forEach(function(p){group.appendChild(svgEl('circle',{cx:p.x,cy:p.y,r:1.7,fill:'#f59e0b'}));});}
 el('cadZoomLabel').textContent=Math.round(state.zoom*100)+'%';updateSeamOptions();updateLayers();
 var info=el('cadSelectionInfo'),sel=state.items.find(function(x){return x.id===state.selected;});
 info.textContent=sel?((sel.pieceName?sel.pieceName+' · ':'')+(sel.edgeName?sel.edgeName+' · ':'')+(sel.edgeId?sel.edgeId+' · ':'')+(sel.type==='line'?'Chiziq':sel.type==='curve'?'Egri chiziq':sel.type==='point'?'Nuqta':sel.type==='notch'?'Kertik':sel.type==='grainline'?'Tanda chizig‘i':sel.type==='polygon'?'Yopiq andoza konturi':'Detal')+' · ID '+sel.id):'Tanlangan detal yo‘q';
}
function updateProps(){var it=state.items.find(function(x){return x.id===state.selected;}),anchor=it?(it.type==='point'||it.type==='notch'?it.p:it.type==='line'||it.type==='grainline'?it.a:it.type==='bezierPath'?it.segments[0].p0:it.p[0]):null;el('cadX').value=anchor?mm(anchor.x):'';el('cadY').value=anchor?mm(anchor.y):'';el('cadLength').textContent=it?(it.type==='line'?mm(G.distance(it.a,it.b))+' mm':it.type==='curve'?mm(G.cubicLengthAdaptive(it.p[0],it.p[1],it.p[2],it.p[3]))+' mm':it.type==='bezierPath'?mm(G.pathSegmentsLength(it.segments))+' mm':it.type==='grainline'?mm(G.distance(it.a,it.b))+' mm':it.type==='polygon'?mm(G.validatePolygon(it.p).perimeter)+' mm · '+mm(Math.abs(G.polygonArea(it.p)))+' mm²':it.type==='poly'?mm(G.polylineLength(it.p))+' mm':'—'):'—';}
function validItem(it){if(!it||typeof it.id!=='string')return false;var pt=function(p){return p&&Number.isFinite(p.x)&&Number.isFinite(p.y);};if(it.type==='point'||it.type==='notch')return pt(it.p);if(it.type==='line'||it.type==='grainline')return pt(it.a)&&pt(it.b);if(it.type==='curve')return Array.isArray(it.p)&&it.p.length===4&&it.p.every(pt);if(it.type==='bezierPath')return Array.isArray(it.segments)&&it.segments.length>0&&it.segments.every(function(s){return s.type==='L'?pt(s.p0)&&pt(s.p1):s.type==='C'?pt(s.p0)&&pt(s.p1)&&pt(s.p2)&&pt(s.p3):false;})&&typeof it.closed==='boolean';if(it.type==='poly'||it.type==='polygon')return Array.isArray(it.p)&&it.p.length>=(it.type==='polygon'?3:2)&&it.p.every(pt);return false;}
function validProject(d){
 if(!d||d.version!==1||d.units!=='mm'||!Array.isArray(d.items))return false;
 var ids={};
 for(var i=0;i<d.items.length;i++){
  var it=d.items[i];if(!validItem(it)||ids[it.id])return false;ids[it.id]=true;
  if(it.type==='line'&&G.distance(it.a,it.b)<G.EPS)return false;
  if(it.type==='grainline'&&G.distance(it.a,it.b)<G.EPS)return false;
  if(it.type==='curve'&&it.p.every(function(p){return G.distance(p,it.p[0])<G.EPS;}))return false;
  if(it.type==='polygon'){try{G.validatePolygon(it.p);}catch(e){return false;}}
  if(it.type==='notch'&&(!Number.isFinite(it.angle)))return false;
 }
 return Number.isInteger(d.seq)&&d.seq>0;
}
function add(it){snap();it.id='D'+state.seq++;state.items.push(it);state.selected=it.id;draw();updateProps();}
function setTool(t){state.tool=t;state.pending=[];document.querySelectorAll('[data-cad-tool]').forEach(function(b){b.classList.toggle('active',b.dataset.cadTool===t);});el('cadStatus').textContent=({select:'Detalni tanlang yoki ko‘chiring',point:'Chizmaga nuqta qo‘ying',notch:'Tanlangan yopiq kontur chetiga kertik qo‘ying',grainline:'Tanda chizig‘i uchun 2 nuqtani belgilang',line:'Boshlanish va tugash nuqtasini bosing',curve:'4 ta nazorat nuqtasini ketma-ket belgilang',measure:'O‘lchash uchun 2 nuqtani belgilang',polygon:'Kontur nuqtalarini belgilang, so‘ng Kontur tugatish tugmasini bosing',offset:'Avval chiziq yoki egri detalni tanlang'})[t]||t;draw();}
function snapped(p){
 if(!state.snap)return p;
 var q=G.point(Math.round(p.x),Math.round(p.y)),targets=[];
 state.items.forEach(function(it){if(it.type==='point'||it.type==='notch')targets.push(it.p);else if(it.type==='line'||it.type==='grainline')targets.push(it.a,it.b);else if(it.type==='bezierPath')G.pathSegmentsPoints(it.segments).forEach(function(v){targets.push(v);});else if(Array.isArray(it.p))it.p.forEach(function(v){targets.push(v);});});
 var near=G.snap(p,targets,2);return near?near.point:q;
}
function hit(e){var t=e.target.closest('[data-id]');return t?t.getAttribute('data-id'):null;}
function onDown(e){if(e.button!==0)return;var p=screenPoint(e);p=G.point((p.x-state.pan.x)/state.zoom,(p.y-state.pan.y)/state.zoom);
 if(state.calibrationPoints){
  state.calibrationPoints.push(p);
  if(state.calibrationPoints.length===2){
   var measured=G.distance(state.calibrationPoints[0],state.calibrationPoints[1]),known=Number(el('cadCalibrationLength').value);
   if(!Number.isFinite(known)||known<=0||measured<1e-6){el('cadStatus').textContent='Kalibrlash uchun uzunlik va ikki nuqtani tekshiring';}
   else{state.referenceImage.widthMm=state.referenceImage.widthMm*known/measured;el('cadImageWidth').value=mm(state.referenceImage.widthMm);el('cadStatus').textContent='Masshtab kalibrlanib saqlandi · '+mm(known)+' mm haqiqiy uzunlik';}
   state.calibrationPoints=null;draw();
  }else el('cadStatus').textContent='Birinchi nuqta belgilandi. Endi ikkinchi uchini bosing.';
  return;
 }
 if(state.tool==='select'){var id=hit(e);if(id){state.selected=id;state.dragStart=p;state.dragOriginal=clone(state.items.find(function(x){return x.id===id;}));state.dragChanged=false;}else{state.selected=null;state.dragPan={x:e.clientX,y:e.clientY,pan:clone(state.pan)};}draw();updateProps();return;}
 p=snapped(p);
 if(state.tool==='point'){add({type:'point',p:p});return;}
 if(state.tool==='line'){state.pending.push(p);if(state.pending.length===2){add({type:'line',a:state.pending[0],b:state.pending[1]});state.pending=[];}draw();return;}
 if(state.tool==='curve'){state.pending.push(p);if(state.pending.length===4){add({type:'curve',p:state.pending.slice()});state.pending=[];}draw();return;}
 if(state.tool==='polygon'){if(state.pending.length>=3&&G.distance(p,state.pending[0])<5){finishPolygon();return;}state.pending.push(p);draw();return;}
 if(state.tool==='notch'){
  var it=state.items.find(function(x){return x.id===state.selected&&(x.type==='polygon'||(x.type==='bezierPath'&&x.closed));});
  if(!it){el('cadStatus').textContent='Kertik uchun yopiq andoza konturini tanlang';return;}
  var pts=[];
  if(it.type==='polygon')pts=it.p.slice();
  else pts=G.flattenBezierPath(it.segments,.05);
  if(pts.length>2&&G.distance(pts[0],pts[pts.length-1])<G.EPS)pts.pop();
  var best=null;
  for(var k=0;k<pts.length;k++){var a=pts[k],b=pts[(k+1)%pts.length],pr=G.projectPoint(p,a,b,true);if(!best||pr.distance<best.distance)best={distance:pr.distance,point:pr.point,edge:k,a:a,b:b};}
  if(!best||best.distance>8){el('cadStatus').textContent='Kontur chetiga yaqinroq bosing';return;}
  add({type:'notch',p:best.point,angle:Math.atan2(best.b.y-best.a.y,best.b.x-best.a.x),parentPieceId:it.id});
  el('cadStatus').textContent='Kertik egri konturga joylashtirildi';return;
 }
 if(state.tool==='grainline'){state.pending.push(p);if(state.pending.length===2){var owner=state.items.find(function(x){return x.id===state.selected&&(x.type==='polygon'||(x.type==='bezierPath'&&x.closed));});add({type:'grainline',a:state.pending[0],b:state.pending[1],parentPieceId:owner?owner.id:null});state.pending=[];}draw();return;}
 if(state.tool==='measure'){state.pending.push(p);if(state.pending.length===2){var d=G.distance(state.pending[0],state.pending[1]);el('cadStatus').textContent='Masofa: '+mm(d)+' mm ('+mm(d/10)+' sm)';state.pending=[];}draw();return;}
}
function onMove(e){if(state.tool!=='select')return;if(state.dragStart&&state.selected){var p=screenPoint(e);p=G.point((p.x-state.pan.x)/state.zoom,(p.y-state.pan.y)/state.zoom);var dx=p.x-state.dragStart.x,dy=p.y-state.dragStart.y,it=state.items.find(function(x){return x.id===state.selected;});if(it){if(!state.dragChanged&&(Math.abs(dx)+Math.abs(dy)>.15)){state.undo.push(JSON.stringify(state.items.map(function(x){return x.id===it.id?state.dragOriginal:x;})));if(state.undo.length>80)state.undo.shift();state.redo=[];state.dragChanged=true;}if(state.dragChanged){if(it.type==='point')it.p=G.add(state.dragOriginal.p,G.point(dx,dy));else if(it.type==='line'||it.type==='grainline'){it.a=G.add(state.dragOriginal.a,G.point(dx,dy));it.b=G.add(state.dragOriginal.b,G.point(dx,dy));}else if(it.type==='notch')it.p=G.add(state.dragOriginal.p,G.point(dx,dy));else if(it.type==='bezierPath')mapBezierPath(it,function(q){return G.add(q,G.point(dx,dy));});else it.p=state.dragOriginal.p.map(function(q){return G.add(q,G.point(dx,dy));});draw();updateProps();}}}else if(state.dragPan){state.pan.x=state.dragPan.pan.x+(e.clientX-state.dragPan.x);state.pan.y=state.dragPan.pan.y+(e.clientY-state.dragPan.y);draw();}}
function onUp(){if(state.dragStart){state.dragStart=null;state.dragOriginal=null;state.dragChanged=false;}state.dragPan=null;}
function finishPolygon(){if(state.pending.length<3){el('cadStatus').textContent='Yopiq kontur uchun kamida 3 nuqta kerak';return;}try{G.validatePolygon(state.pending);add({type:'polygon',p:state.pending.slice()});state.pending=[];setTool('select');el('cadStatus').textContent='Yopiq kontur yaratildi';}catch(e){el('cadStatus').textContent=e.message;}}
function offset(){var it=state.items.find(function(x){return x.id===state.selected;});if(!it||!(it.type==='line'||it.type==='poly'||it.type==='polygon'||it.type==='bezierPath')){el('cadStatus').textContent='Offset uchun chiziq yoki kontur tanlang';return;}var v=Number(el('cadOffset').value);if(!Number.isFinite(v)||!v){el('cadStatus').textContent='Offset masofasini mm da kiriting';return;}try{var closed=it.type==='polygon'||(it.type==='bezierPath'&&it.closed),out;if(it.type==='bezierPath'){var curveOffset=G.offsetBezierPath(it.segments,v,closed,.05);out=curveOffset.points;closed=curveOffset.closed;}else{var pts=it.type==='line'?[it.a,it.b]:it.p;pts=pts.filter(function(p,i){return !i||G.distance(p,pts[i-1])>G.EPS;});if(closed&&pts.length>2&&G.distance(pts[0],pts[pts.length-1])<G.EPS)pts.pop();out=closed?G.offsetPolygon(pts,v):G.offsetPolyline(pts,v);}if(closed){G.validatePolygon(out);add({type:'polygon',p:out,label:(it.label||'Detal')+' · chok haqi'});}else add({type:'poly',p:out,label:(it.label||'Chiziq')+' · offset'});el('cadStatus').textContent='Offset yaratildi: '+mm(v)+' mm. Egri kontur 0.05 mm nazoratli aniqlikda hisoblandi.';}catch(err){el('cadStatus').textContent='Offset xatosi: '+err.message;}}
function selectedAnchor(it){return it.type==='point'||it.type==='notch'?it.p:it.type==='line'||it.type==='grainline'?it.a:it.type==='bezierPath'?it.segments[0].p0:it.p[0];}
function transformSelected(kind,value){
 var it=state.items.find(function(x){return x.id===state.selected;});
 if(!it){el('cadStatus').textContent='Avval o‘zgartiriladigan detalni tanlang';return;}
 var angle=kind==='rotate'?Number(value)*Math.PI/180:0;
 if(kind==='rotate'&&!Number.isFinite(angle)){el('cadStatus').textContent='Burish burchagini to‘g‘ri kiriting';return;}
 if(kind==='rotate'&&Math.abs(angle)<1e-10){el('cadStatus').textContent='Burish burchagi nol bo‘lmasligi kerak';return;}
 snap();
 var c=selectedAnchor(it);
 function pointTransform(p){
  if(kind==='rotate')return G.rotatePoint(p,c,Number(value));
  return G.mirrorPoint(p,c,kind==='mirrorX'?'x':'y');
 }
 if(it.type==='point'||it.type==='notch')it.p=pointTransform(it.p);
 else if(it.type==='line'||it.type==='grainline'){it.a=pointTransform(it.a);it.b=pointTransform(it.b);}
 else if(it.type==='bezierPath')mapBezierPath(it,pointTransform);else it.p=it.p.map(pointTransform);
 if(it.type==='notch'){if(kind==='rotate')it.angle+=angle;else if(kind==='mirrorX')it.angle=-it.angle;else it.angle=Math.PI-it.angle;}
 draw();updateProps();
 el('cadStatus').textContent=kind==='rotate'?'Detal '+mm(Number(value))+'° ga burildi':kind==='mirrorX'?'Detal X o‘qi bo‘yicha akslantirildi':'Detal Y o‘qi bo‘yicha akslantirildi';
}
function undo(){if(!state.undo.length)return;state.redo.push(JSON.stringify(state.items));state.items=JSON.parse(state.undo.pop());state.selected=null;draw();updateProps();}
function redo(){if(!state.redo.length)return;state.undo.push(JSON.stringify(state.items));state.items=JSON.parse(state.redo.pop());draw();updateProps();}
function exportSvg(){
 var pts=[];
 state.items.forEach(function(it){if(it.type==='point'||it.type==='notch')pts.push(it.p);else if(it.type==='line'||it.type==='grainline')pts.push(it.a,it.b);else if(it.type==='bezierPath')pts=pts.concat(G.pathSegmentsPoints(it.segments));else if(it.p)pts=pts.concat(it.p);});
 if(!pts.length){el('cadStatus').textContent='Eksport uchun chizma yo‘q';return;}
 var b=G.bounds(pts),pad=5,x=b.x-pad,y=b.y-pad,w=Math.max(1,b.width+pad*2),h=Math.max(1,b.height+pad*2);
 var body=[];
 state.items.forEach(function(it){
  if(it.type==='point')body.push('<circle cx="'+it.p.x+'" cy="'+it.p.y+'" r="1.2" fill="#0f766e"/>');
  else if(it.type==='line')body.push('<line x1="'+it.a.x+'" y1="'+it.a.y+'" x2="'+it.b.x+'" y2="'+it.b.y+'" class="kontur"/>');
  else if(it.type==='curve')body.push('<path d="M '+it.p[0].x+' '+it.p[0].y+' C '+it.p[1].x+' '+it.p[1].y+' '+it.p[2].x+' '+it.p[2].y+' '+it.p[3].x+' '+it.p[3].y+'" class="kontur"/>');else if(it.type==='bezierPath'){var first=it.segments[0].p0;body.push('<path d="M '+first.x+' '+first.y+' '+pathD(it)+(it.closed?' Z':'')+'" class="kontur"/>');}
  else if(it.type==='poly'||it.type==='polygon')body.push('<'+(it.type==='polygon'?'polygon':'polyline')+' points="'+it.p.map(function(p){return p.x+','+p.y;}).join(' ')+'" class="kontur"/>');
  else if(it.type==='notch'){var dx=Math.cos(it.angle||0)*2.5,dy=Math.sin(it.angle||0)*2.5;body.push('<line x1="'+(it.p.x-dy)+'" y1="'+(it.p.y+dx)+'" x2="'+(it.p.x+dy)+'" y2="'+(it.p.y-dx)+'" class="kertik"/>');}
  else if(it.type==='grainline'){var a=Math.atan2(it.b.y-it.a.y,it.b.x-it.a.x);body.push('<line x1="'+it.a.x+'" y1="'+it.a.y+'" x2="'+it.b.x+'" y2="'+it.b.y+'" class="tanda"/>');body.push('<path d="M '+it.b.x+' '+it.b.y+' l '+(-5*Math.cos(a-.45))+' '+(-5*Math.sin(a-.45))+' M '+it.b.x+' '+it.b.y+' l '+(-5*Math.cos(a+.45))+' '+(-5*Math.sin(a+.45))+'" class="tanda"/>');}
 });
 var xml='<svg xmlns="'+NS+'" width="'+w+'mm" height="'+h+'mm" viewBox="'+x+' '+y+' '+w+' '+h+'"><title>TikuvCAD chizmasi — haqiqiy millimetr masshtabi</title><style>.kontur{fill:none;stroke:#142f35;stroke-width:.35;stroke-linejoin:round}.kertik{stroke:#d97706;stroke-width:.45}.tanda{fill:none;stroke:#0e7490;stroke-width:.35}</style>'+body.join('')+'</svg>';
 var blob=new Blob([xml],{type:'image/svg+xml'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='tikuvcad-1-1-mm.svg';a.click();setTimeout(function(){URL.revokeObjectURL(url);},1000);el('cadStatus').textContent='SVG eksport qilindi · 1:1 mm o‘lcham; chop etishda 100% tanlang';
}

function importPatternSvg(svgText,label){
 if(typeof svgText!=='string'||svgText.indexOf('<svg')<0)throw Error('Andoza SVG topilmadi');
 var parsed=new DOMParser().parseFromString(svgText,'image/svg+xml');
 if(parsed.querySelector('parsererror'))throw Error('Andoza fayli noto‘g‘ri');
 var source=parsed.documentElement,live=document.importNode(source,true);
 live.style.position='absolute';live.style.left='-10000px';live.style.top='-10000px';live.style.width='1000px';live.style.height='1000px';
 document.body.appendChild(live);
 try{
  var next=[],rootScreen=live.getScreenCTM();
  if(!rootScreen)throw Error('SVG koordinata tizimi aniqlanmadi');
  var screenToRoot=rootScreen.inverse();
  function rootPoint(node,x,y){
   var screen=node.getScreenCTM();if(!screen)throw Error('Detal koordinatasi aniqlanmadi');
   var p=live.createSVGPoint();p.x=x;p.y=y;
   var q=p.matrixTransform(screen).matrixTransform(screenToRoot);
   if(!Number.isFinite(q.x)||!Number.isFinite(q.y))throw Error('Andoza koordinatasi noto‘g‘ri');
   return G.point(Math.round(q.x*1000)/100,Math.round(q.y*1000)/100);
  }
  var paths=live.querySelectorAll('path.edge');
  paths.forEach(function(path,index){
   var d=(path.getAttribute('d')||'').trim(),closed=/z$/i.test(d),segments;
   try{segments=G.parseSvgPath(d);}catch(err){throw Error('Detal '+(index+1)+' egri chizig‘i o‘qilmadi: '+err.message);}
   function transform(p){return rootPoint(path,p.x,p.y);}
   segments.forEach(function(seg){if(seg.type==='L'){seg.p0=transform(seg.p0);seg.p1=transform(seg.p1);}else{seg.p0=transform(seg.p0);seg.p1=transform(seg.p1);seg.p2=transform(seg.p2);seg.p3=transform(seg.p3);}});
   if(segments.length){var pieceName=path.getAttribute('data-piece-name')||(path.closest('[data-piece-name]')&&path.closest('[data-piece-name]').getAttribute('data-piece-name'))||('Detal '+(index+1)),edgeId=path.getAttribute('data-edge-id')||('IMPORTED_EDGE_'+(index+1)),edgeName=path.getAttribute('data-edge-name')||'Tashqi kontur';var item={type:'bezierPath',segments:segments,closed:closed,label:pieceName+' · '+edgeName,pieceIndex:index,pieceName:pieceName,edgeId:edgeId,edgeName:edgeName};if(closed){try{var validationPoints=G.cleanContourPoints(pathFor(item),0.01);G.validatePolygon(validationPoints);}catch(validationError){throw Error('Detal '+(index+1)+' konturi yaroqsiz: '+validationError.message);}}next.push(item);}
  });
  live.querySelectorAll('line.grain').forEach(function(line){
   var a=rootPoint(line,Number(line.getAttribute('x1')),Number(line.getAttribute('y1')));
   var b=rootPoint(line,Number(line.getAttribute('x2')),Number(line.getAttribute('y2')));
   if(G.distance(a,b)>G.EPS)next.push({type:'grainline',a:a,b:b});
  });
  if(!next.some(function(x){return x.type==='bezierPath'&&x.closed;}))throw Error('Yopiq detal konturi topilmadi');
  if(next.some(function(it){return !validItem(it);}))throw Error('Import geometriyasida xato bor');
 }finally{live.remove();}
 snap();next.forEach(function(it){it.id='D'+state.seq++;state.items.push(it);});
 state.selected=next.find(function(x){return x.type==='bezierPath';}).id;
 draw();updateProps();el('cadStatus').textContent=next.filter(function(x){return x.type==='bezierPath';}).length+' ta andoza detali CADga olindi · har detal alohida rangda · o‘lchov cm → mm (×10)';
}
function getClosedContours(){var out=[];state.items.forEach(function(it){if((it.type==='bezierPath'&&it.closed)||it.type==='polygon'){var pts=pathFor(it);if(!pts||pts.length<3)return;var clean=G.cleanContourPoints(pts,.01);G.validatePolygon(clean);out.push({name:String(it.pieceName||it.label||it.id||('Detal '+(out.length+1))),quantity:1,grainline:'fixed',allowRotate:false,contour:clean.map(function(p){return{x:Number(p.x.toFixed(3)),y:Number(p.y.toFixed(3))};})});}});return out;}
root.TikuvCADCAD={importPatternSvg:importPatternSvg,getClosedContours:getClosedContours,getItems:function(){return clone(state.items);}};

function save(){var data=JSON.stringify({version:1,units:'mm',items:state.items,seq:state.seq,referenceImage:state.referenceImage},null,2);localStorage.setItem('tikuvcad.cad.v1',data);el('cadStatus').textContent='Loyiha qurilmada saqlandi';}
function exportDxf(){
 if(!state.items.length){el('cadStatus').textContent='DXF eksporti uchun chizma yo‘q';return;}
 try{
  var dxf=G.toDxf(state.items),blob=new Blob([dxf],{type:'application/dxf'}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='tikuvcad-1-1-mm.dxf';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},1000);
  el('cadStatus').textContent='DXF R2000 eksport qilindi · birlik millimetr · Bezier egri chiziqlar SPLINE sifatida saqlandi';
 }catch(e){el('cadStatus').textContent='DXF eksport xatosi: '+e.message;}
}
function exportProject(){var data=JSON.stringify({version:1,units:'mm',items:state.items,seq:state.seq,referenceImage:state.referenceImage},null,2),blob=new Blob([data],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='tikuvcad-loyiha.json';a.click();URL.revokeObjectURL(a.href);}
function openFile(file){var r=new FileReader();r.onload=function(){try{var d=JSON.parse(r.result);if(!validProject(d))throw Error('Loyiha formati, detal raqamlari yoki geometriya qiymatlari noto‘g‘ri');snap();state.items=d.items;state.hiddenItems={};state.referenceImage=d.referenceImage||null;state.seq=d.seq||state.items.length+1;state.selected=null;draw();updateProps();el('cadStatus').textContent='Loyiha ochildi';}catch(e){el('cadStatus').textContent='Fayl ochilmadi: '+e.message;}};r.readAsText(file);}
function init(){if(!el('cadSvg'))return;var saved;try{saved=JSON.parse(localStorage.getItem('tikuvcad.cad.v1')||'null');if(validProject(saved)){state.items=saved.items;state.seq=saved.seq||1;}}catch(e){}
 document.querySelectorAll('[data-cad-tool]').forEach(function(b){b.addEventListener('click',function(){setTool(b.dataset.cadTool);});});
 el('cadImageFile').onchange=function(e){
 var file=e.target.files&&e.target.files[0];if(!file)return;
 if(!/^image\/(png|jpeg|webp)$/.test(file.type)){el('cadStatus').textContent='PNG, JPG yoki WEBP rasm tanlang';e.target.value='';return;}
 var reader=new FileReader();reader.onload=function(){
  var img=new Image();img.onload=function(){
   var width=Number(el('cadImageWidth').value);
   if(!Number.isFinite(width)||width<10||width>2000){el('cadStatus').textContent='Rasm eni 10–2000 mm oralig‘ida bo‘lsin';return;}
   state.referenceImage={data:reader.result,width:img.naturalWidth,height:img.naturalHeight,widthMm:width,opacity:Number(el('cadImageOpacity').value)/100};
   draw();el('cadStatus').textContent='Andoza rasmi fon sifatida qo‘shildi · eni '+mm(width)+' mm. Ustidan CAD chiziqlarini chizing; DXFga fon rasmi kirmaydi.';
  };img.onerror=function(){el('cadStatus').textContent='Rasm ochilmadi';};img.src=reader.result;
 };reader.readAsDataURL(file);e.target.value='';
 };
 el('cadImportImage').onclick=function(){el('cadImageFile').click();};
 el('cadCalibrateImage').onclick=function(){
  if(!state.referenceImage){el('cadStatus').textContent='Avval andoza rasmini yuklang';return;}
  var known=Number(el('cadCalibrationLength').value);
  if(!Number.isFinite(known)||known<=0||known>2000){el('cadStatus').textContent='Haqiqiy uzunlikni 1–2000 mm oralig‘ida kiriting';return;}
  state.calibrationPoints=[];el('cadStatus').textContent='Rasmda uzunligi ma’lum bo‘lgan masofaning birinchi uchini bosing.';
 };
 el('cadImageOpacity').oninput=function(){if(state.referenceImage){state.referenceImage.opacity=Number(this.value)/100;draw();}};
 el('cadImageRemove').onclick=function(){state.referenceImage=null;draw();el('cadStatus').textContent='Fon rasmi olib tashlandi';};
 el('cadSvg').addEventListener('pointerdown',onDown);el('cadSvg').addEventListener('pointermove',onMove);window.addEventListener('pointerup',onUp);
 el('cadSeamCheck').onclick=checkSeams;el('cadFinishPoly').onclick=finishPolygon;el('cadSnap').onclick=function(){state.snap=!state.snap;el('cadSnap').classList.toggle('active',state.snap);el('cadStatus').textContent=state.snap?'Snap yoqilgan · 1 mm panjara':'Snap o‘chirilgan';};el('cadUndo').onclick=undo;el('cadRedo').onclick=redo;el('cadOffsetBtn').onclick=offset;el('cadRotate').onclick=function(){transformSelected('rotate',el('cadRotateAngle').value);};el('cadMirrorX').onclick=function(){transformSelected('mirrorX');};el('cadMirrorY').onclick=function(){transformSelected('mirrorY');};el('cadSave').onclick=save;el('cadExport').onclick=exportSvg;el('cadExportDxf').onclick=exportDxf;el('cadProject').onclick=exportProject;el('cadOpen').onclick=function(){el('cadFile').click();};el('cadFile').onchange=function(e){if(e.target.files[0])openFile(e.target.files[0]);e.target.value='';};
 el('cadZoomIn').onclick=function(){state.zoom=Math.min(8,state.zoom*1.2);draw();};el('cadZoomOut').onclick=function(){state.zoom=Math.max(.2,state.zoom/1.2);draw();};el('cadFit').onclick=function(){state.zoom=1;state.pan={x:0,y:0};draw();};
 el('cadDelete').onclick=function(){if(!state.selected)return;snap();state.hiddenItems[state.selected]=false;state.items=state.items.filter(function(x){return x.id!==state.selected;});state.selected=null;draw();updateProps();};
 el('cadClear').onclick=function(){if(!state.items.length)return;snap();state.items=[];state.hiddenItems={};state.selected=null;draw();updateProps();};
 el('cadApplyXY').onclick=function(){var it=state.items.find(function(x){return x.id===state.selected;});if(!it)return;var x=Number(el('cadX').value),y=Number(el('cadY').value);if(!Number.isFinite(x)||!Number.isFinite(y))return;snap();var old=it.type==='point'||it.type==='notch'?it.p:it.type==='line'||it.type==='grainline'?it.a:it.type==='bezierPath'?it.segments[0].p0:it.p[0],dx=x-old.x,dy=y-old.y;if(it.type==='point')it.p=G.point(x,y);else if(it.type==='line'||it.type==='grainline'){it.a=G.point(x,y);it.b=G.add(it.b,G.point(dx,dy));}else if(it.type==='notch')it.p=G.point(x,y);else if(it.type==='bezierPath')mapBezierPath(it,function(p){return G.add(p,G.point(dx,dy));});else it.p=it.p.map(function(p){return G.add(p,G.point(dx,dy));});draw();updateProps();};
 el('cadSnap').classList.toggle('active',state.snap);setTool('select');draw();updateProps();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})(window);
