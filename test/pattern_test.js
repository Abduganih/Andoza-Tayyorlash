/* TikuvCAD pattern engine regression tests */
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','app','assets','patterns.js'),'utf8');
const TC=new Function('window',src+'\nreturn window.TC;')({});
const rd=v=>Math.round(v*100)/100;let fail=0;const bad=m=>{console.log('FAIL | '+m);fail++;};
const types=Object.keys(TC.DEFAULTS),pats=Object.keys(TC.NAMES);
const requiredTerms=['Dts','Dtp','Bal','Uzunlik','Yeng','Bilak','ArmholeFront','ArmholeBack','NeckFront','NeckBack','FrontEdge','Placket','Pocket','Lining','SleeveCapFront','SleeveCapBack','ShoulderPair','SideSeamPair','SleeveSeamPair','CollarPair','CuffPair','HemPair','Angle','SeamAllowance','GradeDelta','ControlMeasure'];
const termIds=TC.MEASUREMENT_DICTIONARY.map(x=>x.id);
requiredTerms.forEach(id=>{if(!termIds.includes(id))bad('professional dictionary missing '+id);});
if(TC.PATTERN_POINT_DICTIONARY.length<10)bad('named pattern point dictionary incomplete');
if(TC.MEASUREMENT_DICTIONARY.some(x=>!x.uz||!x.ru||!x.unit||!x.meaning))bad('dictionary entry missing bilingual label/unit/meaning');
console.log('OK  | professional glossary: '+termIds.length+' terms, '+TC.PATTERN_POINT_DICTIONARY.length+' named pattern points');
console.log('\\n--- named pattern-piece contours ---');
const namedPieces=[
 ['libos','BODICE_FRONT_OUTER','Old bo‘lak'],
 ['libos','BODICE_BACK_OUTER','Orqa bo‘lak'],
 ['yubka','SKIRT_FRONT_OUTER','Yubka old bo‘lak'],
 ['yubka','SKIRT_BACK_OUTER','Yubka orqa bo‘lak'],
 ['shim','TROUSER_FRONT_OUTER','Shim old bo‘lak'],
 ['shim','TROUSER_BACK_OUTER','Shim orqa bo‘lak'],
 ['yeng','SLEEVE_OUTER','Yeng'],
 ['yoqa','COLLAR_STAND_OUTER','Yoqa stoyka'],
 ['yoqa','COLLAR_FALL_OUTER','Yoqa bargi'],
 ['yoqa','CUFF_OUTER','Manjet']
];
for(const [pattern,id,name] of namedPieces){
 const svg=TC.buildSVG(pattern,TC.DEFAULTS.ayol).svg;
 const ok=svg.includes('data-edge-id="'+id+'"')&&svg.includes('data-piece-name="'+name+'"')&&/data-edge-name="[^"]+"/.test(svg);
 if(!ok)bad(pattern+' missing named contour metadata '+id);
 else console.log('OK  | '+name+' · '+id);
}

console.log('\\n--- o‘lchovlarni tekshirish ---');
for(const type of types){const r=TC.validateMeasurements(Object.assign({},TC.DEFAULTS[type]));if(!r.ok)bad(type+' default o‘lchovlari rad etildi: '+r.errors.join(','));else console.log('OK  | '+type+' standart o‘lchovlari qabul qilindi');}
const invalidZero=TC.validateMeasurements(Object.assign({},TC.DEFAULTS.ayol,{Sg:0}));
if(invalidZero.ok)bad('zero ko‘krak o‘lchovi qabul qilindi');else console.log('OK  | nol qiymat rad etildi');
const invalidHuge=TC.validateMeasurements(Object.assign({},TC.DEFAULTS.ayol,{Uzunlik:999}));
if(invalidHuge.ok)bad('haddan tashqari uzunlik qabul qilindi');else console.log('OK  | 300 sm dan katta qiymat rad etildi');
const invalidRelation=TC.validateMeasurements(Object.assign({},TC.DEFAULTS.ayol,{Shp:80}));
if(invalidRelation.ok)bad('nomuvofiq yelka o‘lchovi qabul qilindi');else console.log('OK  | nomuvofiq o‘lchovlar nisbati rad etildi');
let invalidBuild=false;try{TC.buildSVG('libos',Object.assign({},TC.DEFAULTS.ayol,{Sg:-2}));}catch(e){invalidBuild=true;}
if(!invalidBuild)bad('noto‘g‘ri o‘lchov bilan andoza chizildi');else console.log('OK  | noto‘g‘ri o‘lchov bilan chizma bloklandi');
for(const t of types)for(const p of pats){
 const r=TC.buildSVG(p,TC.DEFAULTS[t]),svg=r.svg,hasNaN=/NaN|undefined|Infinity/.test(svg);
 const paths=(svg.match(/<path /g)||[]).length,lines=(svg.match(/<line /g)||[]).length,geo=[];
 (svg.match(/<path[^>]*d="([^"]*)"/g)||[]).forEach(m=>(m.match(/d="([^"]*)"/)[1].match(/-?\d+(\.\d+)?/g)||[]).forEach(n=>geo.push(+n)));
 (svg.match(/<line[^>]*>/g)||[]).forEach(m=>(m.match(/(x1|y1|x2|y2)="-?[\d.]+"/g)||[]).forEach(kv=>geo.push(+(kv.split('"')[1]))));
 const maxAbs=Math.max(...geo.map(Math.abs)),ok=!hasNaN&&paths>=3&&maxAbs<400;
 if(!ok)bad(t+'/'+p+' invalid geometry');console.log((ok?'OK  ':'FAIL')+' | '+t+' '+p+' | '+r.w.toFixed(1)+'×'+r.h.toFixed(1)+' sm | paths '+paths+' lines '+lines);
 if(p==='libos'&&t==='ayol')fs.writeFileSync(path.join(__dirname,'sample.svg'),svg);
 if(p==='yoqa'&&t==='ayol')fs.writeFileSync(path.join(__dirname,'sample_yoqa.svg'),svg);
}
console.log('\n--- bodice front/back and dart regression ---');
const base=TC.buildSVG('libos',TC.DEFAULTS.ayol).svg;
const edgePaths=[...base.matchAll(/<path d="([^"]*)" class="edge"[^>]*\/>/g)].map(x=>x[1]);
const dartPaths=[...base.matchAll(/<path d="([^"]*)" class="dart"\/>/g)].map(x=>x[1]);
if(edgePaths.length<2||edgePaths[0]===edgePaths[1])bad('front/back bodice outlines must be distinct');
else console.log('OK  | front and back bodice outlines are distinct');
if(dartPaths.length<2)bad('front/back waist darts missing');
else console.log('OK  | front and back waist darts are present');
const narrower=Object.assign({},TC.DEFAULTS.ayol,{St:32});
const wider=Object.assign({},TC.DEFAULTS.ayol,{St:42});
const narrowDarts=[...TC.buildSVG('libos',narrower).svg.matchAll(/<path d="([^"]*)" class="dart"\/>/g)].map(x=>x[1]).join('|');
const wideDarts=[...TC.buildSVG('libos',wider).svg.matchAll(/<path d="([^"]*)" class="dart"\/>/g)].map(x=>x[1]).join('|');
if(narrowDarts===wideDarts)bad('waist dart geometry does not respond to waist measurement');
else console.log('OK  | waist darts respond to waist measurement');
console.log('\n--- collar / neckline seam consistency ---');
for(const t of types){const m=TC.DEFAULTS[t],ni=TC.debug.neckInfo(m),over=Math.max(1.5,m.Tugma),stand=ni.half+over,drawn=TC.debug.plen(TC.debug.arcPts(stand,Math.max(.9,stand*.07),200)),arcErr=Math.abs(drawn-stand),matchErr=Math.abs((2*stand-2*over)-ni.total),ok=arcErr<.05&&matchErr<.05;if(!ok)bad(t+' seam mismatch');console.log((ok?'OK  ':'FAIL')+' | '+t+' neckline '+rd(ni.total)+' cm, stand '+rd(stand)+' cm, arc error '+rd(arcErr));}
console.log('\n--- edge measurements ---');
const cases=[['small',Object.assign({},TC.DEFAULTS.bola,{Boyin:9,Bilak:6.5,Sg:20})],['large',Object.assign({},TC.DEFAULTS.erkak,{Boyin:26,Bilak:13,Sg:64,Tugma:5})]];
for(const [name,m] of cases)for(const p of ['yoqa','libos','yeng']){const r=TC.buildSVG(p,m),badValue=/NaN|undefined|Infinity/.test(r.svg);if(badValue)bad(name+'/'+p+' invalid values');console.log((badValue?'FAIL':'OK  ')+' | '+name+' '+p+' '+r.w.toFixed(1)+'×'+r.h.toFixed(1)+' cm');}
console.log('\n--- yeng boshi / old-orqa qo‘l o‘mizi uzunligi ---');
for(const t of types){
 const fit=TC.debug.sleeveFitInfo(TC.DEFAULTS[t]);
 const values=[fit.frontArmhole,fit.backArmhole,fit.totalArmhole,fit.sleeveCap,fit.sleeveCapLeft,fit.sleeveCapRight,fit.frontEase,fit.backEase,fit.ease];
 const ok=values.every(Number.isFinite)&&fit.frontArmhole>0&&fit.backArmhole>0&&fit.sleeveCap>0&&fit.sleeveCapLeft>0&&fit.sleeveCapRight>0&&Math.abs(fit.sleeveCap-fit.sleeveCapLeft-fit.sleeveCapRight)<1e-8&&Math.abs(fit.ease-fit.frontEase-fit.backEase)<1e-8&&fit.method.indexOf('600')>=0&&fit.method.indexOf('iterativ')>=0&&fit.warning.indexOf('alohida Bezier')>=0;
 if(!ok)bad(t+' sleeve/armhole analysis returned invalid values');
 console.log((ok?'OK  ':'FAIL')+' | '+t+' old qo‘l o‘mizi '+rd(fit.frontArmhole)+' sm, orqa '+rd(fit.backArmhole)+' sm, yeng 1-yarmi '+rd(fit.sleeveCapLeft)+' sm, 2-yarmi '+rd(fit.sleeveCapRight)+' sm, jami farq '+rd(fit.ease)+' sm');
}
console.log('\n--- separate front/back sleeve cap construction ---');
for(const t of types){
 const fit=TC.debug.sleeveFitInfo(TC.DEFAULTS[t]);
 const frontError=Math.abs(fit.sleeveCapLeft-fit.frontArmhole);
 const backError=Math.abs(fit.sleeveCapRight-fit.backArmhole);
 const shape=TC.debug.sleeveCapGeometry(TC.DEFAULTS[t]);
 const distinct=JSON.stringify(shape.front.p1)!==JSON.stringify(shape.back.p2);
 const svg=TC.buildSVG('yeng',TC.DEFAULTS[t]).svg;
 const cubic=(svg.match(/ C/g)||[]).length;
 const ok=frontError<0.02&&backError<0.02&&distinct&&cubic>=2&&fit.warning.indexOf('alohida Bezier')>=0;
 if(!ok)bad(t+' front/back sleeve cap length or geometry mismatch');
 console.log((ok?'OK  ':'FAIL')+' | '+t+' old yeng '+rd(fit.sleeveCapLeft)+' / '+rd(fit.frontArmhole)+' sm; orqa '+rd(fit.sleeveCapRight)+' / '+rd(fit.backArmhole)+' sm');
}
console.log('\n--- configurable sleeve ease and upper-arm allowance ---');
const easeBase=Object.assign({},TC.DEFAULTS.ayol);
const easeAdjusted=Object.assign({},easeBase,{YengYigimOld:1.2,YengYigimOrqa:2.1,YuqoriQolQoshimcha:3});
const easeFit=TC.debug.sleeveFitInfo(easeAdjusted);
const easeOk=Math.abs(easeFit.frontEase-1.2)<0.02&&Math.abs(easeFit.backEase-2.1)<0.02&&Math.abs(easeFit.ease-3.3)<0.03;
if(!easeOk)bad('configured front/back sleeve ease not reflected in geometry');
else console.log('OK  | old yig‘im '+rd(easeFit.frontEase)+' sm, orqa yig‘im '+rd(easeFit.backEase)+' sm');
const widthBase=TC.debug.sleeveCapGeometry(easeBase).width;
const widthAdjusted=TC.debug.sleeveCapGeometry(easeAdjusted).width;
if(Math.abs(widthAdjusted-widthBase-1)<1e-8)console.log('OK  | yuqori qo‘l erkinligi yeng eniga qo‘shildi');
else bad('upper-arm allowance does not change sleeve width correctly');
const zeroEase=TC.validateMeasurements(Object.assign({},easeBase,{YengYigimOld:0,YengYigimOrqa:0}));
if(!zeroEase.ok)bad('zero sleeve ease should be a valid configurable value');
else console.log('OK  | 0 sm yig‘im qiymati qabul qilindi');
const negativeEase=TC.validateMeasurements(Object.assign({},easeBase,{YengYigimOld:-1}));
if(negativeEase.ok)bad('negative sleeve ease should be rejected');
else console.log('OK  | manfiy yig‘im rad etildi');
let invalidFit=false;try{TC.debug.sleeveFitInfo(Object.assign({},TC.DEFAULTS.ayol,{Sg:0}));}catch(e){invalidFit=true;}
if(!invalidFit)bad('invalid measurements accepted by sleeve/armhole analysis');else console.log('OK  | noto‘g‘ri o‘lchov bilan yeng mosligi hisoblanmadi');
console.log('\n--- old/orqa chok, yoqa va yeng o‘mizi nazorati ---');
for(const t of types){
 const m=Object.assign({},TC.DEFAULTS[t]);
 const neck=TC.debug.neckFitInfo(m);
 const arm=TC.debug.sleeveFitInfo(m);
 if(!(neck.frontHalf>0&&neck.backHalf>0&&neck.fullNeckline>neck.halfPatternTotal))bad(t+' bo‘yin o‘mizi uzunligi noto‘g‘ri');
 else console.log('OK  | '+t+' bo‘yin: old '+rd(neck.frontHalf)+' sm, orqa '+rd(neck.backHalf)+' sm, to‘liq '+rd(neck.fullNeckline)+' sm');
 if(!(arm.frontArmhole>0&&arm.backArmhole>0&&arm.sleeveCap>0))bad(t+' yeng o‘mizi/yeng boshi uzunligi noto‘g‘ri');
 else console.log('OK  | '+t+' yeng o‘mizi: old '+rd(arm.frontArmhole)+' sm, orqa '+rd(arm.backArmhole)+' sm');
}
const side=TC.debug.bodiceSideSeamLengths(Object.assign({},TC.DEFAULTS.ayol));
if(!(side.front.total>0&&side.back.total>0&&side.difference>=0))bad('old/orqa yon chok nazorati noto‘g‘ri');
else console.log('OK  | libos yon choklari: old '+rd(side.front.total)+' sm, orqa '+rd(side.back.total)+' sm, farq '+rd(side.difference)+' sm');

console.log('\\n--- professional measurement report ---');
const report=TC.measurementReport(Object.assign({},TC.DEFAULTS.ayol));
if(!report.ok||report.body.length!==6||report.checks.length!==4||!report.warnings.length)bad('measurement report structure or safety warning missing');
else console.log('OK  | measurement report: '+report.body.length+' body circumferences, '+report.checks.length+' seam groups');
const bustRow=report.body.find(x=>x.id==='Sg');
if(!bustRow||Math.abs(bustRow.value-TC.DEFAULTS.ayol.Sg*2)>1e-8)bad('full bust circumference must be twice entered half circumference');
else console.log('OK  | full circumference conversion');
const badReport=Object.assign({},TC.DEFAULTS.ayol,{Sg:0});
let reportRejected=false;try{TC.measurementReport(badReport);}catch(e){reportRejected=true;}
if(!reportRejected)bad('measurement report must reject invalid body measurements');
else console.log('OK  | invalid measurements blocked from report');
\nconsole.log(fail===0?'\n=== ALL TESTS PASSED ===':'\n=== FAILURES: '+fail+' ===');process.exit(fail===0?0:1);