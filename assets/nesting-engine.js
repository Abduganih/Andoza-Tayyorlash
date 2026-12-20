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
function rotatePolygon(poly,angle){
 if(!Array.isArray(poly)||poly.length<3||!finite(Number(angle)))throw new Error('Burish uchun kontur va burchak noto‘g‘ri');
 var cx=poly.reduce(function(v,p){return v+p.x;},0)/poly.length,cy=poly.reduce(function(v,p){return v+p.y;},0)/poly.length,rad=Number(angle)*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad);
 return poly.map(function(p){var x=p.x-cx,y=p.y-cy;return{x:cx+x*c-y*s,y:cy+x*s+y*c};});
}
function nest(pieces,fabricWidth,options){
 options=options||{};
 var width=Number(fabricWidth),gap=Number(options.gap===undefined?5:options.gap),
 step=Number(options.step===undefined?10:options.step),maxLength=Number(options.maxLength||20000),angleStep=Number(options.angleStep===undefined?90:options.angleStep),
 marginLeft=Number(options.marginLeftMm===undefined?0:options.marginLeftMm),marginRight=Number(options.marginRightMm===undefined?0:options.marginRightMm),
 marginStart=Number(options.marginStartMm===undefined?0:options.marginStartMm),marginEnd=Number(options.marginEndMm===undefined?0:options.marginEndMm),
 usableWidth=width-marginLeft-marginRight,usableLength=maxLength-marginStart-marginEnd;
 if(!finite(width)||width<=0||!finite(gap)||gap<0||!finite(step)||step<=0||!finite(maxLength)||maxLength<=0||!Number.isInteger(angleStep)||angleStep<1||angleStep>360||360%angleStep!==0||![marginLeft,marginRight,marginStart,marginEnd].every(function(v){return finite(v)&&v>=0;})||usableWidth<=0||usableLength<=0)throw new Error('Mato eni, oraliq, qadam, uzunlik yoki chet zaxiralarini tekshiring');
 if(!Array.isArray(pieces)||!pieces.length)throw new Error('Marker detallari kiritilmagan');
 var items=[];
 pieces.forEach(function(piece){
  var raw=clean(piece.contour),rawBounds=bounds(raw),poly=normalize(raw),qty=Number(piece.quantity===undefined?1:piece.quantity);
  var grain=piece.grainline&&typeof piece.grainline==='object'?{a:{x:Number(piece.grainline.a.x)-rawBounds.minX,y:Number(piece.grainline.a.y)-rawBounds.minY},b:{x:Number(piece.grainline.b.x)-rawBounds.minX,y:Number(piece.grainline.b.y)-rawBounds.minY}}:null;
  var notches=Array.isArray(piece.notches)?piece.notches.map(function(n){return{x:Number(n.x)-rawBounds.minX,y:Number(n.y)-rawBounds.minY,angle:Number(n.angle)||0};}):[];
  if(grain&&(!finite(grain.a.x)||!finite(grain.a.y)||!finite(grain.b.x)||!finite(grain.b.y)))throw new Error('Tanda chizig‘i koordinatasi noto‘g‘ri');
  if(notches.some(function(n){return !finite(n.x)||!finite(n.y);}))throw new Error('Kertik koordinatasi noto‘g‘ri');
  if(!Number.isInteger(qty)||qty<1||qty>500)throw new Error('Detal miqdori 1–500 oralig‘idagi butun son bo‘lsin');
  var napped=piece.nap===true||piece.nap==='one-way';
  var plaidSpec=null;if(piece.plaid!==undefined&&piece.plaid!==null){var pl=piece.plaid;if(typeof pl!=='object'||!finite(Number(pl.repeatX))||Number(pl.repeatX)<=0||(pl.repeatY!==undefined&&(!finite(Number(pl.repeatY))||Number(pl.repeatY)<=0)))throw new Error('Ekran (plaid) qadami musbat mm bo‘lishi kerak');var anc=pl.anchor||{x:0,y:0};if(!finite(Number(anc.x))||!finite(Number(anc.y)))throw new Error('Ekran tayanch nuqtasi noto‘g‘ri');plaidSpec={rx:Number(pl.repeatX),ry:pl.repeatY===undefined?null:Number(pl.repeatY),ax:Number(anc.x)-rawBounds.minX,ay:Number(anc.y)-rawBounds.minY};}
  var foldLeft=false;if(piece.fold!==undefined&&piece.fold!==null&&piece.fold!=='none'){if(piece.fold!=='left')throw new Error('Bukilish (fold) faqat left bo‘lishi mumkin');foldLeft=true;}
  if(piece.nap!==undefined&&piece.nap!==null&&piece.nap!==false&&piece.nap!==true&&piece.nap!=='none'&&piece.nap!=='one-way')throw new Error('Tuk yo‘nalishi faqat none yoki one-way bo‘lishi mumkin');
  for(var k=0;k<qty;k++)items.push({name:String(piece.name||'Detal'),code:String(piece.code||''),pieceId:String(piece.pieceId||piece.id||''),category:String(piece.category||'other'),size:String(piece.size||''),material:String(piece.material||''),symmetric:piece.symmetric===true,mirrorPairId:String(piece.mirrorPairId||''),seamAllowanceMm:piece.seamAllowanceMm===null||piece.seamAllowanceMm===undefined?null:Number(piece.seamAllowanceMm),poly:poly,grain:grain,notches:notches,napped:napped,plaid:plaidSpec,fold:foldLeft,rotate:piece.grainline!=='fixed'&&piece.allowRotate!==false&&!napped&&!plaidSpec&&!foldLeft});
 });
 function plaidFoldOk(item,pos,b){
  if(item.fold&&Math.abs(b.minX)>1e-7)return false;
  if(item.plaid){var qx=(pos.x+item.plaid.ax)/item.plaid.rx;if(Math.abs(qx-Math.round(qx))>1e-6)return false;if(item.plaid.ry){var qy=(pos.y+item.plaid.ay)/item.plaid.ry;if(Math.abs(qy-Math.round(qy))>1e-6)return false;}}
  return true;
}
items.sort(function(a,b){
  var aa=bounds(a.poly),bb=bounds(b.poly);
  return((bb.maxX-bb.minX)*(bb.maxY-bb.minY))-((aa.maxX-aa.minX)*(aa.maxY-aa.minY));
 });
 var placed=[],usedLength=0,totalArea=0,candidateChecks=0,totalVertexCandidateCount=0,rotationAnglesTried={};
 function uniqueSorted(values){
  var seen={};return values.filter(function(v){var k=String(Math.round(v*1e6)/1e6);if(seen[k])return false;seen[k]=true;return true;}).sort(function(a,b){return a-b;});
 }
 items.forEach(function(item){
  var angles=item.rotate?Array.from({length:360/angleStep},function(_,i){return i*angleStep;}):[0],variants=angles.map(function(angle){rotationAnglesTried[angle]=true;
   var rad=angle*Math.PI/180,c=Math.cos(rad),sn=Math.sin(rad);
   var rotated=item.poly.map(function(p){return{x:p.x*c-p.y*sn,y:p.x*sn+p.y*c};});
   var rb=bounds(rotated),mapMeta=function(q){return{x:q.x*c-q.y*sn-rb.minX,y:q.x*sn+q.y*c-rb.minY};};
   return{angle:angle,poly:normalize(rotated),grain:item.grain?{a:mapMeta(item.grain.a),b:mapMeta(item.grain.b)}:null,notches:item.notches.map(function(n){var q=mapMeta(n);return{x:q.x,y:q.y,angle:n.angle+angle*Math.PI/180};})};
  });
  // Vertex-alignment candidate search: align candidate vertices with placed
  // vertices and their gap-offset neighbours, then rank bottom-left first.
  // This explores concave pockets more effectively than bounds-only corners.
  var chosen=null;
  variants.some(function(v){
   var xs=[0],ys=[0];
   placed.forEach(function(old){
    old.contour.forEach(function(q){
     xs.push(q.x-gap,q.x,q.x+gap);
     ys.push(q.y-gap,q.y,q.y+gap);
    });
    xs.push(old.bounds.maxX+gap);ys.push(old.bounds.maxY+gap);
   });
   if(item.plaid){for(var kx=0;kx*item.plaid.rx<=usableWidth+item.plaid.rx;kx++)xs.push(kx*item.plaid.rx-item.plaid.ax);if(item.plaid.ry){for(var ky=0;ky*item.plaid.ry<=usableLength+item.plaid.ry;ky++)ys.push(ky*item.plaid.ry-item.plaid.ay);}}
   xs=uniqueSorted(xs);ys=uniqueSorted(ys);
   var candidates=[];
   ys.forEach(function(y){xs.forEach(function(x){candidates.push({x:x,y:y});});});
   candidates.sort(function(a,b){return a.y-b.y||a.x-b.x;});
   for(var ci=0;ci<candidates.length;ci++){
    var pos=candidates[ci];totalVertexCandidateCount++;candidateChecks++;
    var poly=v.poly.map(function(p){return{x:p.x+pos.x,y:p.y+pos.y};}),b=bounds(poly);
    if(b.minX< -1e-7||b.minY< -1e-7||b.maxX>usableWidth+1e-7||b.maxY>usableLength+1e-7)continue;
    if(!plaidFoldOk(item,pos,b))continue;
    var clear=placed.every(function(old){return !overlap(poly,old.contour)&&polygonDistance(poly,old.contour)>=gap-1e-7;});
    if(clear){chosen={name:item.name,code:item.code,pieceId:item.pieceId,category:item.category,size:item.size,material:item.material,symmetric:item.symmetric,napped:item.napped,plaidRepeat:item.plaid?{x:item.plaid.rx,y:item.plaid.ry}:null,fold:item.fold?'left':null,mirrorPairId:item.mirrorPairId,seamAllowanceMm:item.seamAllowanceMm,x:pos.x,y:pos.y,rotation:v.angle,contour:poly,bounds:b,grainline:v.grain?{a:{x:v.grain.a.x+pos.x,y:v.grain.a.y+pos.y},b:{x:v.grain.b.x+pos.x,y:v.grain.b.y+pos.y}}:null,notches:v.notches.map(function(n){return{x:n.x+pos.x,y:n.y+pos.y,angle:n.angle};})};return true;}
   }
   return false;
  });
  if(!chosen){
   // Fallback to a bounded grid scan when candidate corners cannot fit a concave gap.
   for(var y=0;y<=usableLength&&!chosen;y+=step){
    for(var x=0;x<=usableWidth&&!chosen;x+=step){
     variants.some(function(v){
      candidateChecks++;
      var poly=v.poly.map(function(p){return{x:p.x+x,y:p.y+y};}),b=bounds(poly);
      if(b.maxX>usableWidth+1e-7||b.maxY>usableLength+1e-7)return false;
      if(!plaidFoldOk(item,{x:x,y:y},b))return false;
      var clear=placed.every(function(old){return !overlap(poly,old.contour)&&polygonDistance(poly,old.contour)>=gap-1e-7;});
      if(clear){chosen={name:item.name,code:item.code,pieceId:item.pieceId,category:item.category,size:item.size,material:item.material,symmetric:item.symmetric,napped:item.napped,plaidRepeat:item.plaid?{x:item.plaid.rx,y:item.plaid.ry}:null,fold:item.fold?'left':null,mirrorPairId:item.mirrorPairId,seamAllowanceMm:item.seamAllowanceMm,x:x,y:y,rotation:v.angle,contour:poly,bounds:b};return true;}
      return false;
     });
    }
   }
  }
  if(!chosen)throw new Error(item.name+' detalini '+maxLength+' mm qidiruv uzunligida joylashtirib bo‘lmadi');
  // Shift every placed geometry into the usable fabric window after marker search.
  chosen.x+=marginLeft;chosen.y+=marginStart;
  chosen.contour=chosen.contour.map(function(q){return{x:q.x+marginLeft,y:q.y+marginStart};});
  chosen.bounds={minX:chosen.bounds.minX+marginLeft,minY:chosen.bounds.minY+marginStart,maxX:chosen.bounds.maxX+marginLeft,maxY:chosen.bounds.maxY+marginStart};
  if(chosen.grainline){chosen.grainline.a.x+=marginLeft;chosen.grainline.a.y+=marginStart;chosen.grainline.b.x+=marginLeft;chosen.grainline.b.y+=marginStart;}
  chosen.notches=(chosen.notches||[]).map(function(n){return{x:n.x+marginLeft,y:n.y+marginStart,angle:n.angle};});
  placed.push(chosen);
  var pieceTwiceArea=0,p=item.poly;
  for(var i=0;i<p.length;i++){var a=p[i],b=p[(i+1)%p.length];pieceTwiceArea+=a.x*b.y-b.x*a.y;}
  totalArea+=Math.abs(pieceTwiceArea)/2;
  usedLength=Math.max(usedLength,chosen.bounds.maxY);
 });
 usedLength=usedLength+marginEnd;
 var fabricArea=width*usedLength;
 return{
  placements:placed.map(function(p){return{name:p.name,code:p.code,pieceId:p.pieceId,category:p.category,size:p.size,material:p.material,symmetric:p.symmetric,napped:p.napped,plaidRepeat:p.plaidRepeat,fold:p.fold,mirrorPairId:p.mirrorPairId,seamAllowanceMm:p.seamAllowanceMm,x:p.x,y:p.y,rotation:p.rotation,contour:p.contour,grainline:p.grainline,notches:p.notches};}),
  fabricWidth:width,length:usedLength,pieceCount:placed.length,area:totalArea,fabricArea:fabricArea,
  margins:{left:marginLeft,right:marginRight,start:marginStart,end:marginEnd,usableWidth:usableWidth,usableLength:usableLength},
  utilization:fabricArea?totalArea/fabricArea*100:0,waste:fabricArea?100-totalArea/fabricArea*100:0,
  candidateChecks:candidateChecks,vertexCandidateCount:totalVertexCandidateCount,rotationStep:angleStep,rotationAnglesTried:Object.keys(rotationAnglesTried).map(Number).sort(function(a,b){return a-b;}),
  method:'Kontur va uch nuqta moslashtirishli bottom-left qidiruvi, panjara fallback; sanoat optimal nesting emas'
 };
}
function exportMarkerSvg(result){
 if(!result||!Array.isArray(result.placements)||!finite(Number(result.fabricWidth))||!finite(Number(result.length))||result.fabricWidth<=0||result.length<=0)throw new Error('Marker SVG eksporti uchun hisoblangan natija kerak');
 var width=Number(result.fabricWidth),height=Number(result.length),parts=[];
 parts.push('<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'mm" height="'+height+'mm" viewBox="0 0 '+width+' '+height+'">');
 parts.push('<title>TikuvCAD marker · '+result.placements.length+' detal</title>');
 parts.push('<rect x="0" y="0" width="'+width+'" height="'+height+'" fill="none" stroke="#777" stroke-width="0.5"/>');
 result.placements.forEach(function(pl,index){
  if(!Array.isArray(pl.contour)||pl.contour.length<3)throw new Error('Marker ichida yaroqsiz detal konturi bor: '+(pl.name||index+1));
  var points=pl.contour.map(function(q){if(!q||!finite(q.x)||!finite(q.y))throw new Error('Eksport koordinatasi noto‘g‘ri');return q.x.toFixed(3)+','+q.y.toFixed(3);}).join(' ');
  var safe=String(pl.name||('Detal '+(index+1))).replace(/[&<>"']/g,function(c){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]);});
  parts.push('<polygon points="'+points+'" fill="none" stroke="#111" stroke-width="0.6"/>');
  var b=bounds(pl.contour),cx=(b.minX+b.maxX)/2,cy=(b.minY+b.maxY)/2;
  parts.push('<text x="'+cx.toFixed(3)+'" y="'+cy.toFixed(3)+'" font-size="8" text-anchor="middle" fill="#111">'+safe+'</text>');
  parts.push('<text x="'+(b.minX+2).toFixed(3)+'" y="'+(b.minY+10).toFixed(3)+'" font-size="5" fill="#555">R'+(pl.rotation||0)+'°</text>');
 });
 parts.push('</svg>');return parts.join('');
}
function exportMarkerDxf(result){
 if(!result||!Array.isArray(result.placements)||!finite(Number(result.fabricWidth))||!finite(Number(result.length))||result.fabricWidth<=0||result.length<=0)throw new Error('Marker DXF eksporti uchun hisoblangan natija kerak');
 var width=Number(result.fabricWidth),height=Number(result.length),out=[];
 function pair(c,v){out.push(String(c),String(v));}
 function polyline(points,layer,closed){pair(0,'LWPOLYLINE');pair(100,'AcDbEntity');pair(8,layer);pair(100,'AcDbPolyline');pair(90,points.length);pair(70,closed?1:0);points.forEach(function(p){if(!p||!finite(p.x)||!finite(p.y))throw new Error('DXF marker koordinatasi noto‘g‘ri');pair(10,Number(p.x.toFixed(4)));pair(20,Number(p.y.toFixed(4)));});}
 function line(a,b,layer){if(!a||!b||!finite(a.x)||!finite(a.y)||!finite(b.x)||!finite(b.y))throw new Error('DXF chiziq koordinatasi noto‘g‘ri');pair(0,'LINE');pair(100,'AcDbEntity');pair(8,layer);pair(100,'AcDbLine');pair(10,a.x);pair(20,a.y);pair(30,0);pair(11,b.x);pair(21,b.y);pair(31,0);}
 function text(label,p,height,layer){pair(0,'TEXT');pair(100,'AcDbEntity');pair(8,layer);pair(100,'AcDbText');pair(10,p.x);pair(20,p.y);pair(30,0);pair(40,height);pair(1,String(label).replace(/[\r\n]/g,' ').slice(0,240));pair(100,'AcDbText');pair(7,'STANDARD');}
 out.push('0','SECTION','2','HEADER','9','$ACADVER','1','AC1015','9','$INSUNITS','70','4','9','$MEASUREMENT','70','1','0','ENDSEC');
 out.push('0','SECTION','2','TABLES','0','TABLE','2','LAYER','70','5');
 [['MATO',8],['KONTUR',7],['TANDA',5],['KERTIK',1],['YORLIQ',3]].forEach(function(l){out.push('0','LAYER','100','AcDbSymbolTableRecord','100','AcDbLayerTableRecord','2',l[0],'70','0','62',String(l[1]),'6','CONTINUOUS');});
 out.push('0','ENDTAB','0','ENDSEC','0','SECTION','2','ENTITIES');
 polyline([{x:0,y:0},{x:width,y:0},{x:width,y:height},{x:0,y:height}],'MATO',true);
 result.placements.forEach(function(pl,i){if(!Array.isArray(pl.contour)||pl.contour.length<3)throw new Error('Marker konturi noto‘g‘ri: '+(pl.name||i+1));polyline(pl.contour,'KONTUR',true);var b=bounds(pl.contour);if(pl.grainline)line(pl.grainline.a,pl.grainline.b,'TANDA');(pl.notches||[]).forEach(function(n){var dx=Math.cos(n.angle||0)*2.5,dy=Math.sin(n.angle||0)*2.5;line({x:n.x-dy,y:n.y+dx},{x:n.x+dy,y:n.y-dx},'KERTIK');});text(String(pl.name||('Detal '+(i+1)))+' R'+(pl.rotation||0)+'deg',{x:(b.minX+b.maxX)/2,y:(b.minY+b.maxY)/2},8,'YORLIQ');});
 out.push('0','ENDSEC','0','EOF');return out.join('\r\n')+'\r\n';
}
root.TikuvCADNesting={nest:nest,validateContour:clean,polygonDistance:polygonDistance,overlap:overlap,rotatePolygon:rotatePolygon,bounds:bounds,exportMarkerSvg:exportMarkerSvg,exportMarkerDxf:exportMarkerDxf};
if(typeof module!=='undefined'&&module.exports)module.exports=root.TikuvCADNesting;
})(typeof window!=='undefined'?window:globalThis);
