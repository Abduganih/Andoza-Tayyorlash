/* Conservative marker layout: rectangular envelopes guarantee no overlap; not true polygon nesting. Units: cm. */
(function(root){
'use strict';
function finite(v,n){if(!Number.isFinite(v))throw new TypeError((n||'Qiymat')+' son bo‘lishi kerak');return v;}
function dist(a,b){return Math.hypot(b.x-a.x,b.y-a.y);}
function cubic(a,b,c,d,t){var u=1-t;return{x:u*u*u*a.x+3*u*u*t*b.x+3*u*t*t*c.x+t*t*t*d.x,y:u*u*u*a.y+3*u*u*t*b.y+3*u*t*t*c.y+t*t*t*d.y};}
function flatten(part,steps){steps=steps||16;var pts=[];part.contour.forEach(function(s,i){if(i===0)pts.push({x:s.a.x,y:s.a.y});if(s.type==='line')pts.push({x:s.b.x,y:s.b.y});else if(s.type==='cubic')for(var k=1;k<=steps;k++)pts.push(cubic(s.a,s.c1,s.c2,s.b,k/steps));else throw new TypeError('Kontur segmenti tanilmadi');});if(pts.length>1&&dist(pts[0],pts[pts.length-1])<1e-7)pts.pop();if(pts.length<3)throw new Error('Detal yopiq kontur emas: '+part.name);return pts;}
function bounds(points){var xs=points.map(p=>p.x),ys=points.map(p=>p.y);return{minX:Math.min.apply(null,xs),minY:Math.min.apply(null,ys),maxX:Math.max.apply(null,xs),maxY:Math.max.apply(null,ys)};}
function prepare(parts,opts){var items=[];parts.forEach(function(p){var qty=Math.max(1,Math.floor(p.quantity||1));for(var i=0;i<qty;i++){var poly=flatten(p,opts.curveSteps),b=bounds(poly),allowance=opts.includeAllowance?(p.allowance||0):0;items.push({id:p.id+'-'+(i+1),partId:p.id,name:p.name,copy:i+1,polygon:poly,bounds:b,w:b.maxX-b.minX+2*allowance,h:b.maxY-b.minY+2*allowance,allowance:allowance,grainline:!!p.grainline,canRotate:opts.allowRotate&&!p.grainline});}});return items;}
function pack(parts,options){
 options=options||{};var width=finite(options.fabricWidth,'Mato eni'),gap=finite(options.gap===undefined?0.5:options.gap,'Detal oralig‘i'),margin=finite(options.margin===undefined?1:options.margin,'Chekka masofa');
 if(width<=2*margin||gap<0||margin<0)throw new RangeError('Mato eni yoki oraliq qiymati noto‘g‘ri');
 var usable=width-2*margin,items=prepare(parts,{includeAllowance:!!options.includeAllowance,allowRotate:!!options.allowRotate,curveSteps:options.curveSteps||20});
 items.forEach(function(it){if(it.w>usable&&it.h>usable)throw new Error(it.name+' detali mato eniga sig‘maydi');});
 items.sort(function(a,b){return Math.max(b.w,b.h)-Math.max(a.w,a.h)||b.w*b.h-a.w*a.h;});
 var x=margin,y=margin,rowH=0,placements=[];
 items.forEach(function(it){var orientations=[{w:it.w,h:it.h,rot:0}];if(it.canRotate&&Math.abs(it.w-it.h)>1e-7)orientations.push({w:it.h,h:it.w,rot:90});var choice=null;
 orientations.forEach(function(o){if(o.w>usable)return;var nx=x,ny=y,rh=rowH;if(nx+o.w>width-margin+1e-7){nx=margin;ny=y+rowH+gap;rh=0;}if(!choice||ny+o.h<choice.y+choice.h)choice={x:nx,y:ny,w:o.w,h:o.h,rot:o.rot,rowH:rh};});
 if(!choice)throw new Error(it.name+' detali mato eniga joylashmadi');
 x=choice.x+choice.w+gap;y=choice.y;rowH=Math.max(choice.rowH,choice.h);
 placements.push({id:it.id,partId:it.partId,name:it.name,copy:it.copy,x:choice.x,y:choice.y,width:choice.w,height:choice.h,rotation:choice.rot,sourceBounds:it.bounds,polygon:it.polygon,allowance:it.allowance});
 });
 var length=items.length?y+rowH+margin:0,area=width*length,partArea=items.reduce(function(sum,it){return sum+(it.w*it.h);},0);
 return{fabricWidth:width,length:length,area:area,usedArea:partArea,efficiency:area?partArea/area:0,placements:placements,method:'shelf-bounding-box',warning:'Joylashtirish xavfsiz to‘rtburchak chegaralar bilan bajarildi. Bu haqiqiy poligon nesting emas; mato sarfi konservativ hisoblanadi.'};
}
function svg(result){var w=result.fabricWidth,h=Math.max(result.length,1),s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="'+(w*10)+'mm" height="'+(h*10)+'mm"><rect x="0" y="0" width="'+w+'" height="'+h+'" fill="#fff" stroke="#222" stroke-width=".08"/>';
result.placements.forEach(function(p,i){var color=['#2563eb','#0891b2','#059669','#d97706','#dc2626','#9333ea'][i%6],b=p.sourceBounds,pad=p.allowance||0,pts=p.polygon.map(function(q){var xx=q.x-b.minX,yy=q.y-b.minY;if(p.rotation===90)return{x:p.x+pad+(b.maxY-b.minY-yy),y:p.y+pad+xx};return{x:p.x+pad+xx,y:p.y+pad+yy};}),d=pts.map(function(q,j){return(j?'L':'M')+q.x.toFixed(3)+','+q.y.toFixed(3);}).join(' ')+' Z';s+='<path d="'+d+'" fill="'+color+'" fill-opacity=".08" stroke="'+color+'" stroke-width=".06"/><text x="'+(p.x+.15)+'" y="'+(p.y+.4)+'" font-size=".35" fill="'+color+'">'+String(p.name).replace(/[&<>"]/g,'')+' '+p.copy+'</text>';});return s+'</svg>';}
root.TCMarker={flatten:flatten,bounds:bounds,pack:pack,toSvg:svg};
})(typeof window!=='undefined'?window:globalThis);
