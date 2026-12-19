/* TikuvCAD contour-aware marker planner. Coordinates in mm; approximate grid search, not industrial optimal nesting. */
(function(root){
'use strict';
function finite(n){return typeof n==='number'&&Number.isFinite(n);}
function clean(poly){
 if(!Array.isArray(poly)||poly.length<3)throw new Error('Har bir detal konturi kamida 3 nuqtali bo‘lsin');
 var p=poly.map(function(v){if(!v||!finite(v.x)||!finite(v.y))throw new Error('Kontur koordinatasi noto‘g‘ri');return{x:v.x,y:v.y};});
 if(Math.hypot(p[0].x-p[p.length-1].x,p[0].y-p[p.length-1].y)<1e-7)p.pop();
 if(p.length<3)throw new Error('Konturda nuqta yetarli emas');
 var area=0;for(var i=0;i<p.length;i++){var a=p[i],b=p[(i+1)%p.length];if(Math.hypot(a.x-b.x,a.y-b.y)<1e-7)throw new Error('Konturda nol uzunlikdagi qirra bor');area+=a.x*b.y-b.x*a.y;}
 if(Math.abs(area)<1e-7)throw new Error('Kontur yuzi nol');
 for(var x=0;x<p.length;x++)for(var y=x+1;y<p.length;y++){if(y===x+1||(x===0&&y===p.length-1))continue;if(intersects(p[x],p[(x+1)%p.length],p[y],p[(y+1)%p.length]))throw new Error('Kontur o‘zini kesib o‘tmoqda');}
 return p;
}
function cross(a,b,c){return(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);}
function onSeg(a,b,p){return Math.abs(cross(a,b,p))<1e-7&&p.x>=Math.min(a.x,b.x)-1e-7&&p.x<=Math.max(a.x,b.x)+1e-7&&p.y>=Math.min(a.y,b.y)-1e-7&&p.y<=Math.max(a.y,b.y)+1e-7;}
function intersects(a,b,c,d){var ab1=cross(a,b,c),ab2=cross(a,b,d),cd1=cross(c,d,a),cd2=cross(c,d,b);if(((ab1>0&&ab2<0)||(ab1<0&&ab2>0))&&((cd1>0&&cd2<0)||(cd1<0&&cd2>0)))return true;return(Math.abs(ab1)<1e-7&&onSeg(a,b,c))||(Math.abs(ab2)<1e-7&&onSeg(a,b,d))||(Math.abs(cd1)<1e-7&&onSeg(c,d,a))||(Math.abs(cd2)<1e-7&&onSeg(c,d,b));}
function strictInside(p,poly){var c=false;for(var i=0,j=poly.length-1;i<poly.length;j=i++){var a=poly[i],b=poly[j];if(((a.y>p.y)!==(b.y>p.y))&&(p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x))c=!c;}return c;}
function overlap(a,b){for(var i=0;i<a.length;i++)for(var j=0;j<b.length;j++)if(intersects(a[i],a[(i+1)%a.length],b[j],b[(j+1)%b.length])){var p=a[i],q=a[(i+1)%a.length],r=b[j],s=b[(j+1)%b.length];if(Math.abs(cross(p,q,r))>1e-7||Math.abs(cross(p,q,s))>1e-7)return true;}return strictInside(a[0],b)||strictInside(b[0],a);}
function inside(p,poly){var c=false;for(var i=0,j=poly.length-1;i<poly.length;j=i++){var a=poly[i],b=poly[j];if(onSeg(a,b,p))return true;if(((a.y>p.y)!==(b.y>p.y))&&(p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x))c=!c;}return c;}
function segDist(p,a,b){var dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/l)):0;return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);}
function polygonDistance(a,b){if(a.some(function(p){return inside(p,b);})||b.some(function(p){return inside(p,a);}))return 0;var best=Infinity;for(var i=0;i<a.length;i++)for(var j=0;j<b.length;j++){var a1=a[i],a2=a[(i+1)%a.length],b1=b[j],b2=b[(j+1)%b.length];if(intersects(a1,a2,b1,b2))return 0;best=Math.min(best,segDist(a1,b1,b2),segDist(a2,b1,b2),segDist(b1,a1,a2),segDist(b2,a1,a2));}return best;}
function transform(poly,rot,x,y){var rad=rot*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad);return poly.map(function(p){return{x:p.x*c-p.y*s+x,y:p.x*s+p.y*c+y};});}
function bounds(p){var xs=p.map(function(v){return v.x;}),ys=p.map(function(v){return v.y;});return{minX:Math.min.apply(null,xs),maxX:Math.max.apply(null,xs),minY:Math.min.apply(null,ys),maxY:Math.max.apply(null,ys)};}
function normalize(poly){var b=bounds(poly);return poly.map(function(p){return{x:p.x-b.minX,y:p.y-b.minY};});}
function nest(pieces,fabricWidth,options){
 options=options||{};var width=Number(fabricWidth),gap=Number(options.gap===undefined?5:options.gap),step=Number(options.step===undefined?10:options.step),maxLength=Number(options.maxLength||20000);
 if(!finite(width)||width<=0||!finite(gap)||gap<0||!finite(step)||step<=0||!finite(maxLength)||maxLength<=0)throw new Error('Mato eni, oraliq, qadam va uzunlikni tekshiring');
 if(!Array.isArray(pieces)||!pieces.length)throw new Error('Marker detallari kiritilmagan');
 var items=[];pieces.forEach(function(piece){var poly=normalize(clean(piece.contour)),qty=Number(piece.quantity===undefined?1:piece.quantity);if(!Number.isInteger(qty)||qty<1||qty>500)throw new Error('Detal miqdori 1–500 oralig‘idagi butun son bo‘lsin');for(var k=0;k<qty;k++)items.push({name:String(piece.name||'Detal'),poly:poly,rotate:piece.grainline!=='fixed'&&piece.allowRotate!==false});});
 items.sort(function(a,b){var aa=bounds(a.poly),bb=bounds(b.poly);return(bb.maxX-bb.minX)*(bb.maxY-bb.minY)-(aa.maxX-aa.minX)*(aa.maxY-aa.minY);});
 var placed=[],usedLength=0,totalArea=0;
 items.forEach(function(item){
  var variants=[0];if(item.rotate)variants.push(180);
  var chosen=null;
  for(var y=0;y<=maxLength&&!chosen;y+=step){
   for(var x=0;x<=width&&!chosen;x+=step){
    variants.forEach(function(rot){if(chosen)return;var poly=transform(item.poly,rot,x,y),b=bounds(poly);if(b.minX< -1e-7||b.minY< -1e-7||b.maxX>width+1e-7||b.maxY>maxLength)return;
     var clear=placed.every(function(old){var d=polygonDistance(poly,old.contour);return !overlap(poly,old.contour)&&d>=gap-1e-7;});
     if(clear)chosen={name:item.name,x:x,y:y,rotation:rot,contour:poly,bounds:b};
    });
   }
  }
  if(!chosen)throw new Error(item.name+' detalini '+maxLength+' mm qidiruv uzunligida joylashtirib bo‘lmadi');
  placed.push(chosen);var p=item.poly;for(var i=0;i<p.length;i++){var a=p[i],b=p[(i+1)%p.length];totalArea+=a.x*b.y-b.x*a.y;}usedLength=Math.max(usedLength,chosen.bounds.maxY);
 });
 totalArea=Math.abs(totalArea/2);var fabricArea=width*usedLength;
 return{placements:placed.map(function(p){return{name:p.name,x:p.x,y:p.y,rotation:p.rotation,contour:p.contour};}),fabricWidth:width,length:usedLength,pieceCount:placed.length,area:totalArea,fabricArea:fabricArea,utilization:fabricArea?totalArea/fabricArea*100:0,waste:fabricArea?100-totalArea/fabricArea*100:0,method:'Kontur bo‘yicha tekshiruvli, panjara-qadamli taxminiy joylashtirish; optimal sanoat nesting emas'};
}
root.TikuvCADNesting={nest:nest,validateContour:clean,polygonDistance:polygonDistance,overlap:overlap};
if(typeof module!=='undefined'&&module.exports)module.exports=root.TikuvCADNesting;
})(typeof window!=='undefined'?window:globalThis);
