const assert=require('assert'),fs=require('fs'),path=require('path');
const root={};
function load(file){new Function('window',fs.readFileSync(path.join(__dirname,'..','app','assets',file),'utf8'))(root);}
load('cad-engine.js');load('cad-document.js');load('dxf-export.js');load('marker-import.js');
const I=root.TCMarkerImport;
const svg='<svg xmlns="http://www.w3.org/2000/svg"><path class="edge" d="M0,0 L20,0 L20,30 L0,30 Z"/><path class="edge" d="M30,0 L40,0 L40,15 L30,15 Z"/><path class="grain" d="M5,2 L5,25"/></svg>';
const imported=I.fromSvg(svg,{name:'Sinov'});
assert.strictEqual(imported.parts,2);
assert.strictEqual(imported.document.parts.length,2);
assert.strictEqual(imported.productionReady,false);
assert.strictEqual(imported.document.parts[0].allowance,0,'unverified seam allowance must not be invented');
assert.strictEqual(imported.document.parts[0].grainline,null,'grainline must not be guessed from an unrelated SVG line');
assert.strictEqual(imported.document.validate().valid,true);
const marker=root.TCMarkerImport.fromSvg(svg);
const packed=root.TCMarkerImport.fromSvg(svg);
assert.strictEqual(marker.parts,packed.parts);
const genericSvg='<svg xmlns="http://www.w3.org/2000/svg"><path d="M0,0 L20,0 L20,30 L0,30 Z"/><path class="grain" d="M5,2 L5,25"/></svg>';
assert.strictEqual(I.fromSvg(genericSvg).parts,1,'generic closed SVG path must import without TikuvCAD class metadata');
const transformedSvg='<svg xmlns="http://www.w3.org/2000/svg"><g transform="translate(10 5)"><path d="M0,0 L20,0 L20,30 L0,30 Z"/></g></svg>';
const transformed=I.fromSvg(transformedSvg);
assert.strictEqual(transformed.document.parts[0].contour[0].a.x,10,'SVG group transform must be applied');
assert.strictEqual(transformed.document.parts[0].contour[0].a.y,5,'DXF Y-up must be converted back to SVG Y-down');

function dxf(rows){return rows.map(x=>x[0]+'\n'+x[1]).join('\n')+'\n';}
const lw=dxf([['0','SECTION'],['2','ENTITIES'],['0','LWPOLYLINE'],['90','4'],['70','1'],['10','0'],['20','0'],['10','200'],['20','0'],['10','200'],['20','300'],['10','0'],['20','300'],['0','ENDSEC'],['0','EOF']]);
const dxfImported=I.fromDxf(lw,{units:'mm'});
assert.strictEqual(dxfImported.parts,1);
const seamDxf=lw.replace('0\nLWPOLYLINE\n','0\nLWPOLYLINE\n8\nSEAM\n');
assert.strictEqual(I.fromDxf(seamDxf,{units:'mm'}).parts,1,'external DXF SEAM layer must remain importable');
assert.strictEqual(dxfImported.document.parts[0].contour[1].b.x,20,'DXF mm coordinates must convert to cm');
const autoMm=lw.replace('0\nSECTION\n','0\nSECTION\n9\n$INSUNITS\n70\n4\n');
assert.strictEqual(I.fromDxf(autoMm).document.parts[0].contour[1].b.x,20,'DXF INSUNITS mm must be auto-detected');

const r12=dxf([['0','SECTION'],['2','ENTITIES'],['0','POLYLINE'],['70','1'],['0','VERTEX'],['10','0'],['20','0'],['0','VERTEX'],['10','20'],['20','0'],['0','VERTEX'],['10','20'],['20','30'],['0','VERTEX'],['10','0'],['20','30'],['0','SEQEND'],['0','ENDSEC'],['0','EOF']]);
assert.strictEqual(I.fromDxf(r12,{units:'cm'}).parts,1,'classic R12 POLYLINE must import');
assert.throws(()=>I.fromDxf('0\nSECTION\n2\nENTITIES\n0\nLINE\n0\nENDSEC\n'),/yopiq/);

assert.throws(()=>I.fromSvg('<svg><path class="edge" d="M0,0 L10,0 L10,10"/></svg>'),/kontur yopiq/);
assert.throws(()=>I.fromSvg('<svg><path class="edge" d="M0,0 L10,10 L0,10 L10,0 Z"/></svg>'),/o‘zini kesib/);
assert.throws(()=>I.fromSvg('<svg><path class="seam" d="M0,0 L10,0 L10,10 Z"/></svg>'),/edge konturlari topilmadi/);
console.log('Marker SVG import tests: all tests passed');
