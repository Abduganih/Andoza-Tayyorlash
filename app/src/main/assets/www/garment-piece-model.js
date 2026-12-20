/* TikuvCAD — professional garment-piece metadata model (units: mm). */
(function(root){
'use strict';
var CATEGORIES=['front','back','sleeve','collar','cuff','pocket','waistband','lining','hood','other'];
function cleanText(v,max,fallback){var s=String(v==null?'':v).trim();if(!s)s=fallback||'';if(s.length>max)throw new Error('Matn '+max+' belgidan oshmasligi kerak');return s;}
function finiteOrNull(v,label,min,max){if(v===null||v===undefined||v==='')return null;var n=Number(v);if(!Number.isFinite(n)||n<min||n>max)throw new Error(label+' qiymati noto‘g‘ri');return Math.round(n*1000)/1000;}
function create(input){input=input||{};var p={
 id:cleanText(input.id,64,'P1'),geometryItemId:cleanText(input.geometryItemId,64,''),seamAllowanceGeometryItemId:cleanText(input.seamAllowanceGeometryItemId,64,''),
 name:cleanText(input.name,100,'Yangi detal'),code:cleanText(input.code,64,''),
 category:CATEGORIES.indexOf(input.category)>=0?input.category:'other',size:cleanText(input.size,32,''),
 quantity:finiteOrNull(input.quantity,'Miqdor',1,100000)||1,material:cleanText(input.material,80,''),
 symmetric:input.symmetric===true,mirrorPairId:cleanText(input.mirrorPairId,64,''),
 grainlineItemId:cleanText(input.grainlineItemId,64,''),seamAllowanceMm:finiteOrNull(input.seamAllowanceMm,'Chok haqi',0,100),
 edgeAllowancesMm:Array.isArray(input.edgeAllowancesMm)?input.edgeAllowancesMm.map(function(v){var n=Number(v);if(!Number.isFinite(n)||n<0||n>100)throw new Error('Chet chok haqi 0–100 mm oralig‘ida bo‘lishi kerak');return Math.round(n*1000)/1000;}):[],
 notchItemIds:Array.isArray(input.notchItemIds)?input.notchItemIds.map(function(x){return cleanText(x,64,'');}).filter(Boolean):[],
 dartItemIds:Array.isArray(input.dartItemIds)?input.dartItemIds.map(function(x){return cleanText(x,64,'');}).filter(Boolean):[],
 gradeRules:input.gradeRules&&typeof input.gradeRules==='object'&&!Array.isArray(input.gradeRules)?JSON.parse(JSON.stringify(input.gradeRules)):{},
 metadataVersion:1
 };return p;}
function validate(p){try{var q=create(p);if(!q.geometryItemId)throw new Error('Detal geometriyasi bilan bog‘lanmagan');if(q.mirrorPairId===q.id)throw new Error('Detal o‘ziga juft bo‘la olmaydi');if(q.notchItemIds.some(function(id,i,a){return a.indexOf(id)!==i;}))throw new Error('Kertik ID takrorlangan');return{ok:true,piece:q};}catch(e){return{ok:false,error:e.message};}}
function update(piece,changes){var next=create(Object.assign({},piece,changes||{}));var result=validate(next);if(!result.ok)throw new Error(result.error);return result.piece;}
function findForItem(pieces,itemId){return (pieces||[]).find(function(p){return p.geometryItemId===itemId;})||null;}
function createForContour(item,existing,meta){if(!item||!item.id||!((item.type==='polygon')||(item.type==='bezierPath'&&item.closed)))throw new Error('Faqat yopiq andoza konturidan detal yaratish mumkin');if(findForItem(existing,item.id))throw new Error('Bu kontur uchun detal kartasi allaqachon mavjud');var id='P'+String((existing||[]).length+1);while((existing||[]).some(function(p){return p.id===id;}))id='P'+(Number(id.slice(1))+1);return create(Object.assign({id:id,geometryItemId:item.id,name:item.pieceName||item.label||('Detal '+id),category:'other',quantity:1},meta||{}));}
function validateCollection(pieces,items){if(!Array.isArray(pieces))return{ok:false,error:'Detallar ro‘yxati massiv bo‘lishi kerak'};var ids={},geometry={},itemIds={};(items||[]).forEach(function(it){itemIds[it.id]=it;});for(var i=0;i<pieces.length;i++){var v=validate(pieces[i]);if(!v.ok)return{ok:false,error:'Detal '+(i+1)+': '+v.error};var p=v.piece;if(ids[p.id])return{ok:false,error:'Detal ID takrorlangan: '+p.id};if(geometry[p.geometryItemId])return{ok:false,error:'Bir konturga ikki detal kartasi biriktirilgan'};if(items&&!itemIds[p.geometryItemId])return{ok:false,error:'Detal geometriyasi topilmadi: '+p.geometryItemId};if(p.seamAllowanceGeometryItemId&&items&&!itemIds[p.seamAllowanceGeometryItemId])return{ok:false,error:'Chok haqi geometriyasi topilmadi: '+p.seamAllowanceGeometryItemId};ids[p.id]=true;geometry[p.geometryItemId]=true;}for(var j=0;j<pieces.length;j++){var pair=pieces[j].mirrorPairId;if(pair&&!ids[pair])return{ok:false,error:'Juft detal topilmadi: '+pair};}return{ok:true};}
function toMarkerPiece(piece,contour,grainline,notches){var v=validate(piece);if(!v.ok)throw new Error(v.error);if(!Array.isArray(contour)||contour.length<3)throw new Error('Marker uchun yopiq kontur kerak');return{name:piece.name,id:piece.id,pieceId:piece.id,code:piece.code,category:piece.category,size:piece.size,quantity:piece.quantity,material:piece.material,symmetric:piece.symmetric,mirrorPairId:piece.mirrorPairId,seamAllowanceMm:piece.seamAllowanceMm,grainline:grainline||'fixed',allowRotate:typeof grainline==='string',notches:Array.isArray(notches)?notches:[],contour:contour};}
root.TikuvCADPieceModel={categories:CATEGORIES,create:create,validate:validate,update:update,findForItem:findForItem,createForContour:createForContour,validateCollection:validateCollection,toMarkerPiece:toMarkerPiece};
if(typeof module!=='undefined'&&module.exports)module.exports=root.TikuvCADPieceModel;
})(typeof window!=='undefined'?window:globalThis);
