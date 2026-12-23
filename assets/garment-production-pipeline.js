/* TikuvCAD unified garment production pipeline. All geometry is millimetres. */
(function(root){
'use strict';
var G=root.TikuvCADGeometry||((typeof module!=='undefined'&&module.exports)?require('./geometry-core.js'):null);
var N=root.TikuvCADNesting||((typeof module!=='undefined'&&module.exports)?require('./nesting-engine.js'):null);
var Q=root.TikuvCADQuality||((typeof module!=='undefined'&&module.exports)?require('./quality-control.js'):null);
function need(){if(!G||!N||!Q)throw new Error('Geometry, nesting va quality modullari yuklanmagan');}
function finite(v){return typeof v==='number'&&Number.isFinite(v);}
function copyPoint(p){if(!p||!finite(Number(p.x))||!finite(Number(p.y)))throw new TypeError('Nuqta koordinatasi noto‘g‘ri');return{x:Number(p.x),y:Number(p.y)};}
function normalizePiece(input,index){
 need();if(!input||typeof input!=='object')throw new TypeError('Detal '+(index+1)+' noto‘g‘ri');
 var id=String(input.id||'').trim();if(!id)throw new Error('Har bir detalga ID kerak');
 var outline=(input.outline||input.geometry&&input.geometry.points||[]).map(copyPoint);
 G.validatePolygon(outline);
 var allowances=input.edgeAllowancesMm?input.edgeAllowancesMm.slice():outline.map(function(){return Number(input.seamAllowanceMm==null?10:input.seamAllowanceMm);});
 if(allowances.length!==outline.length||allowances.some(function(x){return !finite(Number(x))||Number(x)<0||Number(x)>100;}))throw new Error(id+': chet chok haqi soni yoki qiymati noto‘g‘ri');
 var audit=G.auditSeamAllowanceContour(outline,allowances,40);
 if(!audit.ok)throw new Error(id+': chok haqi konturi yaroqsiz ('+audit.reason+')');
 var cut=audit.points;
 var notches=(input.notches||[]).map(function(n){return{anchorVertex:Number(n.anchorVertex),angle:Number(n.angle)||0,label:String(n.label||'Kertik')};});
 notches.forEach(function(n){if(!Number.isInteger(n.anchorVertex)||n.anchorVertex<0||n.anchorVertex>=outline.length)throw new Error(id+': kertik tayanch nuqtasi noto‘g‘ri');});
 var mappedResult=G.mapNotchesToOffsetContour(notches.map(function(n){return{p:outline[n.anchorVertex],angle:n.angle,label:n.label};}),outline,cut,{maxDistance:Math.max.apply(null,allowances)+2,minSpacing:2});\n var mapped=mappedResult.notches;
 var grain=input.grainline?{a:copyPoint(input.grainline.a),b:copyPoint(input.grainline.b)}:null;
 if(grain&&G.distance(grain.a,grain.b)<1)throw new Error(id+': tanda chizig‘i juda qisqa');
 var quantity=Number(input.quantity==null?1:input.quantity);if(!Number.isInteger(quantity)||quantity<1||quantity>10000)throw new Error(id+': dona soni 1–10000 oralig‘ida bo‘lsin');
 return{id:id,name:String(input.name||id),category:String(input.category||'other'),quantity:quantity,material:String(input.material||''),outline:outline,cutline:cut,seamAllowanceMm:input.seamAllowanceMm==null?null:Number(input.seamAllowanceMm),edgeAllowancesMm:allowances,notches:mapped.map(function(n,i){return{x:n.x,y:n.y,angle:Number(notches[i]&&notches[i].angle)||0,label:notches[i]&&notches[i].label||'Kertik'};}),grainline:grain,vertexRules:input.vertexRules||{},controlRules:input.controlRules||{},metadata:input.metadata||{}};
}
function construct(input){
 need();if(!Array.isArray(input)||!input.length)throw new Error('Andoza detallar ro‘yxati bo‘sh');
 var ids=Object.create(null),pieces=input.map(normalizePiece);
 pieces.forEach(function(p){if(ids[p.id])throw new Error('Detal ID takrorlangan: '+p.id);ids[p.id]=true;});
 var audit=pieces.map(function(p){return{id:p.id,name:p.name,area:Math.abs(G.polygonArea(p.outline)),perimeter:G.validatePolygon(p.outline).perimeter,seamAllowance:G.auditSeamAllowanceContour(p.outline,p.edgeAllowancesMm,40).ok,notches:p.notches.length,grainline:!!p.grainline};});
 return{units:'mm',pieces:pieces,audit:audit,ready:audit.every(function(a){return a.seamAllowance;})};
}
function grade(pieces,baseMeasurements,sizeDefinitions){
 need();if(!Array.isArray(pieces)||!pieces.length)throw new Error('Gradatsiya uchun detallar yo‘q');
 var specs=pieces.map(function(p){return{id:p.id,geometry:{type:'polygon',points:p.outline},vertexRules:p.vertexRules||{},seamAllowanceMm:p.seamAllowanceMm,notches:(p.notches||[]).map(function(n){var nearest=0,best=Infinity;p.outline.forEach(function(q,i){var d=G.distance(q,n);if(d<best){best=d;nearest=i;}});return{anchorVertex:nearest,angle:n.angle,label:n.label};})};});
 var graded=G.gradePatternPiecesByMeasurements(specs,baseMeasurements,sizeDefinitions);
 var output=graded.sizes.map(function(size){var next=size.pieces.map(function(gp,i){var source=pieces[i],pts=gp.geometry.points,allow=source.edgeAllowancesMm.length===pts.length?source.edgeAllowancesMm:pts.map(function(){return source.seamAllowanceMm||0;});var result=normalizePiece({id:source.id,name:source.name,category:source.category,quantity:source.quantity,material:source.material,outline:pts,edgeAllowancesMm:allow,notches:source.notches.map(function(n){var nearest=0,best=Infinity;pts.forEach(function(q,j){var d=G.distance(q,n);if(d<best){best=d;nearest=j;}});return{anchorVertex:nearest,angle:n.angle,label:n.label};}),grainline:source.grainline,vertexRules:source.vertexRules,controlRules:source.controlRules});return result;});return{name:size.name,measurements:size.measurements,pieces:next};});
 return{units:'mm',baseMeasurements:graded.baseMeasurements,sizes:output,validation:graded.validation};
}
function audit(pieces){
 need();var items=[];pieces.forEach(function(p){items.push({id:p.id,type:'polygon',p:p.cutline,label:p.name});items.push({id:p.id+'_SEW',type:'polygon',p:p.outline,label:p.name+' tikuv chizig‘i'});if(p.grainline)items.push({id:p.id+'_GRAIN',type:'grainline',a:p.grainline.a,b:p.grainline.b,parentPieceId:p.id});(p.notches||[]).forEach(function(n,i){items.push({id:p.id+'_N'+i,type:'notch',p:{x:n.x,y:n.y},parentPieceId:p.id});});});return Q.audit(items,G);
}
function marker(pieces,fabricWidth,options){
 need();var markerPieces=pieces.map(function(p){return{id:p.id,name:p.name,quantity:p.quantity,contour:p.cutline,grainline:p.grainline||'fixed',notches:p.notches,nap:options&&options.nap===true};});
 return N.nest(markerPieces,fabricWidth,options||{});
}
function exportDxf(pieces){
 need();return G.toAstmDxf(pieces.map(function(p){return{id:p.id,name:p.name,outline:p.cutline,seamLine:p.outline,grainline:p.grainline,notches:p.notches};}));
}
function exportPdf(pieces,options){
 need();var items=[];pieces.forEach(function(p){items.push({type:'polygon',p:p.cutline});items.push({type:'polygon',p:p.outline});if(p.grainline)items.push({type:'grainline',a:p.grainline.a,b:p.grainline.b});p.notches.forEach(function(n){items.push({type:'notch',p:{x:n.x,y:n.y},angle:n.angle,lengthMm:5});});});
 var drawing=G.cadItemsToPdfPaths(items),plan=G.planTiles(drawing.widthCm,drawing.heightCm,options||{}),pdf=G.buildTiledPdf(drawing.paths,plan,{label:options&&options.label||'TikuvCAD 1:1'});
 return{pdf:pdf,plan:plan,widthCm:drawing.widthCm,heightCm:drawing.heightCm,scale:'1:1',checkLineCm:5};
}
var api={VERSION:'1.0.0',construct:construct,grade:grade,audit:audit,marker:marker,exportDxf:exportDxf,exportPdf:exportPdf};
root.TikuvCADProductionPipeline=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
