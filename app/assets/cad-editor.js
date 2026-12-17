/* TikuvCAD interactive CAD editor. User geometry is stored separately from calculated pattern blocks. */
(function (root) {
  'use strict';
  var NS='http://www.w3.org/2000/svg', KEY='tikuvcad.cad.layers.v1';
  var tool='select', items=[], selected=null, pending=[], timeline=createHistory(120), svg=null, overlay=null, readout=null;
  var drag=null, snap=true, bound=false, documentKey='libos', basePaths=[], baseSelected=null, baseHistory=[], baseFuture=[];
  var activePointers={},multiTouch=false,gestureLock=false,lastCentroid=null,homeViewBox=null;
  function createHistory(limit){
    var undo=[],redo=[],max=Number.isInteger(limit)&&limit>0?limit:120;
    return{
      record:function(type,before){if(type!=='base'&&type!=='items')throw new TypeError('Noma’lum CAD tarixi turi');undo.push({type:type,before:before});if(undo.length>max)undo.shift();redo=[];},
      undo:function(snapshot){var action=undo.pop();if(!action)return null;redo.push({type:action.type,before:snapshot(action.type)});return action;},
      redo:function(snapshot){var action=redo.pop();if(!action)return null;undo.push({type:action.type,before:snapshot(action.type)});return action;},
      clear:function(){undo=[];redo=[];},
      sizes:function(){return{undo:undo.length,redo:redo.length};}
    };
  }
  function centroid(){var ids=Object.keys(activePointers);if(!ids.length)return null;var x=0,y=0;ids.forEach(function(id){x+=activePointers[id].x;y+=activePointers[id].y;});return{x:x/ids.length,y:y/ids.length};}
  function storageKey(){return KEY+'.'+documentKey;}
  function baseKey(){return KEY+'.base.'+documentKey;}
  function readBase(){try{return JSON.parse(localStorage.getItem(baseKey())||'{}');}catch(e){return{};}}
  function saveBase(){var o={};basePaths.forEach(function(p){if(p.edited)o[p.index]=p.d;});try{localStorage.setItem(baseKey(),JSON.stringify(o));}catch(e){}}
  function parsePath(d){
    if(typeof d!=='string'||!d.trim())throw new TypeError('SVG konturi bo‘sh yoki matn emas');
    var tokens=[],re=/[a-zA-Z]|[-+]?(?:\d+\.\d*|\.\d+|\d+)(?:[eE][-+]?\d+)?/g,last=0,m;
    while((m=re.exec(d))!==null){
      if(!/^[\s,]*$/.test(d.slice(last,m.index)))throw new Error('SVG konturida noto‘g‘ri belgi bor');
      tokens.push(m[0]);last=re.lastIndex;
    }
    if(!/^[\s,]*$/.test(d.slice(last)))throw new Error('SVG konturining oxirida noto‘g‘ri belgi bor');
    if(!tokens.length)throw new Error('SVG konturida buyruq topilmadi');
    var i=0,cmd=null,x=0,y=0,start={x:0,y:0},segs=[];
    function isCommand(t){return /^[a-zA-Z]$/.test(t);}
    function number(){
      if(i>=tokens.length||isCommand(tokens[i]))throw new Error('SVG konturida koordinata yetishmaydi');
      var n=Number(tokens[i++]);if(!Number.isFinite(n))throw new Error('SVG koordinatasi noto‘g‘ri');return n;
    }
    while(i<tokens.length){
      if(isCommand(tokens[i]))cmd=tokens[i++];
      else if(!cmd)throw new Error('SVG konturida buyruq yetishmaydi');
      var rel=cmd===cmd.toLowerCase(),c=cmd.toUpperCase();
      if(c==='Z'){segs.push({type:'Z'});x=start.x;y=start.y;cmd=null;continue;}
      if(c!=='M'&&c!=='L'&&c!=='C')throw new Error('SVG '+cmd+' buyrug‘i hozircha tahrirlash uchun qo‘llanmaydi');
      if(i>=tokens.length||isCommand(tokens[i]))throw new Error('SVG '+cmd+' buyrug‘ida koordinatalar yo‘q');
      if(c==='M'||c==='L'){
        var nx=number(),ny=number();if(rel){nx+=x;ny+=y;}x=nx;y=ny;
        if(c==='M'){start={x:x,y:y};segs.push({type:'M',p:{x:x,y:y}});cmd=rel?'l':'L';}
        else segs.push({type:'L',p:{x:x,y:y}});
      }else{
        var a=[number(),number(),number(),number(),number(),number()];
        if(rel){for(var z=0;z<6;z+=2){a[z]+=x;a[z+1]+=y;}}
        x=a[4];y=a[5];segs.push({type:'C',c1:{x:a[0],y:a[1]},c2:{x:a[2],y:a[3]},p:{x:x,y:y}});
      }
    }
    if(!segs.length||segs[0].type!=='M')throw new Error('SVG konturi M nuqtasi bilan boshlanishi kerak');
    return segs;
  }
  function pathString(segs){return segs.map(function(q){if(q.type==='Z')return 'Z';if(q.type==='M'||q.type==='L')return q.type+q.p.x+','+q.p.y;return 'C'+q.c1.x+','+q.c1.y+' '+q.c2.x+','+q.c2.y+' '+q.p.x+','+q.p.y;}).join(' ');}
  function matrixFor(elm){try{var a=svg.getCTM(),b=elm.getCTM();return a.inverse().multiply(b);}catch(e){return null;}}
  function transformPoint(m,p){return m?{x:m.a*p.x+m.c*p.y+m.e,y:m.b*p.x+m.d*p.y+m.f}:{x:p.x,y:p.y};}
  function inversePoint(m,p){if(!m)return p;var det=m.a*m.d-m.b*m.c;if(Math.abs(det)<1e-10)return p;var x=p.x-m.e,y=p.y-m.f;return{x:(m.d*x-m.c*y)/det,y:(-m.b*x+m.a*y)/det};}
  function refreshBase(){if(!svg)return;var previous={};basePaths.forEach(function(p){previous[p.index]=p.originalD;});basePaths=[];var stored=readBase(),warnings=[];Array.prototype.forEach.call(svg.querySelectorAll('path.edge'),function(path,index){var original=previous[index]||path.getAttribute('d'),d0=stored[index]||original,segs;try{segs=parsePath(d0);}catch(e){warnings.push('Detal konturi '+(index+1)+' tahrirlash uchun o‘qilmadi: '+e.message);return;}if(stored[index])path.setAttribute('d',d0);basePaths.push({index:index,path:path,d:d0,originalD:original,segs:segs,matrix:matrixFor(path),edited:!!stored[index]});});if(warnings.length)updateReadout(warnings[0]+' · Asl chizma saqlab qolindi');}
  function drawBaseHandles(){if(!overlay||!baseSelected)return;var bp=basePaths.find(function(x){return x.index===baseSelected.index;});if(!bp)return;var seg=bp.segs[baseSelected.si];if(!seg)return;var pts=seg.type==='C'?[['c1',seg.c1],['c2',seg.c2],['p',seg.p]]:(seg.type==='M'||seg.type==='L')?[['p',seg.p]]:[];pts.forEach(function(pair){var p=transformPoint(bp.matrix,pair[1]),active=baseSelected.handle===pair[0];overlay.appendChild(node('circle',{cx:p.x,cy:p.y,r:active?1.35:.8,fill:active?'#dc2626':'#0f766e',stroke:'#fff','stroke-width':'.25','data-base':'1'}));});}
  function baseSnapshot(){return JSON.stringify(basePaths.map(function(p){return{index:p.index,d:p.d};}));}
  function recordUndo(type,before){timeline.record(type,before);}
  function restoreItems(raw){items=JSON.parse(raw||'[]');selected=null;pending=[];save();render();}
  function checkpointBase(){recordUndo('base',baseSnapshot());}
  function restoreBase(raw){var arr=JSON.parse(raw||'[]'),map={};arr.forEach(function(x){map[x.index]=x.d;});basePaths.forEach(function(p){if(map[p.index]){p.d=map[p.index];p.segs=parsePath(p.d);p.path.setAttribute('d',p.d);p.edited=true;}else{p.d=p.originalD;p.segs=parsePath(p.originalD);p.path.setAttribute('d',p.originalD);p.edited=false;}});saveBase();render();}
  function nearestBase(p){
    var best=null,dist=Infinity,screen=svg&&svg.getScreenCTM(),scale=screen?Math.hypot(screen.a,screen.b):1,limit=18/Math.max(scale,.001);
    function offer(bp,si,key,q){var z=d(p,q);if(z<dist){dist=z;best={index:bp.index,si:si,handle:key,point:q};}}
    basePaths.forEach(function(bp){
      var cursor=null,startPoint=null;
      bp.segs.forEach(function(seg,si){
        if(seg.type==='M'){cursor=seg.p;startPoint=seg.p;offer(bp,si,'p',transformPoint(bp.matrix,seg.p));return;}
        if(seg.type==='L'&&cursor){
          var a=transformPoint(bp.matrix,cursor),b=transformPoint(bp.matrix,seg.p),z=lineDistance(p,a,b);
          if(z<dist){dist=z;best={index:bp.index,si:si,handle:'p',point:b};}
          offer(bp,si,'p',b);cursor=seg.p;return;
        }
        if(seg.type==='C'&&cursor){
          var a=transformPoint(bp.matrix,cursor),c1=transformPoint(bp.matrix,seg.c1),c2=transformPoint(bp.matrix,seg.c2),b=transformPoint(bp.matrix,seg.p),z=curveDistance(p,cursor,seg.c1,seg.c2,seg.p,bp.matrix);
          if(z<dist){dist=z;best={index:bp.index,si:si,handle:'p',point:b};}
          offer(bp,si,'c1',c1);offer(bp,si,'c2',c2);offer(bp,si,'p',b);cursor=seg.p;return;
        }
        if(seg.type==='Z'&&cursor&&startPoint){
          var a=transformPoint(bp.matrix,cursor),b=transformPoint(bp.matrix,startPoint),z=lineDistance(p,a,b);
          if(z<dist){dist=z;best={index:bp.index,si:0,handle:'p',point:b};}cursor=startPoint;
        }
      });
    });
    return dist<limit?best:null;
  }
  function resetBase(){
    if(!basePaths.length)return;
    recordUndo('base',baseSnapshot());
    basePaths.forEach(function(p){p.d=p.originalD;p.segs=parsePath(p.originalD);p.path.setAttribute('d',p.originalD);p.edited=false;});
    saveBase();baseSelected=null;render();updateReadout('Asosiy andoza dastlabki holatiga qaytarildi');
  }
  function setDocumentKey(k){k=String(k||'libos');if(k===documentKey)return;save();saveBase();documentKey=k;items=[];selected=null;baseSelected=null;pending=[];timeline.clear();baseHistory=[];baseFuture=[];load();refreshBase();render();}
  function el(tag,attrs){var n=document.createElementNS(NS,tag);Object.keys(attrs||{}).forEach(function(k){n.setAttribute(k,attrs[k]);});return n;}
  function clone(v){return JSON.parse(JSON.stringify(v));}
  function save(){try{localStorage.setItem(storageKey(),JSON.stringify(items));}catch(e){}}
  function load(){try{var v=JSON.parse(localStorage.getItem(storageKey())||'[]');if(Array.isArray(v))items=v;}catch(e){items=[];}}
  function checkpoint(){recordUndo('items',JSON.stringify(items));save();}
  function currentSnapshot(type){return type==='base'?baseSnapshot():JSON.stringify(items);}
  function undo(){var action=timeline.undo(currentSnapshot);if(!action)return;if(action.type==='base')restoreBase(action.before);else restoreItems(action.before);}
  function redo(){var action=timeline.redo(currentSnapshot);if(!action)return;if(action.type==='base')restoreBase(action.before);else restoreItems(action.before);}
  function snapToMm(value){return Number.isFinite(value)?Math.round(value*10)/10:null;}
  function snapPoint(p){if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))return null;return snap?{x:snapToMm(p.x),y:snapToMm(p.y)}:{x:p.x,y:p.y};}
  function clientToSvgPoint(evt,target,doSnap){if(!target||!evt||!Number.isFinite(evt.clientX)||!Number.isFinite(evt.clientY)||typeof target.createSVGPoint!=='function')return null;try{var p=target.createSVGPoint();p.x=evt.clientX;p.y=evt.clientY;var m=target.getScreenCTM();if(!m||typeof m.inverse!=='function')return null;var q=p.matrixTransform(m.inverse());if(!q||!Number.isFinite(q.x)||!Number.isFinite(q.y))return null;return doSnap?snapPoint(q):{x:q.x,y:q.y};}catch(e){return null;}}
  function coords(evt){return clientToSvgPoint(evt,svg,snap);}
  function fmt(n){return (Math.round(n*1000)/10).toFixed(1);}
  function mm(n){return (Math.round(n*10)/10).toFixed(1)+' mm';}
  function textAt(x,y,value,color,size){var t=node('text',{x:x,y:y,fill:color||'#334155','font-size':size||'1.35','text-anchor':'middle','paint-order':'stroke','stroke':'#fff','stroke-width':'.45','stroke-linejoin':'round'});t.textContent=value;overlay.appendChild(t);}
  function d(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}
  function lineDistance(p,a,b){var dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;if(!l)return d(p,a);var t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/l));return d(p,{x:a.x+t*dx,y:a.y+t*dy});}
  function curveDistance(p,a,c1,c2,b,matrix){
    var pts=[a,c1,c2,b].map(function(q){return transformPoint(matrix,q);}),flat;
    if(root.TCCAD&&typeof root.TCCAD.flattenCubic==='function')flat=root.TCCAD.flattenCubic(pts[0],pts[1],pts[2],pts[3],0.005,18);
    else {
      flat=[pts[0]];
      function split(q0,q1,q2,q3,depth){
        var chord=d(q0,q3),flatness=Math.max(lineDistance(q1,q0,q3),lineDistance(q2,q0,q3));
        if(depth>=18||flatness<=0.005){flat.push(q3);return;}
        var p01={x:(q0.x+q1.x)/2,y:(q0.y+q1.y)/2},p12={x:(q1.x+q2.x)/2,y:(q1.y+q2.y)/2},p23={x:(q2.x+q3.x)/2,y:(q2.y+q3.y)/2},p012={x:(p01.x+p12.x)/2,y:(p01.y+p12.y)/2},p123={x:(p12.x+p23.x)/2,y:(p12.y+p23.y)/2},mid={x:(p012.x+p123.x)/2,y:(p012.y+p123.y)/2};
        split(q0,p01,p012,mid,depth+1);split(mid,p123,p23,q3,depth+1);
      }
      split(pts[0],pts[1],pts[2],pts[3],0);
    }
    var best=Infinity;for(var i=1;i<flat.length;i++)best=Math.min(best,lineDistance(p,flat[i-1],flat[i]));return best;
  }
  function nearest(p){var best=null,dist=Infinity;items.forEach(function(it){var z=Infinity;if(it.type==='point')z=d(p,it.p);else if(it.type==='line'||it.type==='offset'||it.type==='measure')z=lineDistance(p,it.a,it.b);else if(it.type==='curve'){z=curveDistance(p,it.a,it.c1,it.c2,it.b,null);}else if(it.type==='cutContour'&&Array.isArray(it.points)){for(var k=0;k<it.points.length;k++)z=Math.min(z,lineDistance(p,it.points[k],it.points[(k+1)%it.points.length]));}if(z<dist){dist=z;best=it;}});return dist<1.2?best:null;}
  function bezier(it,t){var u=1-t;return{x:u*u*u*it.a.x+3*u*u*t*it.c1.x+3*u*t*t*it.c2.x+t*t*t*it.b.x,y:u*u*u*it.a.y+3*u*u*t*it.c1.y+3*u*t*t*it.c2.y+t*t*t*it.b.y};}
  function node(tag,attrs){return el(tag,attrs);}
  function gridForViewBox(vb,limit){
    if(!vb||![vb.x,vb.y,vb.width,vb.height].every(Number.isFinite)||vb.width<=0||vb.height<=0)return [];
    limit=Number.isInteger(limit)&&limit>0?limit:5000;
    var step=.1,x0=Math.ceil(vb.x/step-1e-8),x1=Math.floor((vb.x+vb.width)/step+1e-8),y0=Math.ceil(vb.y/step-1e-8),y1=Math.floor((vb.y+vb.height)/step+1e-8);
    var count=(x1-x0+1)+(y1-y0+1);if(!Number.isFinite(count)||count>limit)return [];
    var lines=[];for(var ix=x0;ix<=x1;ix++){var x=ix*step;lines.push({axis:'x',value:Number(x.toFixed(4)),major:ix%10===0});}
    for(var iy=y0;iy<=y1;iy++){var y=iy*step;lines.push({axis:'y',value:Number(y.toFixed(4)),major:iy%10===0});}
    return lines;
  }
  function drawGrid(){
    if(!svg)return;var old=svg.querySelector('#cad-grid-layer');if(old)old.remove();
    var a=(svg.getAttribute('viewBox')||'').trim().split(/[ ,]+/).map(Number);
    if(a.length!==4||!a.every(Number.isFinite)||a[2]<=0||a[3]<=0)return;
    var vb={x:a[0],y:a[1],width:a[2],height:a[3]},lines=gridForViewBox(vb,5000);if(!lines.length)return;
    var g=node('g',{id:'cad-grid-layer','data-editor-only':'true','pointer-events':'none'}),minor=[],major=[];
    lines.forEach(function(q){var target=q.major?major:minor;if(q.axis==='x')target.push('M'+q.value+','+vb.y+'V'+(vb.y+vb.height));else target.push('M'+vb.x+','+q.value+'H'+(vb.x+vb.width));});
    if(minor.length)g.appendChild(node('path',{d:minor.join(' '),fill:'none',stroke:'#dbe4e8','stroke-width':'.012','vector-effect':'non-scaling-stroke'}));
    if(major.length)g.appendChild(node('path',{d:major.join(' '),fill:'none',stroke:'#aebfc8','stroke-width':'.025','vector-effect':'non-scaling-stroke'}));
    var labels=node('g',{fill:'#526875','font-size':'.65','font-family':'sans-serif','pointer-events':'none'});
    lines.forEach(function(q){if(!q.major)return;if(q.axis==='x'){var tx=node('text',{x:q.value+.08,y:vb.y+.8,'paint-order':'stroke',stroke:'#fff','stroke-width':'.12'});tx.textContent=String(Math.round(q.value));labels.appendChild(tx);}else{var ty=node('text',{x:vb.x+.12,y:q.value-.08,'paint-order':'stroke',stroke:'#fff','stroke-width':'.12'});ty.textContent=String(Math.round(q.value));labels.appendChild(ty);}});
    g.appendChild(labels);
    var bg=svg.querySelector('rect');if(bg&&bg.parentNode===svg)svg.insertBefore(g,bg.nextSibling);else svg.insertBefore(g,svg.firstChild);
  }
  function render(){
    if(!svg)return;
    drawGrid();
    var old=svg.querySelector('#cad-user-layer');if(old)old.remove();
    overlay=node('g',{id:'cad-user-layer','data-layer':'user'});
    items.forEach(function(it){
      var attrs={fill:'none',stroke:it.id===selected?'#d97706':'#2563eb','stroke-width':it.id===selected?'.55':'.35','vector-effect':'non-scaling-stroke'};
      if(it.type==='point'){
        overlay.appendChild(node('circle',{cx:it.p.x,cy:it.p.y,r:it.id===selected?1.15:.75,fill:'#2563eb',stroke:'#fff','stroke-width':'.2'}));textAt(it.p.x+1.8,it.p.y-1.8,'X '+mm(it.p.x*10)+' Y '+mm(it.p.y*10),'#1d4ed8');
      } else if(it.type==='curve'){
        overlay.appendChild(node('path',Object.assign({d:'M'+it.a.x+','+it.a.y+' C'+it.c1.x+','+it.c1.y+' '+it.c2.x+','+it.c2.y+' '+it.b.x+','+it.b.y},attrs)));var cl=root.TCCAD?root.TCCAD.cubicLength(it.a,it.c1,it.c2,it.b):d(it.a,it.b);textAt((it.a.x+it.b.x)/2,(it.a.y+it.b.y)/2-2,'Egri: '+mm(cl*10),'#1d4ed8','1.4');
        if(it.id===selected){[it.a,it.c1,it.c2,it.b].forEach(function(p){overlay.appendChild(node('circle',{cx:p.x,cy:p.y,r:'.7',fill:'#d97706'}));});}
      } else {
        overlay.appendChild(node('line',Object.assign({x1:it.a.x,y1:it.a.y,x2:it.b.x,y2:it.b.y},attrs)));
        var mid={x:(it.a.x+it.b.x)/2,y:(it.a.y+it.b.y)/2};var len=d(it.a,it.b),ang=(Math.atan2(it.b.y-it.a.y,it.b.x-it.a.x)*180/Math.PI);if(it.type==='measure'){textAt(mid.x,mid.y-1.8,mm(len*10)+' / '+ang.toFixed(1)+'°','#b45309','1.7');}else if(it.type==='line'||it.type==='offset'){textAt(mid.x,mid.y-1.5,mm(len*10)+' '+ang.toFixed(1)+'°',it.id===selected?'#b45309':'#1d4ed8','1.45');}textAt(it.a.x,it.a.y-1.5,'('+mm(it.a.x*10)+', '+mm(it.a.y*10)+')','#475569','1.05');textAt(it.b.x,it.b.y+2.3,'('+mm(it.b.x*10)+', '+mm(it.b.y*10)+')','#475569','1.05');
        if(it.id===selected){[it.a,it.b].forEach(function(p){overlay.appendChild(node('circle',{cx:p.x,cy:p.y,r:'.7',fill:'#d97706'}));});}
      }
    });
    svg.appendChild(overlay);
    drawBaseHandles();populateManual();updateReadout();
  }
  function updateReadout(msg){var elr=document.getElementById('cadStatus');if(!elr)return;if(msg){elr.textContent=msg;return;}if(baseSelected){var bp=basePaths.find(function(x){return x.index===baseSelected.index;}),seg=bp&&bp.segs[baseSelected.si],q=seg&&seg[baseSelected.handle];if(q){var rp=transformPoint(bp.matrix,q);elr.textContent='Asosiy andoza nuqtasi · X '+mm(rp.x*10)+' · Y '+mm(rp.y*10);return;}}var t=selected&&items.find(function(x){return x.id===selected;});if(t){if(t.type==='point')elr.textContent='Nuqta: X '+mm(t.p.x*10)+', Y '+mm(t.p.y*10);else if(t.a&&t.b)elr.textContent=(t.type==='curve'?'Egri chiziq':t.type==='offset'?'Offset':t.type==='measure'?'O‘lchov':'Chiziq')+' · '+mm((t.type==='curve'&&root.TCCAD?root.TCCAD.cubicLength(t.a,t.c1,t.c2,t.b):d(t.a,t.b))*10)+' · burchak '+(Math.atan2(t.b.y-t.a.y,t.b.x-t.a.x)*180/Math.PI).toFixed(1)+'°';else elr.textContent='Detal tanlandi';}else elr.textContent='Aniqlik: 1 mm · koordinata va uzunliklar mm da hisoblanadi';}

  function val(id){var e=document.getElementById(id);return e&&e.value!==''?Number(e.value):null;}
  function put(id,v){var e=document.getElementById(id);if(e)e.value=v===undefined||v===null?'':(Math.round(v*10)/10).toFixed(1);}
  function populateManual(){
    var it=items.find(function(x){return x.id===selected;}),type=document.getElementById('cadEditType');
    if(!it&&baseSelected){var bp=basePaths.find(function(x){return x.index===baseSelected.index;}),seg=bp&&bp.segs[baseSelected.si],key=baseSelected.handle,q=seg&&seg[key];if(type)type.textContent='Asosiy andoza · '+key;['cadAx','cadAy','cadBx','cadBy','cadC1x','cadC1y','cadC2x','cadC2y','cadLength','cadAngle'].forEach(function(k){put(k,null);});if(q){var globalPoint=transformPoint(bp.matrix,q);put(key==='p'?'cadAx':key==='c1'?'cadC1x':'cadC2x',globalPoint.x*10);put(key==='p'?'cadAy':key==='c1'?'cadC1y':'cadC2y',globalPoint.y*10);}return;}
    if(!it){if(type)type.textContent='Tanlanmagan';['cadAx','cadAy','cadBx','cadBy','cadC1x','cadC1y','cadC2x','cadC2y','cadLength','cadAngle'].forEach(function(k){put(k,null);});return;}
    if(type)type.textContent=it.type==='curve'?'Egri chiziq':it.type==='point'?'Nuqta':it.type==='offset'?'Offset':it.type==='measure'?'O‘lchov':'Chiziq';
    var a=it.type==='point'?it.p:it.a,b=it.b;
    put('cadAx',a?a.x*10:null);put('cadAy',a?a.y*10:null);put('cadBx',b?b.x*10:null);put('cadBy',b?b.y*10:null);
    put('cadC1x',it.c1?it.c1.x*10:null);put('cadC1y',it.c1?it.c1.y*10:null);put('cadC2x',it.c2?it.c2.x*10:null);put('cadC2y',it.c2?it.c2.y*10:null);
    put('cadLength',a&&b?d(a,b)*10:null);put('cadAngle',a&&b?Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI:null);
  }
  function applyManual(){
    var it=items.find(function(x){return x.id===selected;});
    if(!it&&baseSelected){var bp=basePaths.find(function(x){return x.index===baseSelected.index;}),seg=bp&&bp.segs[baseSelected.si],key=baseSelected.handle,xid=key==='p'?'cadAx':key==='c1'?'cadC1x':'cadC2x',yid=key==='p'?'cadAy':key==='c1'?'cadC1y':'cadC2y',xv=val(xid),yv=val(yid);if(!bp||!seg||xv===null||yv===null||!Number.isFinite(xv)||!Number.isFinite(yv)){updateReadout('Tanlangan kontur nuqtasining X/Y qiymatini kiriting');return;}var before=JSON.stringify(basePaths.map(function(p){return{index:p.index,d:p.d};})),localPoint=inversePoint(bp.matrix,{x:xv/10,y:yv/10});seg[key]={x:localPoint.x,y:localPoint.y};bp.d=pathString(bp.segs);bp.path.setAttribute('d',bp.d);bp.edited=true;saveBase();recordUndo('base',before);refreshBase();render();updateReadout('Asosiy andoza nuqtasi qo‘lda o‘zgartirildi');return;}
    if(!it){updateReadout('Avval tahrirlanadigan nuqta yoki chiziqni tanlang');return;}
    var ax=val('cadAx'),ay=val('cadAy'),bx=val('cadBx'),by=val('cadBy');
    if(ax===null||ay===null||!Number.isFinite(ax)||!Number.isFinite(ay)){updateReadout('A nuqtaning X/Y qiymatlari to‘g‘ri bo‘lishi kerak');return;}
    var next=clone(it);
    if(it.type==='point')next.p={x:ax/10,y:ay/10};
    else {
      if(bx===null||by===null||!Number.isFinite(bx)||!Number.isFinite(by)){updateReadout('B nuqtaning X/Y qiymatlari to‘g‘ri bo‘lishi kerak');return;}
      next.a={x:ax/10,y:ay/10};next.b={x:bx/10,y:by/10};
      var useLengthAngle=document.getElementById('cadUseLengthAngle');
      if(useLengthAngle&&useLengthAngle.checked){
        if(it.type==='curve'){updateReadout('Egri chiziqda uzunlik/burchak rejimi ishlatilmaydi');return;}
        var length=val('cadLength'),angle=val('cadAngle');
        if(length===null||!Number.isFinite(length)||length<=0||angle===null||!Number.isFinite(angle)){
          updateReadout('Musbat uzunlik va to‘g‘ri burchak kiriting');return;
        }
        var rad=angle*Math.PI/180;
        next.b={x:next.a.x+length/10*Math.cos(rad),y:next.a.y+length/10*Math.sin(rad)};
      }
      if(it.type==='curve'){
        var c1x=val('cadC1x'),c1y=val('cadC1y'),c2x=val('cadC2x'),c2y=val('cadC2y');
        if([c1x,c1y,c2x,c2y].some(function(v){return v===null||!Number.isFinite(v);}))
          {updateReadout('C1 va C2 koordinatalarini to‘liq kiriting');return;}
        next.c1={x:c1x/10,y:c1y/10};next.c2={x:c2x/10,y:c2y/10};
      }
      if((it.type==='line'||it.type==='offset'||it.type==='measure')&&d(next.a,next.b)<0.000001){
        updateReadout('Chiziq uzunligi 0 mm bo‘lishi mumkin emas');return;
      }
    }
    checkpoint();
    Object.keys(next).forEach(function(k){it[k]=next[k];});
    render();save();updateReadout('Qo‘lda kiritilgan o‘zgarish saqlandi');
  }
  function deleteSelected(){var i=items.findIndex(function(x){return x.id===selected;});if(i<0)return;checkpoint();items.splice(i,1);selected=null;render();save();updateReadout('Tanlangan element o‘chirildi');}
  function duplicateSelected(){var it=items.find(function(x){return x.id===selected;});if(!it)return;var copy=clone(it);delete copy.id;
    if(copy.type==='point'){copy.p.x+=1;copy.p.y+=1;}else ['a','b','c1','c2'].forEach(function(k){if(copy[k]){copy[k].x+=1;copy[k].y+=1;}});
    add(copy);updateReadout('Element 10 mm siljitilgan nusxalandi');
  }
  function id(){return 'cad-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);}
  function add(item){checkpoint();item.id=id();items.push(item);selected=item.id;pending=[];render();save();}
  function setTool(t){tool=t;pending=[];if(svg){svg.style.touchAction='none';var cv=document.getElementById('canvas');if(cv)cv.style.touchAction='none';}document.querySelectorAll('[data-cad-tool]').forEach(function(b){b.classList.toggle('active',b.dataset.cadTool===t);});var labels={select:'Tanlash: detalni bosing',move:'Ko‘chirish: detalni ushlab torting',point:'Nuqta: chizmaga bosing',line:'Chiziq: boshlanish va tugash nuqtasini belgilang',curve:'Egri chiziq: 4 ta boshqaruv nuqtasini belgilang',measure:'O‘lchov: ikki nuqtani belgilang',offset:'Offset: chiziqni tanlang, masofani kiriting',clear:'Tozalash: faqat qo‘shimcha chizmalarni o‘chiradi'};updateReadout(labels[t]||'');}
  function contourPoints(bp){
    if(!bp||!bp.segs||!bp.segs.some(function(s){return s.type==='Z';}))throw new Error('Tanlangan detal yopiq kontur emas');
    var pts=[],cursor=null,start=null,closed=false;
    bp.segs.forEach(function(seg){
      if(seg.type==='M'){if(pts.length)throw new Error('Bir nechta konturli detal hozircha qo‘llanmaydi');cursor=seg.p;start=seg.p;pts.push(transformPoint(bp.matrix,seg.p));}
      else if(seg.type==='L'){if(!cursor)throw new Error('Kontur boshlanish nuqtasi topilmadi');pts.push(transformPoint(bp.matrix,seg.p));cursor=seg.p;}
      else if(seg.type==='C'){if(!cursor)throw new Error('Bezier boshlanish nuqtasi topilmadi');var flat=root.TCCAD.flattenCubic(cursor,seg.c1,seg.c2,seg.p,.015,18);flat.slice(1).forEach(function(p){pts.push(transformPoint(bp.matrix,p));});cursor=seg.p;}
      else if(seg.type==='Z'){closed=true;cursor=start;}
    });
    if(!closed||pts.length<3)throw new Error('Chok haqi uchun yopiq, kamida 3 nuqtali kontur kerak');
    if(d(pts[0],pts[pts.length-1])<1e-8)pts.pop();
    return pts;
  }
  function applySeamAllowance(){
    if(!root.TCCAD){updateReadout('Geometriya yadrosi yuklanmagan');return;}
    if(!baseSelected){updateReadout('Avval Tanlash rejimida detal konturini bosing');return;}
    var bp=basePaths.find(function(x){return x.index===baseSelected.index;});
    var input=document.getElementById('cadOffsetMm'),mm=Number(input&&input.value||7);
    if(!Number.isFinite(mm)||mm<=0||mm>100){updateReadout('Chok haqi 1–100 mm oralig‘ida bo‘lsin');return;}
    try{
      var source=contourPoints(bp),result=root.TCCAD.seamAllowance(source,mm,4);
      checkpoint();
      items.push({id:id(),type:'cutContour',points:result.points,allowanceMm:mm,sourceIndex:bp.index});
      selected=items[items.length-1].id;save();render();
      updateReadout(mm+' mm chok haqi tashqi kesish konturi yaratildi. Asl kontur saqlandi.');
    }catch(e){updateReadout('Chok haqi yaratilmadi: '+e.message);}
  }
  function offsetSelected(){var it=items.find(function(x){return x.id===selected;});if(!it||!(it.type==='line'||it.type==='offset')){updateReadout('Offset uchun avval chiziqni tanlang');return;}var input=document.getElementById('cadOffsetMm'),mm=Math.max(0,Number(input&&input.value||7));if(!Number.isFinite(mm)||mm<=0){updateReadout('Offset masofasi 0 dan katta bo‘lsin');return;}var dx=it.b.x-it.a.x,dy=it.b.y-it.a.y,len=Math.hypot(dx,dy);if(len<1e-8)return;var cm=mm/10,nx=dy/len,ny=-dx/len;add({type:'offset',a:{x:it.a.x+nx*cm,y:it.a.y+ny*cm},b:{x:it.b.x+nx*cm,y:it.b.y+ny*cm}});updateReadout(mm+' mm offset yaratildi');}
  function clear(){if(!items.length)return;checkpoint();items=[];selected=null;pending=[];render();save();updateReadout('Qo‘shimcha CAD chizmalari tozalandi; asosiy andoza saqlandi');}
  function onDown(evt){if(evt.button!==undefined&&evt.button!==0)return;if(evt.pointerType==='touch'){activePointers[evt.pointerId]={x:evt.clientX,y:evt.clientY};if(svg.setPointerCapture)try{svg.setPointerCapture(evt.pointerId);}catch(e){}if(Object.keys(activePointers).length>=2){multiTouch=true;gestureLock=true;drag=null;lastCentroid=centroid();evt.preventDefault();return;}if(gestureLock)return;}var p=coords(evt);if(!p){updateReadout('Chizma koordinatasi aniqlanmadi — ekran masshtabini tekshiring');return;}var bh=(tool==='select'||tool==='move')?nearestBase(p):null;if(bh){baseSelected=bh;selected=null;if(tool==='move'){drag={base:true,start:p,original:JSON.parse(JSON.stringify(basePaths.find(function(x){return x.index===bh.index;}).segs)),before:JSON.stringify(basePaths.map(function(x){return{index:x.index,d:x.d};})),handle:bh};svg.setPointerCapture&&svg.setPointerCapture(evt.pointerId);}render();updateReadout(tool==='move'?'Asosiy andoza nuqtasi tanlandi — sudrab ko‘chiring':'Asosiy andoza nuqtasi tanlandi — ko‘chirish uchun Ko‘chirish rejimini tanlang');return;}
    if(tool==='point'){add({type:'point',p:p});return;}
    if(tool==='select'||tool==='move'){var hit=nearest(p);selected=hit&&hit.id;if(hit){if(tool==='move'){var handle=null,keys=hit.type==='point'?['p']:hit.type==='curve'?['a','c1','c2','b']:['a','b'];keys.forEach(function(k){if(hit[k]&&d(p,hit[k])<1.1)handle=k;});drag={id:hit.id,start:p,original:clone(hit),handle:handle};svg.setPointerCapture&&svg.setPointerCapture(evt.pointerId);}}else if(tool==='select'){var vb=(svg.getAttribute('viewBox')||'0 0 100 100').trim().split(/[ ,]+/).map(Number),rect=svg.getBoundingClientRect();if(vb.length===4&&vb.every(Number.isFinite)&&rect.width>0&&rect.height>0){drag={pan:true,startX:evt.clientX,startY:evt.clientY,viewBox:{x:vb[0],y:vb[1],width:vb[2],height:vb[3]},rect:rect,moved:false};svg.setPointerCapture&&svg.setPointerCapture(evt.pointerId);}}render();return;}
    if(tool==='offset'){var hit2=nearest(p);if(hit2){selected=hit2.id;render();offsetSelected();}else updateReadout('Offset uchun mavjud chiziq ustiga bosing');return;}
    pending.push(p);if(tool==='line'&&pending.length===2){add({type:'line',a:pending[0],b:pending[1]});}
    else if(tool==='measure'&&pending.length===2){add({type:'measure',a:pending[0],b:pending[1]});}
    else if(tool==='curve'&&pending.length===4){add({type:'curve',a:pending[0],c1:pending[1],c2:pending[2],b:pending[3]});}
    else updateReadout('Nuqta '+pending.length+' / '+(tool==='curve'?4:2)+' belgilandi');
  }
  function onMove(evt){if(evt.pointerType==='touch'&&activePointers[evt.pointerId]){activePointers[evt.pointerId]={x:evt.clientX,y:evt.clientY};if(multiTouch){var c=centroid(),cv=document.getElementById('canvas');if(c&&lastCentroid&&cv){cv.scrollLeft-=c.x-lastCentroid.x;cv.scrollTop-=c.y-lastCentroid.y;}lastCentroid=c;evt.preventDefault();return;}if(gestureLock)return;/* Blank-canvas drag pans in Select mode; Move mode edits geometry. */if(!drag||(!drag.pan&&tool!=='move'))return;}if(!drag||!svg)return;if(drag.pan){var travel=Math.hypot(evt.clientX-drag.startX,evt.clientY-drag.startY);if(travel<3)return;drag.moved=true;var dx=(evt.clientX-drag.startX)*drag.viewBox.width/drag.rect.width,dy=(evt.clientY-drag.startY)*drag.viewBox.height/drag.rect.height;svg.setAttribute('viewBox',[drag.viewBox.x-dx,drag.viewBox.y-dy,drag.viewBox.width,drag.viewBox.height].join(' '));drawGrid();return;}var p=coords(evt);if(!p)return;var dx=p.x-drag.start.x,dy=p.y-drag.start.y;if(drag.base){var bp=basePaths.find(function(x){return x.index===drag.handle.index;});if(!bp)return;var local=inversePoint(bp.matrix,p),orig=inversePoint(bp.matrix,drag.start),seg=bp.segs[drag.handle.si],key=drag.handle.handle,target={x:drag.original[drag.handle.si][key].x+(local.x-orig.x),y:drag.original[drag.handle.si][key].y+(local.y-orig.y)};seg[key]=snapPoint(target)||target;bp.d=pathString(bp.segs);bp.path.setAttribute('d',bp.d);bp.edited=true;render();return;}var it=items.find(function(x){return x.id===drag.id;});if(!it)return;var orig=drag.original;if(!drag.handle&&it.type!=='point'&&snap){dx=snapToMm(dx);dy=snapToMm(dy);}
    if(drag.handle){var k=drag.handle;if(k==='p')it.p=snapPoint({x:orig.p.x+dx,y:orig.p.y+dy})||{x:orig.p.x+dx,y:orig.p.y+dy};else it[k]=snapPoint({x:orig[k].x+dx,y:orig[k].y+dy})||{x:orig[k].x+dx,y:orig[k].y+dy};}
    else if(it.type==='point'){it.p=snapPoint({x:orig.p.x+dx,y:orig.p.y+dy})||{x:orig.p.x+dx,y:orig.p.y+dy};}
    else ['a','b','c1','c2'].forEach(function(k){if(orig[k])it[k]={x:orig[k].x+dx,y:orig[k].y+dy};});
    render();
  }
  function onUp(evt){if(evt&&evt.type==='pointercancel'&&drag){if(drag.base){restoreBase(drag.before);}else if(!drag.pan){var canceledIndex=items.findIndex(function(x){return x.id===drag.id;});if(canceledIndex>=0){items[canceledIndex]=clone(drag.original);save();render();}}drag=null;if(evt.pointerType==='touch')delete activePointers[evt.pointerId];return;}if(evt&&evt.pointerType==='touch'){delete activePointers[evt.pointerId];if(Object.keys(activePointers).length===0){multiTouch=false;gestureLock=false;lastCentroid=null;}else{gestureLock=true;lastCentroid=centroid();}if(multiTouch||gestureLock){drag=null;return;}}if(drag){if(drag.pan){drag=null;return;}if(drag.base){recordUndo('base',drag.before);saveBase();drag=null;refreshBase();render();updateReadout('Asosiy andoza konturi o‘zgartirildi va saqlandi');return;}var before=JSON.stringify(items.map(function(x){return x.id===drag.id?drag.original:x;}));if(before!==JSON.stringify(items)){recordUndo('items',before);save();}drag=null;}}
  function attach(target){if(!target||target===svg)return;svg=target;var vb=(svg.getAttribute('viewBox')||'').trim().split(/[ ,]+/).map(Number);homeViewBox=vb.length===4&&vb.every(Number.isFinite)&&vb[2]>0&&vb[3]>0?{x:vb[0],y:vb[1],width:vb[2],height:vb[3]}:null;svg.style.touchAction='none';var cv=document.getElementById('canvas');if(cv){cv.style.touchAction='none';cv.style.overscrollBehavior='contain';}svg.addEventListener('pointerdown',onDown);svg.addEventListener('pointermove',onMove);svg.addEventListener('pointerup',onUp);svg.addEventListener('pointercancel',onUp);refreshBase();render();}
  function bind(){if(bound)return;bound=true;load();
    document.querySelectorAll('[data-cad-tool]').forEach(function(b){b.addEventListener('click',function(){var t=b.dataset.cadTool;if(t==='clear'){clear();return;}setTool(t);});});
    var u=document.getElementById('cadUndo'),r=document.getElementById('cadRedo'),o=document.getElementById('cadOffsetApply'),s=document.getElementById('cadSnap'),rb=document.getElementById('cadResetBase');
    if(u)u.addEventListener('click',undo);if(r)r.addEventListener('click',redo);if(o)o.addEventListener('click',offsetSelected);var seam=document.getElementById('cadSeamApply');if(seam)seam.addEventListener('click',applySeamAllowance);if(rb)rb.addEventListener('click',resetBase);if(s)s.addEventListener('change',function(){snap=s.checked;});
    var ap=document.getElementById('cadApplyEdit'),del=document.getElementById('cadDelete'),dup=document.getElementById('cadDuplicate');
    if(ap)ap.addEventListener('click',applyManual);if(del)del.addEventListener('click',deleteSelected);if(dup)dup.addEventListener('click',duplicateSelected);
    var canvas=document.getElementById('canvas');if(canvas){new MutationObserver(function(){var target=canvas.querySelector('svg');if(target)attach(target);}).observe(canvas,{childList:true,subtree:true});var initial=canvas.querySelector('svg');if(initial)attach(initial);}
    setTool('select');
  }
  function viewBoxForZoom(viewBox,scale,centerViewBox){if(!viewBox||!Number.isFinite(scale)||scale<=0||![viewBox.x,viewBox.y,viewBox.width,viewBox.height].every(Number.isFinite)||viewBox.width<=0||viewBox.height<=0)return null;scale=Math.max(.25,Math.min(8,scale));var w=viewBox.width/scale,h=viewBox.height/scale,c=centerViewBox&&[centerViewBox.x,centerViewBox.y,centerViewBox.width,centerViewBox.height].every(Number.isFinite)&&centerViewBox.width>0&&centerViewBox.height>0?centerViewBox:viewBox,cx=c.x+c.width/2,cy=c.y+c.height/2;return[cx-w/2,cy-h/2,w,h];}
  function setZoom(scale){if(!svg||!homeViewBox)return false;var a=(svg.getAttribute('viewBox')||'').trim().split(/[ ,]+/).map(Number),current=a.length===4&&a.every(Number.isFinite)?{x:a[0],y:a[1],width:a[2],height:a[3]}:homeViewBox;var vb=viewBoxForZoom(homeViewBox,scale,current);if(!vb)return false;svg.setAttribute('viewBox',vb.join(' '));drawGrid();return true;}
  function fitView(){if(!svg||!homeViewBox)return false;svg.setAttribute('viewBox',[homeViewBox.x,homeViewBox.y,homeViewBox.width,homeViewBox.height].join(' '));drawGrid();return true;}
  root.TikuvCADEditor={createHistory:createHistory,attach:attach,setTool:setTool,setZoom:setZoom,fitView:fitView,viewBoxForZoom:viewBoxForZoom,gridForViewBox:gridForViewBox,undo:undo,redo:redo,clear:clear,getItems:function(){return clone(items);},getBasePaths:function(){return basePaths.map(function(p){return{index:p.index,d:p.d};});},setDocumentKey:setDocumentKey,applyManual:applyManual,applySeamAllowance:applySeamAllowance,contourPoints:contourPoints,deleteSelected:deleteSelected,duplicateSelected:duplicateSelected,resetBase:resetBase,parsePath:parsePath,pathString:pathString,curveDistance:curveDistance,clientToSvgPoint:clientToSvgPoint,snapToMm:snapToMm};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind);else bind();
})(window);
