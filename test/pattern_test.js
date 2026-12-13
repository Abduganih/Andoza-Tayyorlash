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
console.log('\n--- collar / neckline seam consistency ---');
for(const t of types){const m=TC.DEFAULTS[t],ni=TC.debug.neckInfo(m),over=Math.max(1.5,m.Tugma),stand=ni.half+over,drawn=TC.debug.plen(TC.debug.arcPts(stand,Math.max(.9,stand*.07),200)),arcErr=Math.abs(drawn-stand),matchErr=Math.abs((2*stand-2*over)-ni.total),ok=arcErr<.05&&matchErr<.05;if(!ok)bad(t+' seam mismatch');console.log((ok?'OK  ':'FAIL')+' | '+t+' neckline '+rd(ni.total)+' cm, stand '+rd(stand)+' cm, arc error '+rd(arcErr));}
console.log('\n--- edge measurements ---');
const cases=[['small',Object.assign({},TC.DEFAULTS.bola,{Boyin:9,Bilak:4.5,Sg:20})],['large',Object.assign({},TC.DEFAULTS.erkak,{Boyin:26,Bilak:13,Sg:64,Tugma:5})]];
for(const [name,m] of cases)for(const p of ['yoqa','libos','yeng']){const r=TC.buildSVG(p,m),badValue=/NaN|undefined|Infinity/.test(r.svg);if(badValue)bad(name+'/'+p+' invalid values');console.log((badValue?'FAIL':'OK  ')+' | '+name+' '+p+' '+r.w.toFixed(1)+'×'+r.h.toFixed(1)+' cm');}
console.log(fail===0?'\n=== ALL TESTS PASSED ===':'\n=== FAILURES: '+fail+' ===');process.exit(fail===0?0:1);