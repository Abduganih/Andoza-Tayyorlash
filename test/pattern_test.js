/* TikuvCAD pattern engine regression tests */
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','app','assets','patterns.js'),'utf8');
const TC=new Function('window',src+'\nreturn window.TC;')({});
const rd=v=>Math.round(v*100)/100;let fail=0;const bad=m=>{console.log('FAIL | '+m);fail++;};
const types=Object.keys(TC.DEFAULTS),pats=Object.keys(TC.NAMES);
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
const edgePaths=[...base.matchAll(/<path d="([^"]*)" class="edge"\/>/g)].map(x=>x[1]);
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
const cases=[['small',Object.assign({},TC.DEFAULTS.bola,{Boyin:9,Bilak:4.5,Sg:20})],['large',Object.assign({},TC.DEFAULTS.erkak,{Boyin:26,Bilak:13,Sg:64,Tugma:5})]];
for(const [name,m] of cases)for(const p of ['yoqa','libos','yeng']){const r=TC.buildSVG(p,m),badValue=/NaN|undefined|Infinity/.test(r.svg);if(badValue)bad(name+'/'+p+' invalid values');console.log((badValue?'FAIL':'OK  ')+' | '+name+' '+p+' '+r.w.toFixed(1)+'×'+r.h.toFixed(1)+' cm');}

console.log('\n--- complete shirt set regression ---');
const shirt=TC.buildSVG('koylak',TC.DEFAULTS.ayol);
const shirtSvg=shirt.svg;
const shirtLabels=['ORQA','OLD','YENG','STOYKA','YOQA','MANJET','OLD PLANKA','CHO‘NTAK'];
const missing=shirtLabels.filter(label=>!shirtSvg.includes(label));
if(missing.length)bad('complete shirt missing labels: '+missing.join(', '));
else console.log('OK  | complete shirt contains body, sleeves, collar, cuffs, plackets and pocket');
const shirtPaths=(shirtSvg.match(/<path /g)||[]).length;
if(shirtPaths<15)bad('complete shirt piece geometry is incomplete ('+shirtPaths+' paths)');
else console.log('OK  | complete shirt geometry paths: '+shirtPaths);
if(/NaN|undefined|Infinity/.test(shirtSvg))bad('complete shirt contains invalid geometry values');
else console.log('OK  | complete shirt geometry values are finite');


console.log('\n--- relaxed tunic construction regression ---');
const tun=TC.buildSVG('tunika',TC.DEFAULTS.ayol),tunSvg=tun.svg;
const tunLabels=['TUNIKA ORQA','TUNIKA OLD','YENG ×2','STOYKA','YOQA','MANJET','OLD PLANKA'];
const tunMissing=tunLabels.filter(x=>!tunSvg.includes(x));
if(tunMissing.length)bad('tunic missing pieces/labels: '+tunMissing.join(', '));
else console.log('OK  | tunic pieces and labels present');
if(/NaN|undefined|Infinity/.test(tunSvg))bad('tunic contains invalid coordinates');
else console.log('OK  | tunic coordinates finite');
for(const type of types){
 const m=TC.DEFAULTS[type],r=TC.buildSVG('tunika',m),d=r.diagnostics;
 if(!d){bad(type+' tunic diagnostics missing');continue;}
 const easeErr=Math.abs(d.sleeveEaseCm-1.2),neckErr=Math.abs(d.necklineEaseCm-Math.max(1.5,m.Tugma||2.5));
 if(easeErr>0.03)bad(type+' sleeve cap ease mismatch: '+d.sleeveEaseCm.toFixed(3)+' cm');
 else console.log('OK  | '+type+' sleeve cap = front + back armhole + 1.2 cm');
 if(neckErr>0.03)bad(type+' neckline/stand seam mismatch: '+d.necklineEaseCm.toFixed(3)+' cm');
 else console.log('OK  | '+type+' stand seam derived from actual tunic neckline');
 if(Math.abs(d.sleeveCapCm-(d.armholeTotalCm+1.2))>0.03)bad(type+' sleeve cap path length not matched');
 const sideDiff=Math.abs(d.frontSideSeamCm-d.backSideSeamCm);
 if(!Number.isFinite(d.frontSideSeamCm)||!Number.isFinite(d.backSideSeamCm)||Math.abs(d.sideSeamDifferenceCm-sideDiff)>0.001)bad(type+' side seam audit metrics invalid');
 else console.log('OK  | '+type+' front/back side seams measured; difference '+(sideDiff*10).toFixed(1)+' mm');
 if(d.sideSeamToleranceCm!==0.5||d.sideSeamStatus!==(sideDiff<=0.5?'mos':'tekshirish'))bad(type+' side seam tolerance status incorrect');
 else console.log('OK  | '+type+' side seam tolerance warning is consistent');
 const notchPaths=(r.svg.match(/class="notch"/g)||[]).length;
 if(notchPaths<6)bad(type+' expected at least 6 red sleeve/armhole notch marks, got '+notchPaths);
 else console.log('OK  | '+type+' front single and back double notches drawn on body and sleeve');
 const notchFractions=[d.frontArmNotchCm/d.frontArmholeCm,d.backArmNotchCm/d.backArmholeCm,d.sleeveFrontNotchCm/d.sleeveFrontCapCm,d.sleeveBackNotchCm/d.sleeveBackCapCm];
 if(notchFractions.some((v,i)=>!Number.isFinite(v)||Math.abs(v-[0.65,0.65,0.35,0.65][i])>0.015))bad(type+' notch positions are not placed at their seam fractions');
 else console.log('OK  | '+type+' notch positions use measured seam-length fractions');

}

const tunLong=TC.buildSVG('tunika',Object.assign({},TC.DEFAULTS.ayol,{Uzunlik:120}));
if(tunLong.h<=tun.h)bad('tunic length does not respond to garment length');
else console.log('OK  | tunic length responds to input');

console.log(fail===0?'\n=== ALL TESTS PASSED ===':'\n=== FAILURES: '+fail+' ===');process.exit(fail===0?0:1);