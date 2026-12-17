const assert=require('assert'),fs=require('fs'),path=require('path'),box={};new Function('window',fs.readFileSync(path.join(__dirname,'..','app','assets','dxf-export.js'),'utf8'))(box);const D=box.TikuvCADDxf;
const parsed=D.parsePath('M0,0 L10,0 C10,5 5,10 0,10 Z',16);assert.strictEqual(parsed.closed,true);assert(parsed.points.length>4);
const arc=D.parsePath('M0,0 A5,5 0 0 1 10,0',16);assert(arc.points.length>=5,'SVG arc must be flattened for DXF');assert(Math.abs(arc.points[arc.points.length-1][0]-10)<1e-6,'arc endpoint X must be preserved');assert(Math.abs(arc.points[arc.points.length-1][1])<1e-6,'arc endpoint Y must be preserved');
assert.throws(()=>D.parsePath('M0,0 L10',16),/koordinatalari jufti/,'incomplete SVG paths must be rejected');assert.throws(()=>D.parsePath('M0,0 Q5,5 10,0',16),/qo‘llanmaydigan SVG buyruq/,'unsupported path commands must be rejected explicitly');
const dxf=D.svgToDxf('<svg><path class="edge" d="M0,0 L10,0 L10,10 L0,10 Z"/><line class="grain" x1="2" y1="2" x2="2" y2="8"/></svg>');
assert(dxf.includes('AC1009'));assert(dxf.includes('$INSUNITS'));assert(dxf.includes('SEAM'),'base pattern edge must be exported as the stitch/seam line');assert(dxf.includes('GRAIN'));assert(dxf.includes('100'));assert(dxf.endsWith('0\nEOF\n'));
const allowanceDxf=D.svgToDxf('<svg><path class="edge" data-role="cut-line" d="M-1,-1 L11,-1 L11,11 L-1,11 Z"/><path class="edge" data-role="seam-line" d="M0,0 L10,0 L10,10 L0,10 Z"/></svg>');
assert(allowanceDxf.includes('8\nCUT\n'),'seam-allowance outline must be on CUT layer');
assert(allowanceDxf.includes('8\nSEAM\n'),'original pattern contour must be on SEAM layer');

// Marker exports must preserve separate cutting and stitching layers in DXF.
const markerBox={};new Function('window',fs.readFileSync(path.join(__dirname,'..','app','assets','marker-engine.js'),'utf8'))(markerBox);const part={id:'front',name:'Old',quantity:1,allowance:1,grainline:{a:{x:10,y:5},b:{x:10,y:25}},notches:[{id:'n1',at:{x:0,y:10}}],contour:[{type:'line',a:{x:0,y:0},b:{x:20,y:0}},{type:'line',a:{x:20,y:0},b:{x:20,y:30}},{type:'line',a:{x:20,y:30},b:{x:0,y:30}},{type:'line',a:{x:0,y:30},b:{x:0,y:0}}]};const markerSvg=markerBox.TCMarker.toSvg(markerBox.TCMarker.pack([part],{fabricWidth:60,includeAllowance:true}));const markerDxf=D.svgToDxf(markerSvg);assert(markerDxf.includes('8\nCUT\n'),'cut contour must be exported to CUT layer');assert(markerDxf.includes('8\nSEAM\n'),'stitch contour must be exported to SEAM layer');assert(markerDxf.includes('8\nGRAIN\n'),'grainline must be exported to GRAIN layer');assert(markerDxf.includes('8\nNOTCH\n'),'notch marks must be exported to NOTCH layer');
// Tunic sleeve/armhole notches must remain on the dedicated DXF layer.
const patternBox={};new Function('window',fs.readFileSync(path.join(__dirname,'..','app','assets','patterns.js'),'utf8'))(patternBox);
const tunicSvg=patternBox.TC.buildSVG('tunika',patternBox.TC.DEFAULTS.ayol).svg;
const tunicDxf=D.svgToDxf(tunicSvg);
assert(tunicDxf.includes('8\nNOTCH\n'),'tunic notches must be exported to NOTCH layer');
assert(!/NaN|Infinity/.test(tunicDxf),'DXF must not contain invalid numeric values');
// SVG affine transforms must be applied to exported millimetre coordinates.
const transformed=D.svgToDxf('<svg><g transform="translate(2 3)"><g transform="scale(2)"><line class="grain" x1="1" y1="1" x2="2" y2="1"/></g></g></svg>');
assert(transformed.includes('10\n40\n20\n-50\n'),'nested translate + scale must transform the first point');
assert(transformed.includes('11\n60\n21\n-50\n'),'nested translate + scale must transform the second point');
const rotated=D.svgToDxf('<svg><g transform="translate(10 0) rotate(90)"><line x1="1" y1="0" x2="2" y2="0"/></g></svg>');
assert(rotated.includes('10\n100\n20\n-10\n'),'rotation and translation must be composed');
const matrix=D.svgToDxf('<svg><g transform="matrix(2 0 0 3 1 4)"><line x1="1" y1="1" x2="2" y2="2"/></g></svg>');
assert(matrix.includes('10\n30\n20\n-70\n'),'matrix transform must be supported');
assert.throws(()=>D.svgToDxf('<svg><g transform="perspective(2)"><line x1="0" y1="0" x2="1" y2="1"/></g></svg>'),/Qo‘llanmaydigan SVG transform/,'unsupported transforms must fail explicitly');

const ownTransform=D.svgToDxf('<svg><line transform="translate(3 4) scale(2)" x1="1" y1="1" x2="2" y2="1"/></svg>');
assert(ownTransform.includes('10\n50\n20\n-60\n'),'element-level transforms must be applied to line geometry');
const pathTransform=D.svgToDxf('<svg><path transform="translate(2 3)" d="M1,1 L2,1"/></svg>');
assert(pathTransform.includes('10\n30\n20\n-40\n'),'element-level transforms must be applied to path geometry');
assert.throws(()=>D.svgToDxf('<svg><g><line x1="0" y1="0" x2="1" y2="1"/></svg>'),/SVG group yopilmagan/,'unclosed SVG groups must be rejected');
assert.throws(()=>D.svgToDxf('<svg></g></svg>'),/SVG group yopilishi mos emas/,'unexpected group closings must be rejected');
console.log('DXF export tests: all tests passed');

const editorGrid=D.svgToDxf('<svg><g data-editor-only="true"><path class="edge" d="M0,0 L99,99"/><g><line x1="1" y1="1" x2="2" y2="2"/></g></g><path class="edge" d="M0,0 L10,0"/></svg>');
assert(!editorGrid.includes('99'),'editor-only grid geometry must never enter DXF output');
assert(editorGrid.includes('10\n100\n20\n0\n'),'real pattern geometry must remain in DXF after editor grid is skipped');
