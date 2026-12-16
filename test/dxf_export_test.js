const assert=require('assert'),fs=require('fs'),path=require('path'),box={};new Function('window',fs.readFileSync(path.join(__dirname,'..','app','assets','dxf-export.js'),'utf8'))(box);const D=box.TikuvCADDxf;
const parsed=D.parsePath('M0,0 L10,0 C10,5 5,10 0,10 Z',16);assert.strictEqual(parsed.closed,true);assert(parsed.points.length>4);
const dxf=D.svgToDxf('<svg><path class="edge" d="M0,0 L10,0 L10,10 L0,10 Z"/><line class="grain" x1="2" y1="2" x2="2" y2="8"/></svg>');
assert(dxf.includes('AC1009'));assert(dxf.includes('$INSUNITS'));assert(dxf.includes('CUT'));assert(dxf.includes('GRAIN'));assert(dxf.includes('100'));assert(dxf.endsWith('0\nEOF\n'));console.log('DXF export tests: all tests passed');
