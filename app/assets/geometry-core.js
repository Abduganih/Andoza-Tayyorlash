/* TikuvCAD Professional Geometry Core
 * Coordinates are millimetres. Pure geometry only; no UI or Android dependencies.
 */
(function(root){
'use strict';
var EPS=1e-8;
function finite(n){return typeof n==='number'&&Number.isFinite(n);}
function point(x,y){if(!finite(x)||!finite(y))throw new TypeError('Nuqta koordinatasi son bo‘lishi kerak');return{x:x,y:y};}
function clone(p){return point(p.x,p.y);}
function add(a,b){return point(a.x+b.x,a.y+b.y);}
function sub(a,b){return point(a.x-b.x,a.y-b.y);}
function mul(a,k){if(!finite(k))throw new TypeError('Ko‘paytiruvchi noto‘g‘ri');return point(a.x*k,a.y*k);}
function dot(a,b){return a.x*b.x+a.y*b.y;}
function cross(a,b){return a.x*b.y-a.y*b.x;}
function length(a){return Math.hypot(a.x,a.y);}
function distance(a,b){return length(sub(a,b));}
function normalize(a){var l=length(a);if(l<EPS)throw new RangeError('Uzunligi nol bo‘lgan vektor');return mul(a,1/l);}
function lerp(a,b,t){return add(a,mul(sub(b,a),t));}
function lineIntersection(a,b,c,d){var r=sub(b,a),s=sub(d,c),den=cross(r,s);if(Math.abs(den)<EPS)return null;var t=cross(sub(c,a),s)/den,u=cross(sub(c,a),r)/den;return{point:add(a,mul(r,t)),t:t,u:u};}
function segmentIntersection(a,b,c,d){var hit=lineIntersection(a,b,c,d);return hit&&hit.t>=-EPS&&hit.t<=1+EPS&&hit.u>=-EPS&&hit.u<=1+EPS?hit:null;}
function projectPoint(p,a,b,clamp){var v=sub(b,a),den=dot(v,v);if(den<EPS)return{point:clone(a),t:0,distance:distance(p,a)};var t=dot(sub(p,a),v)/den;if(clamp!==false)t=Math.max(0,Math.min(1,t));var q=add(a,mul(v,t));return{point:q,t:t,distance:distance(p,q)};}
function cubic(p0,p1,p2,p3,t){var u=1-t;return add(add(mul(p0,u*u*u),mul(p1,3*u*u*t)),add(mul(p2,3*u*t*t),mul(p3,t*t*t)));}
function cubicLength(p0,p1,p2,p3,steps){steps=steps||100;var last=p0,total=0;for(var i=1;i<=steps;i++){var cur=cubic(p0,p1,p2,p3,i/steps);total+=distance(last,cur);last=cur;}return total;}
function polylineLength(points){var n=0;for(var i=1;i<points.length;i++)n+=distance(points[i-1],points[i]);return n;}
function cubicSpeed(p0,p1,p2,p3,t){var u=1-t,dx=3*u*u*(p1.x-p0.x)+6*u*t*(p2.x-p1.x)+3*t*t*(p3.x-p2.x),dy=3*u*u*(p1.y-p0.y)+6*u*t*(p2.y-p1.y)+3*t*t*(p3.y-p2.y);return Math.hypot(dx,dy);}
function cubicLengthAdaptive(p0,p1,p2,p3,tolerance,maxDepth){
 tolerance=finite(tolerance)&&tolerance>0?tolerance:0.001;maxDepth=Number.isInteger(maxDepth)&&maxDepth>0?maxDepth:18;
 function simpson(a,b,fa,fm,fb){return(b-a)*(fa+4*fm+fb)/6;}
 function integrate(a,b,fa,fm,fb,whole,eps,depth){var m=(a+b)/2,l=(a+m)/2,r=(m+b)/2,fl=cubicSpeed(p0,p1,p2,p3,l),fr=cubicSpeed(p0,p1,p2,p3,r),left=simpson(a,m,fa,fl,fm),right=simpson(m,b,fm,fr,fb),delta=left+right-whole;if(depth<=0||Math.abs(delta)<=15*eps)return left+right+delta/15;return integrate(a,m,fa,fl,fm,left,eps/2,depth-1)+integrate(m,b,fm,fr,fb,right,eps/2,depth-1);}
 var fa=cubicSpeed(p0,p1,p2,p3,0),fm=cubicSpeed(p0,p1,p2,p3,.5),fb=cubicSpeed(p0,p1,p2,p3,1);return integrate(0,1,fa,fm,fb,simpson(0,1,fa,fm,fb),tolerance,maxDepth);
}

function parseSvgPath(d){
 if(typeof d!=='string'||!d.trim())throw new TypeError('SVG path bo‘sh');
 var tokens=d.match(/[a-zA-Z]|[-+]?(?:\d*\.)?\d+(?:[eE][-+]?\d+)?/g)||[],i=0,cmd=null,x=0,y=0,sx=0,sy=0,last='',lastC=null,lastQ=null,out=[];
 function number(){if(i>=tokens.length||/[a-zA-Z]/.test(tokens[i]))throw new TypeError('SVG path koordinatasi yetishmaydi');var n=Number(tokens[i++]);if(!finite(n))throw new TypeError('SVG path koordinatasi noto‘g‘ri');return n;}
 function isCommand(){return i<tokens.length&&/[a-zA-Z]/.test(tokens[i]);}
 function emitLine(nx,ny){out.push({type:'L',p0:point(x,y),p1:point(nx,ny)});x=nx;y=ny;last='L';lastC=lastQ=null;}
 function emitCubic(c1x,c1y,c2x,c2y,nx,ny){out.push({type:'C',p0:point(x,y),p1:point(c1x,c1y),p2:point(c2x,c2y),p3:point(nx,ny)});x=nx;y=ny;last='C';lastC={x:c2x,y:c2y};lastQ=null;}
 function emitQuadratic(qx,qy,nx,ny){var c1x=x+2*(qx-x)/3,c1y=y+2*(qy-y)/3,c2x=nx+2*(qx-nx)/3,c2y=ny+2*(qy-ny)/3;emitCubic(c1x,c1y,c2x,c2y,nx,ny);last='Q';lastQ={x:qx,y:qy};lastC=null;}
 function emitArc(rx,ry,rotation,largeArc,sweep,nx,ny){
  rx=Math.abs(rx);ry=Math.abs(ry);
  if(rx<EPS||ry<EPS){emitLine(nx,ny);return;}
  if(Math.abs(nx-x)<EPS&&Math.abs(ny-y)<EPS){return;}
  var phi=rotation*Math.PI/180,cos=Math.cos(phi),sin=Math.sin(phi),dx=(x-nx)/2,dy=(y-ny)/2;
  var xp=cos*dx+sin*dy,yp=-sin*dx+cos*dy;
  var scale=xp*xp/(rx*rx)+yp*yp/(ry*ry);
  if(scale>1){var k=Math.sqrt(scale);rx*=k;ry*=k;}
  var numerator=rx*rx*ry*ry-rx*rx*yp*yp-ry*ry*xp*xp;
  var denominator=rx*rx*yp*yp+ry*ry*xp*xp;
  var factor=(largeArc===sweep?-1:1)*Math.sqrt(Math.max(0,numerator/Math.max(EPS,denominator)));
  var cxp=factor*(rx*yp/ry),cyp=factor*(-ry*xp/rx);
  var cx=cos*cxp-sin*cyp+(x+nx)/2,cy=sin*cxp+cos*cyp+(y+ny)/2;
  function angle(ux,uy,vx,vy){return Math.atan2(ux*vy-uy*vx,ux*vx+uy*vy);}
  var ux=(xp-cxp)/rx,uy=(yp-cyp)/ry,vx=(-xp-cxp)/rx,vy=(-yp-cyp)/ry;
  var theta=Math.atan2(uy,ux),delta=angle(ux,uy,vx,vy);
  if(!sweep&&delta>0)delta-=2*Math.PI;
  if(sweep&&delta<0)delta+=2*Math.PI;
  var count=Math.ceil(Math.abs(delta)/(Math.PI/2)),step=delta/count;
  function ellipse(t){return point(cx+rx*cos*Math.cos(t)-ry*sin*Math.sin(t),cy+rx*sin*Math.cos(t)+ry*cos*Math.sin(t));}
  function derivative(t){return point(-rx*cos*Math.sin(t)-ry*sin*Math.cos(t),-rx*sin*Math.sin(t)+ry*cos*Math.cos(t));}
  for(var j=0;j<count;j++){
   var a=theta+j*step,b=a+step,alpha=4/3*Math.tan((b-a)/4),p0=ellipse(a),p3=ellipse(b),d0=derivative(a),d1=derivative(b);
   emitCubic(p0.x+alpha*d0.x,p0.y+alpha*d0.y,p3.x-alpha*d1.x,p3.y-alpha*d1.y,p3.x,p3.y);
  }
  x=nx;y=ny;
 }
 while(i<tokens.length){
  if(isCommand())cmd=tokens[i++];
  if(!cmd)throw new TypeError('SVG path buyrug‘i topilmadi');
  var rel=cmd===cmd.toLowerCase(),u=cmd.toUpperCase(),nx,ny,x1,y1,x2,y2;
  if(u==='Z'){if(x!==sx||y!==sy)emitLine(sx,sy);x=sx;y=sy;last='Z';lastC=lastQ=null;cmd=null;continue;}
  if(u==='M'){nx=number();ny=number();if(rel){nx+=x;ny+=y;}x=nx;y=ny;sx=x;sy=y;last='M';lastC=lastQ=null;cmd=rel?'l':'L';continue;}
  if(u==='L'){nx=number();ny=number();if(rel){nx+=x;ny+=y;}emitLine(nx,ny);}
  else if(u==='H'){nx=number();if(rel)nx+=x;emitLine(nx,y);}
  else if(u==='V'){ny=number();if(rel)ny+=y;emitLine(x,ny);}
  else if(u==='C'){x1=number();y1=number();x2=number();y2=number();nx=number();ny=number();if(rel){x1+=x;y1+=y;x2+=x;y2+=y;nx+=x;ny+=y;}emitCubic(x1,y1,x2,y2,nx,ny);}
  else if(u==='S'){x2=number();y2=number();nx=number();ny=number();if(rel){x2+=x;y2+=y;nx+=x;ny+=y;}x1=last==='C'?2*x-lastC.x:x;y1=last==='C'?2*y-lastC.y:y;emitCubic(x1,y1,x2,y2,nx,ny);}
  else if(u==='Q'){x1=number();y1=number();nx=number();ny=number();if(rel){x1+=x;y1+=y;nx+=x;ny+=y;}emitQuadratic(x1,y1,nx,ny);}
  else if(u==='T'){nx=number();ny=number();if(rel){nx+=x;ny+=y;}x1=last==='Q'?2*x-lastQ.x:x;y1=last==='Q'?2*y-lastQ.y:y;emitQuadratic(x1,y1,nx,ny);}
  else if(u==='A'){var rx=number(),ry=number(),rotation=number(),large=number(),sweep=number();nx=number();ny=number();if(rel){nx+=x;ny+=y;}if((large!==0&&large!==1)||(sweep!==0&&sweep!==1))throw new TypeError('SVG yoy bayroqlari 0 yoki 1 bo‘lishi kerak');emitArc(rx,ry,rotation,!!large,!!sweep,nx,ny);}
  else throw new TypeError('SVG path buyrug‘i qo‘llab-quvvatlanmaydi: '+cmd);
 }
 if(!out.length)throw new TypeError('SVG path ichida chiziq yo‘q');
 return out;
}
function pathSegmentsLength(segments){
 if(!Array.isArray(segments))throw new TypeError('Bezier path segmentlari noto‘g‘ri');
 return segments.reduce(function(sum,s){if(s.type==='L')return sum+distance(s.p0,s.p1);if(s.type==='C')return sum+cubicLengthAdaptive(s.p0,s.p1,s.p2,s.p3);throw new TypeError('Noma’lum path segmenti');},0);
}
function pathSegmentsPoints(segments){
 var out=[];segments.forEach(function(s){if(s.type==='L')out.push(s.p0,s.p1);else if(s.type==='C')out.push(s.p0,s.p1,s.p2,s.p3);});return out;
}
function flattenBezierPath(segments,tolerance,maxDepth){
 if(!Array.isArray(segments))throw new TypeError('Egri kontur segmentlari kerak');
 tolerance=tolerance===undefined?.05:tolerance;maxDepth=maxDepth===undefined?16:maxDepth;
 if(!finite(tolerance)||tolerance<=0||!Number.isInteger(maxDepth)||maxDepth<1||maxDepth>24)throw new RangeError('Egri kontur aniqligi noto‘g‘ri');
 var out=[];
 function flat(p0,p1,p2,p3,depth){
  var chord=sub(p3,p0),den=length(chord),d1=den<EPS?distance(p1,p0):Math.abs(cross(sub(p1,p0),chord))/den,d2=den<EPS?distance(p2,p0):Math.abs(cross(sub(p2,p0),chord))/den;
  if(depth>=maxDepth||Math.max(d1,d2)<=tolerance){if(!out.length)out.push(p0);out.push(p3);return;}
  var a=lerp(p0,p1,.5),b=lerp(p1,p2,.5),c=lerp(p2,p3,.5),d=lerp(a,b,.5),e=lerp(b,c,.5),m=lerp(d,e,.5);
  flat(p0,a,d,m,depth+1);flat(m,e,c,p3,depth+1);
 }
 segments.forEach(function(s){
  if(s.type==='L'){if(!out.length||distance(out[out.length-1],s.p0)>EPS)out.push(s.p0);out.push(s.p1);}
  else if(s.type==='C')flat(s.p0,s.p1,s.p2,s.p3,0);
  else throw new TypeError('Noma’lum egri segment turi');
 });
 return out;
}
function offsetBezierPath(segments,offset,closed,tolerance){
 if(!finite(offset)||Math.abs(offset)<EPS)throw new TypeError('Egri chok haqi nol bo‘lmasligi kerak');
 var pts=flattenBezierPath(segments,tolerance===undefined?.05:tolerance),clean=[];
 pts.forEach(function(p){if(!clean.length||distance(clean[clean.length-1],p)>EPS)clean.push(clone(p));});
 if(closed&&clean.length>2&&distance(clean[0],clean[clean.length-1])<EPS)clean.pop();
 if(closed){if(clean.length<3)throw new RangeError('Yopiq egri konturda kamida 3 nuqta kerak');validatePolygon(clean);var result=offsetPolygon(clean,offset);validatePolygon(result);return{points:result,closed:true,tolerance:tolerance===undefined?.05:tolerance};}
 if(clean.length<2)throw new RangeError('Ochiq egri konturda kamida 2 nuqta kerak');
 return{points:offsetPolyline(clean,offset),closed:false,tolerance:tolerance===undefined?.05:tolerance};
}
function polygonArea(points){var a=0;for(var i=0;i<points.length;i++){var p=points[i],q=points[(i+1)%points.length];a+=p.x*q.y-q.x*p.y;}return a/2;}
function offsetPolyline(points,offset,miterLimit){if(!Array.isArray(points)||points.length<2||!finite(offset))throw new TypeError('Offset uchun kamida 2 nuqta va masofa kerak');miterLimit=miterLimit||4;var dirs=[],norms=[],out=[];for(var i=0;i<points.length-1;i++){var d=normalize(sub(points[i+1],points[i]));dirs.push(d);norms.push(point(-d.y,d.x));}out.push(add(points[0],mul(norms[0],offset)));for(var j=1;j<points.length-1;j++){var n1=norms[j-1],n2=norms[j],bis=add(n1,n2),den=dot(bis,n2);if(Math.abs(den)<EPS){out.push(add(points[j],mul(n2,offset)));continue;}var m=mul(bis,offset/den);if(length(m)>Math.abs(offset)*miterLimit)out.push(add(points[j],mul(n1,offset)),add(points[j],mul(n2,offset)));else out.push(add(points[j],m));}out.push(add(points[points.length-1],mul(norms[norms.length-1],offset)));return out;}
function trimSegment(a,b,c,d){var h=segmentIntersection(a,b,c,d);if(!h)return null;return{a:clone(a),b:h.point,intersection:h.point,t:h.t};}
function extendSegmentToLine(a,b,c,d){var h=lineIntersection(a,b,c,d);if(!h)return null;return{a:clone(a),b:h.point,intersection:h.point,t:h.t};}
function snap(p,targets,tolerance){var best=null,bd=tolerance;for(var i=0;i<targets.length;i++){var d=distance(p,targets[i]);if(d<=bd){best=targets[i];bd=d;}}return best?{point:clone(best),distance:bd}:null;}
function applyGrading(points,rules,sizeDelta){var out={};Object.keys(points).forEach(function(id){var p=points[id],r=rules[id]||{};out[id]=point(p.x+(r.dx||0)*sizeDelta,p.y+(r.dy||0)*sizeDelta);});return out;}
function gradeSeries(basePoints,gradeRules,sizes){if(!basePoints||!gradeRules||!Array.isArray(sizes)||!sizes.length)throw new TypeError('Gradatsiya uchun nuqtalar, qoidalar va razmerlar kerak');var out={};sizes.forEach(function(size){var factor=Number(size);if(!finite(factor))throw new TypeError('Razmer indeksi son bo‘lishi kerak');out[String(size)]=applyGrading(basePoints,gradeRules,factor);});return out;}
function gradeByMeasurementDeltas(basePoints,pointRules,baseMeasurements,targetMeasurements){
 if(!basePoints||!pointRules||!baseMeasurements||!targetMeasurements||typeof baseMeasurements!=='object'||typeof targetMeasurements!=='object')throw new TypeError('Gradatsiya uchun nuqtalar, qoidalar va ikki razmer o‘lchovlari kerak');
 var out={};
 Object.keys(basePoints).forEach(function(id){
  var p=basePoints[id],rule=pointRules[id]||{};
  if(!p||!finite(p.x)||!finite(p.y))throw new TypeError('Andoza nuqtasi noto‘g‘ri: '+id);
  function axis(coeffs,axisName){
   var delta=0;if(coeffs==null)return 0;if(typeof coeffs!=='object'||Array.isArray(coeffs))throw new TypeError(id+' nuqtasining '+axisName+' gradatsiya qoidasi noto‘g‘ri');
   Object.keys(coeffs).forEach(function(key){
    var c=coeffs[key],base=baseMeasurements[key],target=targetMeasurements[key];
    if(!finite(c)||!finite(base)||!finite(target))throw new TypeError('O‘lchov yoki koeffitsiyent noto‘g‘ri: '+key);
    delta+=c*(target-base);
   });return delta;
  }
  out[id]=point(p.x+axis(rule.x,'X'),p.y+axis(rule.y,'Y'));
 });
 return out;
}
function gradeBezierPathByMeasurements(path,pointRules,baseMeasurements,targetMeasurements){
 if(!path||!Array.isArray(path.segments)||!path.segments.length||typeof path.closed!=='boolean')throw new TypeError('Gradatsiya uchun Bezier andoza yo‘li noto‘g‘ri');
 var base={},keys=[];
 path.segments.forEach(function(s,i){
  if(s.type!=='L'&&s.type!=='C')throw new TypeError('Bezier segment turi qo‘llab-quvvatlanmaydi');
  var names=s.type==='L'?['p0','p1']:['p0','p1','p2','p3'];
  names.forEach(function(n){var id='s'+i+'_'+n;if(!s[n]||!finite(s[n].x)||!finite(s[n].y))throw new TypeError('Bezier nazorat nuqtasi noto‘g‘ri: '+id);base[id]=point(s[n].x,s[n].y);keys.push({segment:i,name:n,id:id});});
 });
 var graded=gradeByMeasurementDeltas(base,pointRules,baseMeasurements,targetMeasurements);
 var result={closed:path.closed,segments:path.segments.map(function(s){var o={type:s.type};(s.type==='L'?['p0','p1']:['p0','p1','p2','p3']).forEach(function(n){o[n]=clone(graded['s'+path.segments.indexOf(s)+'_'+n]);});return o;})};
 for(var i=1;i<result.segments.length;i++){var prev=result.segments[i-1],next=result.segments[i];if(distance(prev.type==='L'?prev.p1:prev.p3,next.p0)>1e-5)throw new RangeError('Gradatsiya tutashuvni buzdi: '+i+'-segment');}
 if(path.closed){var first=result.segments[0].p0,last=result.segments[result.segments.length-1],end=last.type==='L'?last.p1:last.p3;if(distance(first,end)>1e-5)throw new RangeError('Gradatsiya yopiq kontur tutashuvini buzdi');}
 return result;
}
function gradeSizes(basePoints,gradeRules,baseSize,sizes){
 if(!basePoints||!gradeRules||!finite(baseSize)||!Array.isArray(sizes)||!sizes.length)throw new TypeError('Gradatsiya uchun asosiy razmer, nuqtalar, qoidalar va razmerlar kerak');
 var seen={},out={};sizes.forEach(function(size){if(!finite(size))throw new TypeError('Razmer son bo‘lishi kerak');var key=String(size);if(seen[key])throw new RangeError('Razmerlar ro‘yxatida takroriy qiymat bor');seen[key]=true;out[key]=applyGrading(basePoints,gradeRules,size-baseSize);});return out;
}
function compareSeams(a,b,tolerance){
 if(!finite(tolerance)||tolerance<0)throw new TypeError('Choklar ruxsat farqi manfiy bo‘lmagan son bo‘lishi kerak');
 function getLength(v){if(finite(v)){if(v<0)throw new RangeError('Chok uzunligi manfiy bo‘lishi mumkin emas');return v;}if(!Array.isArray(v)||v.length<2)throw new TypeError('Chok kamida 2 nuqtali chiziq bo‘lishi kerak');v.forEach(function(p){if(!p||!finite(p.x)||!finite(p.y))throw new TypeError('Chok nuqtasi koordinatasi noto‘g‘ri');});return polylineLength(v);}
 var la=getLength(a),lb=getLength(b),delta=Math.abs(la-lb);
 return{lengthA:la,lengthB:lb,difference:delta,tolerance:tolerance,ok:delta<=tolerance};
}
function compareCubicSeams(curveA,curveB,tolerance){
 if(!Array.isArray(curveA)||!Array.isArray(curveB)||curveA.length!==4||curveB.length!==4)throw new TypeError('Har bir egri chok 4 ta Bezier nuqtasidan iborat bo‘lishi kerak');
 curveA.concat(curveB).forEach(function(p){if(!p||!finite(p.x)||!finite(p.y))throw new TypeError('Egri chok koordinatasi noto‘g‘ri');});
 var la=cubicLengthAdaptive(curveA[0],curveA[1],curveA[2],curveA[3]),lb=cubicLengthAdaptive(curveB[0],curveB[1],curveB[2],curveB[3]),delta=Math.abs(la-lb);
 if(!finite(tolerance)||tolerance<0)throw new TypeError('Choklar ruxsat farqi manfiy bo‘lmagan son bo‘lishi kerak');
 return{lengthA:la,lengthB:lb,difference:delta,tolerance:tolerance,ok:delta<=tolerance};
}
function cleanContourPoints(points,tolerance){
 if(!Array.isArray(points))throw new TypeError('Kontur nuqtalari ro‘yxati kerak');
 var eps=tolerance===undefined?EPS:Math.max(EPS,Number(tolerance));
 if(!finite(eps))throw new TypeError('Kontur tozalash aniqligi noto‘g‘ri');
 var out=[];
 points.forEach(function(p){
  if(!p||!finite(p.x)||!finite(p.y))throw new TypeError('Kontur koordinatasi noto‘g‘ri');
  if(!out.length||distance(out[out.length-1],p)>eps)out.push(clone(p));
 });
 if(out.length>1&&distance(out[0],out[out.length-1])<=eps)out.pop();
 return out;
}
function validatePolygon(points){
 if(!Array.isArray(points)||points.length<3)throw new TypeError('Yopiq kontur uchun kamida 3 nuqta kerak');
 if(Math.abs(polygonArea(points))<EPS)throw new RangeError('Kontur yuzi nol — nuqtalarni tekshiring');
 var n=points.length;for(var i=0;i<n;i++){if(!points[i]||!finite(points[i].x)||!finite(points[i].y))throw new TypeError('Kontur koordinatasi noto‘g‘ri');if(distance(points[i],points[(i+1)%n])<EPS)throw new RangeError('Konturda ustma-ust nuqtalar bor');}
 for(var a=0;a<n;a++)for(var b=a+1;b<n;b++){if(b===a+1||(a===0&&b===n-1))continue;if(segmentIntersection(points[a],points[(a+1)%n],points[b],points[(b+1)%n]))throw new RangeError('Kontur o‘zini kesib o‘tmoqda');}
 return{area:polygonArea(points),perimeter:polylineLength(points)+distance(points[n-1],points[0])};
}
function offsetPolygon(points,offset,miterLimit){
 if(!Array.isArray(points)||points.length<3||!finite(offset)||Math.abs(offset)<EPS)throw new TypeError('Yopiq kontur uchun kamida 3 nuqta va nol bo‘lmagan chok haqi kerak');
 var metrics=validatePolygon(points),area=metrics.area;
 var n=points.length,dirs=[],shift=[];
 for(var i=0;i<n;i++){var a=points[i],b=points[(i+1)%n],d=sub(b,a);if(length(d)<EPS)throw new RangeError('Konturda ustma-ust nuqtalar bor');d=normalize(d);dirs.push(d);var normal=point(-d.y,d.x);shift.push(mul(normal,area>0?-offset:offset));}
 var out=[];miterLimit=miterLimit||8;
 for(var j=0;j<n;j++){
  var prev=(j+n-1)%n;
  // Intersect the two shifted infinite edge lines without mutating source points.
  var hit;
  var a1=add(points[prev],shift[prev]),a2=add(points[j],shift[prev]),b1=add(points[j],shift[j]),b2=add(points[(j+1)%n],shift[j]);
  hit=lineIntersection(a1,a2,b1,b2);
  if(!hit)throw new RangeError('Kontur burchagida parallel chiziqlar bor');
  if(distance(hit.point,points[j])>Math.abs(offset)*miterLimit)throw new RangeError('Offset burchagi juda keskin — kontur o‘zini kesishi mumkin');
  out.push(hit.point);
 }
 for(var x=0;x<n;x++)for(var y=x+1;y<n;y++){
  if(y===x+1||(x===0&&y===n-1))continue;
  if(segmentIntersection(out[x],out[(x+1)%n],out[y],out[(y+1)%n]))throw new RangeError('Chok haqi konturini o‘zi kesib yubordi; masofani kamaytiring');
 }
 return out;
}
function rotatePoint(p,origin,degrees){if(!finite(degrees))throw new TypeError('Burish burchagi son bo‘lishi kerak');var a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a),x=p.x-origin.x,y=p.y-origin.y;return point(origin.x+x*c-y*s,origin.y+x*s+y*c);}
function mirrorPoint(p,origin,axis){if(axis==='x')return point(p.x,2*origin.y-p.y);if(axis==='y')return point(2*origin.x-p.x,p.y);throw new TypeError('Akslantirish o‘qi x yoki y bo‘lishi kerak');}
function bounds(points){if(!points.length)return null;var x1=Infinity,y1=Infinity,x2=-Infinity,y2=-Infinity;points.forEach(function(p){x1=Math.min(x1,p.x);y1=Math.min(y1,p.y);x2=Math.max(x2,p.x);y2=Math.max(y2,p.y);});return{x:x1,y:y1,width:x2-x1,height:y2-y1};}
function toDxf(items){
 if(!Array.isArray(items)||!items.length)throw new TypeError('DXF uchun kamida bitta detal kerak');
 function validPoint(p){return p&&finite(p.x)&&finite(p.y);}
 items.forEach(function(it,index){
  if(!it||typeof it.type!=='string')throw new TypeError('DXF '+(index+1)+'-detal turi noto‘g‘ri');
  if(it.type==='point'||it.type==='notch'){if(!validPoint(it.p))throw new TypeError('DXF '+(index+1)+'-detal koordinatasi noto‘g‘ri');if(it.type==='notch'&&it.angle!=null&&!finite(it.angle))throw new TypeError('Kertik burchagi son bo‘lishi kerak');}
  else if(it.type==='line'||it.type==='grainline'){if(!validPoint(it.a)||!validPoint(it.b)||distance(it.a,it.b)<EPS)throw new TypeError('DXF '+(index+1)+'-chiziq koordinatasi noto‘g‘ri yoki uzunligi nol');}
  else if(it.type==='curve'){if(!Array.isArray(it.p)||it.p.length!==4||!it.p.every(validPoint))throw new TypeError('DXF '+(index+1)+'-Bezier nazorat nuqtalari noto‘g‘ri');}
  else if(it.type==='poly'||it.type==='polygon'){if(!Array.isArray(it.p)||it.p.length<(it.type==='polygon'?3:2)||!it.p.every(validPoint))throw new TypeError('DXF '+(index+1)+'-kontur nuqtalari noto‘g‘ri');if(it.type==='polygon')validatePolygon(it.p);}
  else if(it.type==='bezierPath'){if(!Array.isArray(it.segments)||!it.segments.length||!it.segments.every(function(seg){return seg.type==='L'?validPoint(seg.p0)&&validPoint(seg.p1):seg.type==='C'&&validPoint(seg.p0)&&validPoint(seg.p1)&&validPoint(seg.p2)&&validPoint(seg.p3);}))throw new TypeError('DXF '+(index+1)+'-Bezier yo‘li noto‘g‘ri');}
  else throw new TypeError('DXF eksportida qo‘llanmaydigan detal turi: '+it.type);
 });
 var out=['0','SECTION','2','HEADER','9','$ACADVER','1','AC1015','9','$INSUNITS','70','4','0','ENDSEC','0','SECTION','2','TABLES','0','TABLE','2','LAYER','70','5'];
 [['KONTUR',7],['TANDA',4],['KERTIK',30],['NUQTA',3],['YORDAMCHI',8]].forEach(function(x){out.push('0','LAYER','2',x[0],'70','0','62',String(x[1]),'6','CONTINUOUS');});
 out.push('0','ENDTAB','0','ENDSEC','0','SECTION','2','ENTITIES');
 function pair(code,value){out.push(String(code),String(value));}
 function line(a,b,layer){pair(0,'LINE');pair(8,layer);pair(10,a.x);pair(20,a.y);pair(30,0);pair(11,b.x);pair(21,b.y);pair(31,0);}
 function poly(points,layer,closed){if(!points||points.length<2)return;pair(0,'POLYLINE');pair(8,layer);pair(66,1);pair(70,closed?1:0);points.forEach(function(p){pair(0,'VERTEX');pair(8,layer);pair(10,p.x);pair(20,p.y);pair(30,0);});pair(0,'SEQEND');pair(8,layer);}
 function splineBezier(p,layer){
  if(!Array.isArray(p)||p.length!==4)throw new TypeError('Bezier SPLINE uchun 4 nazorat nuqtasi kerak');
  pair(0,'SPLINE');pair(100,'AcDbEntity');pair(8,layer);pair(100,'AcDbSpline');pair(210,0);pair(220,0);pair(230,1);
  pair(70,8);pair(71,3);pair(72,8);pair(73,4);pair(74,0);
  [0,0,0,0,1,1,1,1].forEach(function(k){pair(40,k);});
  p.forEach(function(q){pair(10,q.x);pair(20,q.y);pair(30,0);});
 }
 function pathDxf(segments,layer){
  segments.forEach(function(s){if(s.type==='L')line(s.p0,s.p1,layer);else if(s.type==='C')splineBezier([s.p0,s.p1,s.p2,s.p3],layer);});
 }
 items.forEach(function(it){
  if(!it||typeof it.type!=='string')return;
  if(it.type==='line'||it.type==='grainline')line(it.a,it.b,it.type==='grainline'?'TANDA':'KONTUR');
  else if(it.type==='point'){pair(0,'POINT');pair(8,'NUQTA');pair(10,it.p.x);pair(20,it.p.y);pair(30,0);}
  else if(it.type==='notch'){var a=it.angle||0,dx=Math.cos(a)*2.5,dy=Math.sin(a)*2.5;line({x:it.p.x-dy,y:it.p.y+dx},{x:it.p.x+dy,y:it.p.y-dx},'KERTIK');}
  else if(it.type==='polygon'||it.type==='poly')poly(it.p,'KONTUR',it.type==='polygon');
  else if(it.type==='curve'&&Array.isArray(it.p)&&it.p.length===4){splineBezier(it.p,'KONTUR');}else if(it.type==='bezierPath'&&Array.isArray(it.segments)){pathDxf(it.segments,'KONTUR');}
 });
 out.push('0','ENDSEC','0','EOF');return out.join('\r\n')+'\r\n';
}
var api={VERSION:'1.4.0',EPS:EPS,point:point,clone:clone,add:add,sub:sub,mul:mul,dot:dot,cross:cross,length:length,distance:distance,normalize:normalize,lerp:lerp,lineIntersection:lineIntersection,segmentIntersection:segmentIntersection,projectPoint:projectPoint,cubic:cubic,cubicLength:cubicLength,cubicLengthAdaptive:cubicLengthAdaptive,parseSvgPath:parseSvgPath,pathSegmentsLength:pathSegmentsLength,pathSegmentsPoints:pathSegmentsPoints,flattenBezierPath:flattenBezierPath,offsetBezierPath:offsetBezierPath,polylineLength:polylineLength,polygonArea:polygonArea,cleanContourPoints:cleanContourPoints,validatePolygon:validatePolygon,offsetPolyline:offsetPolyline,offsetPolygon:offsetPolygon,trimSegment:trimSegment,extendSegmentToLine:extendSegmentToLine,snap:snap,applyGrading:applyGrading,gradeSeries:gradeSeries,gradeSizes:gradeSizes,gradeByMeasurementDeltas:gradeByMeasurementDeltas,gradeBezierPathByMeasurements:gradeBezierPathByMeasurements,compareSeams:compareSeams,compareCubicSeams:compareCubicSeams,toDxf:toDxf,rotatePoint:rotatePoint,mirrorPoint:mirrorPoint,bounds:bounds};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TikuvCADGeometry=api;
})(typeof window!=='undefined'?window:this);
