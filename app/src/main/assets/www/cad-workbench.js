/* TikuvCAD Professional CAD Workbench — millimetre model, SVG renderer */
(function(root){
'use strict';
var G=root.TikuvCADGeometry;if(!G)return;var PM=root.TikuvCADPieceModel;
var state={tool:'select',items:[],selected:null,pending:[],undo:[],redo:[],zoom:1,pan:{x:0,y:0},seq:1,snap:true,hiddenItems:{},hiddenLayers:{},referenceImage:null,annotations:[],layers:[],pieces:[],activeLayer:'KONTUR',calibrationPoints:null,dartPickMode:null,dartDraft:null};
var el=function(id){return document.getElementById(id);},NS='http://www.w3.org/2000/svg';
function clone(v){return JSON.parse(JSON.stringify(v));}
function snapshot(){return JSON.stringify({items:state.items,pieces:state.pieces});}
function restoreSnapshot(raw){var value=JSON.parse(raw);if(Array.isArray(value)){state.items=value;}else{state.items=value.items||[];state.pieces=value.pieces||[];}}
function snap(){state.undo.push(snapshot());if(state.undo.length>80)state.undo.shift();state.redo=[];}
function mm(n){return (Math.round(n*10)/10).toFixed(1);}
function svgEl(tag,attrs){var n=document.createElementNS(NS,tag);Object.keys(attrs||{}).forEach(function(k){n.setAttribute(k,attrs[k]);});return n;}
function screenPoint(e){var s=el('cadSvg'),p=s.createSVGPoint();p.x=e.clientX;p.y=e.clientY;var q=p.matrixTransform(s.getScreenCTM().inverse());return G.point(q.x,q.y);}
function pathFor(it){if(!it)return null;if(it.type==='line')return[it.a,it.b];if(it.type==='poly')return it.p;if(it.type==='polygon')return it.p.concat([it.p[0]]);if(it.type==='curve'){var out=[];for(var i=0;i<=60;i++)out.push(G.cubic(it.p[0],it.p[1],it.p[2],it.p[3],i/60));return out;}if(it.type==='bezierPath')return G.flattenBezierPath(it.segments,.05);return null;}
function pathD(it){return it.segments.map(function(s){return s.type==='L'?'L '+s.p1.x+' '+s.p1.y:'C '+s.p1.x+' '+s.p1.y+' '+s.p2.x+' '+s.p2.y+' '+s.p3.x+' '+s.p3.y;}).join(' ');}
function mapBezierPath(it,fn){it.segments.forEach(function(s){if(s.type==='L'){s.p0=fn(s.p0);s.p1=fn(s.p1);}else{s.p0=fn(s.p0);s.p1=fn(s.p1);s.p2=fn(s.p2);s.p3=fn(s.p3);}});}
function layerRecord(name){
 name=String(name||'0');var found=state.layers.find(function(l){return (typeof l==='string'?l:l&&l.name)===name;});
 if(found&&typeof found==='object')return found;
 if(found&&typeof found==='string'){var at=state.layers.indexOf(found),converted={name:found,color:7,linetype:'CONTINUOUS',visible:true};state.layers[at]=converted;return converted;}
 var rec={name:name,color:7,linetype:'CONTINUOUS',visible:true,locked:false};state.layers.push(rec);return rec;
}
function layerIsHidden(name){if(state.hiddenLayers[name]===true)return true;var rec=state.layers.find(function(l){return (typeof l==='string'?l:l&&l.name)===name;});return !!(rec&&typeof rec==='object'&&rec.visible===false);}
function layerIsLocked(name){var rec=state.layers.find(function(l){return (typeof l==='string'?l:l&&l.name)===name;});return !!(rec&&typeof rec==='object'&&rec.locked===true);}
function selectedItem(){return state.items.find(function(x){return x.id===state.selected;});}
function ensureLayerEditable(it){if(it&&layerIsLocked(it.layer||'KONTUR')){el('cadStatus').textContent='Bu detal qulflangan qatlamda. Avval qatlam qulfini oching.';return false;}return true;}
function renameLayer(oldName,newName){newName=String(newName||'').trim();if(!newName||newName.length>48||/[\\\/\0]/.test(newName)||layerNames().some(function(n){return n===newName&&n!==oldName;}))return false;var rec=layerRecord(oldName);rec.name=newName;if(state.activeLayer===oldName)state.activeLayer=newName;state.items.forEach(function(it){if((it.layer||'KONTUR')===oldName)it.layer=newName;});state.annotations.forEach(function(a){if((a.layer||'0')===oldName)a.layer=newName;});if(state.hiddenLayers[oldName]!==undefined){state.hiddenLayers[newName]=state.hiddenLayers[oldName];delete state.hiddenLayers[oldName];}return true;}
function deleteLayer(name){if(state.items.some(function(it){return (it.layer||'KONTUR')===name;})||state.annotations.some(function(a){return (a.layer||'0')===name;}))return false;state.layers=state.layers.filter(function(l){return (typeof l==='string'?l:l&&l.name)!==name;});delete state.hiddenLayers[name];if(state.activeLayer===name)state.activeLayer=layerNames()[0]||'KONTUR';return true;}
function linetypeDash(name){return name==='DASHED'?'6 3':name==='DASHDOT'?'6 2 1 2':name==='DOTTED'?'1 2':null;}
function layerNames(){var names=(state.layers||[]).map(function(l){return typeof l==='string'?l:l&&l.name;}).filter(Boolean);state.items.forEach(function(it){names.push(it.layer||'KONTUR');});state.annotations.forEach(function(a){names.push(a.layer||'0');});return Array.from(new Set(names.length?names:['KONTUR']));}
function updateLayers(){
 var box=el('cadLayers');if(!box)return;box.innerHTML='';
 var addRow=document.createElement('div');addRow.className='cad-layer-actions';
 var currentLabel=document.createElement('label');currentLabel.textContent='Joriy qatlam ';var current=document.createElement('select');current.setAttribute('aria-label','Yangi chizma uchun joriy qatlam');layerNames().forEach(function(n){var opt=document.createElement('option');opt.value=n;opt.textContent=n;current.appendChild(opt);});if(!layerNames().includes(state.activeLayer)||layerIsLocked(state.activeLayer))state.activeLayer=layerNames().find(function(n){return !layerIsLocked(n)&&!layerIsHidden(n);})||'KONTUR';current.value=state.activeLayer;current.addEventListener('change',function(){if(layerIsLocked(current.value)||layerIsHidden(current.value)){el('cadStatus').textContent='Yashirin yoki qulflangan qatlamni joriy qilib bo‘lmaydi';current.value=state.activeLayer;return;}state.activeLayer=current.value;el('cadStatus').textContent='Joriy qatlam: '+state.activeLayer;});currentLabel.appendChild(current);box.appendChild(currentLabel);var newName=document.createElement('input');newName.type='text';newName.maxLength=48;newName.placeholder='Yangi qatlam nomi';newName.setAttribute('aria-label','Yangi qatlam nomi');
 var addBtn=document.createElement('button');addBtn.type='button';addBtn.textContent='Qatlam +';
 addBtn.addEventListener('click',function(){var name=newName.value.trim();if(!name){newName.focus();return;}if(layerNames().indexOf(name)>=0){el('cadStatus').textContent='Bunday qatlam allaqachon bor';return;}state.layers.push({name:name,color:7,linetype:'CONTINUOUS',visible:true,locked:false});newName.value='';draw();el('cadStatus').textContent='Yangi qatlam yaratildi: '+name;});
 addRow.appendChild(newName);addRow.appendChild(addBtn);box.appendChild(addRow);
 var allActions=document.createElement('div');allActions.className='cad-layer-actions';
 [['Hammasini ko‘rsatish',false],['Hammasini yashirish',true]].forEach(function(action){var btn=document.createElement('button');btn.type='button';btn.textContent=action[0];btn.addEventListener('click',function(){layerNames().forEach(function(name){state.hiddenLayers[name]=action[1];layerRecord(name).visible=!action[1];});draw();});allActions.appendChild(btn);});box.appendChild(allActions);
 var names=layerNames();
 if(!state.items.length&&!state.annotations.length&&!names.length){var empty=document.createElement('div');empty.className='cad-layer-empty';empty.textContent='Andozani CADga oling yoki detal chizing';box.appendChild(empty);return;}
 names.forEach(function(name,index){var rec=layerRecord(name);var row=document.createElement('div');row.className='cad-layer-row';
  var visible=document.createElement('input');visible.type='checkbox';visible.checked=!layerIsHidden(name);visible.setAttribute('aria-label',name+' qatlamini ko‘rsatish');visible.addEventListener('change',function(){state.hiddenLayers[name]=!visible.checked;rec.visible=visible.checked;draw();});
  var swatch=document.createElement('i');swatch.className='cad-layer-swatch';swatch.style.setProperty('--layer-color',aciColor(rec.color,index));
  var title=document.createElement('span');title.className='cad-layer-name';title.textContent=name;title.title=name;
  var count=document.createElement('small');count.textContent=String(state.items.filter(function(it){return (it.layer||'KONTUR')===name;}).length+state.annotations.filter(function(a){return (a.layer||'0')===name;}).length);
  var lock=document.createElement('input');lock.type='checkbox';lock.checked=rec.locked===true;lock.title='Qatlamni qulflash';lock.setAttribute('aria-label',name+' qatlamini qulflash');lock.addEventListener('change',function(){rec.locked=lock.checked;draw();el('cadStatus').textContent=name+(lock.checked?' qulflandi':' qulfi ochildi');});
  var color=document.createElement('select');color.title='DXF ACI rangini tanlash';color.setAttribute('aria-label',name+' rangi');[{v:1,t:'Qizil'},{v:2,t:'Sariq'},{v:3,t:'Yashil'},{v:4,t:'Havorang'},{v:5,t:'Ko‘k'},{v:6,t:'Binafsha'},{v:7,t:'Oq'},{v:8,t:'Kulrang'},{v:30,t:'To‘q sariq'}].forEach(function(c){var o=document.createElement('option');o.value=c.v;o.textContent=c.t;color.appendChild(o);});color.value=String(rec.color||7);color.addEventListener('change',function(){rec.color=Number(color.value);draw();});
  var lt=document.createElement('select');lt.title='Chiziq turi';lt.setAttribute('aria-label',name+' chiziq turi');['CONTINUOUS','DASHED','DOTTED','DASHDOT'].forEach(function(v){var o=document.createElement('option');o.value=v;o.textContent=v;lt.appendChild(o);});lt.value=rec.linetype||'CONTINUOUS';lt.addEventListener('change',function(){rec.linetype=lt.value;draw();});
  var assign=document.createElement('button');assign.type='button';assign.textContent='Biriktir';assign.title='Tanlangan detalni shu qatlamga o‘tkazish';assign.disabled=!state.selected||layerIsLocked(name);assign.addEventListener('click',function(){var it=selectedItem();if(!it||!ensureLayerEditable(it)||layerIsLocked(name))return;snap();it.layer=name;draw();el('cadStatus').textContent='Tanlangan detal '+name+' qatlamiga o‘tkazildi';});
  var rename=document.createElement('button');rename.type='button';rename.textContent='Nom';rename.title='Qatlam nomini o‘zgartirish';rename.addEventListener('click',function(){var value=window.prompt('Yangi qatlam nomi:',name);if(value===null)return;if(!renameLayer(name,value)){el('cadStatus').textContent='Yangi nom bo‘sh, takroriy yoki yaroqsiz';return;}draw();el('cadStatus').textContent='Qatlam nomi o‘zgartirildi';});
  var remove=document.createElement('button');remove.type='button';remove.textContent='O‘chirish';remove.title='Faqat bo‘sh qatlamni o‘chirish';remove.disabled=count.textContent!=='0';remove.addEventListener('click',function(){if(!deleteLayer(name)){el('cadStatus').textContent='Qatlamda obyekt bor. Avval obyektlarni boshqa qatlamga o‘tkazing.';return;}draw();el('cadStatus').textContent='Bo‘sh qatlam o‘chirildi: '+name;});
  row.appendChild(visible);row.appendChild(swatch);row.appendChild(title);row.appendChild(count);row.appendChild(lock);row.appendChild(color);row.appendChild(lt);row.appendChild(assign);row.appendChild(rename);row.appendChild(remove);box.appendChild(row);
 });
}
function aciColor(value,index){var n=Math.abs(Number(value)||0);var map={1:'#ff4040',2:'#ffff40',3:'#40ff40',4:'#40ffff',5:'#4040ff',6:'#ff40ff',7:'#f2f2f2',8:'#808080',9:'#b0b0b0',30:'#ff9f40'};return map[n]||['#45d6c5','#f5c451','#72b7ff','#d28cff','#ff9d70','#a6df72'][index%6];}
function itemColor(it,index){if(it.id===state.selected)return '#ff665f';var layer=state.layers.find(function(l){return (typeof l==='string'?l:l&&l.name)===(it.layer||'KONTUR');});return layer&&typeof layer==='object'?aciColor(layer.color,index):['#45d6c5','#f5c451','#72b7ff','#d28cff','#ff9d70','#a6df72'][index%6];}

function updateSeamOptions(){['cadSeamA','cadSeamB'].forEach(function(id){var s=el(id),old=s.value;s.innerHTML='';state.items.forEach(function(it){if(pathFor(it)){var o=document.createElement('option');o.value=it.id;o.textContent=it.id+' · '+({line:'Chiziq',poly:'Ochiq kontur',polygon:'Yopiq kontur',curve:'Egri chiziq',bezierPath:'Bezier kontur'}[it.type]||'Detal');s.appendChild(o);}});if(Array.prototype.some.call(s.options,function(o){return o.value===old;}))s.value=old;});}
function auditSelectedNotches(){var piece=state.items.find(function(it){return it.id===state.selected&&(it.type==='polygon'||(it.type==='bezierPath'&&it.closed));});var out=el('cadNotchResult');if(!piece){out.textContent='Avval yopiq andoza detalini tanlang.';return;}var spacing=Number(el('cadNotchSpacing').value);var notches=state.items.filter(function(it){return it.type==='notch'&&it.parentPieceId===piece.id;});try{var r=G.auditNotchSpacing(notches,spacing);out.textContent=(r.valid?'KERTIKLAR ORALIG‘I MOS':'KERTIKLAR JUDA YAQIN')+' · jami '+r.count+' ta · talab '+mm(r.minSpacing)+' mm'+(r.conflicts.length?' · muammo: '+r.conflicts.map(function(c){return (c.first+1)+'–'+(c.second+1)+' ('+mm(c.distance)+' mm)';}).join(', '):'');}catch(err){out.textContent='Tekshiruv xatosi: '+err.message;}}
function assignSelectedSeam(slot){
 var it=selectedItem(),id=slot==='A'?'cadSeamA':'cadSeamB',other=slot==='A'?'cadSeamB':'cadSeamA';
 if(!it||!pathFor(it)){el('cadStatus').textContent='Avval CAD chizmasidan chok chizig‘ini tanlang';return;}
 if(it.id===el(other).value){el('cadStatus').textContent='Bitta chiziqni ikkala chok sifatida tanlab bo‘lmaydi';return;}
 el(id).value=it.id;
 if(el(id).value!==it.id){el('cadStatus').textContent='Tanlangan obyekt chok sifatida olinmadi';return;}
 el('cadStatus').textContent=(slot==='A'?'1-chok':'2-chok')+' tanlandi: '+it.id+' · '+(it.edgeName||it.label||it.type);
 if(el('cadSeamA').value&&el('cadSeamB').value&&el('cadSeamA').value!==el('cadSeamB').value)checkSeams();
}
function checkSeams(){var a=state.items.find(function(it){return it.id===el('cadSeamA').value;}),b=state.items.find(function(it){return it.id===el('cadSeamB').value;}),tol=Number(el('cadSeamTol').value);if(!a||!b||a.id===b.id||!Number.isFinite(tol)||tol<0){el('cadStatus').textContent='Ikki xil chokni va to‘g‘ri ruxsat qiymatini tanlang';return;}try{function seamPath(it){if(it.type==='curve')return[it.p[0],it.p[1],it.p[2],it.p[3]];if(it.type==='bezierPath')return{segments:it.segments};return pathFor(it);}var r=G.compareSeamPaths(seamPath(a),seamPath(b),tol);el('cadStatus').textContent=(r.ok?'CHOKLAR MOS':'CHOKLAR MOS EMAS')+' · 1-chok '+mm(r.lengthA)+' mm ('+r.segmentsA+' segment) · 2-chok '+mm(r.lengthB)+' mm ('+r.segmentsB+' segment) · farq '+mm(r.difference)+' mm · ruxsat '+mm(tol)+' mm';}catch(err){el('cadStatus').textContent='Chok tekshiruvi: '+err.message;}}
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
  if(state.hiddenItems[it.id]||layerIsHidden(it.layer||'KONTUR'))return;
  var layerMeta=state.layers.find(function(l){return (typeof l==='string'?l:l&&l.name)===(it.layer||'KONTUR');});var dash=layerMeta&&typeof layerMeta==='object'?linetypeDash(layerMeta.linetype):null;var a={fill:'none',stroke:itemColor(it,index),'stroke-width':it.id===state.selected?2.2:1.35,'vector-effect':'non-scaling-stroke','data-id':it.id};if(dash)a['stroke-dasharray']=dash;
  var n;
  if(it.type==='point'){n=svgEl('circle',{cx:it.p.x,cy:it.p.y,r:1.5,fill:'#0f766e',stroke:'#fff','stroke-width':'.5','data-id':it.id});}
  else if(it.type==='line'){n=svgEl('line',Object.assign(a,{x1:it.a.x,y1:it.a.y,x2:it.b.x,y2:it.b.y}));}
  else if(it.type==='curve'){n=svgEl('path',Object.assign(a,{d:'M '+it.p[0].x+' '+it.p[0].y+' C '+it.p[1].x+' '+it.p[1].y+' '+it.p[2].x+' '+it.p[2].y+' '+it.p[3].x+' '+it.p[3].y}));}
  else if(it.type==='bezierPath'){var first=it.segments[0].p0;n=svgEl('path',Object.assign(a,{d:'M '+first.x+' '+first.y+' '+pathD(it)+(it.closed?' Z':'')}));}
  else if(it.type==='poly'){n=svgEl('polyline',Object.assign(a,{points:it.p.map(function(p){return p.x+','+p.y;}).join(' ')}));}
  else if(it.type==='notch'){var a0=it.angle||0,half=(Number.isFinite(it.lengthMm)?it.lengthMm:5)/2,dx=Math.cos(a0)*half,dy=Math.sin(a0)*half;n=svgEl('line',Object.assign(a,{x1:it.p.x-dy,y1:it.p.y+dx,x2:it.p.x+dy,y2:it.p.y-dx,stroke:'#d97706','stroke-width':'1.6'}));}
  else if(it.type==='grainline'){n=svgEl('g',Object.assign({},a,{fill:'none',stroke:'#0e7490'}));n.appendChild(svgEl('line',{x1:it.a.x,y1:it.a.y,x2:it.b.x,y2:it.b.y,'stroke-width':'1.3'}));var ang=Math.atan2(it.b.y-it.a.y,it.b.x-it.a.x),hx=it.b.x,hy=it.b.y;n.appendChild(svgEl('path',{d:'M '+hx+' '+hy+' l '+(-5*Math.cos(ang-.45))+' '+(-5*Math.sin(ang-.45))+' M '+hx+' '+hy+' l '+(-5*Math.cos(ang+.45))+' '+(-5*Math.sin(ang+.45)),stroke:'#0e7490','stroke-width':'1.3'}));}
  else if(it.type==='polygon'){n=svgEl('polygon',Object.assign(a,{points:it.p.map(function(p){return p.x+','+p.y;}).join(' '),fill:it.id===state.selected?'rgba(224,82,82,.08)':'rgba(15,118,110,.035)'}));}
  if(n){n.style.cursor='pointer';group.appendChild(n);}
 });
 state.annotations.forEach(function(note){if(layerIsHidden(note.layer||'0'))return;var label=svgEl('text',{x:note.position.x,y:note.position.y,'font-size':Math.max(1,note.height||3),'font-family':'Arial, sans-serif',fill:'#f0c674','data-dxf-layer':note.layer||'0'});if(note.rotation)label.setAttribute('transform','rotate('+note.rotation+' '+note.position.x+' '+note.position.y+')');label.textContent=note.text||'';label.setAttribute('pointer-events','none');group.appendChild(label);});
 state.items.forEach(function(it){if(state.hiddenItems[it.id]||layerIsHidden(it.layer||'KONTUR'))return;if(!((it.type==='bezierPath'&&it.closed)||it.type==='polygon'))return;var pts=it.type==='bezierPath'?G.pathSegmentsPoints(it.segments):it.p;if(!pts||pts.length<3)return;var b=G.bounds(pts);if(!b)return;var name=it.pieceName||it.label||('Detal '+it.id);var tag=svgEl('text',{x:b.x+b.width/2,y:b.y+Math.min(12,Math.max(4,b.height*.08)),'font-size':Math.max(3,Math.min(7,b.width*.08)),'font-family':'Arial, sans-serif','font-weight':'600','text-anchor':'middle',fill:'#d8e7ef',stroke:'#10202d','stroke-width':'.8','paint-order':'stroke','pointer-events':'none','class':'cad-piece-label'});tag.textContent=name;group.appendChild(tag);});
 if(state.pending.length){state.pending.forEach(function(p){group.appendChild(svgEl('circle',{cx:p.x,cy:p.y,r:1.7,fill:'#f59e0b'}));});}
 el('cadZoomLabel').textContent=Math.round(state.zoom*100)+'%';updateSeamOptions();updateLayers();
 var info=el('cadSelectionInfo'),sel=state.items.find(function(x){return x.id===state.selected;});
 info.textContent=sel?((sel.pieceName?sel.pieceName+' · ':'')+(sel.edgeName?sel.edgeName+' · ':'')+(sel.edgeId?sel.edgeId+' · ':'')+(sel.type==='line'?'Chiziq':sel.type==='curve'?'Egri chiziq':sel.type==='point'?'Nuqta':sel.type==='notch'?'Kertik':sel.type==='grainline'?'Tanda chizig‘i':sel.type==='polygon'?'Yopiq andoza konturi':'Detal')+' · ID '+sel.id):'Tanlangan detal yo‘q';
}
function selectedPiece(){var it=selectedItem();return it&&PM?(PM.findForItem(state.pieces,it.id)||state.pieces.find(function(p){return p.id===it.parentPieceId;})):null;}
function renderPieceMeta(){var panel=el('cadPieceMeta');if(!panel)return;var it=selectedItem(),piece=selectedPiece(),closed=!!(it&&(it.type==='polygon'||(it.type==='bezierPath'&&it.closed)));el('cadPieceCreate').disabled=!closed||!!piece;el('cadPieceCreate').textContent=piece?'Detal kartasi yaratildi':'Tanlangan konturdan detal yaratish';el('cadPieceInfo').textContent=piece?('Detal ID: '+piece.id+' · Geometriya: '+piece.geometryItemId):closed?'Yopiq kontur tanlangan. Detal kartasini yarating.':'Yopiq andoza konturini tanlang.';var fields={cadPieceName:piece?piece.name:(it&&(it.pieceName||it.label)||''),cadPieceCode:piece?piece.code:'',cadPieceCategory:piece?piece.category:'other',cadPieceSize:piece?piece.size:'',cadPieceQty:piece?piece.quantity:1,cadPieceMaterial:piece?piece.material:'',cadPieceSeam:piece&&piece.seamAllowanceMm!==null?piece.seamAllowanceMm:'',cadPieceEdgeSeams:piece&&piece.edgeAllowancesMm&&piece.edgeAllowancesMm.length?JSON.stringify(piece.edgeAllowancesMm):''};Object.keys(fields).forEach(function(id){var node=el(id);if(node)node.value=fields[id];});if(el('cadPieceSymmetric'))el('cadPieceSymmetric').checked=!!(piece&&piece.symmetric);el('cadPieceSave').disabled=!piece;el('cadPieceApplySeam').disabled=!piece;}
function createPieceForSelected(){var it=selectedItem();if(!it||!PM) return;try{var linkedNotches=state.items.filter(function(x){return x.type==='notch'&&x.parentPieceId===it.id;}).map(function(x){return x.id;});var linkedGrain=state.items.find(function(x){return x.type==='grainline'&&x.parentPieceId===it.id;});var piece=PM.createForContour(it,state.pieces,{name:it.pieceName||it.label||('Detal '+it.id),category:'other',notchItemIds:linkedNotches,grainlineItemId:linkedGrain?linkedGrain.id:''});state.pieces.push(piece);it.pieceId=piece.id;renderPieceMeta();el('cadStatus').textContent='Detal kartasi yaratildi: '+piece.name+' · '+piece.id;}catch(e){el('cadStatus').textContent='Detal kartasi xatosi: '+e.message;}}
function savePieceMeta(){var selected=selectedItem(),piece=selectedPiece(),it=piece?state.items.find(function(x){return x.id===piece.geometryItemId;}):selected;if(!it||!piece||!PM)return;try{var updated=PM.update(piece,{name:el('cadPieceName').value,code:el('cadPieceCode').value,category:el('cadPieceCategory').value,size:el('cadPieceSize').value,quantity:Number(el('cadPieceQty').value),material:el('cadPieceMaterial').value,symmetric:el('cadPieceSymmetric').checked,seamAllowanceMm:el('cadPieceSeam').value===''?null:Number(el('cadPieceSeam').value),edgeAllowancesMm:el('cadPieceEdgeSeams').value.trim()?JSON.parse(el('cadPieceEdgeSeams').value):[]});var index=state.pieces.findIndex(function(p){return p.id===piece.id;});state.pieces[index]=updated;it.pieceName=updated.name;it.pieceId=updated.id;draw();renderPieceMeta();el('cadStatus').textContent='Detal ma’lumotlari saqlandi: '+updated.name;}catch(e){el('cadStatus').textContent='Detal ma’lumoti xatosi: '+e.message;}}
function applyPieceSeamAllowance(){var selected=selectedItem(),piece=selectedPiece(),it=piece?state.items.find(function(x){return x.id===piece.geometryItemId;}):selected;if(!it||!piece||!PM){el('cadStatus').textContent='Avval detal kartasini tanlang';return;}try{var points=it.type==='polygon'?it.p.map(function(p){return{x:p.x,y:p.y};}):G.flattenBezierPath(it.segments,.05);if(points.length>1&&G.distance(points[0],points[points.length-1])<G.EPS)points.pop();var raw=el('cadPieceEdgeSeams').value.trim(),allowances=raw?JSON.parse(raw):null;if(!allowances){var uniform=piece.seamAllowanceMm;if(uniform===null)throw new Error('Umumiy yoki chetlar bo‘yicha chok haqini kiriting');allowances=points.map(function(){return uniform;});}var audit=G.auditSeamAllowanceContour(points,allowances,8);if(!audit.ok)throw new Error(audit.message||'Chok konturi tekshiruvdan o‘tmadi');var out=audit.points,oldAllowanceId=piece.seamAllowanceGeometryItemId;var made=add({type:'polygon',p:out,label:(piece.name||'Detal')+' · chok haqi',pieceId:piece.id,parentPieceId:piece.id,layer:it.layer||state.activeLayer||'KONTUR'});if(!made)return;var index=state.pieces.findIndex(function(p){return p.id===piece.id;});state.pieces[index]=PM.update(piece,{edgeAllowancesMm:allowances,seamAllowanceGeometryItemId:made.id});if(oldAllowanceId){state.items=state.items.filter(function(x){return x.id!==oldAllowanceId;});draw();}el('cadStatus').textContent='Chok haqi konturi yaratildi va detalga bog‘landi · '+allowances.length+' chet · '+mm(audit.cut.perimeter)+' mm · geometriya tekshirildi.';}catch(e){el('cadStatus').textContent='Chok haqi xatosi: '+e.message;}}

function contourArcMap(points, point){
 var best={distance:Infinity,along:0},total=0,lengths=[];
 for(var i=0;i<points.length;i++){var a=points[i],b=points[(i+1)%points.length],len=G.distance(a,b);lengths.push(len);total+=len;}
 var walked=0;
 for(var j=0;j<points.length;j++){var a=points[j],b=points[(j+1)%points.length],dx=b.x-a.x,dy=b.y-a.y,l2=dx*dx+dy*dy,t=l2?Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.y-a.y)*dy)/l2)):0,q={x:a.x+t*dx,y:a.y+t*dy},d=G.distance(point,q);if(d<best.distance)best={distance:d,along:walked+t*lengths[j]};walked+=lengths[j];}
 return{fraction:total?best.along/total:0,distance:best.distance};
}
function pointAtContourFraction(points,fraction){
 var lengths=[],total=0;for(var i=0;i<points.length;i++){var l=G.distance(points[i],points[(i+1)%points.length]);lengths.push(l);total+=l;}var target=((fraction%1)+1)%1*total,walked=0;for(var j=0;j<points.length;j++){if(walked+lengths[j]>=target){var t=lengths[j]?(target-walked)/lengths[j]:0,a=points[j],b=points[(j+1)%points.length];return{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};}walked+=lengths[j];}return{x:points[0].x,y:points[0].y};
}
function refreshDartDerivedGeometry(it,oldPoints){
 var piece=PM&&PM.findForItem(state.pieces,it.id);if(!piece)return;
 var newPoints=it.type==='polygon'?it.p.map(function(q){return{x:q.x,y:q.y};}):G.flattenBezierPath(it.segments,.05);if(newPoints.length>1&&G.distance(newPoints[0],newPoints[newPoints.length-1])<G.EPS)newPoints.pop();
 state.items.forEach(function(n){if(n.type==='notch'&&(n.parentPieceId===it.id||piece.notchItemIds.indexOf(n.id)>=0)){var mapped=contourArcMap(oldPoints,n.p);if(mapped.distance>12){n.auditWarning='Vitachka yopilgach kertik joyi uzoqlashdi; qo‘lda tekshiring';}var q=pointAtContourFraction(newPoints,mapped.fraction);n.p={x:q.x,y:q.y};n.angle=0;}});
 if(piece.seamAllowanceGeometryItemId){var stale=piece.seamAllowanceGeometryItemId;state.items=state.items.filter(function(x){return x.id!==stale;});var pi=state.pieces.findIndex(function(x){return x.id===piece.id;});if(pi>=0)state.pieces[pi]=PM.update(state.pieces[pi],{seamAllowanceGeometryItemId:''});}
}
function closeSelectedDart(){
 var it=selectedItem();if(!it||!(it.type==='polygon'||(it.type==='bezierPath'&&it.closed))){el('cadStatus').textContent='Vitochka uchun yopiq poligon yoki Bezier konturini tanlang';return;}
 if(!ensureLayerEditable(it))return;
 if(it.dartClosure){el('cadStatus').textContent='Bu konturda vitochka allaqachon yopilgan. Avval qayta oching.';return;}
 try{
  var draft=state.dartDraft||{},apex=draft.apex||{x:Number(el('cadDartApexX').value),y:Number(el('cadDartApexY').value)},leg1=draft.leg1===null||draft.leg1===undefined?Number(el('cadDartLeg1').value):draft.leg1,leg2=draft.leg2===null||draft.leg2===undefined?Number(el('cadDartLeg2').value):draft.leg2,moving=draft.moving&&draft.moving.length?draft.moving:JSON.parse(el('cadDartMoving').value);
  if(!Number.isFinite(apex.x)||!Number.isFinite(apex.y)||(it.type==='polygon'&&(!Number.isInteger(leg1)||!Number.isInteger(leg2))))throw new Error('Vitochka uchi koordinatalari va oyoq nuqtalarini to‘g‘ri tanlang');
  var oldContour=it.type==='bezierPath'?G.flattenBezierPath(it.segments,.05):it.p.map(function(q){return{x:q.x,y:q.y};});if(oldContour.length>1&&G.distance(oldContour[0],oldContour[oldContour.length-1])<G.EPS)oldContour.pop();
  var result;if(it.type==='bezierPath'){if(!draft.leg1Hit||!draft.leg2Hit)throw new Error('Bezier konturida oyoqlarni egri chiziq ustida bosing');result=G.closeDartOnBezierPath({segments:it.segments,closed:true},apex,draft.leg1Hit,draft.leg2Hit,true);if(!result.valid)throw new Error('Yopilgandan keyin Bezier konturi yaroqsiz: '+(result.validationError||'kontur tekshiruvi'));snap();it.dartClosure={originalSegments:result.originalSegments,dart:result.dart,movedSegmentIndices:result.movedSegmentIndices,joinGapMm:result.joinGapMm};it.segments=result.segments;}else{result=G.closeDartByApex(it.p,apex,leg1,leg2,moving);if(!result.valid)throw new Error('Yopilgandan keyin kontur o‘zini kesadi: '+(result.validationError||'geometriya yaroqsiz'));snap();it.dartClosure={originalPoints:result.originalPoints,dart:result.dart,movedIndices:result.movedIndices};it.p=result.points.map(function(q){return{x:q.x,y:q.y};});}state.dartPickMode=null;state.dartDraft=null;refreshDartDerivedGeometry(it,oldContour);
  draw();updateProps();el('cadDartInfo').textContent='Yopildi · kirim '+mm(result.dart.intakeMm)+' mm · burchak '+(result.dart.angleRad*180/Math.PI).toFixed(1)+'°';
  el('cadStatus').textContent='Vitochka yopildi va kontur yangilandi.';
 }catch(e){el('cadStatus').textContent='Vitochka yopish xatosi: '+e.message;}
}
function reopenSelectedDart(){
 var it=selectedItem();if(!it||!it.dartClosure||!(it.type==='polygon'||it.type==='bezierPath')){el('cadStatus').textContent='Qayta ochish uchun yopilgan vitochkali kontur tanlang';return;}
 if(!ensureLayerEditable(it))return;
 var oldContour=it.type==='bezierPath'?G.flattenBezierPath(it.segments,.05):it.p.map(function(q){return{x:q.x,y:q.y};});if(oldContour.length>1&&G.distance(oldContour[0],oldContour[oldContour.length-1])<G.EPS)oldContour.pop();snap();if(it.type==='bezierPath')it.segments=it.dartClosure.originalSegments.map(function(seg){var out={type:seg.type};['p0','p1','p2','p3'].forEach(function(k){if(seg[k])out[k]={x:seg[k].x,y:seg[k].y};});return out;});else it.p=it.dartClosure.originalPoints.map(function(q){return{x:q.x,y:q.y};});delete it.dartClosure;state.dartPickMode=null;state.dartDraft=null;refreshDartDerivedGeometry(it,oldContour);
 draw();updateProps();el('cadDartInfo').textContent='Vitochka asl holatiga qaytarildi.';
 el('cadStatus').textContent='Vitochka ochildi; dastlabki kontur tiklandi.';
}
function updateProps(){
 if(el('cadNotchLength')){var notchItem=selectedItem();el('cadNotchLength').value=notchItem&&notchItem.type==='notch'?(Number.isFinite(notchItem.lengthMm)?notchItem.lengthMm:5):5;el('cadNotchLength').disabled=!(notchItem&&notchItem.type==='notch');}if(el('cadDartInfo')){var dartItem=selectedItem();el('cadDartInfo').textContent=dartItem&&dartItem.dartClosure?('Vitochka yopilgan · kirim '+mm(dartItem.dartClosure.dart.intakeMm)+' mm'):'Vitochka hali qo‘llanmagan.';}var it=state.items.find(function(x){return x.id===state.selected;}),anchor=it?(it.type==='point'||it.type==='notch'?it.p:it.type==='line'||it.type==='grainline'?it.a:it.type==='bezierPath'?it.segments[0].p0:it.p[0]):null;el('cadX').value=anchor?mm(anchor.x):'';el('cadY').value=anchor?mm(anchor.y):'';el('cadLength').textContent=it?(it.type==='line'?mm(G.distance(it.a,it.b))+' mm':it.type==='curve'?mm(G.cubicLengthAdaptive(it.p[0],it.p[1],it.p[2],it.p[3]))+' mm':it.type==='bezierPath'?mm(G.pathSegmentsLength(it.segments))+' mm':it.type==='grainline'?mm(G.distance(it.a,it.b))+' mm':it.type==='polygon'?mm(G.validatePolygon(it.p).perimeter)+' mm · '+mm(Math.abs(G.polygonArea(it.p)))+' mm²':it.type==='poly'?mm(G.polylineLength(it.p))+' mm':'—'):'—';renderPieceMeta();}
function validItem(it){if(!it||typeof it.id!=='string')return false;var pt=function(p){return p&&Number.isFinite(p.x)&&Number.isFinite(p.y);};if(it.type==='point'||it.type==='notch')return pt(it.p);if(it.type==='line'||it.type==='grainline')return pt(it.a)&&pt(it.b);if(it.type==='curve')return Array.isArray(it.p)&&it.p.length===4&&it.p.every(pt);if(it.type==='bezierPath')return Array.isArray(it.segments)&&it.segments.length>0&&it.segments.every(function(s){return s.type==='L'?pt(s.p0)&&pt(s.p1):s.type==='C'?pt(s.p0)&&pt(s.p1)&&pt(s.p2)&&pt(s.p3):false;})&&typeof it.closed==='boolean';if(it.type==='poly'||it.type==='polygon')return Array.isArray(it.p)&&it.p.length>=(it.type==='polygon'?3:2)&&it.p.every(pt);return false;}
function validProject(d){
 if(!d||d.version!==1||d.units!=='mm'||!Array.isArray(d.items))return false;
 if(d.hiddenLayers!==undefined&&(!d.hiddenLayers||typeof d.hiddenLayers!=='object'||Array.isArray(d.hiddenLayers)))return false;
 if(d.activeLayer!==undefined&&typeof d.activeLayer!=='string')return false;
 if(d.annotations!==undefined&&(!Array.isArray(d.annotations)||!d.annotations.every(function(n){return n&&typeof n.text==='string'&&n.position&&Number.isFinite(n.position.x)&&Number.isFinite(n.position.y)&&Number.isFinite(n.height)&&Number.isFinite(n.rotation)&&typeof n.layer==='string';})))return false;
 if(d.pieces!==undefined&&(!PM||!PM.validateCollection(d.pieces,d.items).ok))return false;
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
function add(it){if(!it.layer)it.layer=state.activeLayer||'KONTUR';if(layerIsLocked(it.layer)){el('cadStatus').textContent='Joriy qatlam qulflangan. Boshqa qatlamni tanlang.';return false;}snap();it.id='D'+state.seq++;layerRecord(it.layer);state.items.push(it);state.selected=it.id;draw();updateProps();return it;}
function setTool(t){state.tool=t;state.pending=[];document.querySelectorAll('[data-cad-tool]').forEach(function(b){b.classList.toggle('active',b.dataset.cadTool===t);});el('cadStatus').textContent=({select:'Detalni tanlang yoki ko‘chiring',point:'Chizmaga nuqta qo‘ying',notch:'Tanlangan yopiq kontur chetiga kertik qo‘ying',grainline:'Tanda chizig‘i uchun 2 nuqtani belgilang',line:'Boshlanish va tugash nuqtasini bosing',curve:'4 ta nazorat nuqtasini ketma-ket belgilang',measure:'O‘lchash uchun 2 nuqtani belgilang',polygon:'Kontur nuqtalarini belgilang, so‘ng Kontur tugatish tugmasini bosing',offset:'Avval chiziq yoki egri detalni tanlang'})[t]||t;draw();}
function snapped(p){
 if(!state.snap)return p;
 var q=G.point(Math.round(p.x),Math.round(p.y)),targets=[];
 state.items.forEach(function(it){if(it.type==='point'||it.type==='notch')targets.push(it.p);else if(it.type==='line'||it.type==='grainline')targets.push(it.a,it.b);else if(it.type==='bezierPath')G.pathSegmentsPoints(it.segments).forEach(function(v){targets.push(v);});else if(Array.isArray(it.p))it.p.forEach(function(v){targets.push(v);});});
 var near=G.snap(p,targets,2);return near?near.point:q;

 if(state.dartPickMode&&state.selected){
  var target=dartTarget();
  if(target&&target.type==='polygon'){target.p.forEach(function(q,i){var c=svgEl('circle',{cx:q.x,cy:q.y,r:3.1,'fill':state.dartDraft&&state.dartDraft.moving.indexOf(i)>=0?'#16a34a':'#f59e0b',stroke:'#fff','stroke-width':'.8','vector-effect':'non-scaling-stroke'});group.appendChild(c);});}else if(target&&target.type==='bezierPath'){G.pathSegmentsPoints(target.segments).forEach(function(q){group.appendChild(svgEl('circle',{cx:q.x,cy:q.y,r:2.2,fill:'#f59e0b',stroke:'#fff','stroke-width':'.7','vector-effect':'non-scaling-stroke'}));});if(state.dartDraft){['apex','leg1','leg2'].forEach(function(k){var q=state.dartDraft[k]&&(state.dartDraft[k].point||state.dartDraft[k]);if(q)group.appendChild(svgEl('circle',{cx:q.x,cy:q.y,r:4,fill:k==='apex'?'#2563eb':'#16a34a',stroke:'#fff','stroke-width':'1','vector-effect':'non-scaling-stroke'}));});}}
 }
}
function hit(e){var t=e.target.closest('[data-id]');return t?t.getAttribute('data-id'):null;}

function dartTarget(){var it=selectedItem();return it&&(it.type==='polygon'||(it.type==='bezierPath'&&it.closed))?it:null;}
function nearestContourVertex(it,p){var best=-1,dist=Infinity;it.p.forEach(function(q,i){var d=G.distance(q,p);if(d<dist){dist=d;best=i;}});return{index:best,distance:dist};}
function nearestBezierHit(it,p){return G.closestPointOnBezierPath(p,it.segments);}
function beginDartPick(mode){
 var it=dartTarget();if(!it){el('cadStatus').textContent='Avval yopiq poligon yoki Bezier konturini tanlang';return;}
 if(!ensureLayerEditable(it))return;
 if(it.dartClosure){el('cadStatus').textContent='Avval vitochkani qayta oching';return;}
 if(!state.dartDraft)state.dartDraft={apex:null,leg1:null,leg2:null,moving:[]};
 state.dartPickMode=mode;draw();
 var labels={apex:'Vitochka uchini kontur ichida bosing',leg1:it.type==='bezierPath'?'Bezier egri chizig‘ida birinchi oyoq nuqtasini bosing':'Vitochkaning birinchi oyoq nuqtasini bosing',leg2:it.type==='bezierPath'?'Bezier egri chizig‘ida ikkinchi oyoq nuqtasini bosing':'Vitochkaning ikkinchi oyoq nuqtasini bosing',moving:'Vitochka yopilganda aylanadigan kontur nuqtalarini belgilang; tugatish uchun tugmani yana bosing'};
 el('cadStatus').textContent=labels[mode]||'Nuqtalarni tanlang';
}
function handleDartPick(p){
 var it=dartTarget();if(!it){state.dartPickMode=null;return false;}
 var mode=state.dartPickMode;
 if(mode==='apex'){state.dartDraft.apex={x:p.x,y:p.y};el('cadDartApexX').value=mm(p.x);el('cadDartApexY').value=mm(p.y);state.dartPickMode=null;el('cadStatus').textContent='Vitochka uchi tanlandi';}
 else{
  var hit=it.type==='bezierPath'?nearestBezierHit(it,p):nearestContourVertex(it,p);
  if(hit.distance>Math.max(8,12/state.zoom)){el('cadStatus').textContent='Kontur chizig‘iga yaqinroq bosing';return true;}
  if(mode==='leg1'){if(it.type==='bezierPath'){state.dartDraft.leg1Hit={segmentIndex:hit.segmentIndex,t:hit.t,point:hit.point};}else{state.dartDraft.leg1=hit.index;el('cadDartLeg1').value=hit.index;}state.dartPickMode=null;el('cadStatus').textContent='Birinchi oyoq tanlandi';}
  else if(mode==='leg2'){if(it.type==='bezierPath'){state.dartDraft.leg2Hit={segmentIndex:hit.segmentIndex,t:hit.t,point:hit.point};}else{state.dartDraft.leg2=hit.index;el('cadDartLeg2').value=hit.index;}state.dartPickMode=null;el('cadStatus').textContent='Ikkinchi oyoq tanlandi';}
  else if(mode==='moving'){
   var arr=state.dartDraft.moving,at=arr.indexOf(hit.index);if(at>=0)arr.splice(at,1);else arr.push(hit.index);
   if(state.dartDraft.leg2!==null&&arr.indexOf(state.dartDraft.leg2)<0)arr.push(state.dartDraft.leg2);
   el('cadDartMoving').value=JSON.stringify(arr);el('cadStatus').textContent='Aylanadigan nuqtalar: '+JSON.stringify(arr)+' · tanlashni tugatish uchun tugmani yana bosing';
  }
 }
 draw();return true;
}
function onDown(e){if(e.button!==0)return;var p=screenPoint(e);p=G.point((p.x-state.pan.x)/state.zoom,(p.y-state.pan.y)/state.zoom);
 if(state.dartPickMode){handleDartPick(p);return;}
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
 if(state.tool==='select'){var id=hit(e);if(id){state.selected=id;var picked=state.items.find(function(x){return x.id===id;});if(picked&&layerIsLocked(picked.layer||'KONTUR')){state.dragStart=null;state.dragOriginal=null;el('cadStatus').textContent='Qatlam qulflangan — detalni tanlash mumkin, lekin tahrirlab bo‘lmaydi.';}else{state.dragStart=p;state.dragOriginal=clone(picked);state.dragChanged=false;}}else{state.selected=null;state.dragPan={x:e.clientX,y:e.clientY,pan:clone(state.pan)};}draw();updateProps();return;}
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
  add({type:'notch',p:best.point,angle:Math.atan2(best.b.y-best.a.y,best.b.x-best.a.x),lengthMm:5,parentPieceId:it.id});
  el('cadStatus').textContent='Kertik egri konturga joylashtirildi';return;
 }
 if(state.tool==='grainline'){state.pending.push(p);if(state.pending.length===2){var owner=state.items.find(function(x){return x.id===state.selected&&(x.type==='polygon'||(x.type==='bezierPath'&&x.closed));});add({type:'grainline',a:state.pending[0],b:state.pending[1],parentPieceId:owner?owner.id:null});state.pending=[];}draw();return;}
 if(state.tool==='measure'){state.pending.push(p);if(state.pending.length===2){var d=G.distance(state.pending[0],state.pending[1]);el('cadStatus').textContent='Masofa: '+mm(d)+' mm ('+mm(d/10)+' sm)';state.pending=[];}draw();return;}
}
function contourPointsOf(it){if(!it||!(it.type==='polygon'||(it.type==='bezierPath'&&it.closed)))return null;var pts=it.type==='polygon'?it.p.slice():G.flattenBezierPath(it.segments,.05);if(pts.length>2&&G.distance(pts[0],pts[pts.length-1])<G.EPS)pts.pop();return pts.length>2?pts:null;}
function onMove(e){if(state.tool!=='select')return;if(state.dragStart&&state.selected){var p=screenPoint(e);p=G.point((p.x-state.pan.x)/state.zoom,(p.y-state.pan.y)/state.zoom);var dx=p.x-state.dragStart.x,dy=p.y-state.dragStart.y,it=state.items.find(function(x){return x.id===state.selected;});if(it&&ensureLayerEditable(it)){if(!state.dragChanged&&(Math.abs(dx)+Math.abs(dy)>.15)){state.undo.push(JSON.stringify({items:state.items.map(function(x){return x.id===it.id?state.dragOriginal:x;}),pieces:state.pieces}));if(state.undo.length>80)state.undo.shift();state.redo=[];state.dragChanged=true;}if(state.dragChanged){if(it.type==='point')it.p=G.add(state.dragOriginal.p,G.point(dx,dy));else if(it.type==='line'||it.type==='grainline'){it.a=G.add(state.dragOriginal.a,G.point(dx,dy));it.b=G.add(state.dragOriginal.b,G.point(dx,dy));}else if(it.type==='notch'){var np=G.add(state.dragOriginal.p,G.point(dx,dy));var parentN=it.parentPieceId?state.items.find(function(x){return x.id===it.parentPieceId;}):null;var contourN=parentN?contourPointsOf(parentN):null;if(contourN){var sn=G.snapToContour(np,contourN);it.p=sn.point;it.angle=sn.angle;}else it.p=np;}else if(it.type==='bezierPath')mapBezierPath(it,function(q){return G.add(q,G.point(dx,dy));});else it.p=state.dragOriginal.p.map(function(q){return G.add(q,G.point(dx,dy));});draw();updateProps();}}}else if(state.dragPan){state.pan.x=state.dragPan.pan.x+(e.clientX-state.dragPan.x);state.pan.y=state.dragPan.pan.y+(e.clientY-state.dragPan.y);draw();}}
function refreshSeamAfterEdit(it){var piece=PM&&it?PM.findForItem(state.pieces,it.id):null;if(!piece||!piece.seamAllowanceGeometryItemId)return;var pts=contourPointsOf(it);var child=state.items.find(function(x){return x.id===piece.seamAllowanceGeometryItemId;});var r=pts?G.rebuildSeamAllowancePoints(pts,piece.edgeAllowancesMm||[],8):{ok:false,reason:'no-contour'};if(r.ok&&child){child.p=r.points;child.stale=false;el('cadStatus').textContent='Chok haqi kontur bo‘yicha qayta hisoblandi';return;}if(child)child.stale=true;el('cadStatus').textContent='Chok haqini qayta hisoblab bo‘lmadi ('+(r.reason==='edge-count'?'qirralar soni o‘zgargan':(r.message||r.reason))+'). Chok haqini qayta qo‘llang.';}
function onUp(){if(state.dragStart&&state.dragChanged&&state.selected){var movedUp=state.items.find(function(x){return x.id===state.selected;});if(movedUp&&(movedUp.type==='polygon'||(movedUp.type==='bezierPath'&&movedUp.closed)))refreshSeamAfterEdit(movedUp);}if(state.dragStart){state.dragStart=null;state.dragOriginal=null;state.dragChanged=false;}state.dragPan=null;}
function finishPolygon(){if(state.pending.length<3){el('cadStatus').textContent='Yopiq kontur uchun kamida 3 nuqta kerak';return;}try{G.validatePolygon(state.pending);add({type:'polygon',p:state.pending.slice()});state.pending=[];setTool('select');el('cadStatus').textContent='Yopiq kontur yaratildi';}catch(e){el('cadStatus').textContent=e.message;}}
function offset(){var it=state.items.find(function(x){return x.id===state.selected;});if(it&&!ensureLayerEditable(it))return;if(!it||!(it.type==='line'||it.type==='poly'||it.type==='polygon'||it.type==='bezierPath')){el('cadStatus').textContent='Offset uchun chiziq yoki kontur tanlang';return;}var v=Number(el('cadOffset').value);if(!Number.isFinite(v)||!v){el('cadStatus').textContent='Offset masofasini mm da kiriting';return;}try{var closed=it.type==='polygon'||(it.type==='bezierPath'&&it.closed),out;if(it.type==='bezierPath'){var curveOffset=G.offsetBezierPath(it.segments,v,closed,.05);out=curveOffset.points;closed=curveOffset.closed;}else{var pts=it.type==='line'?[it.a,it.b]:it.p;pts=pts.filter(function(p,i){return !i||G.distance(p,pts[i-1])>G.EPS;});if(closed&&pts.length>2&&G.distance(pts[0],pts[pts.length-1])<G.EPS)pts.pop();out=closed?G.offsetPolygonJoin(pts,v,el('cadOffsetJoin')?el('cadOffsetJoin').value:'miter'):G.offsetPolyline(pts,v);}if(closed){G.validatePolygon(out);add({type:'polygon',p:out,label:(it.label||'Detal')+' · chok haqi'});}else add({type:'poly',p:out,label:(it.label||'Chiziq')+' · offset'});el('cadStatus').textContent='Offset yaratildi: '+mm(v)+' mm · burchak: '+(el('cadOffsetJoin')?el('cadOffsetJoin').value:'miter')+'. Egri kontur 0.05 mm nazoratli aniqlikda hisoblandi.';}catch(err){el('cadStatus').textContent='Offset xatosi: '+err.message;}}
function selectedAnchor(it){return it.type==='point'||it.type==='notch'?it.p:it.type==='line'||it.type==='grainline'?it.a:it.type==='bezierPath'?it.segments[0].p0:it.p[0];}
function transformSelected(kind,value){
 var it=state.items.find(function(x){return x.id===state.selected;});
 if(!it){el('cadStatus').textContent='Avval o‘zgartiriladigan detalni tanlang';return;}if(!ensureLayerEditable(it))return;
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
 refreshSeamAfterEdit(it);
 draw();updateProps();
 el('cadStatus').textContent=kind==='rotate'?'Detal '+mm(Number(value))+'° ga burildi':kind==='mirrorX'?'Detal X o‘qi bo‘yicha akslantirildi':'Detal Y o‘qi bo‘yicha akslantirildi';
}
function undo(){if(!state.undo.length)return;state.redo.push(snapshot());restoreSnapshot(state.undo.pop());state.selected=null;draw();updateProps();}
function redo(){if(!state.redo.length)return;state.undo.push(snapshot());restoreSnapshot(state.redo.pop());state.selected=null;draw();updateProps();}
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
  else if(it.type==='notch'){var half=(Number.isFinite(it.lengthMm)?it.lengthMm:5)/2,dx=Math.cos(it.angle||0)*half,dy=Math.sin(it.angle||0)*half;body.push('<line x1="'+(it.p.x-dy)+'" y1="'+(it.p.y+dx)+'" x2="'+(it.p.x+dy)+'" y2="'+(it.p.y-dx)+'" class="kertik"/>');}
  else if(it.type==='grainline'){var a=Math.atan2(it.b.y-it.a.y,it.b.x-it.a.x);body.push('<line x1="'+it.a.x+'" y1="'+it.a.y+'" x2="'+it.b.x+'" y2="'+it.b.y+'" class="tanda"/>');body.push('<path d="M '+it.b.x+' '+it.b.y+' l '+(-5*Math.cos(a-.45))+' '+(-5*Math.sin(a-.45))+' M '+it.b.x+' '+it.b.y+' l '+(-5*Math.cos(a+.45))+' '+(-5*Math.sin(a+.45))+'" class="tanda"/>');}
 });
 var xml='<svg xmlns="'+NS+'" width="'+w+'mm" height="'+h+'mm" viewBox="'+x+' '+y+' '+w+' '+h+'"><title>TikuvCAD chizmasi — haqiqiy millimetr masshtabi</title><style>.kontur{fill:none;stroke:#142f35;stroke-width:.35;stroke-linejoin:round}.kertik{stroke:#d97706;stroke-width:.45}.tanda{fill:none;stroke:#0e7490;stroke-width:.35}</style>'+body.join('')+'</svg>';
 if(window.Android&&window.Android.saveFile){var saved=window.Android.saveFile('tikuvcad-1-1-mm.svg','image/svg+xml',xml);if(saved.indexOf('ERROR:')===0)throw Error(saved);el('cadStatus').textContent='SVG saqlandi: '+saved+' · 1:1 mm';}
 else{var blob=new Blob([xml],{type:'image/svg+xml'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='tikuvcad-1-1-mm.svg';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},1000);el('cadStatus').textContent='SVG eksport qilindi · 1:1 mm o‘lcham; chop etishda 100% tanlang';}
}

function fitToContent(){
 var pts=[];
 state.items.forEach(function(it){if(state.hiddenItems[it.id]||layerIsHidden(it.layer||'KONTUR'))return;if(it.type==='point'||it.type==='notch')pts.push(it.p);else if(it.type==='line'||it.type==='grainline')pts.push(it.a,it.b);else if(it.type==='curve'||it.type==='poly'||it.type==='polygon')pts=pts.concat(it.p||[]);else if(it.type==='bezierPath')pts=pts.concat(G.pathSegmentsPoints(it.segments));});
 if(!pts.length){state.zoom=1;state.pan={x:0,y:0};draw();el('cadStatus').textContent='Chizma bo‘sh';return false;}
 var b=G.bounds(pts),s=el('cadSvg'),vb=(s.getAttribute('viewBox')||'0 0 1200 800').split(/[ ,]+/).map(Number);
 var vw=Number.isFinite(vb[2])&&vb[2]>0?vb[2]:1200,vh=Number.isFinite(vb[3])&&vb[3]>0?vb[3]:800,pad=70;
 var bw=Math.max(b.width,1),bh=Math.max(b.height,1);
 state.zoom=Math.max(.2,Math.min(8,(vw-pad*2)/bw,(vh-pad*2)/bh));
 state.pan={x:vw/2-(b.x+b.width/2)*state.zoom,y:vh/2-(b.y+b.height/2)*state.zoom};
 draw();return true;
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
   if(segments.length){var pieceName=path.getAttribute('data-piece-name')||(path.closest('[data-piece-name]')&&path.closest('[data-piece-name]').getAttribute('data-piece-name'))||('Detal '+(index+1)),edgeId=path.getAttribute('data-edge-id')||('IMPORTED_EDGE_'+(index+1)),edgeName=path.getAttribute('data-edge-name')||'Tashqi kontur';var item={id:'D'+(state.seq+next.length),type:'bezierPath',layer:'KONTUR',segments:segments,closed:closed,label:pieceName+' · '+edgeName,pieceIndex:index,pieceName:pieceName,edgeId:edgeId,edgeName:edgeName};if(closed){try{var validationPoints=G.cleanContourPoints(pathFor(item),0.01);G.validatePolygon(validationPoints);}catch(validationError){throw Error('Detal '+(index+1)+' konturi yaroqsiz: '+validationError.message);}}next.push(item);}
  });
  live.querySelectorAll('line.grain').forEach(function(line){
   var a=rootPoint(line,Number(line.getAttribute('x1')),Number(line.getAttribute('y1')));
   var b=rootPoint(line,Number(line.getAttribute('x2')),Number(line.getAttribute('y2')));
   if(G.distance(a,b)>G.EPS)next.push({id:'D'+(state.seq+next.length),type:'grainline',layer:'TANDA',a:a,b:b});
  });
  live.querySelectorAll('line.notch').forEach(function(line){
   var a=rootPoint(line,Number(line.getAttribute('x1')),Number(line.getAttribute('y1')));
   var b=rootPoint(line,Number(line.getAttribute('x2')),Number(line.getAttribute('y2')));
   var dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy);
   if(L>G.EPS){
    var center=G.point((a.x+b.x)/2,(a.y+b.y)/2);
    var angle=Math.atan2(-dx,dy);
    next.push({id:'D'+(state.seq+next.length),type:'notch',layer:'KERTIK',p:center,angle:angle,lengthMm:L});
   }
  });
  if(!next.some(function(x){return x.type==='bezierPath'&&x.closed;}))throw Error('Yopiq detal konturi topilmadi');
  if(next.some(function(it){return !validItem(it);}))throw Error('Import geometriyasida xato bor');
 }finally{live.remove();}
 snap();next.forEach(function(it){state.seq++;state.items.push(it);});
 state.selected=next.find(function(x){return x.type==='bezierPath';}).id;
 draw();updateProps();fitToContent();el('cadStatus').textContent=next.filter(function(x){return x.type==='bezierPath'&&x.closed;}).length+' ta yopiq andoza detali CADga olindi · ekran markaziga moslandi · birlik mm';
}
function getClosedContours(){var out=[];state.items.forEach(function(it){if(it.parentPieceId)return;if((it.type==='bezierPath'&&it.closed)||it.type==='polygon'){var piece=PM?PM.findForItem(state.pieces,it.id):null;var contourItem=piece&&piece.seamAllowanceGeometryItemId?state.items.find(function(x){return x.id===piece.seamAllowanceGeometryItemId;}):it;if(!contourItem)return;var pts=pathFor(contourItem);if(!pts||pts.length<3)return;var clean=G.cleanContourPoints(pts,.01);G.validatePolygon(clean);function inside(q){var c=false;for(var i=0,j=clean.length-1;i<clean.length;j=i++){var a=clean[i],b=clean[j];if(((a.y>q.y)!==(b.y>q.y))&&(q.x<(b.x-a.x)*(q.y-a.y)/(b.y-a.y)+a.x))c=!c;}return c;}var grain=state.items.find(function(x){return x.type==='grainline'&&(x.parentPieceId===it.id||(piece&&piece.grainlineItemId===x.id))&&inside({x:(x.a.x+x.b.x)/2,y:(x.a.y+x.b.y)/2});});var sourceClean=piece&&piece.seamAllowanceGeometryItemId?G.cleanContourPoints(pathFor(it),.01):null;var sourceNotches=state.items.filter(function(x){return x.type==='notch'&&(x.parentPieceId===it.id||(piece&&piece.notchItemIds.indexOf(x.id)>=0));});var notches;if(sourceClean&&sourceNotches.length){var transfer=G.mapNotchesToOffsetContour(sourceNotches,sourceClean,clean,{maxDistance:8,minSpacing:5});notches=transfer.notches.map(function(mapped){return{x:Number(mapped.x.toFixed(3)),y:Number(mapped.y.toFixed(3)),angle:Number(mapped.angle)||0,sourceEdge:mapped.sourceEdge,sourceT:mapped.sourceT};});}else{notches=sourceNotches.map(function(x){return{x:Number(x.p.x.toFixed(3)),y:Number(x.p.y.toFixed(3)),angle:Number(x.angle)||0};});}var contour=clean.map(function(p){return{x:Number(p.x.toFixed(3)),y:Number(p.y.toFixed(3))};});var grainData=grain?{a:{x:Number(grain.a.x.toFixed(3)),y:Number(grain.a.y.toFixed(3))},b:{x:Number(grain.b.x.toFixed(3)),y:Number(grain.b.y.toFixed(3))}}:'fixed';out.push(piece&&PM?PM.toMarkerPiece(piece,contour,grainData,notches):{name:String(it.pieceName||it.label||it.id||('Detal '+(out.length+1))),quantity:1,grainline:grainData,allowRotate:!grain,notches:notches,contour:contour});}});return out;}
root.TikuvCADCAD={importPatternSvg:importPatternSvg,getClosedContours:getClosedContours,getItems:function(){return clone(state.items);},getPieces:function(){return clone(state.pieces);},createPieceForSelected:createPieceForSelected};

function save(){var data=JSON.stringify({version:1,units:'mm',items:state.items,pieces:state.pieces||[],annotations:state.annotations,layers:state.layers||[],hiddenLayers:state.hiddenLayers||{},activeLayer:state.activeLayer||'KONTUR',seq:state.seq,referenceImage:state.referenceImage},null,2);localStorage.setItem('tikuvcad.cad.v1',data);el('cadStatus').textContent='Loyiha qurilmada saqlandi';}
function exportDxf(){
 if(!state.items.length){el('cadStatus').textContent='DXF eksporti uchun chizma yo‘q';return;}
 try{
  var dxf=G.toDxf(state.items,{annotations:state.annotations||[],layers:state.layers||[]});if(window.Android&&window.Android.saveFile){var saved=window.Android.saveFile('tikuvcad-1-1-mm.dxf','application/dxf',dxf);if(saved.indexOf('ERROR:')===0)throw Error(saved);}else{var blob=new Blob([dxf],{type:'application/dxf'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='tikuvcad-1-1-mm.dxf';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},1000);}
  el('cadStatus').textContent='DXF R2000 eksport qilindi · birlik millimetr · Bezier egri chiziqlar SPLINE sifatida saqlandi';
 }catch(e){el('cadStatus').textContent='DXF eksport xatosi: '+e.message;}
}
function exportPdf1to1(){
 try{
  var conv=G.cadItemsToPdfPaths(state.items);
  var plan=G.planTiles(Math.max(conv.widthCm,0.1),Math.max(conv.heightCm,0.1));
  var pdf=G.buildTiledPdf(conv.paths,plan,{label:'TikuvCAD'});
  if(window.Android&&window.Android.saveFile){var saved=window.Android.saveFile('tikuvcad-1-1.pdf','application/pdf',pdf);if(saved.indexOf('ERROR:')===0)throw Error(saved);}
  else{var blob=new Blob([pdf],{type:'application/pdf'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='tikuvcad-1-1.pdf';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},1000);}
  el('cadStatus').textContent='PDF tayyor: '+plan.tiles.length+' ta A4 sahifa, 1:1 masshtab';
 }catch(e){el('cadStatus').textContent='PDF eksport xatosi: '+e.message;}
}
function exportProject(){var data=JSON.stringify({version:1,units:'mm',items:state.items,pieces:state.pieces||[],annotations:state.annotations,layers:state.layers||[],hiddenLayers:state.hiddenLayers||{},activeLayer:state.activeLayer||'KONTUR',seq:state.seq,referenceImage:state.referenceImage},null,2);if(window.Android&&window.Android.saveFile){var saved=window.Android.saveFile('tikuvcad-loyiha.json','application/json',data);el('cadStatus').textContent=saved;}else{var blob=new Blob([data],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='tikuvcad-loyiha.json';a.click();URL.revokeObjectURL(a.href);}}
function openFile(file){var r=new FileReader();r.onload=function(){try{var text=String(r.result||''),isDxf=/\.dxf$/i.test(file.name||'')||/^\s*0\s*\nSECTION\s*\n2\s*\nHEADER/m.test(text),items,seq=state.seq,summary='';var annotations=[],layers=[],pieces=[];if(isDxf){var parsed=G.fromDxf(text,{assumeUnitlessMm:true});annotations=parsed.annotations||[];layers=parsed.layerTable||[];items=parsed.items.map(function(it){it.id='D'+seq++;return it;});items.forEach(function(it){if(!validItem(it))throw Error('DXF geometriyasi CAD obyektiga aylantirilmadi');if(it.type==='polygon')G.validatePolygon(it.p);if((it.type==='line'||it.type==='grainline')&&G.distance(it.a,it.b)<G.EPS)throw Error('DXF ichida uzunligi nol chiziq bor');});summary='DXF import · '+items.length+' geometriya · birlik '+(parsed.units===0?'aniqlanmagan, mm deb olindi':parsed.units===4?'mm':parsed.units===5?'cm':parsed.units===6?'m':parsed.units===1?'inch':'feet')+' · yozuv '+annotations.length+' ta · qatlam '+(parsed.layers||[]).length+' ta · e’tiborsiz obyekt '+parsed.ignored;}else{var d=JSON.parse(text);if(!validProject(d))throw Error('Loyiha formati, detal raqamlari yoki geometriya qiymatlari noto‘g‘ri');items=d.items;annotations=d.annotations||[];layers=d.layers||[];pieces=d.pieces||[];seq=d.seq||items.length+1;summary='TikuvCAD loyihasi ochildi';}snap();state.items=items;state.pieces=pieces;state.annotations=annotations;state.layers=layers;state.hiddenItems={};state.hiddenLayers={};if(isDxf){layers.forEach(function(l){if(l&&l.visible===false)state.hiddenLayers[l.name]=true;});state.activeLayer=(layers.find(function(l){return l&&l.visible!==false&&!l.locked;})||{}).name||'KONTUR';}else{state.hiddenLayers=d.hiddenLayers||{};state.activeLayer=d.activeLayer||'KONTUR';}if(!layerNames().includes(state.activeLayer)||layerIsLocked(state.activeLayer)||layerIsHidden(state.activeLayer))state.activeLayer=layerNames().find(function(n){return !layerIsLocked(n)&&!layerIsHidden(n);})||'KONTUR';state.referenceImage=null;state.seq=seq;state.selected=null;draw();updateProps();el('cadStatus').textContent=summary;}catch(e){el('cadStatus').textContent='Fayl ochilmadi: '+e.message;}};r.readAsText(file);}
function init(){if(!el('cadSvg'))return;var saved;try{saved=JSON.parse(localStorage.getItem('tikuvcad.cad.v1')||'null');if(validProject(saved)){state.items=saved.items;state.pieces=saved.pieces||[];state.annotations=saved.annotations||[];state.layers=saved.layers||[];state.hiddenLayers=saved.hiddenLayers||{};state.activeLayer=saved.activeLayer||'KONTUR';state.seq=saved.seq||1;}}catch(e){}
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
 el('cadDartPickApex').onclick=function(){beginDartPick('apex');};
 el('cadDartPickLeg1').onclick=function(){beginDartPick('leg1');};
 el('cadDartPickLeg2').onclick=function(){beginDartPick('leg2');};
 el('cadDartPickMoving').onclick=function(){if(state.dartPickMode==='moving'){state.dartPickMode=null;draw();el('cadStatus').textContent='Nuqta tanlash tugadi';}else beginDartPick('moving');};
 el('cadDartClose').onclick=closeSelectedDart;el('cadDartOpen').onclick=reopenSelectedDart;el('cadPieceCreate').onclick=createPieceForSelected;el('cadPieceSave').onclick=savePieceMeta;el('cadPieceApplySeam').onclick=applyPieceSeamAllowance;el('cadSeamCheck').onclick=checkSeams;el('cadSeamUseA').onclick=function(){assignSelectedSeam('A');};el('cadSeamUseB').onclick=function(){assignSelectedSeam('B');};el('cadNotchAudit').onclick=auditSelectedNotches;if(el('cadNotchLength'))el('cadNotchLength').onchange=function(){var n=selectedItem(),v=Number(el('cadNotchLength').value);if(!n||n.type!=='notch'||!Number.isFinite(v)||v<1||v>20){el('cadStatus').textContent='Kertik uzunligi 1–20 mm bo‘lsin va kertik tanlansin';updateProps();return;}snap();n.lengthMm=v;draw();updateProps();el('cadStatus').textContent='Kertik uzunligi '+mm(v)+' mm qilib saqlandi';};el('cadFinishPoly').onclick=finishPolygon;el('cadSnap').onclick=function(){state.snap=!state.snap;el('cadSnap').classList.toggle('active',state.snap);el('cadStatus').textContent=state.snap?'Snap yoqilgan · 1 mm panjara':'Snap o‘chirilgan';};el('cadUndo').onclick=undo;el('cadRedo').onclick=redo;el('cadOffsetBtn').onclick=offset;el('cadRotate').onclick=function(){transformSelected('rotate',el('cadRotateAngle').value);};el('cadMirrorX').onclick=function(){transformSelected('mirrorX');};el('cadMirrorY').onclick=function(){transformSelected('mirrorY');};el('cadSave').onclick=save;el('cadExport').onclick=exportSvg;el('cadExportDxf').onclick=exportDxf;el('cadExportPdf').onclick=exportPdf1to1;el('cadProject').onclick=exportProject;el('cadOpen').onclick=function(){el('cadFile').click();};el('cadFile').onchange=function(e){if(e.target.files[0])openFile(e.target.files[0]);e.target.value='';};
 el('cadZoomIn').onclick=function(){state.zoom=Math.min(8,state.zoom*1.2);draw();};el('cadZoomOut').onclick=function(){state.zoom=Math.max(.2,state.zoom/1.2);draw();};el('cadFit').onclick=function(){fitToContent();};
 el('cadDelete').onclick=function(){if(!state.selected)return;var selected=selectedItem();if(!selected||!ensureLayerEditable(selected))return;snap();var deletedId=state.selected;state.hiddenItems[deletedId]=false;var owner=state.pieces.find(function(p){return p.seamAllowanceGeometryItemId===deletedId;});if(owner){var oi=state.pieces.findIndex(function(p){return p.id===owner.id;});state.pieces[oi]=PM.update(owner,{seamAllowanceGeometryItemId:''});}var parent=state.pieces.find(function(p){return p.geometryItemId===deletedId;});if(parent&&parent.seamAllowanceGeometryItemId)state.items=state.items.filter(function(x){return x.id!==parent.seamAllowanceGeometryItemId;});state.items=state.items.filter(function(x){return x.id!==deletedId;});state.pieces=state.pieces.filter(function(p){return p.geometryItemId!==deletedId;});state.selected=null;draw();updateProps();};
 el('cadClear').onclick=function(){if(!state.items.length)return;if(state.items.some(function(it){return layerIsLocked(it.layer||'KONTUR');})){el('cadStatus').textContent='Qulflangan qatlamda detallar bor. Ularni qulfi ochilmaguncha umumiy tozalash mumkin emas.';return;}snap();state.items=[];state.pieces=[];state.annotations=[];state.hiddenItems={};state.selected=null;draw();updateProps();};
 el('cadApplyXY').onclick=function(){var it=state.items.find(function(x){return x.id===state.selected;});if(!it||!ensureLayerEditable(it))return;var x=Number(el('cadX').value),y=Number(el('cadY').value);if(!Number.isFinite(x)||!Number.isFinite(y))return;snap();var old=it.type==='point'||it.type==='notch'?it.p:it.type==='line'||it.type==='grainline'?it.a:it.type==='bezierPath'?it.segments[0].p0:it.p[0],dx=x-old.x,dy=y-old.y;if(it.type==='point')it.p=G.point(x,y);else if(it.type==='line'||it.type==='grainline'){it.a=G.point(x,y);it.b=G.add(it.b,G.point(dx,dy));}else if(it.type==='notch')it.p=G.point(x,y);else if(it.type==='bezierPath')mapBezierPath(it,function(p){return G.add(p,G.point(dx,dy));});else it.p=it.p.map(function(p){return G.add(p,G.point(dx,dy));});draw();updateProps();};
 el('cadSnap').classList.toggle('active',state.snap);setTool('select');draw();updateProps();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})(window);
