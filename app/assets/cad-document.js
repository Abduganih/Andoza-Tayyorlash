/* TikuvCAD parametric pattern document model. Coordinates are centimeters. */
(function(root){
'use strict';
var VERSION='1.0.0';
function uid(prefix){return (prefix||'id')+'-'+Math.random().toString(36).slice(2,9)+'-'+Date.now().toString(36);}
function finite(n,label){if(!Number.isFinite(n))throw new TypeError((label||'Qiymat')+' son bo‘lishi kerak');return n;}
function pt(p){return{x:finite(p.x,'X'),y:finite(p.y,'Y')};}
function clone(v){return JSON.parse(JSON.stringify(v));}
function PatternDocument(meta){this.schema='tikuvcad.pattern';this.version=VERSION;this.units='cm';this.meta=Object.assign({name:'Yangi andoza',category:'',baseSize:null},meta||{});this.parts=[];this.revision=0;}
PatternDocument.prototype.addPart=function(data){
 data=data||{};var quantity=data.quantity===undefined?1:data.quantity;if(!Number.isInteger(quantity)||quantity<1)throw new RangeError('Detal soni musbat butun son bo‘lishi kerak');var part={id:data.id||uid('part'),name:String(data.name||'Detal'),quantity:quantity,cutOnFold:!!data.cutOnFold,foldLine:data.foldLine?{segmentId:String(data.foldLine.segmentId||'')}:null,material:data.material||'',grainline:data.grainline?{a:pt(data.grainline.a),b:pt(data.grainline.b)}:null,notches:clone(data.notches||[]),allowance:finite(data.allowance===undefined?1:data.allowance,'Chok haqi'),contour:clone(data.contour||[]),internal:clone(data.internal||[])};
 if(!part.contour.length)throw new RangeError('Detal konturi bo‘sh bo‘lishi mumkin emas');
 part.contour.forEach(function(s){if(s.type==='line'){s.a=pt(s.a);s.b=pt(s.b);}else if(s.type==='cubic'){s.a=pt(s.a);s.c1=pt(s.c1);s.c2=pt(s.c2);s.b=pt(s.b);}else throw new TypeError('Noma’lum kontur segmenti: '+s.type);s.id=s.id||uid('seg');});
 part.notches.forEach(function(n){n.at=pt(n.at);n.id=n.id||uid('notch');});
 this.parts.push(part);this.revision++;return part.id;
};
PatternDocument.prototype.part=function(id){var p=this.parts.find(function(x){return x.id===id;});if(!p)throw new RangeError('Detal topilmadi: '+id);return p;};
PatternDocument.prototype.movePoint=function(partId,segmentId,handle,position){var p=this.part(partId),s=p.contour.find(function(x){return x.id===segmentId;});if(!s)throw new RangeError('Kontur segmenti topilmadi');if(!['a','b','c1','c2'].includes(handle)||!(handle in s))throw new RangeError('Boshqaruv nuqtasi topilmadi');s[handle]=pt(position);this.revision++;return clone(s[handle]);};
PatternDocument.prototype.translatePart=function(partId,dx,dy){finite(dx,'DX');finite(dy,'DY');var p=this.part(partId);function move(v){if(v&&Number.isFinite(v.x)&&Number.isFinite(v.y)){v.x+=dx;v.y+=dy;}}p.contour.forEach(function(s){['a','b','c1','c2'].forEach(function(k){move(s[k]);});});p.internal.forEach(function(s){['a','b','c1','c2','p'].forEach(function(k){if(Array.isArray(s[k]))s[k].forEach(move);else move(s[k]);});});if(p.grainline){move(p.grainline.a);move(p.grainline.b);}p.notches.forEach(function(n){move(n.at);});this.revision++;};
PatternDocument.prototype.setFoldLine=function(partId,segmentId){var p=this.part(partId),s=p.contour.find(function(x){return x.id===segmentId;});if(!s||s.type!=='line')throw new RangeError('Buklama chizig‘i konturdagi to‘g‘ri chiziq segmentiga bog‘lanishi kerak');p.cutOnFold=true;p.foldLine={segmentId:s.id};this.revision++;return clone(p.foldLine);};
PatternDocument.prototype.setAllowance=function(partId,cm){cm=finite(cm,'Chok haqi');if(cm<0)throw new RangeError('Chok haqi manfiy bo‘lmaydi');this.part(partId).allowance=cm;this.revision++;};
PatternDocument.prototype.validate=function(){
 var errors=[],ids={};
 this.parts.forEach(function(p){
  if(!p||typeof p!=='object'){errors.push('Noto‘g‘ri detal yozuvi');return;}
  var name=String(p.name||'Nomsiz detal');
  if(!p.id)errors.push(name+': detal ID yo‘q');
  else if(ids[p.id])errors.push('Takroriy detal ID: '+p.id);
  ids[p.id]=1;
  if(!Number.isInteger(p.quantity)||p.quantity<1)errors.push(name+': detal soni musbat butun son bo‘lishi kerak');
  if(!Array.isArray(p.contour)||!p.contour.length){errors.push(name+': kontur yo‘q');}
  else p.contour.forEach(function(s,index){
   if(!s||typeof s!=='object'){errors.push(name+': '+(index+1)+'-kontur segmenti noto‘g‘ri');return;}
   var keys=s.type==='cubic'?['a','c1','c2','b']:['a','b'];
   if(s.type!=='line'&&s.type!=='cubic'){errors.push(name+': noma’lum kontur segmenti '+String(s.type));return;}
   keys.forEach(function(k){
    var q=s[k];
    if(!q||!Number.isFinite(q.x)||!Number.isFinite(q.y))errors.push(name+': '+(index+1)+'-segmentda noto‘g‘ri '+k+' nuqta');
   });
   if(s.type==='line'&&s.a&&s.b&&Number.isFinite(s.a.x)&&Number.isFinite(s.a.y)&&Number.isFinite(s.b.x)&&Number.isFinite(s.b.y)&&Math.hypot(s.b.x-s.a.x,s.b.y-s.a.y)<1e-8)errors.push(name+': nol uzunlikdagi chiziq');
  });
  if(!Number.isFinite(p.allowance)||p.allowance<0)errors.push(name+': chok haqi noto‘g‘ri');
  if(p.grainline&&(!p.grainline.a||!p.grainline.b||!Number.isFinite(p.grainline.a.x)||!Number.isFinite(p.grainline.a.y)||!Number.isFinite(p.grainline.b.x)||!Number.isFinite(p.grainline.b.y)))errors.push(name+': tanda ipi koordinatalari noto‘g‘ri');
  if(!Array.isArray(p.notches))errors.push(name+': kertiklar ro‘yxati noto‘g‘ri');
  else p.notches.forEach(function(n,index){if(!n||!n.at||!Number.isFinite(n.at.x)||!Number.isFinite(n.at.y))errors.push(name+': '+(index+1)+'-kertik koordinatasi noto‘g‘ri');});
  if(p.cutOnFold){
   var fold=p.foldLine&&Array.isArray(p.contour)&&p.contour.find(function(s){return s&&s.id===p.foldLine.segmentId;});
   if(!fold||fold.type!=='line'||!fold.a||!fold.b||!Number.isFinite(fold.a.x)||!Number.isFinite(fold.a.y)||!Number.isFinite(fold.b.x)||!Number.isFinite(fold.b.y))errors.push(name+': buklama chizig‘i konturdagi to‘g‘ri segmentga ulanmagan');
  }
 });
 return{valid:errors.length===0,errors:errors,parts:this.parts.length};
};
PatternDocument.prototype.buildAllowanceContour=function(partId,amountCm){
 var p=this.part(partId),amount=amountCm===undefined?p.allowance:finite(amountCm,'Chok haqi');
 if(amount<0)throw new RangeError('Chok haqi manfiy bo‘lmaydi');
 if(!root.TCCAD||typeof root.TCCAD.offsetPolygon!=='function')throw new Error('CAD offset geometriyasi yuklanmagan');
 var points=[];
 p.contour.forEach(function(s,index){
  var samples=s.type==='line'?[s.a,s.b]:root.TCCAD.flattenCubic(s.a,s.c1,s.c2,s.b,0.01,16);
  if(index&&Math.hypot(points[points.length-1].x-samples[0].x,points[points.length-1].y-samples[0].y)>0.001)throw new Error(p.name+': kontur segmentlari tutashmagan');
  samples.forEach(function(q,i){if(!points.length||i>0)points.push({x:q.x,y:q.y});});
 });
 if(points.length<3)throw new RangeError('Chok haqi uchun kontur yetarli emas');
 var gap=Math.hypot(points[points.length-1].x-points[0].x,points[points.length-1].y-points[0].y);
 if(gap>0.001)throw new Error(p.name+': chok haqi uchun kontur yopiq bo‘lishi kerak');
 points.pop();
 var offset=root.TCCAD.offsetPolygon(points,amount);
 var length=0;
 for(var i=0;i<offset.length;i++)length+=root.TCCAD.distance(offset[i],offset[(i+1)%offset.length]);
 return{partId:p.id,name:p.name,allowanceCm:amount,points:offset,closed:true,lengthCm:length,lengthMm:length*10,join:'miter-with-bevel-limit'};
};
PatternDocument.prototype.buildNotchGeometry=function(partId,notchId,depthCm){
 var p=this.part(partId),notch=p.notches.find(function(n){return n.id===notchId;});
 if(!notch)throw new RangeError('Kertik topilmadi: '+notchId);
 var depth=depthCm===undefined?0.5:finite(depthCm,'Kertik chuqurligi');
 if(depth<=0)throw new RangeError('Kertik chuqurligi noldan katta bo‘lishi kerak');
 var candidates=[],cursor=null;
 p.contour.forEach(function(s){
  var samples=s.type==='line'?[s.a,s.b]:root.TCCAD.flattenCubic(s.a,s.c1,s.c2,s.b,0.01,16);
  samples.forEach(function(q,i){if(i>0)candidates.push({a:samples[i-1],b:q});});
 });
 function project(point,a,b){var dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.y-a.y)*dy)/l)):0;return{point:{x:a.x+t*dx,y:a.y+t*dy},tangent:{x:dx,y:dy},distance:Math.hypot(point.x-a.x-t*dx,point.y-a.y-t*dy)};}
 var best=null;
 candidates.forEach(function(seg){var q=project(notch.at,seg.a,seg.b);if(!best||q.distance<best.distance)best=q;});
 if(!best||best.distance>Math.max(0.5,depth*2))throw new RangeError('Kertik joyi chok chizig‘iga yaqin emas');
 var seam=best.point,tlen=Math.hypot(best.tangent.x,best.tangent.y);if(tlen<1e-9)throw new RangeError('Kertik yonidagi chok chizig‘i yaroqsiz');
 var allowance=this.buildAllowanceContour(partId),outerBest=null;
 for(var i=0;i<allowance.points.length;i++){var q=project(seam,allowance.points[i],allowance.points[(i+1)%allowance.points.length]);if(!outerBest||q.distance<outerBest.distance)outerBest=q;}
 if(!outerBest)throw new Error('Kertik uchun kesim konturi topilmadi');
 var cut=outerBest.point,dx=cut.x-seam.x,dy=cut.y-seam.y,len=Math.hypot(dx,dy);
 if(len<1e-8)throw new RangeError('Kertik uchun chok haqi nol');
 var ratio=Math.min(1,depth/len),end={x:cut.x-dx*ratio,y:cut.y-dy*ratio};
 return{partId:p.id,notchId:notch.id,name:p.name,seamPoint:seam,cutPoint:cut,endPoint:end,depthCm:Math.min(depth,len),depthMm:Math.min(depth,len)*10,angleDeg:Math.atan2(dy,dx)*180/Math.PI,projectionErrorCm:best.distance};
};
PatternDocument.prototype.measurePart=function(partId){
 var p=this.part(partId),length=0;
 p.contour.forEach(function(s){
  // Use the same adaptive Bézier arc-length calculation as seam validation.
  // A fixed 96-step approximation can under-measure tight curves.
  length+=root.TCCAD.segmentLength(s);
 });
 return{partId:p.id,name:p.name,segmentCount:p.contour.length,contourLengthCm:length,contourLengthMm:length*10,allowanceCm:p.allowance,notchCount:p.notches.length,grainlineLengthCm:p.grainline?Math.hypot(p.grainline.b.x-p.grainline.a.x,p.grainline.b.y-p.grainline.a.y):null};
};
PatternDocument.prototype.validateProduction=function(toleranceCm){
 toleranceCm=toleranceCm===undefined?0.01:finite(toleranceCm,'Tekshiruv aniqligi');
 if(toleranceCm<0)throw new RangeError('Tekshiruv aniqligi manfiy bo‘lmaydi');
 var base=this.validate(),errors=base.errors.slice(),tol=toleranceCm;
 this.parts.forEach(function(p){
  if(!Array.isArray(p.contour)||!p.contour.length)return;
  var structurallySafe=p.contour.every(function(s){
   if(!s||!s.a||!s.b||!Number.isFinite(s.a.x)||!Number.isFinite(s.a.y)||!Number.isFinite(s.b.x)||!Number.isFinite(s.b.y))return false;
   if(s.type==='cubic')return s.c1&&s.c2&&Number.isFinite(s.c1.x)&&Number.isFinite(s.c1.y)&&Number.isFinite(s.c2.x)&&Number.isFinite(s.c2.y);
   return s.type==='line';
  });
  if(!structurallySafe)return;
  for(var i=1;i<p.contour.length;i++){
   var prev=p.contour[i-1],next=p.contour[i],gap=Math.hypot(prev.b.x-next.a.x,prev.b.y-next.a.y);
   if(gap>tol)errors.push(p.name+': '+i+'-segment oldingisi bilan tutashmagan ('+(gap*10).toFixed(1)+' mm)');
  }
  var first=p.contour[0].a,last=p.contour[p.contour.length-1].b,closing=Math.hypot(last.x-first.x,last.y-first.y);
  if(closing>tol)errors.push(p.name+': kontur yopilmagan ('+(closing*10).toFixed(1)+' mm)');
  if(!p.grainline)errors.push(p.name+': tanda ipi chizig‘i belgilanmagan');
  else if(!p.grainline.a||!p.grainline.b||!Number.isFinite(p.grainline.a.x)||!Number.isFinite(p.grainline.a.y)||!Number.isFinite(p.grainline.b.x)||!Number.isFinite(p.grainline.b.y)||Math.hypot(p.grainline.b.x-p.grainline.a.x,p.grainline.b.y-p.grainline.a.y)<=tol)errors.push(p.name+': tanda ipi chizig‘i noto‘g‘ri yoki juda qisqa');
  if(!Number.isFinite(p.allowance)||p.allowance<0)errors.push(p.name+': chok haqi noto‘g‘ri');
  // Manufacturing contours must not cross themselves. Flatten curves adaptively
  // before intersection checks so a curved edge cannot hide a crossing.
  if(root.TCCAD&&typeof root.TCCAD.polygonSelfIntersections==='function'){
   var outline=[];
   p.contour.forEach(function(s,index){
    var samples=s.type==='line'?[s.a,s.b]:root.TCCAD.flattenCubic(s.a,s.c1,s.c2,s.b,0.005,18);
    samples.forEach(function(q,i){if(!outline.length||i>0)outline.push({x:q.x,y:q.y});});
   });
   if(outline.length>2&&Math.hypot(outline[outline.length-1].x-outline[0].x,outline[outline.length-1].y-outline[0].y)<=tol)outline.pop();
   if(outline.length>=3){
    try{
     var crossings=root.TCCAD.polygonSelfIntersections(outline,Math.max(1e-9,tol*0.01));
     if(crossings.length)errors.push(p.name+': kontur o‘zini kesib o‘tadi ('+crossings.map(function(hit){return(hit.edgeA+1)+'/'+(hit.edgeB+1);}).join(', ')+')');
    }catch(e){errors.push(p.name+': kontur kesishishini tekshirib bo‘lmadi ('+e.message+')');}
   }
  }
 });
 return{valid:errors.length===0,errors:errors,parts:this.parts.length,toleranceCm:toleranceCm,mode:'production'};
};
PatternDocument.prototype.toJSON=function(){return JSON.stringify({schema:this.schema,version:this.version,units:this.units,meta:this.meta,revision:this.revision,parts:this.parts},null,2);};
PatternDocument.fromJSON=function(raw){var o=typeof raw==='string'?JSON.parse(raw):clone(raw);if(!o||o.schema!=='tikuvcad.pattern'||o.units!=='cm'||!Array.isArray(o.parts))throw new TypeError('TikuvCAD andoza hujjati formati noto‘g‘ri');var d=new PatternDocument(o.meta);d.version=o.version||VERSION;d.parts=o.parts;d.revision=o.revision||0;var v=d.validate();if(!v.valid)throw new Error(v.errors.join('; '));return d;};
root.TCPatternDocument={version:VERSION,create:function(meta){return new PatternDocument(meta);},fromJSON:PatternDocument.fromJSON};
})(typeof window!=='undefined'?window:globalThis);
