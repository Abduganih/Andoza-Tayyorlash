/* TikuvCAD Professional CAD geometry core — centimeters, Y-down SVG coordinates. */
(function (root) {
  'use strict';
  function point(x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw new TypeError('Nuqta koordinatasi son bo‘lishi kerak');
    return { x: x, y: y };
  }
  function distance(a, b) { return Math.hypot(b.x - a.x, b.y - a.y); }
  function lerp(a, b, t) { return point(a.x + (b.x-a.x)*t, a.y + (b.y-a.y)*t); }
  function normalize(v) {
    var n = Math.hypot(v.x, v.y);
    if (n < 1e-10) throw new RangeError('Nol uzunlikdagi vektor');
    return point(v.x/n, v.y/n);
  }
  function lineIntersection(a, b, c, d) {
    var rx=b.x-a.x, ry=b.y-a.y, sx=d.x-c.x, sy=d.y-c.y;
    var den=rx*sy-ry*sx;
    if (Math.abs(den)<1e-10) return null;
    var t=((c.x-a.x)*sy-(c.y-a.y)*sx)/den;
    return point(a.x+t*rx,a.y+t*ry);
  }
  function cubic(p0,p1,p2,p3,t) {
    var u=1-t;
    return point(
      u*u*u*p0.x+3*u*u*t*p1.x+3*u*t*t*p2.x+t*t*t*p3.x,
      u*u*u*p0.y+3*u*u*t*p1.y+3*u*t*t*p2.y+t*t*t*p3.y
    );
  }
  function sampleCubic(p0,p1,p2,p3,steps) {
    steps=Math.max(2,Math.floor(steps||32));
    var out=[];
    for(var i=0;i<=steps;i++) out.push(cubic(p0,p1,p2,p3,i/steps));
    return out;
  }
  function flattenCubic(p0,p1,p2,p3,tolerance,maxDepth) {
    tolerance=tolerance===undefined?0.01:tolerance;
    maxDepth=maxDepth===undefined?16:maxDepth;
    if(!Number.isFinite(tolerance)||tolerance<=0)throw new RangeError('Bezier aniqligi noldan katta bo‘lishi kerak');
    if(!Number.isInteger(maxDepth)||maxDepth<1||maxDepth>24)throw new RangeError('Bezier bo‘lish chuqurligi 1–24 oralig‘ida bo‘lishi kerak');
    [p0,p1,p2,p3].forEach(function(p){point(p.x,p.y);});
    function pointLineDistance(p,a,b){
      var dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy;
      if(len<1e-20)return distance(p,a);
      var t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/len));
      return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);
    }
    var out=[point(p0.x,p0.y)];
    function split(a,b,c,d,depth){
      var flatness=Math.max(pointLineDistance(b,a,d),pointLineDistance(c,a,d));
      if(flatness<=tolerance||depth>=maxDepth){out.push(point(d.x,d.y));return;}
      var ab=lerp(a,b,.5),bc=lerp(b,c,.5),cd=lerp(c,d,.5);
      var abc=lerp(ab,bc,.5),bcd=lerp(bc,cd,.5),mid=lerp(abc,bcd,.5);
      split(a,ab,abc,mid,depth+1);
      split(mid,bcd,cd,d,depth+1);
    }
    split(p0,p1,p2,p3,0);
    return out;
  }
  function polylineLength(points) {
    var sum=0;
    for(var i=1;i<points.length;i++) sum+=distance(points[i-1],points[i]);
    return sum;
  }
  function bounds(points) {
    if(!points.length) return null;
    var minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
    points.forEach(function(p){minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y);});
    return {minX:minX,minY:minY,maxX:maxX,maxY:maxY,width:maxX-minX,height:maxY-minY};
  }
  function offsetPolyline(points, amount) {
    if(!Array.isArray(points)||points.length<2) throw new RangeError('Offset uchun kamida 2 nuqta kerak');
    if(!Number.isFinite(amount)) throw new TypeError('Offset masofasi son bo‘lishi kerak');
    var segs=[];
    for(var i=1;i<points.length;i++){
      var dx=points[i].x-points[i-1].x,dy=points[i].y-points[i-1].y,n=Math.hypot(dx,dy);
      if(n<1e-10) throw new RangeError('Polyline ichida ustma-ust nuqtalar bor');
      segs.push({a:points[i-1],b:points[i],nx:dy/n,ny:-dx/n});
    }
    var out=[point(points[0].x+segs[0].nx*amount,points[0].y+segs[0].ny*amount)];
    for(var j=1;j<points.length-1;j++){
      var prev=segs[j-1],next=segs[j];
      var a=point(points[j].x+prev.nx*amount,points[j].y+prev.ny*amount);
      var b=point(points[j].x+next.nx*amount,points[j].y+next.ny*amount);
      var hit=lineIntersection(a,point(a.x+prev.b.x-prev.a.x,a.y+prev.b.y-prev.a.y),b,point(b.x+next.b.x-next.a.x,b.y+next.b.y-next.a.y));
      out.push(hit||lerp(a,b,.5));
    }
    var last=segs[segs.length-1];
    out.push(point(points[points.length-1].x+last.nx*amount,points[points.length-1].y+last.ny*amount));
    return out;
  }
  function polygonArea(points) {
    var area=0;
    for(var i=0;i<points.length;i++){var a=points[i],b=points[(i+1)%points.length];area+=a.x*b.y-b.x*a.y;}
    return area/2;
  }
  function orientation(a,b,c){return (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);}
  function onSegment(a,b,p,eps){return Math.abs(orientation(a,b,p))<=eps&&p.x>=Math.min(a.x,b.x)-eps&&p.x<=Math.max(a.x,b.x)+eps&&p.y>=Math.min(a.y,b.y)-eps&&p.y<=Math.max(a.y,b.y)+eps;}
  function segmentsIntersect(a,b,c,d,eps){
    var o1=orientation(a,b,c),o2=orientation(a,b,d),o3=orientation(c,d,a),o4=orientation(c,d,b);
    if(((o1>eps&&o2< -eps)||(o1< -eps&&o2>eps))&&((o3>eps&&o4< -eps)||(o3< -eps&&o4>eps)))return true;
    return onSegment(a,b,c,eps)||onSegment(a,b,d,eps)||onSegment(c,d,a,eps)||onSegment(c,d,b,eps);
  }
  function polygonSelfIntersections(points,epsilon){
    if(!Array.isArray(points)||points.length<3)throw new RangeError('Tekshiruv uchun kamida 3 nuqta kerak');
    var eps=epsilon===undefined?1e-9:epsilon;if(!Number.isFinite(eps)||eps<0)throw new RangeError('Tekshiruv aniqligi noto‘g‘ri');
    var hits=[],n=points.length;
    for(var i=0;i<n;i++){
      var a=points[i],b=points[(i+1)%n];
      for(var j=i+1;j<n;j++){
        if(j===i||j===(i+1)%n||i===(j+1)%n)continue;
        var c=points[j],d=points[(j+1)%n];
        if(segmentsIntersect(a,b,c,d,eps))hits.push({edgeA:i,edgeB:j});
      }
    }
    return hits;
  }
  function offsetPolygon(points, amount, miterLimit) {
    if(!Array.isArray(points)||points.length<3) throw new RangeError('Yopiq offset uchun kamida 3 nuqta kerak');
    if(!Number.isFinite(amount)) throw new TypeError('Offset masofasi son bo‘lishi kerak');
    miterLimit=miterLimit===undefined?4:miterLimit;
    if(!Number.isFinite(miterLimit)||miterLimit<1) throw new RangeError('Miter chegarasi kamida 1 bo‘lishi kerak');
    var src=points.map(function(p){return point(p.x,p.y);}),clean=[];
    src.forEach(function(p){if(!clean.length||distance(clean[clean.length-1],p)>1e-9)clean.push(p);});
    if(clean.length>2&&distance(clean[0],clean[clean.length-1])<1e-9)clean.pop();
    if(clean.length<3) throw new RangeError('Offset konturida kamida 3 ta turli nuqta bo‘lishi kerak');
    var inputHits=polygonSelfIntersections(clean);
    if(inputHits.length) throw new RangeError('Boshlang‘ich kontur o‘zini kesib o‘tadi: '+inputHits.map(function(h){return h.edgeA+'/'+h.edgeB;}).join(', '));
    var area=polygonArea(clean);
    if(Math.abs(area)<1e-9) throw new RangeError('Kontur yuzasi nolga teng');
    var sign=area>0?1:-1,d=amount*sign,normals=[];
    for(var i=0;i<clean.length;i++){
      var a=clean[i],b=clean[(i+1)%clean.length],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
      if(len<1e-9) throw new RangeError('Konturda nol uzunlikdagi qirra bor');
      normals.push({x:dy/len*d,y:-dx/len*d,dx:dx,dy:dy});
    }
    var out=[];
    for(var j=0;j<clean.length;j++){
      var prev=normals[(j+clean.length-1)%clean.length],next=normals[j],v=clean[j];
      var p1=point(v.x+prev.x,v.y+prev.y),p2=point(v.x+next.x,v.y+next.y);
      var hit=lineIntersection(p1,point(p1.x+prev.dx,p1.y+prev.dy),p2,point(p2.x+next.dx,p2.y+next.dy));
      if(!hit){out.push(point((p1.x+p2.x)/2,(p1.y+p2.y)/2));continue;}
      if(Math.abs(amount)>1e-9&&distance(hit,v)>Math.abs(amount)*miterLimit){out.push(p1,p2);}
      else out.push(hit);
    }
    if(out.length<3) throw new RangeError('Offset natijasida kontur yaroqsiz');
    // A valid offset must preserve the source winding and remain a simple polygon.
    // This catches collapsed inward offsets and corner joins that cross elsewhere.
    var outArea=polygonArea(out);
    if(Math.abs(outArea)<1e-9||outArea*area<=0) throw new RangeError('Chok haqi konturi qisqarib yoki yo‘nalishini yo‘qotib, yaroqsiz holatga keldi');
    var outputHits=polygonSelfIntersections(out);
    if(outputHits.length) throw new RangeError('Chok haqi konturi o‘zini kesib o‘tadi: '+outputHits.map(function(h){return h.edgeA+'/'+h.edgeB;}).join(', '));
    return out;
  }
  function transform(points, matrix) {
    if(!Array.isArray(matrix)||matrix.length!==6) throw new TypeError('Transform 6 ta qiymatdan iborat bo‘lishi kerak');
    return points.map(function(p){return point(matrix[0]*p.x+matrix[2]*p.y+matrix[4],matrix[1]*p.x+matrix[3]*p.y+matrix[5]);});
  }
  function path(points, close) {
    if(!points.length) return '';
    var s='M'+fmt(points[0].x)+','+fmt(points[0].y);
    for(var i=1;i<points.length;i++) s+=' L'+fmt(points[i].x)+','+fmt(points[i].y);
    return s+(close?' Z':'');
  }
  function fmt(n){return String(Math.round(n*10000)/10000);}

  function cmToMm(v){return v*10;}
  function mmToCm(v){return v/10;}
  function roundMm(v){return Math.round(v*10)/10;}
  function pointMm(x,y){return point(roundMm(x),roundMm(y));}
  function angleDeg(a,b){return Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;}
  function cubicLength(p0,p1,p2,p3,tolerance){
    tolerance=Math.max(1e-6,tolerance||0.001);
    function flat(a,b,c,d){var chord=distance(a,d),poly=distance(a,b)+distance(b,c)+distance(c,d);return poly-chord;}
    function split(a,b,c,d,depth){
      if(depth>18||flat(a,b,c,d)<=tolerance)return (distance(a,b)+distance(b,c)+distance(c,d)+distance(a,d))/2;
      var ab=lerp(a,b,.5),bc=lerp(b,c,.5),cd=lerp(c,d,.5),abc=lerp(ab,bc,.5),bcd=lerp(bc,cd,.5),mid=lerp(abc,bcd,.5);
      return split(a,ab,abc,mid,depth+1)+split(mid,bcd,cd,d,depth+1);
    }
    return split(p0,p1,p2,p3,0);
  }
  function segmentLength(s){
    if(s.type==='line')return distance(s.a,s.b);
    if(s.type==='cubic')return cubicLength(s.a,s.c1,s.c2,s.b);
    throw new TypeError('Noma’lum segment turi');
  }
  function formatMm(cm){return String(roundMm(cmToMm(cm)).toFixed(1))+' mm';}
  // Sewing allowance is entered in millimetres; CAD geometry remains centimetres.
  // Positive values expand outward independent of polygon winding.
  function seamAllowance(points,allowanceMm,miterLimit){
    if(!Number.isFinite(allowanceMm)||allowanceMm<=0)throw new RangeError('Chok haqi 0 mm dan katta bo‘lishi kerak');
    var contour=offsetPolygon(points,mmToCm(allowanceMm),miterLimit);
    return{points:contour,allowanceMm:allowanceMm,unit:'cm',sourceArea:polygonArea(points),resultArea:polygonArea(contour)};
  }
  // A notch is a short mark from the cut edge into the garment piece.
  function notchGeometry(points,edgeIndex,distanceMm,depthMm){
    if(!Array.isArray(points)||points.length<3)throw new RangeError('Kertik uchun yopiq kontur kerak');
    if(polygonSelfIntersections(points).length)throw new RangeError('Kertik konturi o‘zini kesib o‘tadi');
    if(!Number.isInteger(edgeIndex)||edgeIndex<0||edgeIndex>=points.length)throw new RangeError('Kertik qirrasi indeksi noto‘g‘ri');
    if(!Number.isFinite(distanceMm)||distanceMm<0)throw new RangeError('Kertik masofasi manfiy bo‘lmasligi kerak');
    if(!Number.isFinite(depthMm)||depthMm<=0)throw new RangeError('Kertik chuqurligi 0 mm dan katta bo‘lishi kerak');
    var a=points[edgeIndex],b=points[(edgeIndex+1)%points.length],len=distance(a,b),along=mmToCm(distanceMm);
    if(len<1e-9)throw new RangeError('Kertik qirrasi uzunligi nol');
    if(along>len+1e-9)throw new RangeError('Kertik masofasi qirra uzunligidan oshib ketdi');
    var sign=polygonArea(points)>0?1:-1,dx=(b.x-a.x)/len,dy=(b.y-a.y)/len;
    var at=point(a.x+dx*Math.min(along,len),a.y+dy*Math.min(along,len));
    var inward=point(-dy*sign,dx*sign),end=point(at.x+inward.x*mmToCm(depthMm),at.y+inward.y*mmToCm(depthMm));
    return{edgeIndex:edgeIndex,at:at,end:end,distanceMm:distanceMm,depthMm:depthMm,unit:'cm'};
  }
  root.TCCAD={version:'0.3.0',units:'cm',point:point,distance:distance,lerp:lerp,normalize:normalize,
    lineIntersection:lineIntersection,cubic:cubic,sampleCubic:sampleCubic,flattenCubic:flattenCubic,polylineLength:polylineLength,
    bounds:bounds,offsetPolyline:offsetPolyline,offsetPolygon:offsetPolygon,polygonArea:polygonArea,polygonSelfIntersections:polygonSelfIntersections,transform:transform,path:path,cmToMm:cmToMm,mmToCm:mmToCm,roundMm:roundMm,pointMm:pointMm,angleDeg:angleDeg,cubicLength:cubicLength,segmentLength:segmentLength,formatMm:formatMm,seamAllowance:seamAllowance,notchGeometry:notchGeometry};
})(typeof window!=='undefined'?window:globalThis);
