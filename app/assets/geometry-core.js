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
function polygonArea(points){var a=0;for(var i=0;i<points.length;i++){var p=points[i],q=points[(i+1)%points.length];a+=p.x*q.y-q.x*p.y;}return a/2;}
function offsetPolyline(points,offset,miterLimit){if(!Array.isArray(points)||points.length<2||!finite(offset))throw new TypeError('Offset uchun kamida 2 nuqta va masofa kerak');miterLimit=miterLimit||4;var dirs=[],norms=[],out=[];for(var i=0;i<points.length-1;i++){var d=normalize(sub(points[i+1],points[i]));dirs.push(d);norms.push(point(-d.y,d.x));}out.push(add(points[0],mul(norms[0],offset)));for(var j=1;j<points.length-1;j++){var n1=norms[j-1],n2=norms[j],bis=add(n1,n2),den=dot(bis,n2);if(Math.abs(den)<EPS){out.push(add(points[j],mul(n2,offset)));continue;}var m=mul(bis,offset/den);if(length(m)>Math.abs(offset)*miterLimit)out.push(add(points[j],mul(n1,offset)),add(points[j],mul(n2,offset)));else out.push(add(points[j],m));}out.push(add(points[points.length-1],mul(norms[norms.length-1],offset)));return out;}
function trimSegment(a,b,c,d){var h=segmentIntersection(a,b,c,d);if(!h)return null;return{a:clone(a),b:h.point,intersection:h.point,t:h.t};}
function extendSegmentToLine(a,b,c,d){var h=lineIntersection(a,b,c,d);if(!h)return null;return{a:clone(a),b:h.point,intersection:h.point,t:h.t};}
function snap(p,targets,tolerance){var best=null,bd=tolerance;for(var i=0;i<targets.length;i++){var d=distance(p,targets[i]);if(d<=bd){best=targets[i];bd=d;}}return best?{point:clone(best),distance:bd}:null;}
function applyGrading(points,rules,sizeDelta){var out={};Object.keys(points).forEach(function(id){var p=points[id],r=rules[id]||{};out[id]=point(p.x+(r.dx||0)*sizeDelta,p.y+(r.dy||0)*sizeDelta);});return out;}
function compareSeams(a,b,tolerance){var la=typeof a==='number'?a:polylineLength(a),lb=typeof b==='number'?b:polylineLength(b);return{lengthA:la,lengthB:lb,difference:Math.abs(la-lb),tolerance:tolerance||0,ok:Math.abs(la-lb)<=(tolerance||0)};}
function bounds(points){if(!points.length)return null;var x1=Infinity,y1=Infinity,x2=-Infinity,y2=-Infinity;points.forEach(function(p){x1=Math.min(x1,p.x);y1=Math.min(y1,p.y);x2=Math.max(x2,p.x);y2=Math.max(y2,p.y);});return{x:x1,y:y1,width:x2-x1,height:y2-y1};}
var api={VERSION:'1.0.0',EPS:EPS,point:point,clone:clone,add:add,sub:sub,mul:mul,dot:dot,cross:cross,length:length,distance:distance,normalize:normalize,lerp:lerp,lineIntersection:lineIntersection,segmentIntersection:segmentIntersection,projectPoint:projectPoint,cubic:cubic,cubicLength:cubicLength,polylineLength:polylineLength,polygonArea:polygonArea,offsetPolyline:offsetPolyline,trimSegment:trimSegment,extendSegmentToLine:extendSegmentToLine,snap:snap,applyGrading:applyGrading,compareSeams:compareSeams,bounds:bounds};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TikuvCADGeometry=api;
})(typeof window!=='undefined'?window:this);
