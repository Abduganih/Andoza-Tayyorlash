/* Import current generated SVG pattern outlines into a marker document.
 * Imported contours are prototypes: seam allowance, grain direction and cut-on-fold
 * metadata are not inferred from a drawing unless explicitly supplied.
 */
(function(root){
'use strict';
function attr(tag,name){var m=tag.match(new RegExp('\\b'+name+'="([^"]*)"'));return m?m[1]:null;}
function fromSvg(svgText,options){
 options=options||{};
 if(typeof svgText!=='string'||!svgText.trim())throw new TypeError('SVG chizma matni bo‘sh');
 if(!root.TikuvCADDxf||!root.TikuvCADDxf.parsePath)throw new Error('SVG geometriya parseri yuklanmagan');
 if(!root.TCPatternDocument||!root.TCCAD)throw new Error('Andoza hujjati yoki CAD geometriyasi yuklanmagan');
 var allowanceMatch=svgText.match(/data-allowance-cm="([^"]+)"/),allowance=allowanceMatch?Number(allowanceMatch[1]):0;
 if(!Number.isFinite(allowance)||allowance<0)throw new Error('SVG chok haqi qiymati noto‘g‘ri');
 var groups=svgText.match(/<g data-piece="[^"]+"[^>]*>[\s\S]*?<\/g>/g)||[];
 if(!groups.length){
  var legacy=svgText.match(/<path[^>]*class="[^"]*edge[^"]*"[^>]*>/g)||[];
  groups=legacy.map(function(tag,index){return'<g data-piece="Detal '+(index+1)+'">'+tag+'</g>';});
  if(!groups.length)throw new Error('SVG ichida yopiq edge konturlari topilmadi');
 }
 var doc=root.TCPatternDocument.create({name:options.name||'Joriy chizma marker importi',category:'Ishlab chiqarish SVG',baseSize:options.baseSize||48});
 var count=0,foldCount=0;
 groups.forEach(function(group,index){
  var head=group.slice(0,group.indexOf('>')+1),name=attr(head,'data-piece')||('Detal '+(index+1)),fold=attr(head,'data-cut-on-fold')==='true',quantity=Number(attr(head,'data-cut-quantity')||1);
  var tags=group.match(/<path[^>]*>|<line[^>]*>/g)||[];
  var edge=tags.filter(function(tag){var classes=attr(tag,'class')||'';return classes.split(/\s+/).indexOf('edge')>=0;})[0];
  if(!edge)throw new Error(name+': tikuv konturi topilmadi');
  var parsed=root.TikuvCADDxf.parsePath(attr(edge,'d'),64);
  if(!parsed.closed||parsed.points.length<3)throw new Error(name+': kontur yopiq bo‘lishi va kamida 3 nuqtaga ega bo‘lishi kerak');
  var pts=parsed.points.map(function(p){return{x:p[0],y:p[1]};});
  if(Math.hypot(pts[0].x-pts[pts.length-1].x,pts[0].y-pts[pts.length-1].y)<1e-8)pts.pop();
  if(root.TCCAD.polygonSelfIntersections(pts).length)throw new Error(name+': kontur o‘zini kesib o‘tadi');
  var contour=[];for(var j=0;j<pts.length;j++)contour.push({type:'line',a:pts[j],b:pts[(j+1)%pts.length]});
  var notches=[];
  tags.filter(function(tag){return tag.indexOf('data-role="notch"')>=0;}).forEach(function(tag,k){
   var parsedNotch=root.TikuvCADDxf.parsePath(attr(tag,'d'),4).points;
   if(parsedNotch.length>=2)notches.push({id:name.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'-notch-'+k,at:{x:(parsedNotch[0][0]+parsedNotch[1][0])/2,y:(parsedNotch[0][1]+parsedNotch[1][1])/2},label:'kertik'});
  });
  var grainTag=tags.filter(function(tag){return tag.indexOf('data-role="grainline"')>=0;})[0],grainline=null;
  if(grainTag){var gx1=Number(attr(grainTag,'x1')),gy1=Number(attr(grainTag,'y1')),gx2=Number(attr(grainTag,'x2')),gy2=Number(attr(grainTag,'y2'));if([gx1,gy1,gx2,gy2].every(Number.isFinite))grainline={a:{x:gx1,y:gy1},b:{x:gx2,y:gy2}};}
  var partId='svg-part-'+(index+1);\n  doc.addPart({id:partId,name:name,quantity:quantity,allowance:allowance,contour:contour,notches:notches,grainline:grainline,cutOnFold:false});\n  if(fold){var part=doc.part(partId),last=part.contour[part.contour.length-1];if(Math.abs(last.a.x-last.b.x)>0.02)throw new Error(name+': buklama qirrasi vertikal markaz chizig‘ida emas');doc.setFoldLine(partId,last.id);}\n  count++;if(fold)foldCount++;
 });
 if(!count)throw new Error('Ishlab chiqarish SVG ichida detal guruhlari topilmadi');
 var check=doc.validate();if(!check.valid)throw new Error(check.errors.join('; '));
 var warnings=[];
 if(foldCount)warnings.push(foldCount+' ta buklama detali bor. Marker dvigatelida buklama chizig‘iga mato chetini bog‘lash hali yo‘q; xavfsiz joylashtirish rad etiladi.');
 warnings.push('SVG chok haqi '+allowance+' sm va mavjud kertik/tanda ipi import qilindi. Marker natijasi alohida tekshirilsin.');
 return{document:doc,parts:count,source:'production-svg',productionReady:false,warnings:warnings};
}
root.TCMarkerImport={fromSvg:fromSvg};
})(typeof window!=='undefined'?window:globalThis);
