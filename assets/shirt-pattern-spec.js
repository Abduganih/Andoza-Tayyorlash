/* Shirt pattern part catalog and seam topology. Measurements are mm; no dimensions are fabricated. */
(function(root){
'use strict';
var SIZES=[42,44,46,48,50,52,54];
var PARTS=[
{id:'front',label:'Old bo‘lak',count:1,required:true,edges:['shoulder','side','armhole','neckline','hem','opening']},
{id:'back',label:'Orqa bo‘lak',count:1,required:true,edges:['shoulder','side','armhole','neckline','hem']},
{id:'back_yoke',label:'Orqa koketka',count:1,required:true,edges:['yoke_join','shoulder','neckline']},
{id:'sleeve',label:'Yeng',count:2,required:true,edges:['cap','underarm','hem']},
{id:'collar_stand',label:'Yoqa stoykasi',count:2,required:true,edges:['neckline','collar_join']},
{id:'collar',label:'Yoqa',count:2,required:true,edges:['stand_join','outer']},
{id:'cuff',label:'Manjet',count:2,required:true,edges:['sleeve_join','outer']},
{id:'placket',label:'Planka',count:2,required:true,edges:['front_opening','fold']},
{id:'pocket',label:'Cho‘ntak',count:1,required:false,edges:['top','sides','bottom']}
];
var SEAMS=[
{id:'front-back-shoulder',a:'front.shoulder',b:'back.shoulder',kind:'sew'},
{id:'front-back-side',a:'front.side',b:'back.side',kind:'sew'},
{id:'front-sleeve-armhole',a:'front.armhole',b:'sleeve.cap.front',kind:'ease',easeMm:null},
{id:'back-sleeve-armhole',a:'back.armhole',b:'sleeve.cap.back',kind:'ease',easeMm:null},
{id:'front-back-neckline',a:'front.neckline',b:'back.neckline',kind:'join-neckline'},
{id:'yoke-back-join',a:'back_yoke.yoke_join',b:'back.yoke_join',kind:'sew'},
{id:'collar-stand-neckline',a:'collar_stand.neckline',b:'front_back_neckline',kind:'sew'},
{id:'collar-to-stand',a:'collar.stand_join',b:'collar_stand.collar_join',kind:'sew'},
{id:'sleeve-to-cuff',a:'sleeve.hem',b:'cuff.sleeve_join',kind:'sew'},
{id:'placket-to-front',a:'placket.front_opening',b:'front.opening',kind:'sew'}
];
function clone(v){return JSON.parse(JSON.stringify(v));}
function createSpec(options){
 options=options||{};
 return{schemaVersion:1,garment:'shirt',name:options.name||'Ko‘ylak andozasi',units:'mm',baseSize:options.baseSize||48,sizes:SIZES.slice(),parts:clone(PARTS),seams:clone(SEAMS),measurements:clone(options.measurements||{}),fabric:clone(options.fabric||{widthMm:null,grainDirection:'lengthwise'}),sourceImage:options.sourceImage||null,notes:['Rasmda masshtab yoki ma’lum o‘lchov bo‘lmasa, koordinatalar avtomatik taxmin qilinmaydi.','Har bir detalning konturi va qirra nomlari o‘lchovlardan hisoblanishi kerak.']};
}
function validate(spec){
 var errors=[],warnings=[];
 if(!spec||spec.garment!=='shirt'||spec.units!=='mm')errors.push('Ko‘ylak andozasi yoki mm birlik belgisi noto‘g‘ri');
 if(spec.baseSize!==48)warnings.push('Bazaviy razmer 48 emas; gradatsiya bazasini tekshiring');
 if(!Array.isArray(spec.sizes)||SIZES.some(function(s){return spec.sizes.indexOf(s)<0;}))errors.push('42, 44, 46, 48, 50, 52, 54 razmerlar to‘liq bo‘lishi kerak');
 var ids=Object.create(null);(spec.parts||[]).forEach(function(p){if(ids[p.id])errors.push('Detal ID takrorlangan: '+p.id);ids[p.id]=true;});
 PARTS.filter(function(p){return p.required;}).forEach(function(p){if(!ids[p.id])errors.push('Majburiy detal yo‘q: '+p.label);});
 var seamIds=Object.create(null);(spec.seams||[]).forEach(function(s){if(seamIds[s.id])errors.push('Tutashuv ID takrorlangan: '+s.id);seamIds[s.id]=true;});
 Object.keys(spec.measurements||{}).forEach(function(k){var v=spec.measurements[k];if(typeof v!=='number'||!Number.isFinite(v)||v<=0)errors.push('O‘lchov mm da musbat son bo‘lishi kerak: '+k);});
 return{ok:errors.length===0,errors:errors,warnings:warnings,partCount:(spec.parts||[]).length,seamCount:(spec.seams||[]).length,sizes:spec.sizes||[]};
}
function auditSeamLengths(spec,edgeLengths,toleranceMm){
 toleranceMm=toleranceMm==null?2:Number(toleranceMm);if(!Number.isFinite(toleranceMm)||toleranceMm<0)throw new RangeError('Tutashuv toleransi noto‘g‘ri');
 var missing=[],mismatches=[],checked=[];
 (spec.seams||[]).forEach(function(s){var a=edgeLengths&&edgeLengths[s.a],b=edgeLengths&&edgeLengths[s.b];if(!Number.isFinite(a)||!Number.isFinite(b)){missing.push({id:s.id,edges:[s.a,s.b]});return;}var delta=Math.abs(a-b),row={id:s.id,aMm:a,bMm:b,differenceMm:delta,toleranceMm:toleranceMm};checked.push(row);if(delta>toleranceMm&&s.kind!=='ease')mismatches.push(row);});
 return{ok:mismatches.length===0,checked:checked,missing:missing,mismatches:mismatches,toleranceMm:toleranceMm};
}
var api={SIZES:SIZES.slice(),PARTS:clone(PARTS),SEAMS:clone(SEAMS),createSpec:createSpec,validate:validate,auditSeamLengths:auditSeamLengths};
root.TikuvCADShirtSpec=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
