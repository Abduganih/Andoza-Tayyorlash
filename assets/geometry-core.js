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
function snapToContour(p,pts){
 if(!p||!finite(p.x)||!finite(p.y))throw new TypeError('Kertik koordinatasi noto‘g‘ri');
 if(!Array.isArray(pts)||pts.length<3)throw new RangeError('Kertik uchun yopiq kontur kerak');
 var best=null;
 for(var i=0;i<pts.length;i++){var a=pts[i],b=pts[(i+1)%pts.length],pr=projectPoint(p,a,b,true);if(!best||pr.distance<best.distance)best={point:pr.point,t:pr.t,distance:pr.distance,edge:i,a:a,b:b};}
 var angle=Math.atan2(best.b.y-best.a.y,best.b.x-best.a.x);
 return{point:clone(best.point),angle:angle,edge:best.edge,t:best.t,distance:best.distance};
}
function projectPoint(p,a,b,clamp){var v=sub(b,a),den=dot(v,v);if(den<EPS)return{point:clone(a),t:0,distance:distance(p,a)};var t=dot(sub(p,a),v)/den;if(clamp!==false)t=Math.max(0,Math.min(1,t));var q=add(a,mul(v,t));return{point:q,t:t,distance:distance(p,q)};}
function cubic(p0,p1,p2,p3,t){var u=1-t;return add(add(mul(p0,u*u*u),mul(p1,3*u*u*t)),add(mul(p2,3*u*t*t),mul(p3,t*t*t)));}
function cubicDerivative(p0,p1,p2,p3,t){var u=1-t;return add(add(mul(sub(p1,p0),3*u*u),mul(sub(p2,p1),6*u*t)),mul(sub(p3,p2),3*t*t));}
function cubicSecondDerivative(p0,p1,p2,p3,t){return add(mul(add(sub(p2,mul(p1,2)),p0),6*(1-t)),mul(add(sub(p3,mul(p2,2)),p1),6*t));}
function closestPointOnCubic(p,p0,p1,p2,p3){
 [p,p0,p1,p2,p3].forEach(function(q){if(!q||!finite(q.x)||!finite(q.y))throw new TypeError('Bezier yaqin nuqta hisobida koordinata noto‘g‘ri');});
 var bestT=0,bestPoint=clone(p0),bestDistance=distance(p,p0),samples=96;
 for(var i=1;i<=samples;i++){var t=i/samples,q=cubic(p0,p1,p2,p3,t),d=distance(p,q);if(d<bestDistance){bestDistance=d;bestT=t;bestPoint=q;}}
 var t=bestT;
 for(var k=0;k<12;k++){var q=cubic(p0,p1,p2,p3,t),d1=cubicDerivative(p0,p1,p2,p3,t),d2=cubicSecondDerivative(p0,p1,p2,p3,t),r=sub(q,p),den=dot(d1,d1)+dot(r,d2);if(Math.abs(den)<EPS)break;var next=Math.max(0,Math.min(1,t-dot(r,d1)/den));if(Math.abs(next-t)<1e-10){t=next;break;}t=next;}
 var finalPoint=cubic(p0,p1,p2,p3,t),finalDistance=distance(p,finalPoint);if(finalDistance<=bestDistance){bestT=t;bestPoint=finalPoint;bestDistance=finalDistance;}
 return{point:clone(bestPoint),t:bestT,distance:bestDistance};
}
function closestPointOnBezierPath(p,segments){
 if(!Array.isArray(segments)||!segments.length)throw new TypeError('Bezier yo‘li segmentlari kerak');
 var best=null;segments.forEach(function(seg,index){var hit;if(seg.type==='L')hit=projectPoint(p,seg.p0,seg.p1,true);else if(seg.type==='C')hit=closestPointOnCubic(p,seg.p0,seg.p1,seg.p2,seg.p3);else throw new TypeError('Noma’lum Bezier segment turi');if(!best||hit.distance<best.distance)best={point:clone(hit.point),distance:hit.distance,segmentIndex:index,t:hit.t,segmentType:seg.type};});
 return best;
}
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
function solveLinear(A,b){var n=b.length,M=A.map(function(r,i){return r.concat([b[i]]);});for(var c=0;c<n;c++){var piv=c;for(var r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[piv][c]))piv=r;if(Math.abs(M[piv][c])<1e-12)throw new RangeError('Koeffitsiyentlarni hisoblash uchun o‘lchovlar yetarli emas');var t=M[c];M[c]=M[piv];M[piv]=t;for(var rr=0;rr<n;rr++){if(rr===c)continue;var f=M[rr][c]/M[c][c];for(var k=c;k<=n;k++)M[rr][k]-=f*M[c][k];}}return M.map(function(row,i){return row[n]/row[i];});}
function determinantOf(M){var n=M.length,A=M.map(function(r){return r.slice();}),det=1;for(var c=0;c<n;c++){var piv=c;for(var r=c+1;r<n;r++)if(Math.abs(A[r][c])>Math.abs(A[piv][c]))piv=r;if(A[piv][c]===0)return 0;if(piv!==c){var t=A[c];A[c]=A[piv];A[piv]=t;det=-det;}det*=A[c][c];for(var rr=c+1;rr<n;rr++){var f=A[rr][c]/A[c][c];for(var k=c;k<n;k++)A[rr][k]-=f*A[c][k];}}return det;}
function fitGradeRule(basePoint,baseMeasurements,samples,keys){
 if(!basePoint||!finite(basePoint.x)||!finite(basePoint.y))throw new TypeError('Bazaviy nuqta noto‘g‘ri');
 if(!baseMeasurements||typeof baseMeasurements!=='object')throw new TypeError('Bazaviy o‘lchovlar noto‘g‘ri');
 if(!Array.isArray(keys)||!keys.length)throw new TypeError('Koeffitsiyent uchun o‘lchov nomlari kerak');
 if(!Array.isArray(samples)||samples.length<keys.length)throw new RangeError('Koeffitsiyentlar uchun kamida '+keys.length+' ta razmer namunasi kerak');
 keys.forEach(function(k){if(!finite(baseMeasurements[k]))throw new RangeError('Bazaviy razmerda "'+k+'" o‘lchovi yo‘q');});
 var rows=samples.map(function(smp,i){
  if(!smp||!smp.measurements||!smp.point||!finite(smp.point.x)||!finite(smp.point.y))throw new TypeError('Namuna '+(i+1)+' noto‘g‘ri');
  keys.forEach(function(k){if(!finite(smp.measurements[k]))throw new RangeError(i+1+'-namunada "'+k+'" o‘lchovi yo‘q');});
  return{d:keys.map(function(k){return smp.measurements[k]-baseMeasurements[k];}),dx:smp.point.x-basePoint.x,dy:smp.point.y-basePoint.y};
 });
 var n=keys.length,ridge=1e-9;
 var AtA=[],Atx=[],Aty=[];
 for(var i=0;i<n;i++){AtA.push([]);for(var j=0;j<n;j++){var sum=0;rows.forEach(function(r){sum+=r.d[i]*r.d[j];});AtA[i].push(sum+(i===j?ridge:0));}
  var sx=0,sy=0;rows.forEach(function(r){sx+=r.d[i]*r.dx;sy+=r.d[i]*r.dy;});Atx.push(sx);Aty.push(sy);}
 var G0=AtA.map(function(r,i){return r.map(function(v,j){return i===j?v-ridge:v;});});
 var dg=1;for(var q=0;q<n;q++)dg*=G0[q][q]||1;
 if(Math.abs(determinantOf(G0))<1e-10*Math.max(dg,1e-300))throw new RangeError('O‘lchovlar bir-biriga bog‘liq: koeffitsiyentlarni ajratib bo‘lmaydi. Namunalarda o‘lchovlarni mustaqil o‘zgartiring');
 var cx=solveLinear(AtA,Atx),cy=solveLinear(AtA,Aty);
 function rms(axis,c){var e=0;rows.forEach(function(r){var pred=0;keys.forEach(function(k,idx){pred+=c[idx]*r.d[idx];});var actual=axis==='x'?r.dx:r.dy;e+=(actual-pred)*(actual-pred);});return Math.sqrt(e/rows.length);}
 var rule={x:{},y:{}};keys.forEach(function(k,idx){rule.x[k]=cx[idx];rule.y[k]=cy[idx];});
 return{rule:rule,residual:{x:rms('x',cx),y:rms('y',cy)},sampleCount:rows.length};
}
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
function gradeConnectedBezierPathByMeasurements(path,vertexRules,controlRules,baseMeasurements,targetMeasurements){
 if(!path||!Array.isArray(path.segments)||!path.segments.length||typeof path.closed!=='boolean')throw new TypeError('Gradatsiya uchun Bezier yo‘li noto‘g‘ri');
 vertexRules=vertexRules||{};controlRules=controlRules||{};
 var count=path.segments.length,vertices=[],baseVertices={};
 path.segments.forEach(function(seg,i){
  if(!seg||!seg.p0||!seg.p1||(seg.type!=='L'&&seg.type!=='C')||(seg.type==='C'&&(!seg.p2||!seg.p3)))throw new TypeError('Bezier segment '+i+' noto‘g‘ri');
  var end=seg.type==='L'?seg.p1:seg.p3;
  [seg.p0,end].forEach(function(p){if(!finite(p.x)||!finite(p.y))throw new TypeError('Bezier koordinatasi noto‘g‘ri');});
  if(i===0)vertices.push(clone(seg.p0));
  else if(distance(vertices[vertices.length-1],seg.p0)>1e-5)throw new RangeError('Boshlang‘ich andoza segmentlari tutashmagan: '+i);
  vertices.push(clone(end));
 });
 if(path.closed&&distance(vertices[0],vertices[vertices.length-1])>1e-5)throw new RangeError('Yopiq Bezier konturining boshi va oxiri tutashmagan');
 var uniqueCount=path.closed?count:count+1;
 for(var v=0;v<uniqueCount;v++)baseVertices['v'+v]=vertices[v];
 var gradedVertices=gradeByMeasurementDeltas(baseVertices,vertexRules,baseMeasurements,targetMeasurements);
 var result={closed:path.closed,segments:[]};
 function displacement(original,graded){return point(graded.x-original.x,graded.y-original.y);}
 function controlPoint(segIndex,name,original,vertexIndex){
  var key='s'+segIndex+'_'+name,rule=controlRules[key];
  if(rule){var r=gradeByMeasurementDeltas({p:original},{p:rule},baseMeasurements,targetMeasurements).p;return r;}
  var start=segIndex;
  var anchor=name==='p1'?start:start+1;
  var originalAnchor=vertices[anchor],gradedAnchor=gradedVertices['v'+(path.closed?anchor%count:anchor)];
  return add(original,displacement(originalAnchor,gradedAnchor));
 }
 path.segments.forEach(function(seg,i){
  var s={type:seg.type,p0:clone(gradedVertices['v'+i])};
  if(seg.type==='L')s.p1=clone(gradedVertices['v'+(path.closed?(i+1)%count:i+1)]);
  else{s.p1=controlPoint(i,'p1',seg.p1,i);s.p2=controlPoint(i,'p2',seg.p2,i+1);s.p3=clone(gradedVertices['v'+(path.closed?(i+1)%count:i+1)]);}
  result.segments.push(s);
 });
 return result;
}
function gradeSizes(basePoints,gradeRules,baseSize,sizes){
 if(!basePoints||!gradeRules||!finite(baseSize)||!Array.isArray(sizes)||!sizes.length)throw new TypeError('Gradatsiya uchun asosiy razmer, nuqtalar, qoidalar va razmerlar kerak');
 var seen={},out={};sizes.forEach(function(size){if(!finite(size))throw new TypeError('Razmer son bo‘lishi kerak');var key=String(size);if(seen[key])throw new RangeError('Razmerlar ro‘yxatida takroriy qiymat bor');seen[key]=true;out[key]=applyGrading(basePoints,gradeRules,size-baseSize);});return out;
}
function gradePatternPiecesByMeasurements(pieces,baseMeasurements,sizeDefinitions){
 if(!Array.isArray(pieces)||!pieces.length)throw new TypeError('Gradatsiya uchun andoza detallar ro‘yxati kerak');
 if(!baseMeasurements||typeof baseMeasurements!=='object'||Array.isArray(baseMeasurements))throw new TypeError('Bazaviy o‘lchovlar noto‘g‘ri');
 if(!Array.isArray(sizeDefinitions)||!sizeDefinitions.length)throw new TypeError('Maqsad razmerlar ro‘yxati kerak');
 var ids=Object.create(null),sizeNames=Object.create(null),usedKeys=Object.create(null);
 function collectKeys(rules){if(!rules||typeof rules!=='object')return;Object.keys(rules).forEach(function(id){var r=rules[id]||{};['x','y'].forEach(function(ax){var c=r[ax];if(c&&typeof c==='object'&&!Array.isArray(c))Object.keys(c).forEach(function(k){usedKeys[k]=true;});});});}
 pieces.forEach(function(piece){collectKeys(piece.vertexRules);collectKeys(piece.controlRules);});
 var ruleKeys=Object.keys(usedKeys).sort();
 ruleKeys.forEach(function(k){if(!finite(baseMeasurements[k]))throw new RangeError('Bazaviy razmerda "'+k+'" o‘lchovi yo‘q yoki noto‘g‘ri');});
 pieces.forEach(function(piece,index){if(!piece||typeof piece.id!=='string'||!piece.id.trim())throw new TypeError('Detal '+(index+1)+' ID si kerak');if(ids[piece.id])throw new RangeError('Detal ID takrorlangan: '+piece.id);ids[piece.id]=true;if(!piece.geometry||!piece.geometry.type)throw new TypeError(piece.id+' geometriyasi ko‘rsatilmagan');});
 var output=sizeDefinitions.map(function(def){
  if(!def||typeof def.name!=='string'||!def.name.trim())throw new TypeError('Razmer nomi kiritilmagan');
  if(sizeNames[def.name])throw new RangeError('Razmer nomi takrorlangan: '+def.name);sizeNames[def.name]=true;
  var measurements=def.measurements;if(!measurements||typeof measurements!=='object'||Array.isArray(measurements))throw new TypeError(def.name+' o‘lchovlari noto‘g‘ri');
  ruleKeys.forEach(function(k){if(!finite(measurements[k]))throw new RangeError(def.name+' razmerida "'+k+'" o‘lchovi yo‘q yoki noto‘g‘ri');});
  var gradedPieces=pieces.map(function(piece){var g=piece.geometry,resultGeometry;
   if(g.type==='polygon'){
    if(!Array.isArray(g.points)||g.points.length<3)throw new TypeError(piece.id+' poligon nuqtalari noto‘g‘ri');
    var base={};g.points.forEach(function(pt,i){base['v'+i]=pt;});
    var moved=gradeByMeasurementDeltas(base,piece.vertexRules||{},baseMeasurements,measurements);
    var pts=g.points.map(function(_,i){return moved['v'+i];});validatePolygon(pts);resultGeometry={type:'polygon',points:pts};
   }else if(g.type==='bezierPath'){
    resultGeometry={type:'bezierPath',path:gradeConnectedBezierPathByMeasurements(g.path,piece.vertexRules||{},piece.controlRules||{},baseMeasurements,measurements)};
    var flat=flattenBezierPath(resultGeometry.path.segments,.1);if(resultGeometry.path.closed){if(flat.length<3)throw new RangeError(piece.id+' egri konturi yaroqsiz');validatePolygon(flat);}
   }else throw new TypeError(piece.id+' geometriya turi qo‘llanmaydi: '+g.type);
   var notches=(piece.notches||[]).map(function(n){if(g.type==='polygon'&&!Number.isInteger(n.anchorVertex))throw new TypeError(piece.id+' kertik tayanch nuqtasi butun son bo‘lishi kerak');if(g.type==='bezierPath'&&!Number.isInteger(n.anchorSegment==null?n.anchorVertex:n.anchorSegment))throw new TypeError(piece.id+' kertik segmenti butun son bo‘lishi kerak');var oldPoint,newPoint;
    if(g.type==='polygon'){if(n.anchorVertex<0||n.anchorVertex>=g.points.length)throw new RangeError(piece.id+' kertik tayanch nuqtasi chegaradan tashqarida');oldPoint=g.points[n.anchorVertex];newPoint=resultGeometry.points[n.anchorVertex];}
    else{
     var segIndex=Number.isInteger(n.anchorSegment)?n.anchorSegment:n.anchorVertex;
     if(segIndex<0||segIndex>=g.path.segments.length)throw new RangeError(piece.id+' kertik segmenti chegaradan tashqarida');
     var t=n.anchorT==null?0:Number(n.anchorT);if(!finite(t)||t<0||t>1)throw new RangeError(piece.id+' kertik Bezier parametri 0..1 oralig‘ida bo‘lishi kerak');
     function at(seg,u){return seg.type==='L'?lerp(seg.p0,seg.p1,u):cubic(seg.p0,seg.p1,seg.p2,seg.p3,u);}
     var oldSeg=g.path.segments[segIndex],newSeg=resultGeometry.path.segments[segIndex];
     oldPoint=at(oldSeg,t);newPoint=at(newSeg,t);
    }
    var dx=newPoint.x-oldPoint.x,dy=newPoint.y-oldPoint.y;
    return Object.assign({},n,{x:newPoint.x,y:newPoint.y,anchorPoint:{x:newPoint.x,y:newPoint.y},anchorT:g.type==='bezierPath'?(n.anchorT==null?0:Number(n.anchorT)):undefined});
   });
   var seamAllowanceGeometry=null,seamAllowanceError=null;
   if(piece.seamAllowanceMm!=null){
    try{
     if(!finite(piece.seamAllowanceMm)||piece.seamAllowanceMm<=0)throw new RangeError('Chok haqi musbat mm bo‘lishi kerak');
     if(resultGeometry.type==='polygon'){
      var cut=offsetPolygon(resultGeometry.points,piece.seamAllowanceMm);validatePolygon(cut);
      seamAllowanceGeometry={type:'polygon',points:cut};
     }else{
      var off=offsetBezierPath(resultGeometry.path.segments,piece.seamAllowanceMm,resultGeometry.path.closed,.05);
      seamAllowanceGeometry={type:'polygon',points:off.points,source:'Bezier offset polyline'};
      validatePolygon(off.points);
     }
    }catch(e){seamAllowanceError=e.message;}
   }
   return{id:piece.id,name:piece.name||piece.id,geometry:resultGeometry,notches:notches,seamAllowanceMm:piece.seamAllowanceMm==null?null:piece.seamAllowanceMm,seamAllowanceGeometry:seamAllowanceGeometry,seamAllowanceNeedsRebuild:piece.seamAllowanceMm!=null&&!seamAllowanceGeometry,seamAllowanceError:seamAllowanceError};
  });
  return{name:def.name,measurements:JSON.parse(JSON.stringify(measurements)),pieces:gradedPieces};
 });
 var warnings=[];
 function pieceArea(geom){var pts=geom.type==='polygon'?geom.points:flattenBezierPath(geom.path.segments,.1);if(!geom.type||(geom.type==='bezierPath'&&!geom.path.closed))return null;var t=0;for(var i=0;i<pts.length;i++){var a=pts[i],b=pts[(i+1)%pts.length];t+=a.x*b.y-b.x*a.y;}return Math.abs(t)/2;}
 var allKeys=Object.create(null);sizeDefinitions.forEach(function(d){Object.keys(d.measurements).forEach(function(k){allKeys[k]=true;});});
 for(var si=1;si<output.length;si++){var prevM=sizeDefinitions[si-1].measurements,curM=sizeDefinitions[si].measurements,grows=false,shrinks=false;
  Object.keys(allKeys).forEach(function(k){if(!finite(prevM[k])||!finite(curM[k]))return;if(curM[k]>prevM[k])grows=true;if(curM[k]<prevM[k])shrinks=true;});
  if(!grows||shrinks)continue;
  pieces.forEach(function(piece,pi){var a0=pieceArea(output[si-1].pieces[pi].geometry),a1=pieceArea(output[si].pieces[pi].geometry);if(a0!==null&&a1!==null&&a1<a0-1e-6)warnings.push({type:'grade-reversal',piece:piece.id,from:output[si-1].name,to:output[si].name,message:piece.id+': o‘lcham kattalashganda yuza kamaymoqda ('+output[si-1].name+' → '+output[si].name+'). Gradatsiya qoidasini tekshiring.'});});
 }
 return{baseMeasurements:JSON.parse(JSON.stringify(baseMeasurements)),sizes:output,validation:{ok:true,pieceCount:pieces.length,sizeCount:output.length,measurementKeys:ruleKeys,warnings:warnings,requiresSeamAllowanceRebuild:pieces.some(function(p){return p.seamAllowanceMm!=null;})}};
}
function compareSeams(a,b,tolerance){
 if(!finite(tolerance)||tolerance<0)throw new TypeError('Choklar ruxsat farqi manfiy bo‘lmagan son bo‘lishi kerak');
 function getLength(v){if(finite(v)){if(v<0)throw new RangeError('Chok uzunligi manfiy bo‘lishi mumkin emas');return v;}if(!Array.isArray(v)||v.length<2)throw new TypeError('Chok kamida 2 nuqtali chiziq bo‘lishi kerak');v.forEach(function(p){if(!p||!finite(p.x)||!finite(p.y))throw new TypeError('Chok nuqtasi koordinatasi noto‘g‘ri');});return polylineLength(v);}
 var la=getLength(a),lb=getLength(b),delta=Math.abs(la-lb);
 return{lengthA:la,lengthB:lb,difference:delta,tolerance:tolerance,ok:delta<=tolerance};
}
function compareSeamPaths(pathA,pathB,tolerance){
 if(!finite(tolerance)||tolerance<0)throw new TypeError('Choklar ruxsat farqi manfiy bo‘lmagan son bo‘lishi kerak');
 function metrics(path){
  var pts,segments=null;
  if(Array.isArray(path)){pts=path;}
  else if(path&&Array.isArray(path.segments)){segments=path.segments;pts=flattenBezierPath(segments,.02);}
  else throw new TypeError('Chok yo‘li nuqtalar yoki Bezier segmentlaridan iborat bo‘lishi kerak');
  if(!Array.isArray(pts)||pts.length<2)throw new TypeError('Chok kamida 2 nuqtali bo‘lishi kerak');
  pts.forEach(function(p){if(!p||!finite(p.x)||!finite(p.y))throw new TypeError('Chok nuqtasi koordinatasi noto‘g‘ri');});
  var lengths=[];
  if(segments){segments.forEach(function(seg){lengths.push(seg.type==='L'?distance(seg.p0,seg.p1):seg.type==='C'?cubicLengthAdaptive(seg.p0,seg.p1,seg.p2,seg.p3):NaN);});}
  else for(var i=1;i<pts.length;i++)lengths.push(distance(pts[i-1],pts[i]));
  if(lengths.some(function(n){return !finite(n);}))throw new TypeError('Chok segmenti noto‘g‘ri');
  return{length:segments?pathSegmentsLength(segments):polylineLength(pts),segmentCount:lengths.length,segmentLengths:lengths};
 }
 var a=metrics(pathA),b=metrics(pathB),delta=Math.abs(a.length-b.length);
 return{lengthA:a.length,lengthB:b.length,difference:delta,tolerance:tolerance,ok:delta<=tolerance,segmentsA:a.segmentCount,segmentsB:b.segmentCount,segmentLengthsA:a.segmentLengths,segmentLengthsB:b.segmentLengths};
}
function mapNotchToOffsetContour(notch,sourceContour,cutContour,maxDistance){
 if(!notch||!finite(notch.x)||!finite(notch.y)||!Array.isArray(sourceContour)||!Array.isArray(cutContour)||sourceContour.length<3||sourceContour.length!==cutContour.length)throw new TypeError('Kertikni chok haqi konturiga ko‘chirish uchun mos konturlar kerak');
 var limit=maxDistance==null?Infinity:Number(maxDistance);if(!finite(limit)||limit<0)throw new RangeError('Kertik ko‘chirish masofasi noto‘g‘ri');
 var best=null;
 for(var i=0;i<sourceContour.length;i++){
  var a=sourceContour[i],b=sourceContour[(i+1)%sourceContour.length],pr=projectPoint(notch,a,b,true);
  if(!best||pr.distance<best.distance)best={distance:pr.distance,edge:i,t:pr.t};
 }
 if(!best||best.distance>limit)throw new Error('Kertik asl chok chizig‘iga juda uzoq');
 var ca=cutContour[best.edge],cb=cutContour[(best.edge+1)%cutContour.length],point=lerp(ca,cb,best.t),tangent=normalize(sub(cb,ca));
 if(length(tangent)<EPS)throw new Error('Chok haqi konturida kertik cheti nol uzunlikda');
 return{point:point,angle:Math.atan2(tangent.y,tangent.x),edge:best.edge,t:best.t,sourceDistance:best.distance};
}
function mapNotchesToOffsetContour(notches,sourceContour,cutContour,options){
 if(!Array.isArray(notches)||!Array.isArray(sourceContour)||!Array.isArray(cutContour))throw new TypeError('Kertiklar va konturlar ro‘yxati kerak');
 options=options||{};var maxDistance=options.maxDistance==null?Infinity:Number(options.maxDistance),minSpacing=options.minSpacing==null?0:Number(options.minSpacing);
 if((!finite(maxDistance)&&maxDistance!==Infinity)||maxDistance<0||!finite(minSpacing)||minSpacing<0)throw new RangeError('Kertik nazorati parametrlari noto‘g‘ri');
 var mapped=notches.map(function(n){var p=n&&n.p?n.p:n;if(!p||!finite(p.x)||!finite(p.y))throw new TypeError('Kertik koordinatasi noto‘g‘ri');var m=mapNotchToOffsetContour(p,sourceContour,cutContour,maxDistance);return Object.assign({},n&&n.p? n:{},{x:m.point.x,y:m.point.y,angle:m.angle,sourceEdge:m.edge,sourceT:m.t});});
 var audit=auditNotchSpacing(mapped.map(function(n){return{p:{x:n.x,y:n.y}};}),minSpacing);if(!audit.valid)throw new RangeError('Ko‘chirilgan kertiklar bir-biriga juda yaqin');
 return{notches:mapped,audit:audit};
}
function splitCubicBezier(p0,p1,p2,p3,t){
 if(!finite(t)||t<=0||t>=1)throw new RangeError('Bezier bo‘lish parametri 0 va 1 orasida bo‘lishi kerak');
 var a=lerp(p0,p1,t),b=lerp(p1,p2,t),c=lerp(p2,p3,t),d=lerp(a,b,t),e=lerp(b,c,t),m=lerp(d,e,t);
 return{left:[clone(p0),a,d,m],right:[m,e,c,clone(p3)],point:clone(m)};
}
function splitBezierSegment(seg,t){
 if(!seg||!finite(t)||t<=0||t>=1)throw new RangeError('Segmentni bo‘lish uchun 0<t<1 parametr kerak');
 if(seg.type==='L'){var m=lerp(seg.p0,seg.p1,t);return{left:{type:'L',p0:clone(seg.p0),p1:clone(m)},right:{type:'L',p0:clone(m),p1:clone(seg.p1)},point:clone(m)};}
 if(seg.type==='C'){var z=splitCubicBezier(seg.p0,seg.p1,seg.p2,seg.p3,t);return{left:{type:'C',p0:z.left[0],p1:z.left[1],p2:z.left[2],p3:z.left[3]},right:{type:'C',p0:z.right[0],p1:z.right[1],p2:z.right[2],p3:z.right[3]},point:z.point};}
 throw new TypeError('Bezier segment turi L yoki C bo‘lishi kerak');
}
function rotateBezierSegment(seg,apex,angle){
 if(!seg||!apex||!finite(angle))throw new TypeError('Bezier aylantirish parametrlari noto‘g‘ri');
 var c=Math.cos(angle),s=Math.sin(angle),out={type:seg.type};
 function rot(p){var v=sub(p,apex);return add(apex,point(v.x*c-v.y*s,v.x*s+v.y*c));}
 ['p0','p1','p2','p3'].forEach(function(k){if(seg[k])out[k]=rot(seg[k]);});
 if(seg.type!=='L'&&seg.type!=='C')throw new TypeError('Bezier segment turi L yoki C bo‘lishi kerak');
 return out;
}
function splitBezierPathAtHits(segments,hits){
 if(!Array.isArray(segments)||!segments.length||!Array.isArray(hits)||hits.length!==2)throw new TypeError('Bezier konturida ikkita vitachka oyoq nuqtasi kerak');
 var bySegment={};hits.forEach(function(h,hi){if(!h||!Number.isInteger(h.segmentIndex)||h.segmentIndex<0||h.segmentIndex>=segments.length||!finite(h.t)||h.t<=EPS||h.t>=1-EPS)throw new RangeError('Vitachka oyoq nuqtasi segment ichida bo‘lishi kerak');(bySegment[h.segmentIndex]||(bySegment[h.segmentIndex]=[])).push({t:h.t,hit:hi});});
 var out=[],hitStarts=[-1,-1];
 segments.forEach(function(seg,i){var cuts=(bySegment[i]||[]).sort(function(a,b){return a.t-b.t;}),remaining=seg,prev=0;cuts.forEach(function(c){var local=(c.t-prev)/(1-prev),parts=splitBezierSegment(remaining,local);out.push(parts.left);hitStarts[c.hit]=out.length;remaining=parts.right;prev=c.t;});out.push(remaining);});
 if(hitStarts[0]<0||hitStarts[1]<0)throw new Error('Vitachka nuqtalari konturga qo‘shilmadi');
 return{segments:out,hitStarts:hitStarts};
}
function closeDartOnBezierPath(path,apex,leg1Hit,leg2Hit,moveFromLeg2){
 if(!path||!Array.isArray(path.segments)||path.segments.length<2||path.closed!==true)throw new TypeError('Vitachka uchun yopiq Bezier andoza konturi kerak');
 if(!apex||!finite(apex.x)||!finite(apex.y))throw new TypeError('Vitachka uchi koordinatasi noto‘g‘ri');
 var source=path.segments.map(function(seg){var z={type:seg.type};['p0','p1','p2','p3'].forEach(function(k){if(seg[k])z[k]=clone(seg[k]);});return z;});
 for(var i=0;i<source.length;i++){var end=source[i].type==='L'?source[i].p1:source[i].p3,next=source[(i+1)%source.length].p0;if(distance(end,next)>1e-5)throw new RangeError('Bezier kontur segmentlari uzilib qolgan');}
 var split=splitBezierPathAtHits(source,[leg1Hit,leg2Hit]),segs=split.segments,n=segs.length,start=split.hitStarts[1],stop=split.hitStarts[0];
 if(start===stop)throw new RangeError('Vitachka oyoqlari bir nuqtada bo‘lishi mumkin emas');
 var leg1=segs[stop].p0,leg2=segs[start].p0,dart=createDartGeometry(apex,leg1,leg2);
 var moved=[],idx=start;while(idx!==stop&&moved.length<n){moved.push(idx);idx=(idx+1)%n;}
 if(idx!==stop||!moved.length)throw new RangeError('Vitachka harakat yo‘nalishini aniqlab bo‘lmadi');
 var out=segs.map(function(seg){return{type:seg.type,p0:clone(seg.p0),p1:clone(seg.p1),...(seg.p2?{p2:clone(seg.p2)}:{}),...(seg.p3?{p3:clone(seg.p3)}:{})};});
 moved.forEach(function(j){out[j]=rotateBezierSegment(out[j],apex,dart.rotation);});
 var lastMoved=moved[moved.length-1],endKey=out[lastMoved].type==='L'?'p1':'p3';out[lastMoved][endKey]=clone(segs[stop].p0);
 var movedEnd=out[lastMoved][endKey];
 var gap=distance(movedEnd,out[stop].p0);
 if(gap>1e-5)throw new RangeError('Vitachka yopilganda egri kontur oyoqlari tutashmadi');
 var valid=true,error=null,flat=flattenBezierPath(out,.05);try{valid=validatePolygon(flat).valid;}catch(e){valid=false;error=e.message;}
 return{segments:out,originalSegments:source,closed:true,valid:valid,validationError:error,joinGapMm:gap,movedSegmentIndices:moved,dart:{apex:clone(apex),leg1:clone(leg1),leg2:clone(leg2),intakeMm:dart.intake,angleRad:dart.angle,rotationRad:dart.rotation},method:'de-casteljau-segment-split-and-rigid-arc-rotation'};
}
function createDartGeometry(apex,leg1,leg2){
 [apex,leg1,leg2].forEach(function(p){if(!p||!finite(p.x)||!finite(p.y))throw new TypeError('Vitochka nuqtalari koordinatasi noto‘g‘ri');});
 var a=sub(leg1,apex),b=sub(leg2,apex),la=length(a),lb=length(b);
 if(la<EPS||lb<EPS)throw new RangeError('Vitochka oyoqlari uchidan uzoqligi nol bo‘lmasligi kerak');
 var rotation=Math.atan2(cross(b,a),dot(b,a)),bisector=normalize(add(normalize(a),normalize(b)));
 if(length(bisector)<EPS)throw new RangeError('Vitochka bissektrisasini aniqlab bo‘lmadi');
 return{apex:clone(apex),leg1:clone(leg1),leg2:clone(leg2),length1:la,length2:lb,intake:distance(leg1,leg2),angle:Math.acos(Math.max(-1,Math.min(1,dot(a,b)/(la*lb)))),rotation:rotation,foldDirection:bisector,foldEnd:add(apex,mul(bisector,Math.min(la,lb))),closed:true};
}
function closeDartPoint(p,dart){
 if(!p||!finite(p.x)||!finite(p.y)||!dart||!dart.apex||!finite(dart.rotation))throw new TypeError('Vitochka yopish uchun nuqta yoki geometriya noto‘g‘ri');
 var v=sub(p,dart.apex),c=Math.cos(dart.rotation),s=Math.sin(dart.rotation);
 return add(dart.apex,point(v.x*c-v.y*s,v.x*s+v.y*c));
}
function closeDartPoints(points,dart,indices){
 if(!Array.isArray(points)||!Array.isArray(indices)||!indices.length)throw new TypeError('Vitochka yopiladigan nuqtalar va indekslar kerak');
 var out=points.map(function(p){return clone(p);}),seen={};
 indices.forEach(function(i){if(!Number.isInteger(i)||i<0||i>=out.length||seen[i])throw new RangeError('Vitochka yopish indeksi noto‘g‘ri yoki takrorlangan');seen[i]=true;out[i]=closeDartPoint(out[i],dart);});
 return out;
}

function closeDartOnContour(points,apexIndex,leg1Index,leg2Index,movingIndices){
 if(!Array.isArray(points)||points.length<3)throw new TypeError('Yopiq andoza konturi kerak');
 [apexIndex,leg1Index,leg2Index].forEach(function(i){if(!Number.isInteger(i)||i<0||i>=points.length)throw new RangeError('Vitochka nuqtasi indeksi noto‘g‘ri');});
 if(apexIndex===leg1Index||apexIndex===leg2Index||leg1Index===leg2Index)throw new RangeError('Vitochka uchi va oyoqlari alohida nuqtalar bo‘lishi kerak');
 if(!Array.isArray(movingIndices)||!movingIndices.length)throw new TypeError('Harakatlanadigan kontur nuqtalarini belgilang');
 var original=points.map(clone),dart=createDartGeometry(original[apexIndex],original[leg1Index],original[leg2Index]);
 var unique={},moving=movingIndices.slice();
 moving.forEach(function(i){if(!Number.isInteger(i)||i<0||i>=points.length||unique[i])throw new RangeError('Harakatlanuvchi nuqta indeksi noto‘g‘ri yoki takrorlangan');if(i===apexIndex||i===leg1Index)throw new RangeError('Vitochka uchi va birinchi oyoqni harakatlantirib bo‘lmaydi');unique[i]=true;});
 if(!unique[leg2Index])throw new RangeError('Ikkinchi oyoq ham harakatlanadigan nuqtalar ichida bo‘lishi kerak');
 var closed=closeDartPoints(original,dart,moving);
 var valid=true,validationError=null;try{valid=validatePolygon(closed).valid;}catch(e){valid=false;validationError=e.message;}
 return{points:closed,originalPoints:original,dart:{apexIndex:apexIndex,leg1Index:leg1Index,leg2Index:leg2Index,intakeMm:dart.intake,angleRad:dart.angle,rotationRad:dart.rotation},movedIndices:moving,valid:valid,validationError:validationError};
}

function closeDartByApex(points,apex,leg1Index,leg2Index,movingIndices){
 if(!Array.isArray(points)||points.length<3||!apex||!finite(apex.x)||!finite(apex.y))throw new TypeError('Kontur yoki vitochka uchi koordinatasi noto‘g‘ri');
 [leg1Index,leg2Index].forEach(function(i){if(!Number.isInteger(i)||i<0||i>=points.length)throw new RangeError('Vitochka oyoq indeksi noto‘g‘ri');});
 if(leg1Index===leg2Index)throw new RangeError('Vitochka oyoqlari alohida nuqtalar bo‘lishi kerak');
 if(!Array.isArray(movingIndices)||!movingIndices.length)throw new TypeError('Harakatlanadigan kontur nuqtalarini belgilang');
 var original=points.map(clone),dart=createDartGeometry(apex,original[leg1Index],original[leg2Index]),seen={},moving=movingIndices.slice();
 moving.forEach(function(i){if(!Number.isInteger(i)||i<0||i>=points.length||seen[i])throw new RangeError('Harakatlanuvchi nuqta indeksi noto‘g‘ri yoki takrorlangan');if(i===leg1Index)throw new RangeError('Birinchi oyoq tayanch nuqta bo‘lib qoladi');seen[i]=true;});
 if(!seen[leg2Index])throw new RangeError('Ikkinchi oyoq harakatlanadigan nuqtalar ichida bo‘lishi kerak');
 var closed=closeDartPoints(original,dart,moving),valid=true,error=null;
 try{valid=validatePolygon(closed).valid;}catch(e){valid=false;error=e.message;}
 return{points:closed,originalPoints:original,apex:clone(apex),dart:{leg1Index:leg1Index,leg2Index:leg2Index,intakeMm:dart.intake,angleRad:dart.angle,rotationRad:dart.rotation},movedIndices:moving,valid:valid,validationError:error};
}
function auditNotchSpacing(notches,minSpacing){
 if(!Array.isArray(notches))throw new TypeError('Kertiklar ro‘yxati noto‘g‘ri');
 if(!finite(minSpacing)||minSpacing<0)throw new TypeError('Minimal kertik oralig‘i manfiy bo‘lmagan son bo‘lishi kerak');
 notches.forEach(function(n,i){if(!n||!n.p||!finite(n.p.x)||!finite(n.p.y))throw new TypeError((i+1)+'-kertik koordinatasi noto‘g‘ri');});
 var conflicts=[];
 for(var i=0;i<notches.length;i++)for(var j=i+1;j<notches.length;j++){
  var d=distance(notches[i].p,notches[j].p);
  if(d+EPS<minSpacing)conflicts.push({first:i,second:j,distance:d,required:minSpacing});
 }
 return{count:notches.length,minSpacing:minSpacing,valid:conflicts.length===0,conflicts:conflicts};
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
function auditBezierPath(segments,closed,tolerance){
 if(!Array.isArray(segments)||!segments.length)throw new TypeError('Tekshiruv uchun egri chok segmentlari kerak');
 tolerance=tolerance===undefined?.05:Number(tolerance);
 if(!finite(tolerance)||tolerance<=0)throw new RangeError('Tekshiruv aniqligi 0 dan katta bo‘lishi kerak');
 var gaps=[],zeroSegments=[];
 segments.forEach(function(seg,i){
  if(!seg||!seg.p0||!seg.p1||(seg.type==='C'&&(!seg.p2||!seg.p3))||(seg.type!=='L'&&seg.type!=='C'))throw new TypeError((i+1)+'-segment koordinatalari noto‘g‘ri');
  var end=seg.type==='L'?seg.p1:seg.p3;
  if(distance(seg.p0,end)<EPS)zeroSegments.push(i);
  if(i&&distance(segments[i-1].type==='L'?segments[i-1].p1:segments[i-1].p3,seg.p0)>tolerance)gaps.push({before:i-1,after:i,distance:distance(segments[i-1].type==='L'?segments[i-1].p1:segments[i-1].p3,seg.p0)});
 });
 var last=segments[segments.length-1],first=segments[0],closureGap=distance(last.type==='L'?last.p1:last.p3,first.p0);
 if(closed&&closureGap>tolerance)gaps.push({before:segments.length-1,after:0,distance:closureGap});
 var flat=cleanContourPoints(flattenBezierPath(segments,tolerance),EPS),crossings=[];
 if(closed&&flat.length>2&&distance(flat[0],flat[flat.length-1])<=EPS)flat.pop();
 for(var a=0;a<flat.length-1+(closed?1:0);a++)for(var b=a+1;b<flat.length-1+(closed?1:0);b++){
  if(b===a+1||(closed&&a===0&&b===flat.length-1))continue;
  var hit=segmentIntersection(flat[a%flat.length],flat[(a+1)%flat.length],flat[b%flat.length],flat[(b+1)%flat.length]);
  if(hit)crossings.push({first:a,second:b,point:hit.point});
 }
 var area=null,perimeter=polylineLength(flat)+(closed&&flat.length>2?distance(flat[flat.length-1],flat[0]):0);
 if(closed){if(flat.length<3)throw new RangeError('Yopiq egri konturda kamida 3 nuqta kerak');area=polygonArea(flat);}
 return{valid:gaps.length===0&&zeroSegments.length===0&&crossings.length===0,closed:!!closed,segmentCount:segments.length,flattenedPointCount:flat.length,length:perimeter,area:area,tolerance:tolerance,continuityGaps:gaps,zeroSegments:zeroSegments,selfIntersections:crossings,closureGap:closureGap,method:'Bezier flattening + segment continuity and intersection audit'};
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
function offsetPolygonJoin(points,offset,join,miterLimit,arcStepDegrees){
 if(!Array.isArray(points)||points.length<3||!finite(offset)||Math.abs(offset)<EPS)throw new TypeError('Yopiq kontur uchun kamida 3 nuqta va nol bo‘lmagan chok haqi kerak');
 join=join||'miter';if(['miter','bevel','round'].indexOf(join)<0)throw new RangeError('Chok burchagi miter, bevel yoki round bo‘lishi kerak');
 validatePolygon(points);miterLimit=finite(miterLimit)&&miterLimit>0?miterLimit:8;arcStepDegrees=finite(arcStepDegrees)?Math.max(5,Math.min(45,arcStepDegrees)):15;
 var area=polygonArea(points),n=points.length,normals=[],shiftedA=[],shiftedB=[],out=[];
 for(var i=0;i<n;i++){var d=normalize(sub(points[(i+1)%n],points[i])),normal=mul(point(-d.y,d.x),area>0?-offset:offset);normals.push(normal);shiftedA.push(add(points[i],normal));shiftedB.push(add(points[(i+1)%n],normal));}
 for(var j=0;j<n;j++){
  var prev=(j+n-1)%n,a=shiftedA[prev],b=shiftedB[prev],c=shiftedA[j],d=shiftedB[j],hit=lineIntersection(a,b,c,d);
  if(!hit)throw new RangeError('Offset burchagida parallel chiziqlar bor');
  var far=distance(hit.point,points[j]),tooLong=far>Math.abs(offset)*miterLimit;
  if(join==='miter'&&!tooLong){out.push(hit.point);continue;}
  if(join==='bevel'||(join==='miter'&&tooLong)){out.push(b,c);continue;}
  var start=Math.atan2(b.y-points[j].y,b.x-points[j].x),end=Math.atan2(c.y-points[j].y,c.x-points[j].x),delta=end-start;
  while(delta>Math.PI)delta-=2*Math.PI;while(delta< -Math.PI)delta+=2*Math.PI;
  var steps=Math.max(1,Math.ceil(Math.abs(delta)*180/Math.PI/arcStepDegrees));
  for(var k=0;k<=steps;k++){var angle=start+delta*k/steps;out.push(point(points[j].x+Math.abs(offset)*Math.cos(angle),points[j].y+Math.abs(offset)*Math.sin(angle)));}
 }
 var clean=cleanContourPoints(out,1e-7);validatePolygon(clean);return clean;
}
function rebuildSeamAllowancePoints(contourPoints,edgeAllowances,miterLimit){
 if(!Array.isArray(contourPoints)||contourPoints.length<3)return{ok:false,reason:'no-contour'};
 if(!Array.isArray(edgeAllowances)||edgeAllowances.length!==contourPoints.length)return{ok:false,reason:'edge-count'};
 if(edgeAllowances.some(function(v){return !finite(v)||v<0;}))return{ok:false,reason:'invalid-allowance'};
 try{var pts=offsetPolygonByEdges(contourPoints,edgeAllowances,miterLimit===undefined?8:miterLimit);validatePolygon(pts);return{ok:true,points:pts};}
 catch(e){return{ok:false,reason:'geometry',message:e.message};}
}
function auditSeamAllowanceContour(points,allowances,miterLimit){
 if(!Array.isArray(points)||points.length<3)return{ok:false,reason:'no-contour'};
 if(!Array.isArray(allowances)||allowances.length!==points.length)return{ok:false,reason:'edge-count'};
 try{
  var source=validatePolygon(points),cutPoints=offsetPolygonByEdges(points,allowances,miterLimit),cut=validatePolygon(cutPoints);
  if(cutPoints.length!==points.length)throw new RangeError('Chok konturi nuqtalari soni o‘zgardi; kertiklarni ko‘chirishni tekshiring');
  if(Math.sign(source.area)!==Math.sign(cut.area))throw new RangeError('Chok konturi yo‘nalishi almashdi');
  return{ok:true,points:cutPoints,source:{area:source.area,perimeter:source.perimeter},cut:{area:cut.area,perimeter:cut.perimeter},edgeCount:allowances.length,allowancesMm:allowances.slice(),perimeterDelta:cut.perimeter-source.perimeter};
 }catch(e){return{ok:false,reason:'geometry',message:e.message};}
}
function offsetPolygonByEdges(points,allowances,miterLimit){
 if(!Array.isArray(points)||points.length<3||!Array.isArray(allowances)||allowances.length!==points.length)throw new TypeError('Har bir kontur cheti uchun alohida chok haqi kerak');
 var metrics=validatePolygon(points),area=metrics.area,n=points.length,shiftA=[],shiftB=[],maxAllowance=0;
 for(var i=0;i<n;i++){
  var amount=Number(allowances[i]);if(!finite(amount)||amount<0||amount>100)throw new RangeError('Har bir chok haqi 0–100 mm oralig‘ida bo‘lishi kerak');
  maxAllowance=Math.max(maxAllowance,amount);var d=normalize(sub(points[(i+1)%n],points[i]));
  var normal=mul(point(-d.y,d.x),area>0?-amount:amount);
  shiftA.push(add(points[i],normal));shiftB.push(add(points[(i+1)%n],normal));
 }
 miterLimit=finite(miterLimit)&&miterLimit>0?miterLimit:8;var out=[];
 for(var j=0;j<n;j++){
  var prev=(j+n-1)%n,hit=lineIntersection(shiftA[prev],shiftB[prev],shiftA[j],shiftB[j]);
  if(!hit){out.push(mul(add(shiftB[prev],shiftA[j]),.5));continue;}
  if(distance(hit.point,points[j])>Math.max(1,maxAllowance)*miterLimit)throw new RangeError('Chok haqi burchagi juda keskin — qiymatlarni kamaytiring');
  out.push(hit.point);
 }
 var clean=cleanContourPoints(out,1e-7);validatePolygon(clean);return clean;
}
function rotatePoint(p,origin,degrees){if(!finite(degrees))throw new TypeError('Burish burchagi son bo‘lishi kerak');var a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a),x=p.x-origin.x,y=p.y-origin.y;return point(origin.x+x*c-y*s,origin.y+x*s+y*c);}
function mirrorPoint(p,origin,axis){if(axis==='x')return point(p.x,2*origin.y-p.y);if(axis==='y')return point(2*origin.x-p.x,p.y);throw new TypeError('Akslantirish o‘qi x yoki y bo‘lishi kerak');}
function bounds(points){if(!points.length)return null;var x1=Infinity,y1=Infinity,x2=-Infinity,y2=-Infinity;points.forEach(function(p){x1=Math.min(x1,p.x);y1=Math.min(y1,p.y);x2=Math.max(x2,p.x);y2=Math.max(y2,p.y);});return{x:x1,y:y1,width:x2-x1,height:y2-y1};}
function fromDxf(source,options){
 if(typeof source!=='string'||!source.trim())throw new TypeError('DXF matni bo‘sh yoki noto‘g‘ri');
 options=options||{};
 var lines=source.replace(/\r/g,'').replace(/\n+$/,'').split('\n');
 if(lines.length<4||lines.length%2!==0)throw new Error('DXF group-code juftlari buzilgan');
 var pairs=[];
 for(var i=0;i<lines.length;i+=2){var code=Number(lines[i].trim());if(!Number.isInteger(code)||code<0||code>1071)throw new Error('DXF group-code noto‘g‘ri: '+lines[i]);pairs.push({code:code,value:lines[i+1].trim()});}
 var units=0,inHeader=false,headerName='';
 for(i=0;i<pairs.length;i++){
  if(pairs[i].code===0&&pairs[i].value==='SECTION'&&pairs[i+1]&&pairs[i+1].code===2){inHeader=pairs[i+1].value==='HEADER';continue;}
  if(inHeader&&pairs[i].code===9)headerName=pairs[i].value;
  else if(inHeader&&headerName==='$INSUNITS'&&pairs[i].code===70){units=Number(pairs[i].value);headerName='';}
  if(pairs[i].code===0&&pairs[i].value==='ENDSEC')inHeader=false;
 }
 var scale=({0:1,1:25.4,2:304.8,4:1,5:10,6:1000})[units];
 if(scale===undefined)throw new Error('DXF birlik turi qo‘llanmaydi: '+units+' (mm, cm, m, inch, feet)');
 if(units===0&&options.assumeUnitlessMm===false)throw new Error('DXF birliksiz. Millimetr deb qabul qilishni tasdiqlang.');
 function num(v,label){var n=Number(v);if(!Number.isFinite(n))throw new Error('DXF '+label+' koordinatasi son emas');return n*scale;}
 function val(e,c,def){for(var j=0;j<e.length;j++)if(e[j].code===c)return e[j].value;return def;}
 function vals(e,c){return e.filter(function(x){return x.code===c;}).map(function(x){return x.value;});}
 function point(e,cx,cy){var x=val(e,cx,null),y=val(e,cy,null);if(x===null||y===null)throw new Error('DXF nuqta koordinatasi yetishmaydi');return{x:num(x,'X'),y:num(y,'Y')};}
 // Read TABLES/LAYER metadata so imported garment geometry keeps its original CAD layer.
 var layerTable=[],inTables=false,inLayerTable=false,layerRec=null;
 function finishLayer(){if(!layerRec)return;var name=layerRec.name||'0';if(!layerTable.some(function(x){return x.name===name;}))layerTable.push({name:name,color:layerRec.color==null?7:layerRec.color,linetype:layerRec.linetype||'CONTINUOUS',flags:layerRec.flags||0,visible:(layerRec.color==null?7:layerRec.color)>=0});layerRec=null;}
 for(i=0;i<pairs.length;i++){
  var tp=pairs[i];
  if(tp.code===0&&tp.value==='SECTION'&&pairs[i+1]&&pairs[i+1].code===2){inTables=pairs[i+1].value==='TABLES';inLayerTable=false;continue;}
  if(!inTables)continue;
  if(tp.code===0&&tp.value==='ENDSEC'){finishLayer();inTables=false;inLayerTable=false;continue;}
  if(tp.code===0&&tp.value==='TABLE'){inLayerTable=pairs[i+1]&&pairs[i+1].code===2&&pairs[i+1].value==='LAYER';continue;}
  if(!inLayerTable)continue;
  if(tp.code===0&&tp.value==='ENDTAB'){finishLayer();inLayerTable=false;continue;}
  if(tp.code===0&&tp.value==='LAYER'){finishLayer();layerRec={};continue;}
  if(layerRec){if(tp.code===2)layerRec.name=tp.value;else if(tp.code===62)layerRec.color=Number(tp.value);else if(tp.code===70)layerRec.flags=Number(tp.value);else if(tp.code===6)layerRec.linetype=tp.value;}
 }
 finishLayer();
 var entities=[],inEntities=false,cur=null,polyline=null;
 function finish(){if(cur){entities.push(cur);cur=null;}}
 for(i=0;i<pairs.length;i++){
  var q=pairs[i];
  if(q.code===0&&q.value==='SECTION'&&pairs[i+1]&&pairs[i+1].code===2){inEntities=pairs[i+1].value==='ENTITIES';continue;}
  if(q.code===0&&q.value==='ENDSEC'){finish();inEntities=false;continue;}
  if(!inEntities)continue;
  if(q.code===0){finish();cur={type:q.value,pairs:[]};}
  else if(cur)cur.pairs.push(q);
 }
 finish();
 // Resolve simple planar BLOCK/INSERT references before geometry conversion.
 // Only uniform positive scale and single-row/single-column inserts are accepted;
 // this avoids silently distorting garment geometry.
 var blocks=Object.create(null),inBlocks=false,blockName=null,blockBase={x:0,y:0},blockEntities=[],blockCur=null;
 function finishBlockEntity(){if(blockCur){blockEntities.push(blockCur);blockCur=null;}}
 function finishBlock(){finishBlockEntity();if(blockName){blocks[blockName.toUpperCase()] = {base:blockBase,entities:blockEntities};}blockName=null;blockBase={x:0,y:0};blockEntities=[];}
 for(i=0;i<pairs.length;i++){
  var bp=pairs[i];
  if(bp.code===0&&bp.value==='SECTION'&&pairs[i+1]&&pairs[i+1].code===2){inBlocks=pairs[i+1].value==='BLOCKS';continue;}
  if(!inBlocks)continue;
  if(bp.code===0&&bp.value==='ENDSEC'){finishBlock();inBlocks=false;continue;}
  if(bp.code===0&&bp.value==='BLOCK'){finishBlock();blockName='';blockBase={x:0,y:0};continue;}
  if(bp.code===0&&bp.value==='ENDBLK'){finishBlock();continue;}
  if(!blockName && bp.code===2){blockName=bp.value;continue;}
  if(!blockName)continue;
  if(bp.code===0){finishBlockEntity();blockCur={type:bp.value,pairs:[]};}
  else if(blockCur)blockCur.pairs.push(bp);
  else if(bp.code===10)blockBase.x=num(bp.value,'BLOCK base X');
  else if(bp.code===20)blockBase.y=num(bp.value,'BLOCK base Y');
 }
 finishBlock();
 function pairValue(e,code,def){for(var z=0;z<e.pairs.length;z++)if(e.pairs[z].code===code)return e.pairs[z].value;return def;}
 function transformedBlockEntity(e,ins){
  var copy={type:e.type,pairs:e.pairs.map(function(q){return{code:q.code,value:q.value};}),_coordsMm:true};
  function transformXY(xCode,yCode){var x=null,y=null;copy.pairs.forEach(function(q){if(q.code===xCode)x=Number(q.value);if(q.code===yCode)y=Number(q.value);});if(x===null||y===null)return;var dx=(x-blocks[ins.name].base.x)*ins.scale,dy=(y-blocks[ins.name].base.y)*ins.scale,a=ins.rotation*Math.PI/180,c=Math.cos(a),sn=Math.sin(a);x=ins.x+dx*c-dy*sn;y=ins.y+dx*sn+dy*c;var seenX=false,seenY=false;copy.pairs.forEach(function(q){if(q.code===xCode&&!seenX){q.value=String(x);seenX=true;}else if(q.code===xCode&&seenX){/* additional vertex handled below */}if(q.code===yCode&&!seenY){q.value=String(y);seenY=true;}});}
  if(e.type==='LINE'||e.type==='LWPOLYLINE'||e.type==='POLYLINE'||e.type==='VERTEX'||e.type==='POINT'||e.type==='ARC'||e.type==='CIRCLE'||e.type==='ELLIPSE'||e.type==='SPLINE'||e.type==='TEXT'||e.type==='MTEXT'||e.type==='ATTRIB'||e.type==='ATTDEF'){
   // Transform every DXF XY coordinate pair in record order (10/20, 11/21, etc.).
   var xCodes=[10,11,12,13],yCodes=[20,21,22,23],coords=[];
   for(var qx=0;qx<copy.pairs.length;qx++)if(xCodes.indexOf(copy.pairs[qx].code)>=0){var yc=yCodes[xCodes.indexOf(copy.pairs[qx].code)],qy=-1;for(var qj=qx+1;qj<copy.pairs.length;qj++)if(copy.pairs[qj].code===yc){qy=qj;break;}if(qy>=0){var unitFactor=ins.inputMm?1:scale,xx=Number(copy.pairs[qx].value)*unitFactor,yy=Number(copy.pairs[qy].value)*unitFactor,baseX=blocks[ins.name].base.x,baseY=blocks[ins.name].base.y,ddx=(xx-(e.type==='ELLIPSE'&&copy.pairs[qx].code===11?0:baseX))*ins.scale,ddy=(yy-(e.type==='ELLIPSE'&&copy.pairs[qx].code===11?0:baseY))*ins.scale,aa=ins.rotation*Math.PI/180;var isEllipseAxis=e.type==='ELLIPSE'&&copy.pairs[qx].code===11;coords.push([qx,qy,isEllipseAxis?ddx*Math.cos(aa)-ddy*Math.sin(aa):ins.x+ddx*Math.cos(aa)-ddy*Math.sin(aa),isEllipseAxis?ddx*Math.sin(aa)+ddy*Math.cos(aa):ins.y+ddx*Math.sin(aa)+ddy*Math.cos(aa)]);}}
   coords.forEach(function(v){copy.pairs[v[0]].value=String(v[2]);copy.pairs[v[1]].value=String(v[3]);});
   copy.pairs.forEach(function(q){if(q.code===40&&(e.type==='ARC'||e.type==='CIRCLE'||e.type==='TEXT'||e.type==='MTEXT'||e.type==='ATTRIB'||e.type==='ATTDEF'))q.value=String(Number(q.value)*(ins.inputMm?1:scale)*ins.scale);if((q.code===50||q.code===51)&&(e.type==='ARC'||e.type==='TEXT'||e.type==='ATTRIB'||e.type==='ATTDEF'))q.value=String(Number(q.value)+ins.rotation);});
  }
  return copy;
 }
 var expanded=[],expandedCount=0;
 function insertInstances(e,name){
  var sx=Number(pairValue(e,41,'1')),sy=Number(pairValue(e,42,'1')),rows=Number(pairValue(e,71,'1')),cols=Number(pairValue(e,70,'1'));
  if(!(sx>0)||Math.abs(sx-sy)>1e-9)throw new Error('INSERT faqat musbat bir xil X/Y masshtabni qo‘llaydi');
  if(!Number.isInteger(rows)||!Number.isInteger(cols)||rows<1||cols<1||rows>100||cols>100||rows*cols>1000)throw new Error('MINSERT qator/ustun soni 1..100 oralig‘ida, jami ko‘pi bilan 1000 bo‘lishi kerak');
  var ix=num(pairValue(e,10,null),'INSERT X'),iy=num(pairValue(e,20,null),'INSERT Y'),rot=Number(pairValue(e,50,'0'));
  var colSpacing=num(pairValue(e,44,'0'),'MINSERT ustun oralig‘i'),rowSpacing=num(pairValue(e,45,'0'),'MINSERT qator oralig‘i');
  if(!Number.isFinite(rot))throw new Error('INSERT burilish burchagi noto‘g‘ri');
  var angle=rot*Math.PI/180,cs=Math.cos(angle),sn=Math.sin(angle),list=[];
  for(var row=0;row<rows;row++)for(var col=0;col<cols;col++){
   var dx=col*colSpacing,dy=row*rowSpacing;
   list.push({name:name,x:ix+dx*cs-dy*sn,y:iy+dx*sn+dy*cs,scale:sx,rotation:rot,inputMm:false});
  }
  return list;
 }
 function expandBlockEntity(entity,parentTransform,depth){
  if(depth>8)throw new Error('DXF ichma-ich BLOCK chuqurligi 8 darajadan oshdi');
  if(entity.type!=='INSERT')return[transformedBlockEntity(entity,parentTransform)];
  var childName=pairValue(entity,2,'').toUpperCase(),childBlock=blocks[childName];
  if(!childBlock)throw new Error('Ichma-ich INSERT uchun BLOCK topilmadi: '+childName);
  var result=[],childInstances=insertInstances(entity,childName);
  childInstances.forEach(function(childTransform){
   childBlock.entities.forEach(function(childEntity){
    expandBlockEntity(childEntity,childTransform,depth+1).forEach(function(inParent){
     var parentMm=Object.assign({},parentTransform,{inputMm:true});result.push(transformedBlockEntity(inParent,parentMm));
     expandedCount++;if(expandedCount>10000)throw new Error('DXF bloklar kengaytmasi 10000 obyekt chegarasidan oshdi');
    });
   });
  });
  return result;
 }
 entities.forEach(function(e){
  if(e.type!=='INSERT'){expanded.push(e);return;}
  var name=pairValue(e,2,'').toUpperCase(),block=blocks[name];if(!block)throw new Error('DXF INSERT uchun BLOCK topilmadi: '+name);
  insertInstances(e,name).forEach(function(instance){
   block.entities.forEach(function(be){expandBlockEntity(be,instance,1).forEach(function(flat){expanded.push(flat);expandedCount++;if(expandedCount>10000)throw new Error('DXF bloklar kengaytmasi 10000 obyekt chegarasidan oshdi');});});
  });
 });
 // The entity reader below applies the DXF unit factor. Convert transformed millimetre
 // coordinates back to source units here so every point is scaled exactly once.
 expanded.forEach(function(e){if(!e._coordsMm)return;e.pairs.forEach(function(q){if([10,11,12,13,20,21,22,23,30,31,32,33].indexOf(q.code)>=0)q.value=String(Number(q.value)/scale);if(q.code===40&&(e.type==='ARC'||e.type==='CIRCLE'))q.value=String(Number(q.value)/scale);});delete e._coordsMm;});
 entities=expanded;
 var out=[],annotations=[],ignored=0,max=options.maxEntities||20000;
 if(entities.length>max)throw new Error('DXF juda katta: maksimal '+max+' ta obyekt');
 function addPolyline(pts,closed,layer){
  if(pts.length<(closed?3:2))throw new Error('DXF poliliniyada nuqtalar yetarli emas');
  var item={type:closed?'polygon':'poly',p:pts,label:layer||'DXF poliliniya',layer:layer||'0'};
  if(closed)validatePolygon(pts);out.push(item);
 }
 // DXF bulge is tan(includedAngle/4); tessellate arcs with bounded angular step.
 function bulgeSegment(a,b,bulge){
  if(Math.abs(bulge)<1e-12)return[a,b];
  var dx=b.x-a.x,dy=b.y-a.y,chord=Math.hypot(dx,dy);
  if(chord<EPS)throw new Error('DXF yoy segmentining uzunligi nol');
  var sweep=4*Math.atan(bulge),offset=chord*(1-bulge*bulge)/(4*bulge);
  var cx=(a.x+b.x)/2-dy/chord*offset,cy=(a.y+b.y)/2+dx/chord*offset;
  var radius=Math.hypot(a.x-cx,a.y-cy),start=Math.atan2(a.y-cy,a.x-cx);
  var maxStep=Math.max(1,Math.min(15,Number(options.arcStepDegrees)||5))*Math.PI/180;
  var steps=Math.max(1,Math.ceil(Math.abs(sweep)/maxStep)),pts=[];
  for(var k=0;k<=steps;k++){var ang=start+sweep*k/steps;pts.push({x:cx+radius*Math.cos(ang),y:cy+radius*Math.sin(ang)});}
  pts[0]=a;pts[pts.length-1]=b;return pts;
 }
 function bulgedPolyline(vertices,closed,layer){
  if(vertices.length<(closed?3:2))throw new Error('DXF poliliniyada nuqtalar yetarli emas');
  var pts=[];for(var k=0;k<vertices.length-(closed?0:1);k++){
   var v=vertices[k],next=vertices[(k+1)%vertices.length],seg=bulgeSegment(v.p,next.p,v.bulge||0);
   if(k)seg.shift();pts=pts.concat(seg);
  }
  if(closed&&pts.length>1&&Math.hypot(pts[0].x-pts[pts.length-1].x,pts[0].y-pts[pts.length-1].y)<1e-7)pts.pop();
  addPolyline(pts,closed,layer);
 }
 function arcPoints(center,radius,startDeg,endDeg,fullCircle){
  if(!(radius>0)||!Number.isFinite(radius))throw new Error('DXF ARC/CIRCLE radius noto‘g‘ri');
  var start=startDeg*Math.PI/180,end=endDeg*Math.PI/180,sweep=end-start;
  while(sweep<0)sweep+=Math.PI*2;
  if(fullCircle)sweep=Math.PI*2;
  if(!fullCircle&&sweep<1e-10)throw new Error('DXF ARC burchak oralig‘i nol');
  var step=Math.max(1,Math.min(15,Number(options.arcStepDegrees)||5))*Math.PI/180;
  var count=Math.max(2,Math.ceil(sweep/step)),pts=[];
  for(var k=0;k<=count;k++){var a=start+sweep*k/count;pts.push({x:center.x+radius*Math.cos(a),y:center.y+radius*Math.sin(a)});}
  if(fullCircle)pts.pop();return pts;
 }
 function ellipsePoints(e){
  var center=point(e,10,20),major={x:num(val(e,11,null),'ELLIPSE major X'),y:num(val(e,21,null),'ELLIPSE major Y')};
  var ratio=Number(val(e,40,null)),start=Number(val(e,41,'0')),end=Number(val(e,42,String(Math.PI*2)));
  if(!Number.isFinite(ratio)||ratio<=0||ratio>1)throw new Error('DXF ELLIPSE nisbati 0 dan katta va 1 dan oshmagan bo‘lishi kerak');
  if(!Number.isFinite(start)||!Number.isFinite(end))throw new Error('DXF ELLIPSE parametr burchaklari noto‘g‘ri');
  // This engine is a 2D garment CAD: reject tilted/non-planar entities rather than silently flattening them.
  var nz=Number(val(e,230,'1')),nx=Number(val(e,210,'0')),ny=Number(val(e,220,'0'));
  if(Math.abs(nx)>1e-9||Math.abs(ny)>1e-9||Math.abs(nz-1)>1e-9||Math.abs(Number(val(e,30,'0')))>1e-9||Math.abs(Number(val(e,31,'0')))>1e-9)throw new Error('3D yoki tekislikdan og‘gan DXF ELLIPSE qo‘llanmaydi');
  var radius=Math.hypot(major.x,major.y);if(!(radius>EPS))throw new Error('DXF ELLIPSE katta o‘qi nol');
  var sweep=end-start;while(sweep<0)sweep+=Math.PI*2;
  var closed=Math.abs(sweep-Math.PI*2)<1e-7||Math.abs(sweep)<1e-10;
  if(closed)sweep=Math.PI*2;else if(sweep<1e-10)throw new Error('DXF ELLIPSE yoy oralig‘i nol');
  var step=Math.max(1,Math.min(15,Number(options.arcStepDegrees)||5))*Math.PI/180;
  var count=Math.max(8,Math.ceil(sweep/step)),pts=[],minor={x:-major.y*ratio,y:major.x*ratio};
  for(var k=0;k<=count;k++){var a=start+sweep*k/count,c=Math.cos(a),sn=Math.sin(a);pts.push({x:center.x+major.x*c+minor.x*sn,y:center.y+major.y*c+minor.y*sn});}
  if(closed)pts.pop();return{points:pts,closed:closed};
 }
 function splineAsPolyline(e){
  var degree=Number(val(e,71,'3')),ctrlX=vals(e,10).map(Number),ctrlY=vals(e,20).map(Number),knots=vals(e,40).map(Number),weights=vals(e,41).map(Number);
  if(ctrlX.length!==ctrlY.length||ctrlX.length<degree+1)throw new Error('DXF SPLINE nazorat nuqtalari noto‘g‘ri');
  var cp=ctrlX.map(function(x,k){return{x:num(x,'SPLINE X'),y:num(ctrlY[k],'SPLINE Y')};});
  if(degree===3&&cp.length===4&&knots.length===8&&knots.slice(0,4).every(function(v){return Number(v)===0;})&&knots.slice(4).every(function(v){return Number(v)===1;}))return{type:'curve',p:cp};
  if(!knots.length||knots.length!==cp.length+degree+1)throw new Error('DXF SPLINE knot jadvali qo‘llab-quvvatlanmaydi');
  var w=weights.length===cp.length?weights.map(Number):cp.map(function(){return 1;}),start=knots[degree],end=knots[cp.length],samples=Math.max(32,Math.min(256,cp.length*24)),pts=[];
  function deBoor(u){
   var n=cp.length-1,k=degree;
   if(u>=end)k=n;else{for(k=degree;k<=n;k++)if(u>=knots[k]&&u<knots[k+1])break;}
   var d=[];for(var r=0;r<=degree;r++){var idx=k-degree+r;d[r]={x:cp[idx].x*w[idx],y:cp[idx].y*w[idx],w:w[idx]};}
   for(var rr=1;rr<=degree;rr++)for(var jj=degree;jj>=rr;jj--){var ii=k-degree+jj,den=knots[ii+degree-rr+1]-knots[ii],a=den?((u-knots[ii])/den):0;d[jj]={x:(1-a)*d[jj-1].x+a*d[jj].x,y:(1-a)*d[jj-1].y+a*d[jj].y,w:(1-a)*d[jj-1].w+a*d[jj].w};}
   return{x:d[degree].x/d[degree].w,y:d[degree].y/d[degree].w};
  }
  for(var z=0;z<=samples;z++)pts.push(deBoor(start+(end-start)*z/samples));
  return{type:'poly',p:pts,label:'DXF SPLINE · yaqinlashtirilgan'};
 }
 entities.forEach(function(e){
  var t=e.type,p=e.pairs,layer=val(p,8,'DXF');
  if(t==='LINE')out.push({type:'line',a:point(p,10,20),b:point(p,11,21),label:layer,layer:layer||'0'});
  else if(t==='POINT')out.push({type:'point',p:point(p,10,20),label:layer,layer:layer||'0'});
  else if(t==='LWPOLYLINE'){
   var vertices=[],current=null;p.forEach(function(a){if(a.code===10){if(current){if(current.y===undefined)throw new Error('DXF LWPOLYLINE X/Y jufti to‘liq emas');vertices.push({p:{x:current.x,y:current.y},bulge:current.bulge});}current={x:num(a.value,'X'),y:undefined,bulge:0};}else if(a.code===20){if(!current)throw new Error('DXF LWPOLYLINE Y oldidan X yo‘q');current.y=num(a.value,'Y');}else if(a.code===42){if(!current)throw new Error('DXF LWPOLYLINE bulge noto‘g‘ri joyda');current.bulge=Number(a.value);if(!Number.isFinite(current.bulge))throw new Error('DXF bulge son emas');}});
   if(current){if(current.y===undefined)throw new Error('DXF LWPOLYLINE oxirgi X koordinatasi juftsiz');vertices.push({p:{x:current.x,y:current.y},bulge:current.bulge});}bulgedPolyline(vertices,(Number(val(p,70,'0'))&1)!==0,layer);
  }else if(t==='POLYLINE'){
   var flags=Number(val(p,70,'0'));if(flags& (8|16|64))throw new Error('3D yoki mesh POLYLINE hozircha qo‘llanmaydi');var vertices2=[],closed=(flags&1)!==0;
   var idx=entities.indexOf(e);for(var vi=idx+1;vi<entities.length&&entities[vi].type==='VERTEX';vi++){var vp=entities[vi].pairs;vertices2.push({p:point(vp,10,20),bulge:Number(val(vp,42,'0'))});}
   bulgedPolyline(vertices2,closed,layer);
  }else if(t==='ARC'){
   var c=point(p,10,20),r=num(val(p,40,null),'ARC radius'),a0=Number(val(p,50,null)),a1=Number(val(p,51,null));out.push({type:'poly',p:arcPoints(c,r,a0,a1,false),label:layer+' · ARC',layer:layer||'0'});
  }else if(t==='CIRCLE'){
   var cc=point(p,10,20),rr=num(val(p,40,null),'CIRCLE radius');addPolyline(arcPoints(cc,rr,0,360,true),true,layer+' · CIRCLE');
  }else if(t==='ELLIPSE'){
   var ellipse=ellipsePoints(p);addPolyline(ellipse.points,ellipse.closed,layer+' · ELLIPSE');
  }else if(t==='SPLINE'){var spline=splineAsPolyline(p);spline.layer=layer||'0';spline.label=spline.label||layer;out.push(spline);}
  else if(t==='TEXT'||t==='MTEXT'||t==='ATTRIB'||t==='ATTDEF'){
   var chunks=vals(p,3),tail=val(p,1,'');var raw=(t==='MTEXT'?chunks.concat([tail]):[tail]).join('');
   var cleanText=raw.replace(/\\P/g,'\n').replace(/\\~/g,' ').replace(/\\[A-Za-z][^;]*;/g,'').replace(/\\\\/g,'\\');
   var anchor=point(p,10,20),height=num(val(p,40,'0'),'TEXT height'),rotation=Number(val(p,50,'0'));
   if(!Number.isFinite(rotation)||height<0)throw new Error('DXF matn balandligi yoki burilishi noto‘g‘ri');
   annotations.push({type:t.toLowerCase(),text:cleanText,position:anchor,height:height,rotation:rotation,layer:layer||'0',style:val(p,7,'STANDARD'),handle:val(p,5,null)});
  }else if(t==='SEQEND'||t==='VERTEX')ignored++;
  else ignored++;
 });
 // Remove legacy VERTEX entities consumed by their preceding POLYLINE.
 out=out.filter(function(it){return it&&it.type;});
 if(!out.length&&!annotations.length)throw new Error('DXF ichida qo‘llab-quvvatlanadigan geometriya yoki izoh topilmadi');
 var layerNames=Array.from(new Set(layerTable.map(function(x){return x.name;}).concat(expanded.map(function(e){return val(e.pairs,8,'0');}))));
 return{items:out,annotations:annotations,layers:layerNames,layerTable:layerTable,units:units,scale:scale,ignored:ignored,sourceEntities:entities.length};
}
function classifyDxfSeamLayers(layerTable){
 if(!Array.isArray(layerTable))throw new TypeError('DXF qatlam jadvali massiv bo‘lishi kerak');
 var seamWords=/(^|[^A-Z])(SEAM|SEW|STITCH|STITCHING|SEWING|CHOK|TIKUV)([^A-Z]|$)/i;
 var cutWords=/(^|[^A-Z])(CUT|CUTTING|KONTUR|OUTLINE|PATTERN|DIE)([^A-Z]|$)/i;
 var rows=layerTable.map(function(layer){
  var name=String(layer&&layer.name||'').trim();
  if(!name)throw new TypeError('DXF qatlam nomi bo‘sh bo‘lmasligi kerak');
  var seam=seamWords.test(name),cut=cutWords.test(name);
  return{name:name,role:seam&&cut?'ambiguous':seam?'seam':cut?'cut':'unknown',confidence:seam&&cut?'low':(seam||cut)?'name-match':'none',manualReview:seam&&cut||(!seam&&!cut)};
 });
 return{layers:rows,seamCandidates:rows.filter(function(x){return x.role==='seam';}).map(function(x){return x.name;}),cutCandidates:rows.filter(function(x){return x.role==='cut';}).map(function(x){return x.name;}),needsManualReview:rows.some(function(x){return x.manualReview;}),automaticPairingAllowed:false};
}
var CM_TO_PT=72/2.54;
function planTiles(width,height,options){
 options=options||{};
 var pageW=options.pageWidthCm===undefined?19:Number(options.pageWidthCm),pageH=options.pageHeightCm===undefined?27.7:Number(options.pageHeightCm),overlap=options.overlapCm===undefined?0.5:Number(options.overlapCm);
 if(![width,height,pageW,pageH,overlap].every(finite)||width<=0||height<=0||pageW<=0||pageH<=0||overlap<0||overlap>=Math.min(pageW,pageH))throw new RangeError('Sahifa yoki chizma o‘lchami noto‘g‘ri');
 var stepX=pageW-overlap,stepY=pageH-overlap;
 var cols=Math.max(1,Math.ceil(Math.max(0,width-overlap)/stepX)),rows=Math.max(1,Math.ceil(Math.max(0,height-overlap)/stepY));
 var tiles=[];for(var r=0;r<rows;r++)for(var c=0;c<cols;c++)tiles.push({col:c,row:r,x:c*stepX,y:r*stepY,w:pageW,h:pageH});
 return{cols:cols,rows:rows,pageWidthCm:pageW,pageHeightCm:pageH,overlapCm:overlap,tiles:tiles};
}
function pdfText(t){return String(t).replace(/[()\\]/g,'\\$&');}
function buildTiledPdf(paths,plan,options){
 options=options||{};
 if(!plan||!Array.isArray(plan.tiles)||!plan.tiles.length)throw new TypeError('PDF uchun sahifalash rejasi kerak');
 var A4W=21,A4H=29.7,pw=plan.pageWidthCm,ph=plan.pageHeightCm;
 if(pw>A4W||ph>A4H)throw new RangeError('Sahifa A4 dan katta bo‘lmasligi kerak');
 var mx=(A4W-pw)/2,my=(A4H-ph)/2;
 if(!Array.isArray(paths))throw new TypeError('PDF chiziqlari ro‘yxati kerak');
 paths.forEach(function(pa,i){if(!pa||!Array.isArray(pa.points)||pa.points.length<2)throw new TypeError('Chiziq '+(i+1)+' nuqtalari yetarli emas');pa.points.forEach(function(q){if(!q||!finite(Number(q.x))||!finite(Number(q.y)))throw new TypeError('Chiziq '+(i+1)+' koordinatasi noto‘g‘ri');});});
 var mediaW=(A4W*CM_TO_PT).toFixed(3),mediaH=(A4H*CM_TO_PT).toFixed(3);
 function px(x,t){return ((mx+(x-t.x))*CM_TO_PT).toFixed(3);}
 function py(y,t){return ((A4H-my-(y-t.y))*CM_TO_PT).toFixed(3);}
 function ptX(cmX){return ((mx+cmX)*CM_TO_PT).toFixed(3);}
 function ptY(cmY){return ((A4H-my-cmY)*CM_TO_PT).toFixed(3);}
 var total=plan.tiles.length,objs=[],pageIds=[];
 var contents=plan.tiles.map(function(t,index){
  var ops=['0.5 w','0 G'];
  paths.forEach(function(pa){
   pa.points.forEach(function(q,k){ops.push(px(q.x,t)+' '+py(q.y,t)+(k?' l':' m'));});
   if(pa.closed)ops.push('h');
   ops.push('S');
  });
  ops.push('0.3 w');
  var rulerY=ph-0.8;ops.push(ptX(0.5)+' '+ptY(rulerY)+' m '+ptX(5.5)+' '+ptY(rulerY)+' l S');
  [[0.35,0.35],[pw-0.35,0.35],[0.35,ph-0.35],[pw-0.35,ph-0.35]].forEach(function(q){ops.push(ptX(q[0]-0.12)+' '+ptY(q[1])+' m '+ptX(q[0]+0.12)+' '+ptY(q[1])+' l S');ops.push(ptX(q[0])+' '+ptY(q[1]-0.12)+' m '+ptX(q[0])+' '+ptY(q[1]+0.12)+' l S');});
  ops.push('BT /F1 7 Tf '+ptX(0.5)+' '+ptY(ph-0.4)+' Td ('+pdfText((options.label||'TikuvCAD')+' '+(index+1)+'/'+total+' (r'+(t.row+1)+'-c'+(t.col+1)+')')+') Tj ET');
  ops.push('BT /F1 7 Tf '+ptX(6.2)+' '+ptY(ph-0.4)+' Td ('+pdfText('5 sm tekshiruv chizig‘i')+') Tj ET');
  return ops.join('\n')+'\n';
 });
 var nObj=3+2*total;
 objs[1]='<< /Type /Catalog /Pages 2 0 R >>';
 objs[3]='<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
 var kids=[];
 plan.tiles.forEach(function(t,i){
  var pageObj=4+2*i,contentObj=5+2*i;kids.push(pageObj+' 0 R');
  objs[pageObj]='<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+mediaW+' '+mediaH+'] /Resources << /Font << /F1 3 0 R >> >> /Contents '+contentObj+' 0 R >>';
  var body=contents[i];
  objs[contentObj]='<< /Length '+body.length+' >>\nstream\n'+body+'endstream';
 });
 objs[2]='<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+total+' >>';
 var out='%PDF-1.4\n%TikuvCAD\n',offsets=[];
 for(var n=1;n<=nObj;n++){offsets[n]=out.length;out+=n+' 0 obj\n'+objs[n]+'\nendobj\n';}
 var xref=out.length;
 out+='xref\n0 '+(nObj+1)+'\n0000000000 65535 f \n';
 for(var m=1;m<=nObj;m++){out+=('0000000000'+offsets[m]).slice(-10)+' 00000 n \n';}
 out+='trailer\n<< /Size '+(nObj+1)+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
 return out;
}
function cadItemsToPdfPaths(items){
 if(!Array.isArray(items))throw new TypeError('CAD elementlari ro‘yxati kerak');
 var raw=[];
 items.forEach(function(it){
  if(!it||typeof it!=='object')return;
  if(it.type==='polygon'||it.type==='poly'){if(Array.isArray(it.p)&&it.p.length>=2)raw.push({points:it.p.slice(),closed:it.type==='polygon'});}
  else if(it.type==='bezierPath'){if(Array.isArray(it.segments)&&it.segments.length)raw.push({points:flattenBezierPath(it.segments,.05),closed:!!it.closed});}
  else if(it.type==='line'||it.type==='grainline'){if(it.a&&it.b)raw.push({points:[it.a,it.b],closed:false});}
  else if(it.type==='notch'&&it.p){var half=(finite(it.lengthMm)?it.lengthMm:5)/2,a=it.angle||0,dx=Math.cos(a)*half,dy=Math.sin(a)*half;raw.push({points:[{x:it.p.x-dy,y:it.p.y+dx},{x:it.p.x+dy,y:it.p.y-dx}],closed:false});}
 });
 var all=[];raw.forEach(function(pa){pa.points.forEach(function(q){if(!q||!finite(Number(q.x))||!finite(Number(q.y)))throw new TypeError('CAD koordinatasi noto‘g‘ri');all.push(q);});});
 if(!all.length)throw new RangeError('PDF uchun chizma elementlari yo‘q');
 var minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 all.forEach(function(q){minX=Math.min(minX,q.x);minY=Math.min(minY,q.y);maxX=Math.max(maxX,q.x);maxY=Math.max(maxY,q.y);});
 var paths=raw.map(function(pa){return{closed:pa.closed,points:pa.points.map(function(q){return{x:(q.x-minX)/10,y:(q.y-minY)/10};})};});
 return{paths:paths,widthCm:(maxX-minX)/10,heightCm:(maxY-minY)/10};
}
function toAstmDxf(pieces){
 if(!Array.isArray(pieces)||!pieces.length)throw new TypeError('ASTM DXF uchun kamida bitta detal kerak');
 var LAYERS=[['CUT',7],['SEW',5],['NOTCH',1],['GRAIN',3],['INTCUT',6],['INTLINE',4]];
 var used=Object.create(null),usedNames=Object.create(null),blocks=[],inserts=[];
 function num(v){if(!finite(Number(v)))throw new TypeError('DXF koordinatasi noto‘g‘ri');return Number(v).toFixed(4);}
 function cleanPts(pts,label){
  if(!Array.isArray(pts)||pts.length<2)throw new TypeError(label+' nuqtalari yetarli emas');
  var q=pts.map(function(p){if(!p||!finite(Number(p.x))||!finite(Number(p.y)))throw new TypeError(label+' koordinatasi noto‘g‘ri');return{x:Number(p.x),y:Number(p.y)};});
  return q;
 }
 function emitPoly(out,pts,layer,closed){
  used[layer]=true;
  out.push('0','POLYLINE','8',layer,'66','1','70',closed?'1':'0');
  pts.forEach(function(p){out.push('0','VERTEX','8',layer,'10',num(p.x),'20',num(p.y),'30','0');});
  out.push('0','SEQEND','8',layer);
 }
 function emitLine(out,a,b,layer){used[layer]=true;out.push('0','LINE','8',layer,'10',num(a.x),'20',num(a.y),'30','0','11',num(b.x),'21',num(b.y),'31','0');}
 pieces.forEach(function(piece,index){
  if(!piece||typeof piece!=='object')throw new TypeError('Detal '+(index+1)+' noto‘g‘ri');
  var outline=cleanPts(piece.outline,'Kontur');
  if(outline.length>1&&Math.hypot(outline[0].x-outline[outline.length-1].x,outline[0].y-outline[outline.length-1].y)<EPS)outline.pop();
  if(outline.length<3)throw new TypeError('Kontur kamida 3 nuqtali bo‘lishi kerak');
  var base=String(piece.id||piece.name||'PIECE').replace(/[^A-Za-z0-9_-]/g,'_').slice(0,48)||'PIECE';
  var name=base,k=2;while(usedNames[name]){name=base+'_'+k++;}usedNames[name]=true;
  var out=[];
  emitPoly(out,outline,'CUT',true);
  if(piece.seamLine){var sl=cleanPts(piece.seamLine,'Chok chizig‘i');emitPoly(out,sl,'SEW',false);}
  (piece.internalCuts||[]).forEach(function(c){emitPoly(out,cleanPts(c,'Ichki kesim'),'INTCUT',false);});
  (piece.internalLines||[]).forEach(function(c){emitPoly(out,cleanPts(c,'Ichki chiziq'),'INTLINE',false);});
  if(piece.grainline){var g=cleanPts([piece.grainline.a,piece.grainline.b],'Tanda');emitLine(out,g[0],g[1],'GRAIN');}
  (piece.notches||[]).forEach(function(n){if(!finite(Number(n.x))||!finite(Number(n.y)))throw new TypeError('Kertik koordinatasi noto‘g‘ri');var a=Number(n.angle)||0,dx=Math.cos(a)*2.5,dy=Math.sin(a)*2.5;emitLine(out,{x:Number(n.x)-dy,y:Number(n.y)+dx},{x:Number(n.x)+dy,y:Number(n.y)-dx},'NOTCH');});
  blocks.push('0','BLOCK','8','0','2',name,'70','0','10','0','20','0','30','0');
  blocks.push.apply(blocks,out);
  blocks.push('0','ENDBLK','8','0');
  inserts.push('0','INSERT','8','0','2',name,'10',num(piece.x||0),'20',num(piece.y||0),'30','0','41','1','42','1','43','1');
 });
 var head=['0','SECTION','2','HEADER','9','$ACADVER','1','AC1012','9','$INSUNITS','70','4','0','ENDSEC'];
 var tables=['0','SECTION','2','TABLES','0','TABLE','2','LAYER','70',String(LAYERS.length)];
 LAYERS.forEach(function(l){tables.push('0','LAYER','2',l[0],'70','0','62',String(l[1]),'6','CONTINUOUS');});
 tables.push('0','ENDTAB','0','ENDSEC');
 var blockSec=['0','SECTION','2','BLOCKS'].concat(blocks,['0','ENDSEC']);
 var ents=['0','SECTION','2','ENTITIES'].concat(inserts,['0','ENDSEC','0','EOF']);
 return head.concat(tables,blockSec,ents).join('\r\n')+'\r\n';
}
function toDxf(items,options){
 options=options||{};
 if(!Array.isArray(items))throw new TypeError('DXF detallar ro‘yxati noto‘g‘ri');
 var annotations=options.annotations||[];
 if(!Array.isArray(annotations))throw new TypeError('DXF izohlar ro‘yxati noto‘g‘ri');
 if(!items.length&&!annotations.length)throw new TypeError('DXF uchun kamida bitta detal yoki izoh kerak');
 annotations.forEach(function(a,index){
  if(!a||typeof a.text!=='string'||!a.position||!finite(a.position.x)||!finite(a.position.y)||!finite(a.height)||a.height<0||!finite(a.rotation==null?0:a.rotation))throw new TypeError('DXF '+(index+1)+'-izoh ma’lumoti noto‘g‘ri');
  if(a.layer!=null&&(typeof a.layer!=='string'||!a.layer.trim()||a.layer.length>255))throw new TypeError('DXF izoh qatlami noto‘g‘ri');
 });
 function validPoint(p){return p&&finite(p.x)&&finite(p.y);}
 items.forEach(function(it,index){
  if(!it||typeof it.type!=='string')throw new TypeError('DXF '+(index+1)+'-detal turi noto‘g‘ri');
  if(it.type==='point'||it.type==='notch'){if(!validPoint(it.p))throw new TypeError('DXF '+(index+1)+'-detal koordinatasi noto‘g‘ri');if(it.type==='notch'&&it.angle!=null&&!finite(it.angle))throw new TypeError('Kertik burchagi son bo‘lishi kerak');if(it.type==='notch'&&it.lengthMm!=null&&(!finite(it.lengthMm)||it.lengthMm<1||it.lengthMm>20))throw new TypeError('Kertik uzunligi 1–20 mm oralig‘ida bo‘lishi kerak');}
  else if(it.type==='line'||it.type==='grainline'){if(!validPoint(it.a)||!validPoint(it.b)||distance(it.a,it.b)<EPS)throw new TypeError('DXF '+(index+1)+'-chiziq koordinatasi noto‘g‘ri yoki uzunligi nol');}
  else if(it.type==='curve'){if(!Array.isArray(it.p)||it.p.length!==4||!it.p.every(validPoint))throw new TypeError('DXF '+(index+1)+'-Bezier nazorat nuqtalari noto‘g‘ri');}
  else if(it.type==='poly'||it.type==='polygon'){if(!Array.isArray(it.p)||it.p.length<(it.type==='polygon'?3:2)||!it.p.every(validPoint))throw new TypeError('DXF '+(index+1)+'-kontur nuqtalari noto‘g‘ri');if(it.type==='polygon')validatePolygon(it.p);}
  else if(it.type==='bezierPath'){if(!Array.isArray(it.segments)||!it.segments.length||!it.segments.every(function(seg){return seg.type==='L'?validPoint(seg.p0)&&validPoint(seg.p1):seg.type==='C'&&validPoint(seg.p0)&&validPoint(seg.p1)&&validPoint(seg.p2)&&validPoint(seg.p3);}))throw new TypeError('DXF '+(index+1)+'-Bezier yo‘li noto‘g‘ri');}
  else throw new TypeError('DXF eksportida qo‘llanmaydigan detal turi: '+it.type);
 });
 var layerDefs=[['KONTUR',7,'CONTINUOUS'],['TANDA',4,'CONTINUOUS'],['KERTIK',30,'CONTINUOUS'],['NUQTA',3,'CONTINUOUS'],['YORDAMCHI',8,'CONTINUOUS']],layerSeen=Object.create(null);layerDefs.forEach(function(x){layerSeen[x[0]]=true;});
 (options.layers||[]).forEach(function(l){var name=typeof l==='string'?l:l&&l.name;if(!name)return;var color=typeof l==='object'&&finite(l.color)?Math.max(-255,Math.min(255,Math.trunc(l.color))):7,lt=typeof l==='object'&&typeof l.linetype==='string'?l.linetype:'CONTINUOUS';var existing=layerDefs.find(function(x){return x[0]===name;});if(existing){existing[1]=color;existing[2]=lt;}else{layerSeen[name]=true;layerDefs.push([name,color,lt]);}});
 items.forEach(function(it){var name=it.layer||null;if(name&&!layerSeen[name]){layerSeen[name]=true;layerDefs.push([name,7,'CONTINUOUS']);}});
 annotations.forEach(function(a){var name=(a.layer||'IZOH').trim();if(!layerSeen[name]){layerSeen[name]=true;layerDefs.push([name,7,'CONTINUOUS']);}});
 var allowedLinetypes=['CONTINUOUS','DASHED','DOTTED','DASHDOT'];layerDefs.forEach(function(x){if(allowedLinetypes.indexOf(x[2])<0)x[2]='CONTINUOUS';});
 var out=['0','SECTION','2','HEADER','9','$ACADVER','1','AC1015','9','$INSUNITS','70','4','0','ENDSEC','0','SECTION','2','TABLES','0','TABLE','2','LTYPE','70','4',
 '0','LTYPE','2','CONTINUOUS','70','0','3','Solid line','72','65','73','0','40','0',
 '0','LTYPE','2','DASHED','70','0','3','Dashed __ __','72','65','73','2','40','9','49','6','74','0','49','-3','74','0',
 '0','LTYPE','2','DOTTED','70','0','3','Dotted . . .','72','65','73','2','40','3','49','0.5','74','0','49','-2.5','74','0',
 '0','LTYPE','2','DASHDOT','70','0','3','Dash dot __ . __ .','72','65','73','4','40','11','49','6','74','0','49','-2','74','0','49','1','74','0','49','-2','74','0','0','ENDTAB',
 '0','TABLE','2','LAYER','70',String(layerDefs.length)];
 layerDefs.forEach(function(x){out.push('0','LAYER','2',x[0],'70','0','62',String(x[1]),'6',x[2]||'CONTINUOUS');});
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
  if(it.type==='line'||it.type==='grainline')line(it.a,it.b,it.layer||(it.type==='grainline'?'TANDA':'KONTUR'));
  else if(it.type==='point'){pair(0,'POINT');pair(8,it.layer||'NUQTA');pair(10,it.p.x);pair(20,it.p.y);pair(30,0);}
  else if(it.type==='notch'){var a=it.angle||0,half=(finite(it.lengthMm)?it.lengthMm:5)/2,dx=Math.cos(a)*half,dy=Math.sin(a)*half;line({x:it.p.x-dy,y:it.p.y+dx},{x:it.p.x+dy,y:it.p.y-dx},it.layer||'KERTIK');}
  else if(it.type==='polygon'||it.type==='poly')poly(it.p,it.layer||'KONTUR',it.type==='polygon');
  else if(it.type==='curve'&&Array.isArray(it.p)&&it.p.length===4){splineBezier(it.p,it.layer||'KONTUR');}else if(it.type==='bezierPath'&&Array.isArray(it.segments)){pathDxf(it.segments,it.layer||'KONTUR');}
 });
 annotations.forEach(function(a){var text=a.text.replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\P');pair(0,'MTEXT');pair(100,'AcDbEntity');pair(8,(a.layer||'IZOH').trim());pair(100,'AcDbMText');pair(10,a.position.x);pair(20,a.position.y);pair(30,0);pair(40,a.height);if(text.length>250){for(var pos=0;pos<text.length-250;pos+=250)pair(3,text.slice(pos,pos+250));}pair(1,text.slice(Math.floor(Math.max(0,text.length-1)/250)*250));pair(50,a.rotation||0);pair(71,1);pair(72,1);});
 out.push('0','ENDSEC','0','EOF');return out.join('\r\n')+'\r\n';
}
var api={VERSION:'1.5.0',cadItemsToPdfPaths:cadItemsToPdfPaths,planTiles:planTiles,buildTiledPdf:buildTiledPdf,toAstmDxf:toAstmDxf,fitGradeRule:fitGradeRule,rebuildSeamAllowancePoints:rebuildSeamAllowancePoints,EPS:EPS,point:point,clone:clone,add:add,sub:sub,mul:mul,dot:dot,cross:cross,length:length,distance:distance,normalize:normalize,lerp:lerp,lineIntersection:lineIntersection,segmentIntersection:segmentIntersection,projectPoint:projectPoint,snapToContour:snapToContour,cubic:cubic,closestPointOnCubic:closestPointOnCubic,closestPointOnBezierPath:closestPointOnBezierPath,splitCubicBezier:splitCubicBezier,splitBezierSegment:splitBezierSegment,rotateBezierSegment:rotateBezierSegment,cubicLength:cubicLength,cubicLengthAdaptive:cubicLengthAdaptive,parseSvgPath:parseSvgPath,pathSegmentsLength:pathSegmentsLength,pathSegmentsPoints:pathSegmentsPoints,flattenBezierPath:flattenBezierPath,auditBezierPath:auditBezierPath,offsetBezierPath:offsetBezierPath,polylineLength:polylineLength,polygonArea:polygonArea,cleanContourPoints:cleanContourPoints,validatePolygon:validatePolygon,offsetPolyline:offsetPolyline,offsetPolygon:offsetPolygon,offsetPolygonJoin:offsetPolygonJoin,offsetPolygonByEdges:offsetPolygonByEdges,auditSeamAllowanceContour:auditSeamAllowanceContour,trimSegment:trimSegment,extendSegmentToLine:extendSegmentToLine,snap:snap,applyGrading:applyGrading,gradeSeries:gradeSeries,gradeSizes:gradeSizes,gradeByMeasurementDeltas:gradeByMeasurementDeltas,gradeBezierPathByMeasurements:gradeBezierPathByMeasurements,gradeConnectedBezierPathByMeasurements:gradeConnectedBezierPathByMeasurements,gradePatternPiecesByMeasurements:gradePatternPiecesByMeasurements,compareSeams:compareSeams,compareSeamPaths:compareSeamPaths,auditNotchSpacing:auditNotchSpacing,mapNotchToOffsetContour:mapNotchToOffsetContour,mapNotchesToOffsetContour:mapNotchesToOffsetContour,createDartGeometry:createDartGeometry,splitBezierPathAtHits:splitBezierPathAtHits,closeDartOnBezierPath:closeDartOnBezierPath,closeDartByApex:closeDartByApex,closeDartOnContour:closeDartOnContour,closeDartPoint:closeDartPoint,closeDartPoints:closeDartPoints,compareCubicSeams:compareCubicSeams,toDxf:toDxf,fromDxf:fromDxf,classifyDxfSeamLayers:classifyDxfSeamLayers,rotatePoint:rotatePoint,mirrorPoint:mirrorPoint,bounds:bounds};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TikuvCADGeometry=api;
})(typeof window!=='undefined'?window:this);
