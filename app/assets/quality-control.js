/* Garment pattern quality audit — advisory checks, millimetres */
(function(root){
'use strict';
function audit(items,G){
 if(!Array.isArray(items)||!G)throw new TypeError('CAD detallarini va geometriya yadrosini bering');
 var checks=[],closed=0,open=0,totalArea=0,pieces=0,ids={};
 function add(level,message){checks.push({level:level,message:message});}
 items.forEach(function(it,index){
  var label=String(it.label||it.pieceName||it.id||('Detal '+(index+1)));
  if(!it||typeof it!=='object'){add('error','Noto‘g‘ri detal yozuvi: '+(index+1));return;}
  if(it.id&&ids[it.id])add('error',label+': takrorlangan ID');if(it.id)ids[it.id]=true;
  if(it.type==='polygon'||(it.type==='bezierPath'&&it.closed)){
   pieces++;closed++;
   try{
    var pts=it.type==='polygon'?it.p:G.flattenBezierPath(it.segments,.05);
    var clean=G.cleanContourPoints(pts,.01),v=G.validatePolygon(clean);
    totalArea+=Math.abs(G.polygonArea(clean));
    add('ok',label+': yopiq kontur to‘g‘ri · '+v.perimeter.toFixed(1)+' mm perimetr · '+Math.abs(G.polygonArea(clean)).toFixed(1)+' mm² maydon');
    if(clean.length<4)add('warning',label+': kontur juda sodda; modelga mosligini tekshiring');
   }catch(e){add('error',label+': kontur xatosi — '+e.message);}
  }else if(it.type==='poly'||it.type==='line'||it.type==='curve'||it.type==='bezierPath'){open++;add('warning',label+': ochiq geometriya; marker uchun yopiq detal konturi kerak');}
 });
 if(!items.length)add('error','CAD chizmasi bo‘sh');
 if(!closed)add('error','Markerga yuborish uchun yopiq andoza konturi topilmadi');
 if(closed&&checks.every(function(c){return c.level!=='error';}))add('ok','Yopiq konturlar geometrik tekshiruvdan o‘tdi');
 add('warning','Bu avtomatik geometriya tekshiruvi. O‘lcham, chok haqi, tanda yo‘nalishi, kertik joyi va kiyib ko‘rish natijasini andazachi alohida tasdiqlashi kerak.');
 return{ready:checks.every(function(c){return c.level!=='error';}),pieces:pieces,closed:closed,open:open,totalArea:totalArea,checks:checks};
}
var api={audit:audit};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TikuvCADQuality=api;
})(typeof window!=='undefined'?window:this);
