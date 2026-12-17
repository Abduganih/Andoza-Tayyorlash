/* Regression tests for safe graded-size overlay rendering. */
const fs=require('fs'),path=require('path');
const window={TCCAD:{
 polygonArea:function(p){let a=0;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];a+=p[i].x*q.y-q.x*p[i].y;}return a/2;},
 polygonSelfIntersections:function(){return[];},
 polylineLength:function(p){let n=0;for(let i=1;i<p.length;i++)n+=Math.hypot(p[i].x-p[i-1].x,p[i].y-p[i-1].y);return n;}
}};
const src=fs.readFileSync(path.join(__dirname,'..','app','assets','grading-engine.js'),'utf8');
const G=new Function('window',src+'\nreturn window.TCGrading;')(window);
let failures=0;
function check(ok,msg){if(!ok){console.error('FAIL | '+msg);failures++;}else console.log('OK   | '+msg);}
function part(dx){const p=[[0+dx,0],[10+dx,0],[10+dx,20],[0+dx,20]];return{name:'Sinov detali',contour:p.map((a,i)=>({id:'s'+i,type:'line',a:{x:a[0],y:a[1]},b:{x:p[(i+1)%p.length][0],y:p[(i+1)%p.length][1]}})),notches:[],grainline:null};}
const sizes=G.sizes,series=sizes.map((size,i)=>({size,part:part(i*.2)}));
const svg=G.renderSeriesSvg(series,{validateGeometry:true});
check((svg.match(/data-size="/g)||[]).length===sizes.length,'42–54 overlay renders every size exactly once');
check(sizes.every(s=>svg.includes('data-size="'+s+'"')),'all required size labels are present');
let threw=false;try{G.renderSeriesSvg(series.concat([{size:48,part:part(0)}]),{validateGeometry:true});}catch(e){threw=/takrorlangan/.test(e.message);}
check(threw,'duplicate size is rejected instead of silently overwriting its geometry');
const open=part(0);open.contour.pop();threw=false;try{G.renderSeriesSvg([{size:48,part:open}],{validateGeometry:true});}catch(e){threw=/kontur yopilmagan/.test(e.message);}
check(threw,'open pattern contour is rejected before SVG export');
const bad=part(0);bad.contour[0].b.x=Infinity;threw=false;try{G.renderSeriesSvg([{size:48,part:bad}],{validateGeometry:true});}catch(e){threw=true;}
check(threw,'non-finite pattern coordinates are rejected before SVG export');
console.log(failures?'FAILURES: '+failures:'ALL GRADED RENDER TESTS PASSED');
process.exit(failures?1:0);
