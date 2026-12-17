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
  if(!root.TikuvCADDxf.svgToDxf||!fromDxf)throw new Error('Oddiy SVG geometriya konvertori yuklanmagan');
  var importSvg=svgText.replace(/<path\b[^>]*>/g,function(tag){if(!/\bclass=/.test(tag))return tag.replace('<path','<path class="outline"');return tag.replace(/\bclass="edge"/,'class="outline"');});
  var converted=root.TikuvCADDxf.svgToDxf(importSvg,48);
  var generic=fromDxf(converted,{name:options.name||'SVG importi',units:'auto',baseSize:options.baseSize,ignoreConstructionLayers:true});
  generic.source='svg';
  generic.warnings.unshift('SVG transformlari geometriyaga qo‘llandi. Standart SVG dan chok haqi, kertik va tanda ipi taxmin qilinmadi.');
  return generic;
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
  var partId='svg-part-'+(index+1);
  doc.addPart({id:partId,name:name,quantity:quantity,allowance:allowance,contour:contour,notches:notches,grainline:grainline,cutOnFold:false});
  if(fold){var part=doc.part(partId),last=part.contour[part.contour.length-1];if(Math.abs(last.a.x-last.b.x)>0.02)throw new Error(name+': buklama qirrasi vertikal markaz chizig‘ida emas');doc.setFoldLine(partId,last.id);}
  count++;if(fold)foldCount++;
 });
 if(!count)throw new Error('Ishlab chiqarish SVG ichida detal guruhlari topilmadi');
 var check=doc.validate();if(!check.valid)throw new Error(check.errors.join('; '));
 var warnings=[];
 if(foldCount)warnings.push(foldCount+' ta buklama detali bor. Marker dvigatelida buklama chizig‘iga mato chetini bog‘lash hali yo‘q; xavfsiz joylashtirish rad etiladi.');
 warnings.push('SVG chok haqi '+allowance+' sm va mavjud kertik/tanda ipi import qilindi. Marker natijasi alohida tekshirilsin.');
 return{document:doc,parts:count,source:'production-svg',productionReady:false,warnings:warnings};
}

function fromDxf(dxfText,options){
 options=options||{};
 if(typeof dxfText!=='string'||!dxfText.trim())throw new TypeError('DXF fayli bo‘sh');
 if(!root.TCPatternDocument||!root.TCCAD)throw new Error('Andoza geometriya moduli yuklanmagan');
 var lines=dxfText.replace(/\r/g,'').split('\n'),pairs=[];
 for(var i=0;i+1<lines.length;i+=2)pairs.push({code:lines[i].trim(),value:lines[i+1].trim()});
 var entities=false,records=[],current=null;
 pairs.forEach(function(p){
  if(p.code==='2'&&p.value==='ENTITIES'){entities=true;return;}
  if(p.code==='0'&&p.value==='ENDSEC'){if(current)records.push(current);entities=false;current=null;return;}
  if(!entities)return;
  if(p.code==='0'){if(current)records.push(current);current={type:p.value,items:[]};}
  else if(current)current.items.push(p);
 });
 if(current)records.push(current);
 var normalized=[];
 for(var ri=0;ri<records.length;ri++){
  var rec=records[ri];
  if(rec.type==='POLYLINE'){
   var merged={type:'POLYLINE',items:rec.items.slice()};
   while(ri+1<records.length&&records[ri+1].type==='VERTEX'){merged.items=merged.items.concat(records[++ri].items);}
   if(ri+1<records.length&&records[ri+1].type==='SEQEND')ri++;
   normalized.push(merged);
  }else if(rec.type!=='VERTEX'&&rec.type!=='SEQEND')normalized.push(rec);
 }
 records=normalized;
 var units=options.units||'auto';if(units==='auto'){var ins=dxfText.match(/9\s*\$INSUNITS\s*70\s*(\d+)/);units=ins&&ins[1]==='4'?'mm':ins&&ins[1]==='1'?'inch': 'cm';}
 var scale=units==='mm'?0.1:units==='inch'?2.54:1;
 var doc=root.TCPatternDocument.create({name:options.name||'DXF andoza importi',category:'DXF import',baseSize:options.baseSize||null});
 var count=0,open=0,warnings=[];
 records.forEach(function(rec){
  if(rec.type!=='LWPOLYLINE'&&rec.type!=='POLYLINE')return;
  var layer=(rec.items.find(function(p){return p.code==='8';})||{}).value||'';if(options.ignoreConstructionLayers&&/^(SEAM|NOTCH|GRAIN|DART|FOLD)$/i.test(layer))return;
  var pts=[],closed=false,bulge=false;
  if(rec.type==='LWPOLYLINE'){
   var x=null;
   rec.items.forEach(function(p){
    if(p.code==='70')closed=(parseInt(p.value,10)&1)===1;
    if(p.code==='10'){if(x!==null)pts.push({x:x*scale,y:0});x=Number(p.value);}
    if(p.code==='20'&&x!==null){pts.push({x:x*scale,y:-Number(p.value)*scale});x=null;}
    if(p.code==='42'&&Math.abs(Number(p.value))>1e-8)bulge=true;
   });
  }else{
   closed=rec.items.some(function(p){return p.code==='70'&&(parseInt(p.value,10)&1)===1;});
   rec.items.forEach(function(p){if(p.code==='10')pts.push({x:Number(p.value)*scale,y:NaN});else if(p.code==='20'&&pts.length&&Number.isNaN(pts[pts.length-1].y))pts[pts.length-1].y=-Number(p.value)*scale;else if(p.code==='42'&&Math.abs(Number(p.value))>1e-8)bulge=true;});
  }
  if(!closed||pts.length<3){open++;return;}
  if(bulge)throw new Error('DXF ichida yoyli (bulge) poliliniya bor. Hozircha uni SVG ga aylantirib import qiling.');
  if(pts.some(function(p){return !Number.isFinite(p.x)||!Number.isFinite(p.y);}))throw new Error('DXF poliliniya koordinatalari noto‘g‘ri');
  if(Math.hypot(pts[0].x-pts[pts.length-1].x,pts[0].y-pts[pts.length-1].y)<1e-8)pts.pop();
  if(root.TCCAD.polygonSelfIntersections(pts).length)throw new Error('DXF detal konturi o‘zini kesib o‘tadi');
  var contour=[];for(var j=0;j<pts.length;j++)contour.push({type:'line',a:pts[j],b:pts[(j+1)%pts.length]});
  doc.addPart({id:'dxf-part-'+(++count),name:'Detal '+count,quantity:1,allowance:0,contour:contour});
 });
 if(!count)throw new Error('DXF ichida yopiq LWPOLYLINE/POLYLINE topilmadi. Chizma poliliniyalarini yopiq kontur qilib eksport qiling.');
 var check=doc.validate();if(!check.valid)throw new Error(check.errors.join('; '));
 if(open)warnings.push(open+' ta ochiq yoki yetarli bo‘lmagan poliliniya tashlab ketildi.');
 warnings.push('DXF '+units+' birlikdan santimetrga o‘girildi. Chok haqi, kertik va tanda ipi DXF da alohida qatlamda bo‘lmasa taxmin qilinmaydi.');
 return{document:doc,parts:count,source:'dxf',productionReady:false,warnings:warnings};
}

root.TCMarkerImport={fromSvg:fromSvg,fromDxf:fromDxf};
})(typeof window!=='undefined'?window:globalThis);
