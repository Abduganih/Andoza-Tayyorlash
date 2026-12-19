/* Garment pattern quality audit — advisory checks, millimetres */
(function(root){
'use strict';
function audit(items,G){
 if(!Array.isArray(items)||!G)throw new TypeError('CAD detallarini va geometriya yadrosini bering');
 var checks=[],closed=0,open=0,totalArea=0,pieces=0,notches=0,grainlines=0,ids={},contours=[];
 function add(level,message){checks.push({level:level,message:message});}
 function inside(p,poly){var hit=false;for(var i=0,j=poly.length-1;i<poly.length;j=i++){var a=poly[i],b=poly[j];if(((a.y>p.y)!==(b.y>p.y))&&(p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x))hit=!hit;}return hit;}
 function edgeDistance(p,poly){var best=Infinity;for(var i=0;i<poly.length;i++){var d=G.projectPoint(p,poly[i],poly[(i+1)%poly.length],true).distance;if(d<best)best=d;}return best;}
 var valid=items.filter(function(it){return it&&typeof it==='object';});
 if(valid.length!==items.length)add('error','CAD ro‘yxatida bo‘sh yoki noto‘g‘ri detal yozuvi bor');
 valid.forEach(function(it,index){
  var label=String(it.label||it.pieceName||it.id||('Detal '+(index+1)));
  if(it.id&&ids[it.id])add('error',label+': takrorlangan ID');if(it.id)ids[it.id]=true;
  if(it.type==='notch'){notches++;if(!it.p||!Number.isFinite(it.p.x)||!Number.isFinite(it.p.y))add('error',label+': kertik koordinatasi noto‘g‘ri');}
  if(it.type==='grainline'){grainlines++;if(!it.a||!it.b||!Number.isFinite(it.a.x)||!Number.isFinite(it.a.y)||!Number.isFinite(it.b.x)||!Number.isFinite(it.b.y)||G.distance(it.a,it.b)<G.EPS)add('error',label+': tanda chizig‘i noto‘g‘ri yoki uzunligi nol');}
  if(it.type==='polygon'||(it.type==='bezierPath'&&it.closed)){
   pieces++;closed++;
   try{
    var pts=it.type==='polygon'?it.p:G.flattenBezierPath(it.segments,.05);
    var clean=G.cleanContourPoints(pts,.01),v=G.validatePolygon(clean),area=Math.abs(G.polygonArea(clean));
    if(!Number.isFinite(area)||area<G.EPS)throw Error('maydon nol yoki aniqlanmagan');
    totalArea+=area;contours.push({id:it.id,name:label,points:clean});
    add('ok',label+': yopiq kontur to‘g‘ri · '+v.perimeter.toFixed(1)+' mm perimetr · '+area.toFixed(1)+' mm² maydon');
    if(clean.length<4)add('warning',label+': kontur juda sodda; modelga mosligini tekshiring');
   }catch(e){add('error',label+': kontur xatosi — '+e.message);}
  }else if(it.type==='poly'||it.type==='line'||it.type==='curve'||it.type==='bezierPath'){open++;add('warning',label+': ochiq geometriya; marker uchun yopiq detal konturi kerak');}
 });
 if(!items.length)add('error','CAD chizmasi bo‘sh');
 if(!closed)add('error','Markerga yuborish uchun yopiq andoza konturi topilmadi');
  if(closed&&!grainlines)add('warning','Tanda chizig‘i belgilanmagan. Markerga chiqarishdan oldin tanda yo‘nalishini kiriting.');
 if(closed&&!notches)add('warning','Kertik belgilanmagan. Yig‘iladigan choklar va nazorat nuqtalarini tekshiring.');
 valid.filter(function(it){return it.type==='grainline'&&it.a&&it.b&&Number.isFinite(it.a.x)&&Number.isFinite(it.a.y)&&Number.isFinite(it.b.x)&&Number.isFinite(it.b.y)&&G.distance(it.a,it.b)>=G.EPS;}).forEach(function(it){var mid={x:(it.a.x+it.b.x)/2,y:(it.a.y+it.b.y)/2};var owners=it.parentPieceId?contours.filter(function(c){return c.id===it.parentPieceId;}):contours;if(!owners.length||!owners.some(function(c){return inside(mid,c.points);}))add('warning','Tanda chizig‘i biriktirilgan detal ichida topilmadi: '+String(it.label||it.id||'tanda'));});
 valid.filter(function(it){return it.type==='notch'&&it.p&&Number.isFinite(it.p.x)&&Number.isFinite(it.p.y);}).forEach(function(it){var owners=it.parentPieceId?contours.filter(function(c){return c.id===it.parentPieceId;}):contours,nearest=Infinity;owners.forEach(function(c){nearest=Math.min(nearest,edgeDistance(it.p,c.points));});if(!owners.length||nearest>3)add('warning','Kertik biriktirilgan detal konturiga mos emas'+(Number.isFinite(nearest)?' ('+nearest.toFixed(1)+' mm)':'')+': '+String(it.label||it.id||'kertik'));});

 if(closed&&checks.every(function(c){return c.level!=='error';}))add('ok','Yopiq konturlar geometrik tekshiruvdan o‘tdi');
 add('warning','Bu avtomatik geometriya tekshiruvi. O‘lcham, chok haqi, tanda yo‘nalishi, kertik joyi va kiyib ko‘rish natijasini andazachi alohida tasdiqlashi kerak.');
 return{ready:checks.every(function(c){return c.level!=='error';}),pieces:pieces,closed:closed,open:open,notches:notches,grainlines:grainlines,totalArea:totalArea,checks:checks};
}
var api={audit:audit};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TikuvCADQuality=api;
})(typeof window!=='undefined'?window:this);
