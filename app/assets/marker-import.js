/* Import current generated SVG pattern outlines into a marker document.
 * Imported contours are prototypes: seam allowance, grain direction and cut-on-fold
 * metadata are not inferred from a drawing unless explicitly supplied.
 */
(function(root){
'use strict';
function attr(tag,name){var m=tag.match(new RegExp('\\\\b'+name+'="([^"]*)"'));return m?m[1]:null;}
function fromSvg(svgText,options){
 options=options||{};
 if(typeof svgText!=='string'||!svgText.trim())throw new TypeError('SVG chizma matni bo‘sh');
 if(!root.TikuvCADDxf||!root.TikuvCADDxf.parsePath)throw new Error('SVG geometriya parseri yuklanmagan');
 if(!root.TCPatternDocument||!root.TCCAD)throw new Error('Andoza hujjati yoki CAD geometriyasi yuklanmagan');
 var tags=svgText.match(/<path\\b[^>]*>/g)||[],edges=tags.filter(function(tag){return (attr(tag,'class')||'').split(/\\s+/).indexOf('edge')>=0;});
 if(!edges.length)throw new Error('SVG ichida yopiq edge konturlari topilmadi');
 var doc=root.TCPatternDocument.create({name:options.name||'Joriy chizma marker importi',category:'SVG import',baseSize:options.baseSize||null});
 edges.forEach(function(tag,index){
  var d=attr(tag,'d');if(!d)throw new Error((index+1)+'-detal: SVG path geometriyasi yo‘q');
  var parsed=root.TikuvCADDxf.parsePath(d,48);
  if(!parsed.closed||!Array.isArray(parsed.points)||parsed.points.length<3)throw new Error((index+1)+'-detal: kontur yopiq bo‘lishi va kamida 3 nuqtaga ega bo‘lishi kerak');
  var pts=parsed.points.map(function(p){return{x:p[0],y:p[1]};});
  if(Math.hypot(pts[0].x-pts[pts.length-1].x,pts[0].y-pts[pts.length-1].y)<1e-8)pts.pop();
  if(pts.length<3)throw new Error((index+1)+'-detal: kontur nuqtalari yetarli emas');
  if(root.TCCAD.polygonSelfIntersections(pts).length)throw new Error((index+1)+'-detal: kontur o‘zini kesib o‘tadi');
  var area=0;for(var i=0;i<pts.length;i++){var a=pts[i],b=pts[(i+1)%pts.length];area+=a.x*b.y-b.x*a.y;}
  if(Math.abs(area)<1e-8)throw new Error((index+1)+'-detal: kontur yuzasi nol');
  var contour=[];for(var j=0;j<pts.length;j++)contour.push({type:'line',a:pts[j],b:pts[(j+1)%pts.length]});
  doc.addPart({id:'svg-part-'+(index+1),name:'Detal '+(index+1),quantity:1,allowance:0,contour:contour,notches:[],grainline:null});
 });
 var check=doc.validate();if(!check.valid)throw new Error(check.errors.join('; '));
 return{document:doc,parts:doc.parts.length,source:'generated-svg',productionReady:false,warnings:['Chok haqi 0 sm qilib import qilindi: asl chizmada chok haqi alohida tasdiqlanmagan.','Tanda ipi, buklama chizig‘i va kertiklar avtomatik taxmin qilinmadi.','Ishlab chiqarishdan oldin har bir detalning yo‘nalishi va chok haqi belgilanib tekshirilsin.']};
}
root.TCMarkerImport={fromSvg:fromSvg};
})(typeof window!=='undefined'?window:globalThis);
