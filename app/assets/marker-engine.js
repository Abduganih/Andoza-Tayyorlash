/* Polygon marker placement with sampled curves and mitered seam-allowance offsets. Units: cm. */
(function(root){
'use strict';
function finite(v,n){if(!Number.isFinite(v))throw new TypeError((n||'Qiymat')+' son bo‘lishi kerak');return v;}
function dist(a,b){return Math.hypot(b.x-a.x,b.y-a.y);}
function cubic(a,b,c,d,t){var u=1-t;return{x:u*u*u*a.x+3*u*u*t*b.x+3*u*t*t*c.x+t*t*t*d.x,y:u*u*u*a.y+3*u*u*t*b.y+3*u*t*t*c.y+t*t*t*d.y};}
function pointLineDistance(p,a,b){var dx=b.x-a.x,dy=b.y-a.y,len2=dx*dx+dy*dy;if(len2<1e-16)return dist(p,a);var t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/len2));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);}
function splitCubic(a,b,c,d){var ab={x:(a.x+b.x)/2,y:(a.y+b.y)/2},bc={x:(b.x+c.x)/2,y:(b.y+c.y)/2},cd={x:(c.x+d.x)/2,y:(c.y+d.y)/2},abc={x:(ab.x+bc.x)/2,y:(ab.y+bc.y)/2},bcd={x:(bc.x+cd.x)/2,y:(bc.y+cd.y)/2},mid={x:(abc.x+bcd.x)/2,y:(abc.y+bcd.y)/2};return[[a,ab,abc,mid],[mid,bcd,cd,d]];}
function flattenCubic(a,b,c,d,tolerance,maxDepth,out,depth){var flat=Math.max(pointLineDistance(b,a,d),pointLineDistance(c,a,d));if(flat<=tolerance||depth>=maxDepth){out.push({x:d.x,y:d.y});return;}var halves=splitCubic(a,b,c,d);flattenCubic(halves[0][0],halves[0][1],halves[0][2],halves[0][3],tolerance,maxDepth,out,depth+1);flattenCubic(halves[1][0],halves[1][1],halves[1][2],halves[1][3],tolerance,maxDepth,out,depth+1);}
function flatten(part,steps,tolerance){var requestedSteps=steps===undefined?20:steps;if(!Number.isInteger(requestedSteps)||requestedSteps<1||requestedSteps>4096)throw new RangeError('Egri chiziq qadamlari 1 dan 4096 gacha butun son bo‘lishi kerak');var maxDepth=Math.max(8,Math.min(18,Math.ceil(Math.log2(requestedSteps))+10)),tol=tolerance===undefined?0.01:finite(tolerance,'Egri chiziq aniqligi');if(tol<=0)throw new RangeError('Egri chiziq aniqligi noldan katta bo‘lishi kerak');if(!part||!Array.isArray(part.contour)||part.contour.length<2)throw new Error((part&&part.name||'Detal')+' konturi kamida 2 ta segmentdan iborat bo‘lishi kerak');var name=part.name||'Detal',pts=[],first=null,previous=null,joinTolerance=0.001;part.contour.forEach(function(s,i){if(!s||!s.a||!s.b)throw new TypeError(name+' '+(i+1)+'-kontur segmentining boshlanishi yoki oxiri yo‘q');[s.a,s.b].forEach(function(p){if(!Number.isFinite(p.x)||!Number.isFinite(p.y))throw new TypeError(name+' konturida noto‘g‘ri koordinata bor');});if(i===0){first={x:s.a.x,y:s.a.y};pts.push(first);}else if(dist(previous,s.a)>joinTolerance)throw new Error(name+' konturida '+i+'-segment oldingi segmentga ulanmagan');if(s.type==='line'){pts.push({x:s.b.x,y:s.b.y});}else if(s.type==='cubic'){if(!s.c1||!s.c2||![s.c1.x,s.c1.y,s.c2.x,s.c2.y].every(Number.isFinite))throw new TypeError(name+' egri segmentining nazorat nuqtalari noto‘g‘ri');flattenCubic(s.a,s.c1,s.c2,s.b,tol,maxDepth,pts,0);}else throw new TypeError(name+' kontur segmenti tanilmadi');previous=s.b;});if(dist(previous,first)>joinTolerance)throw new Error(name+' konturi yopilmagan; oxirgi nuqta boshlang‘ich nuqtaga ulanmagan');if(pts.length>1)pts.pop();if(pts.length<3)throw new Error('Detal yopiq kontur emas: '+name);for(var z=0;z<pts.length;z++){if(dist(pts[z],pts[(z+1)%pts.length])<1e-8)throw new Error(name+' detalida uzunligi nol bo‘lgan qirra bor');}if(Math.abs(signedArea(pts))<1e-8)throw new Error(name+' detali yuzasi nol yoki kontur noto‘g‘ri');if(selfIntersects(pts))throw new Error(name+' detali konturi o‘zini kesib o‘tadi; andozani tuzating');return pts;}
function bounds(points){var xs=points.map(p=>p.x),ys=points.map(p=>p.y);return{minX:Math.min.apply(null,xs),minY:Math.min.apply(null,ys),maxX:Math.max.apply(null,xs),maxY:Math.max.apply(null,ys)};}

function signedArea(poly){var a=0;for(var i=0;i<poly.length;i++){var p=poly[i],q=poly[(i+1)%poly.length];a+=p.x*q.y-q.x*p.y;}return a/2;}
function lineIntersection(p,d,q,e){var den=d.x*e.y-d.y*e.x;if(Math.abs(den)<1e-10)return null;var t=((q.x-p.x)*e.y-(q.y-p.y)*e.x)/den;return{x:p.x+t*d.x,y:p.y+t*d.y};}
function selfIntersects(poly){for(var i=0;i<poly.length;i++){var a=poly[i],b=poly[(i+1)%poly.length];for(var j=i+1;j<poly.length;j++){if(j===i||(j+1)%poly.length===i||(i+1)%poly.length===j)continue;var c=poly[j],d=poly[(j+1)%poly.length];if(segHit(a,b,c,d))return true;}}return false;}
function offsetPolygon(poly,distanceValue){
 var d=finite(distanceValue,'Chok haqi');if(d<0)throw new RangeError('Chok haqi manfiy bo‘lishi mumkin emas');
 if(!Array.isArray(poly)||poly.length<3)throw new Error('Offset uchun kamida 3 ta kontur nuqtasi kerak');
 poly.forEach(function(p){if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))throw new Error('Offset konturida noto‘g‘ri koordinata bor');});
 for(var v=0;v<poly.length;v++)if(dist(poly[v],poly[(v+1)%poly.length])<1e-8)throw new Error('Offset konturida uzunligi nol bo‘lgan qirra bor');
 if(selfIntersects(poly))throw new Error('Offset uchun boshlang‘ich kontur o‘zini kesib o‘tadi');
 if(Math.abs(signedArea(poly))<1e-8)throw new Error('Offset konturining yuzasi nol');
 if(d===0)return poly.map(function(p){return{x:p.x,y:p.y};});
 var ccw=signedArea(poly)>0,lines=[];
 for(var i=0;i<poly.length;i++){
  var a=poly[i],b=poly[(i+1)%poly.length],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
  if(len<1e-9)throw new Error('Konturda uzunligi nol bo‘lgan kesma bor');
  var nx=(ccw?dy:-dy)/len,ny=(ccw?-dx:dx)/len;
  lines.push({p:{x:a.x+nx*d,y:a.y+ny*d},v:{x:dx,y:dy}});
 }
 var out=[];
 for(var k=0;k<poly.length;k++){
  var prev=lines[(k+lines.length-1)%lines.length],next=lines[k],hit=lineIntersection(prev.p,prev.v,next.p,next.v);
  if(!hit){var n1={x:prev.p.x-poly[k].x,y:prev.p.y-poly[k].y},n2={x:next.p.x-poly[k].x,y:next.p.y-poly[k].y},nn=Math.hypot(n1.x+n2.x,n1.y+n2.y)||1;hit={x:poly[k].x+(n1.x+n2.x)/nn*d,y:poly[k].y+(n1.y+n2.y)/nn*d};}
  if(Math.hypot(hit.x-poly[k].x,hit.y-poly[k].y)>Math.max(d*8,d+1))throw new Error('Chok haqi offseti miter chegarasidan oshdi; kontur geometriyasini tekshiring');
  out.push(hit);
 }
 if(selfIntersects(out)||Math.abs(signedArea(out))<1e-8)throw new Error('Chok haqi offseti o‘zini kesib yubordi; bu detal uchun offsetni qo‘lda tekshirish kerak');
 return out;
}

function prepare(parts,opts){if(!Array.isArray(parts)||!parts.length)throw new Error('Marker uchun kamida bitta detal kerak');var items=[],partIds=Object.create(null),totalCopies=0;parts.forEach(function(p,i){if(!p||typeof p!=='object')throw new TypeError('Marker detali noto‘g‘ri');if(typeof p.id!=='string'||!p.id.trim())throw new TypeError((p.name||'Detal')+' uchun noyob ID kerak');if(partIds[p.id])throw new Error('Markerda takroriy detal ID topildi: '+p.id);partIds[p.id]=true;if(p.cutOnFold)throw new Error((p.name||'Detal')+': buklab kesiladigan detal uchun foldLine geometriyasi hali qo‘llanmagan; noto‘g‘ri marker chiqmasligi uchun joylashtirish bekor qilindi');var qty=p.quantity===undefined?1:p.quantity;if(!Number.isInteger(qty)||qty<1||qty>10000)throw new RangeError((p.name||'Detal')+' soni musbat butun son bo‘lishi va 1 dan 10000 gacha bo‘lishi kerak');totalCopies+=qty;if(totalCopies>20000)throw new RangeError('Marker uchun jami detallar soni 20000 tadan oshmasligi kerak');var rawAllowance=p.allowance===undefined?0:p.allowance;if(!Number.isFinite(rawAllowance)||rawAllowance<0)throw new RangeError((p.name||'Detal')+' chok haqi manfiy bo‘lmasligi va son bo‘lishi kerak');if(p.notches!==undefined&&!Array.isArray(p.notches))throw new TypeError((p.name||'Detal')+' kertiklar ro‘yxati noto‘g‘ri');(p.notches||[]).forEach(function(n,index){if(!n||!n.at||!Number.isFinite(n.at.x)||!Number.isFinite(n.at.y))throw new TypeError((p.name||'Detal')+' '+(index+1)+'-kertik koordinatasi noto‘g‘ri');});if(p.grainline&&(!p.grainline.a||!p.grainline.b||!Number.isFinite(p.grainline.a.x)||!Number.isFinite(p.grainline.a.y)||!Number.isFinite(p.grainline.b.x)||!Number.isFinite(p.grainline.b.y)||dist(p.grainline.a,p.grainline.b)<1e-8))throw new TypeError((p.name||'Detal')+' tanda ipi chizig‘i noto‘g‘ri');var poly=flatten(p,opts.curveSteps,opts.curveTolerance);var allowance=opts.includeAllowance?rawAllowance:0,cutPoly=offsetPolygon(poly,allowance),b=bounds(cutPoly);for(var copy=1;copy<=qty;copy++){items.push({id:p.id+'-'+copy,partId:p.id,name:p.name,copy:copy,polygon:poly,cutPolygon:cutPoly,bounds:b,w:b.maxX-b.minX,h:b.maxY-b.minY,allowance:allowance,grainline:!!p.grainline,grainlineLine:p.grainline?{a:{x:p.grainline.a.x,y:p.grainline.a.y},b:{x:p.grainline.b.x,y:p.grainline.b.y}}:null,notches:(p.notches||[]).map(function(n){return{ id:n.id,at:{x:n.at.x,y:n.at.y},label:n.label||''};}),canRotate:opts.allowRotate&&!p.grainline&&!p.directional&&!p.nap,canHalfTurn:opts.allowHalfTurn&&!p.directional&&!p.nap});}});return items;}
function cross(a,b,c){return(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);}
function onSeg(a,b,p){return Math.abs(cross(a,b,p))<1e-8&&p.x>=Math.min(a.x,b.x)-1e-8&&p.x<=Math.max(a.x,b.x)+1e-8&&p.y>=Math.min(a.y,b.y)-1e-8&&p.y<=Math.max(a.y,b.y)+1e-8;}
function segHit(a,b,c,d){var x1=cross(a,b,c),x2=cross(a,b,d),x3=cross(c,d,a),x4=cross(c,d,b);return((x1>1e-8&&x2< -1e-8)||(x1< -1e-8&&x2>1e-8))&&((x3>1e-8&&x4< -1e-8)||(x3< -1e-8&&x4>1e-8))||onSeg(a,b,c)||onSeg(a,b,d)||onSeg(c,d,a)||onSeg(c,d,b);}
function pointInside(p,poly){var inside=false;for(var i=0,j=poly.length-1;i<poly.length;j=i++){var a=poly[i],b=poly[j];if(onSeg(a,b,p))return true;if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;}return inside;}
function pointSegDist(p,a,b){var dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);}
function polygonGap(a,b,gap){var ab=bounds(a),bb=bounds(b),clearance=Math.max(0,gap||0);if(ab.maxX+clearance<bb.minX-1e-7||bb.maxX+clearance<ab.minX-1e-7||ab.maxY+clearance<bb.minY-1e-7||bb.maxY+clearance<ab.minY-1e-7)return false;for(var i=0;i<a.length;i++){var a1=a[i],a2=a[(i+1)%a.length];for(var j=0;j<b.length;j++){var b1=b[j],b2=b[(j+1)%b.length];if(segHit(a1,a2,b1,b2))return true;if(gap>0&&(pointSegDist(a1,b1,b2)<gap-1e-7||pointSegDist(b1,a1,a2)<gap-1e-7))return true;}}return pointInside(a[0],b)||pointInside(b[0],a);}
function rotatePoly(poly,deg){if(deg===0)return poly.map(p=>({x:p.x,y:p.y}));if(deg===90)return poly.map(p=>({x:-p.y,y:p.x}));if(deg===180)return poly.map(p=>({x:p.x===0?0:-p.x,y:p.y===0?0:-p.y}));if(deg===270)return poly.map(p=>({x:p.y===0?0:p.y,y:p.x===0?0:-p.x}));throw new RangeError('Aylantirish burchagi qo‘llanmaydi');}
function normalizePoly(poly){var b=bounds(poly);return{points:poly.map(p=>({x:p.x-b.minX,y:p.y-b.minY})),width:b.maxX-b.minX,height:b.maxY-b.minY};}
function convexHull(points){var pts=points.slice().sort(function(a,b){return a.x-b.x||a.y-b.y;}).filter(function(p,i,a){return i===0||Math.abs(p.x-a[i-1].x)>1e-9||Math.abs(p.y-a[i-1].y)>1e-9;});if(pts.length<=2)return pts;var lower=[],upper=[];pts.forEach(function(p){while(lower.length>=2&&cross(lower[lower.length-2],lower[lower.length-1],p)<=1e-9)lower.pop();lower.push(p);});for(var i=pts.length-1;i>=0;i--){var p=pts[i];while(upper.length>=2&&cross(upper[upper.length-2],upper[upper.length-1],p)<=1e-9)upper.pop();upper.push(p);}lower.pop();upper.pop();return lower.concat(upper);}
function isConvex(poly){if(poly.length<3)return false;var sign=0;for(var i=0;i<poly.length;i++){var z=cross(poly[i],poly[(i+1)%poly.length],poly[(i+2)%poly.length]);if(Math.abs(z)<1e-9)continue;var next=z>0?1:-1;if(sign&&next!==sign)return false;sign=next;}return sign!==0;}
function noFitPolygon(fixed,moving){if(!isConvex(fixed)||!isConvex(moving))return null;var sums=[];fixed.forEach(function(a){moving.forEach(function(b){sums.push({x:a.x-b.x,y:a.y-b.y});});});return convexHull(sums);}
function pointInTriangle(p,a,b,c,orientation){var e=1e-8;return orientation*cross(a,b,p)>=-e&&orientation*cross(b,c,p)>=-e&&orientation*cross(c,a,p)>=-e;}
function triangulate(poly){if(!Array.isArray(poly)||poly.length<3||selfIntersects(poly)||Math.abs(signedArea(poly))<1e-8)return null;var ids=poly.map(function(_,i){return i;}),orientation=signedArea(poly)>0?1:-1,triangles=[],guard=0;while(ids.length>3&&guard++<poly.length*poly.length){var ear=-1;for(var k=0;k<ids.length;k++){var ia=ids[(k+ids.length-1)%ids.length],ib=ids[k],ic=ids[(k+1)%ids.length],a=poly[ia],b=poly[ib],c=poly[ic];if(orientation*cross(a,b,c)<=1e-9)continue;var blocked=false;for(var m=0;m<ids.length;m++){var ix=ids[m];if(ix===ia||ix===ib||ix===ic)continue;if(pointInTriangle(poly[ix],a,b,c,orientation)){blocked=true;break;}}if(!blocked){ear=k;triangles.push([a,b,c].map(function(p){return{x:p.x,y:p.y};}));break;}}if(ear<0)return null;ids.splice(ear,1);}if(ids.length===3)triangles.push(ids.map(function(i){return{x:poly[i].x,y:poly[i].y};}));return triangles;}
function noFitPolygons(fixed,moving){var a=isConvex(fixed)?[fixed]:triangulate(fixed),b=isConvex(moving)?[moving]:triangulate(moving);if(!a||!b)return null;var result=[];a.forEach(function(x){b.forEach(function(y){var n=noFitPolygon(x,y);if(n&&n.length>=3)result.push(n);});});return result;}
function expandConvexPolygon(poly,distanceValue){
 var d=finite(distanceValue,'NFP bo‘shlig‘i');if(d<0)throw new RangeError('NFP bo‘shlig‘i manfiy bo‘lishi mumkin emas');
 if(d===0)return poly.map(function(p){return{x:p.x,y:p.y};});
 if(!isConvex(poly))throw new Error('NFP kengaytirish uchun qavariq poligon kerak');
 var ccw=signedArea(poly)>0,lines=[];
 for(var i=0;i<poly.length;i++){var a=poly[i],b=poly[(i+1)%poly.length],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,nx=ccw?dy/len:-dy/len,ny=ccw?-dx/len:dx/len;lines.push({p:{x:a.x+nx*d,y:a.y+ny*d},v:{x:dx,y:dy}});}
 var out=[];for(var k=0;k<poly.length;k++){var hit=lineIntersection(lines[(k+lines.length-1)%lines.length].p,lines[(k+lines.length-1)%lines.length].v,lines[k].p,lines[k].v);if(!hit)return null;out.push(hit);}
 return out;
}
function segmentIntersectionPoint(a,b,c,d){
 var rx=b.x-a.x,ry=b.y-a.y,sx=d.x-c.x,sy=d.y-c.y,den=rx*sy-ry*sx;
 if(Math.abs(den)<1e-9)return null;
 var t=((c.x-a.x)*sy-(c.y-a.y)*sx)/den,u=((c.x-a.x)*ry-(c.y-a.y)*rx)/den;
 if(t< -1e-8||t>1+1e-8||u< -1e-8||u>1+1e-8)return null;
 return{x:a.x+t*rx,y:a.y+t*ry};
}
function polygonBoundaryIntersections(polygons){
 var points=[];
 for(var p=0;p<polygons.length;p++)for(var q=p+1;q<polygons.length;q++){
  var a=polygons[p],b=polygons[q];
  for(var i=0;i<a.length;i++)for(var j=0;j<b.length;j++){
   var hit=segmentIntersectionPoint(a[i],a[(i+1)%a.length],b[j],b[(j+1)%b.length]);if(hit)points.push(hit);
  }
 }
 return points;
}


function validatePacking(placed,width,length,margin,gap,expectedCount){
 if(placed.length!==expectedCount)throw new Error('Marker ichki tekshiruvi: detallar soni mos kelmadi');
 placed.forEach(function(p,index){
  if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||!Number.isFinite(p.width)||!Number.isFinite(p.height)||p.width<=0||p.height<=0)throw new Error('Marker ichki tekshiruvi: '+p.name+' joylashuvi noto‘g‘ri');
  if(p.x<margin-1e-7||p.y<margin-1e-7||p.x+p.width>width-margin+1e-7||p.y+p.height>length-margin+1e-7)throw new Error('Marker ichki tekshiruvi: '+p.name+' mato chegarasidan chiqdi');
  if(!Array.isArray(p.world)||p.world.length<3||p.world.some(function(v){return !Number.isFinite(v.x)||!Number.isFinite(v.y);}))throw new Error('Marker ichki tekshiruvi: '+p.name+' konturi noto‘g‘ri');
  var b=bounds(p.world);
  if(Math.abs(b.minX-p.x)>1e-5||Math.abs(b.minY-p.y)>1e-5||Math.abs((b.maxX-b.minX)-p.width)>1e-5||Math.abs((b.maxY-b.minY)-p.height)>1e-5)throw new Error('Marker ichki tekshiruvi: '+p.name+' o‘lchamlari joylashuvga mos emas');
  for(var j=0;j<index;j++)if(polygonGap(p.world,placed[j].world,gap))throw new Error('Marker ichki tekshiruvi: '+p.name+' va '+placed[j].name+' detallar oralig‘i buzilgan');
 });
}
function packOnce(parts,options,sortMode){
 options=options||{};var width=finite(options.fabricWidth,'Mato eni'),gap=finite(options.gap===undefined?0.5:options.gap,'Detal oralig‘i'),margin=finite(options.margin===undefined?1:options.margin,'Chekka masofa');
 if(width<=2*margin||gap<0||margin<0)throw new RangeError('Mato eni yoki oraliq qiymati noto‘g‘ri');
 var usable=width-2*margin,items=prepare(parts,{includeAllowance:!!options.includeAllowance,allowRotate:!!options.allowRotate,allowHalfTurn:!!options.allowHalfTurn,curveSteps:options.curveSteps===undefined?20:options.curveSteps,curveTolerance:options.curveTolerance===undefined?0.01:options.curveTolerance});
 items.forEach(function(it){it.normal=normalizePoly(it.cutPolygon);if(it.normal.width>usable&&it.normal.height>usable)throw new Error(it.name+' detali mato eniga sig‘maydi');});
 items.sort(function(a,b){
  if(sortMode==='height')return b.h-a.h||b.w-a.w;
  if(sortMode==='width')return b.w-a.w||b.h-a.h;
  if(sortMode==='perimeter')return (2*(b.w+b.h))-(2*(a.w+a.h))||b.w*b.h-a.w*a.h;
  if(sortMode==='max-side')return Math.max(b.w,b.h)-Math.max(a.w,a.h)||b.w*b.h-a.w*a.h;
  return b.w*b.h-a.w*a.h;
 });
 var placed=[],maxLength=0;
 items.forEach(function(it){
  var orientations=[0];if(it.canRotate)orientations.push(90,270);if(it.canHalfTurn)orientations.push(180);var best=null;
  orientations.forEach(function(rot){
   var rotated=normalizePoly(rotatePoly(it.normal.points,rot)),poly=rotated.points,ow=rotated.width,oh=rotated.height;
   if(ow>usable+1e-8)return;
   var candidates=[{x:margin,y:margin}];
   placed.forEach(function(q){
    candidates.push({x:q.x+q.width+gap,y:q.y},{x:q.x,y:q.y+q.height+gap},{x:q.x+q.width+gap,y:q.y+q.height+gap});
    // Convex NFP (Minkowski sum A + -B) supplies exact overlap-boundary translations.
    var nfpSets=noFitPolygons(q.world,poly);
    if(nfpSets){
     // Expand each convex forbidden region by the requested clearance; exact full-polygon
     // polygonGap remains the final acceptance test for every proposed placement.
     var expandedNfps=nfpSets.map(function(nfp){return expandConvexPolygon(nfp,gap)||nfp;});
     expandedNfps.forEach(function(nfp){nfp.forEach(function(v){candidates.push({x:v.x,y:v.y});});});
     // Intersections of decomposed NFP boundaries expose vertices created by the
     // union of triangle-pair forbidden regions, not only original triangle corners.
     polygonBoundaryIntersections(expandedNfps).forEach(function(v){candidates.push({x:v.x,y:v.y});});
    }
    // Vertex-to-vertex alignments add placements inside concave pockets and tight gaps.
    q.world.forEach(function(qv){poly.forEach(function(pv){
     [-1,0,1].forEach(function(sx){[-1,0,1].forEach(function(sy){
      if(sx===0&&sy===0&&gap>0)return;
      candidates.push({x:qv.x-pv.x+sx*gap,y:qv.y-pv.y+sy*gap});
     });});
    });});
    for(var ei=0;ei<q.world.length;ei++){
     var qa=q.world[ei],qb=q.world[(ei+1)%q.world.length],edx=qb.x-qa.x,edy=qb.y-qa.y,elen=Math.hypot(edx,edy)||1;
     var nx=-edy/elen,ny=edx/elen;
     poly.forEach(function(pv){
      var t=Math.max(0,Math.min(1,((pv.x-qa.x)*edx+(pv.y-qa.y)*edy)/(elen*elen)));
      var foot={x:qa.x+t*edx,y:qa.y+t*edy};
      [1,-1].forEach(function(side){
       var tx=foot.x+nx*gap*side,ty=foot.y+ny*gap*side;
       candidates.push({x:tx-pv.x,y:ty-pv.y});
       var start={x:qa.x+nx*gap*side,y:qa.y+ny*gap*side};
       var end={x:qb.x+nx*gap*side,y:qb.y+ny*gap*side};
       candidates.push({x:start.x-pv.x,y:start.y-pv.y},{x:end.x-pv.x,y:end.y-pv.y});
      });
     });
    }
   });
   var seen={};candidates=candidates.filter(function(p){var k=p.x.toFixed(5)+','+p.y.toFixed(5);if(seen[k])return false;seen[k]=true;return true;});
   candidates.sort((a,b)=>a.y-b.y||a.x-b.x);
   candidates.forEach(function(pos){
    if(pos.x<margin-1e-8||pos.y<margin-1e-8||pos.x+ow>width-margin+1e-8)return;
    var world=poly.map(p=>({x:p.x+pos.x,y:p.y+pos.y}));
    if(placed.some(function(q){return polygonGap(world,q.world,gap);}))return;
    var bottom=pos.y+oh;if(!best||bottom<best.bottom-1e-8||(Math.abs(bottom-best.bottom)<1e-8&&pos.x<best.x))best={x:pos.x,y:pos.y,width:ow,height:oh,rotation:rot,world:world,bottom:bottom,sourceBounds:it.bounds,polygon:it.cutPolygon,stitchPolygon:it.polygon,seamAllowance:it.allowance,grainline:it.grainlineLine,notches:it.notches};
   });
  });
  if(!best)throw new Error(it.name+' detali matoga to‘qnashmasdan joylashmadi. Mato enini oshiring yoki oraliqni kamaytiring.');
  var result={id:it.id,partId:it.partId,name:it.name,copy:it.copy,x:best.x,y:best.y,width:best.width,height:best.height,rotation:best.rotation,allowedRotations:orientations.slice(),sourceBounds:best.sourceBounds,polygon:best.polygon,stitchPolygon:best.stitchPolygon,seamAllowance:best.seamAllowance,grainline:best.grainline,notches:best.notches,world:best.world};
  placed.push(result);maxLength=Math.max(maxLength,best.y+best.height);
 });
 var length=items.length?maxLength+margin:0;validatePacking(placed,width,length,margin,gap,items.length);var area=width*length,partArea=placed.reduce(function(sum,p){return sum+Math.abs(polygonArea(p.world));},0);
 var efficiency=area?partArea/area:0;return{fabricWidth:width,length:length,area:area,usedArea:partArea,efficiency:efficiency,estimatedWastePercent:Math.max(0,Math.min(100,(1-efficiency)*100)),placements:placed.map(function(p){delete p.world;return p;}),method:'convex-decomposed-nfp+vertex-edge-projection-bottom-left-multi-heuristic',sortStrategy:sortMode||'area',warning:'Konturlar poligon sifatida tekshiriladi; 90°/270° va 180° aylantirish faqat ruxsat etilgan, tanda ipi yoki yo‘nalish belgisi bo‘lmagan detallarda qo‘llanadi. Egri chiziqlar ko‘p nuqtali yaqinlashtiriladi.'};
}

function pack(parts,options){
 options=options||{};
 var modes=['area','height','width','max-side','perimeter'],best=null,failures=[];
 modes.forEach(function(mode){
  try{
   var result=packOnce(parts,options,mode);
   if(!best||result.length<best.length-1e-8||(Math.abs(result.length-best.length)<1e-8&&result.efficiency>best.efficiency))best=result;
  }catch(e){failures.push(e);}
 });
 if(best)return best;
 throw failures[0]||new Error('Marker joylashtirish bajarilmadi');
}

function polygonArea(p){var a=0;for(var i=0;i<p.length;i++){var q=p[i],n=p[(i+1)%p.length];a+=q.x*n.y-n.x*q.y;}return a/2;}

function svg(result){var w=result.fabricWidth,h=Math.max(result.length,1),s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="'+(w*10)+'mm" height="'+(h*10)+'mm"><rect x="0" y="0" width="'+w+'" height="'+h+'" fill="#fff" stroke="#222" stroke-width=".08"/>';
result.placements.forEach(function(p,i){var color=['#2563eb','#0891b2','#059669','#d97706','#dc2626','#9333ea'][i%6],b=p.sourceBounds;function mapPoly(poly){var pts=poly.map(function(q){var xx=q.x-b.minX,yy=q.y-b.minY;if(p.rotation===90)return{x:p.x+(b.maxY-b.minY-yy),y:p.y+xx};if(p.rotation===180)return{x:p.x+(b.maxX-b.minX-xx),y:p.y+(b.maxY-b.minY-yy)};if(p.rotation===270)return{x:p.x+yy,y:p.y+(b.maxX-b.minX-xx)};return{x:p.x+xx,y:p.y+yy};});return pts.map(function(q,j){return(j?'L':'M')+q.x.toFixed(3)+','+q.y.toFixed(3);}).join(' ')+' Z';}var cutD=mapPoly(p.polygon),stitchD=mapPoly(p.stitchPolygon||p.polygon);s+='<path data-role="cut-line" d="'+cutD+'" fill="'+color+'" fill-opacity=".08" stroke="'+color+'" stroke-width=".06"/><path data-role="stitch-line" d="'+stitchD+'" fill="none" stroke="'+color+'" stroke-width=".04" stroke-dasharray=".3 .2"/>';
 function mapPoint(q){var xx=q.x-b.minX,yy=q.y-b.minY;if(p.rotation===90)return{x:p.x+(b.maxY-b.minY-yy),y:p.y+xx};if(p.rotation===180)return{x:p.x+(b.maxX-b.minX-xx),y:p.y+(b.maxY-b.minY-yy)};if(p.rotation===270)return{x:p.x+yy,y:p.y+(b.maxX-b.minX-xx)};return{x:p.x+xx,y:p.y+yy};}
 function projectToPolygon(q,poly){var best=null;for(var pi=0;pi<poly.length;pi++){var a=poly[pi],z=poly[(pi+1)%poly.length],dx=z.x-a.x,dy=z.y-a.y,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((q.x-a.x)*dx+(q.y-a.y)*dy)/l)):0,candidate={x:a.x+t*dx,y:a.y+t*dy},error=Math.hypot(q.x-candidate.x,q.y-candidate.y);if(!best||error<best.error)best={point:candidate,error:error};}return best&&best.point;}
 if(p.grainline){var ga=mapPoint(p.grainline.a),gb=mapPoint(p.grainline.b);s+='<line class="grain" x1="'+ga.x.toFixed(3)+'" y1="'+ga.y.toFixed(3)+'" x2="'+gb.x.toFixed(3)+'" y2="'+gb.y.toFixed(3)+'" stroke="#111" stroke-width=".08" stroke-dasharray=".6 .25"/>';}
 (p.notches||[]).forEach(function(n){var seamPoint=projectToPolygon(n.at,p.stitchPolygon||p.polygon),cutPoint=seamPoint&&projectToPolygon(seamPoint,p.polygon);if(!seamPoint||!cutPoint)return;var a=mapPoint(cutPoint),b2=mapPoint(seamPoint);s+='<line class="dart" data-role="notch" data-notch-id="'+String(n.id||'').replace(/[^a-zA-Z0-9_-]/g,'')+'" x1="'+a.x.toFixed(3)+'" y1="'+a.y.toFixed(3)+'" x2="'+b2.x.toFixed(3)+'" y2="'+b2.y.toFixed(3)+'" stroke="#111" stroke-width=".08"/>';});
 s+='<text x="'+(p.x+.15)+'" y="'+(p.y+.4)+'" font-size=".35" fill="'+color+'">'+String(p.name).replace(/[&<>"]/g,'')+' '+p.copy+'</text>';});return s+'</svg>';}
root.TCMarker={flatten:flatten,bounds:bounds,offsetPolygon:offsetPolygon,polygonsConflict:polygonGap,rotatePolygon:rotatePoly,convexHull:convexHull,isConvex:isConvex,triangulate:triangulate,noFitPolygon:noFitPolygon,noFitPolygons:noFitPolygons,expandConvexPolygon:expandConvexPolygon,polygonBoundaryIntersections:polygonBoundaryIntersections,pack:pack,toSvg:svg};
})(typeof window!=='undefined'?window:globalThis);
