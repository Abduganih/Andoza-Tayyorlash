const assert=require('assert'),fs=require('fs'),path=require('path');const box={};new Function('window',fs.readFileSync(path.join(__dirname,'..','app','assets','marker-engine.js'),'utf8'))(box);const M=box.TCMarker;
const parts=[{id:'front',name:'Old bo‘lak',quantity:2,allowance:1,contour:[{type:'line',a:{x:0,y:0},b:{x:20,y:0}},{type:'line',a:{x:20,y:0},b:{x:20,y:30}},{type:'line',a:{x:20,y:30},b:{x:0,y:30}},{type:'line',a:{x:0,y:30},b:{x:0,y:0}}]},{id:'sleeve',name:'Yeng',quantity:1,allowance:0.7,grainline:{a:{x:0,y:0},b:{x:0,y:10}},notches:[{id:'sleeve-notch',at:{x:0,y:7.5},label:'old'}],contour:[{type:'line',a:{x:0,y:0},b:{x:10,y:0}},{type:'line',a:{x:10,y:0},b:{x:10,y:15}},{type:'line',a:{x:10,y:15},b:{x:0,y:15}},{type:'line',a:{x:0,y:15},b:{x:0,y:0}}]}];
const r=M.pack(parts,{fabricWidth:150,gap:1,margin:2,includeAllowance:true,allowRotate:true});
assert.strictEqual(r.placements.length,3);assert(r.length>0);assert(r.efficiency>0&&r.efficiency<=1);assert(r.estimatedWastePercent>=0&&r.estimatedWastePercent<=100,'estimated waste must be a percentage');assert.strictEqual(r.method,'convex-decomposed-nfp+vertex-edge-projection-bottom-left-multi-heuristic');assert(['area','height','width','max-side','perimeter'].includes(r.sortStrategy),'marker must report the selected multi-heuristic ordering');
r.placements.forEach(p=>{assert(p.x>=2&&p.y>=2);assert(p.x+p.width<=148+1e-8);});
assert.strictEqual(r.placements.length,3,'marker must return every requested copy');
r.placements.forEach((p)=>{assert(Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.width)&&Number.isFinite(p.height),'marker placements must contain finite bounds');assert(p.width>0&&p.height>0,'marker placements must have positive dimensions');assert(p.x>=2-1e-7&&p.y>=2-1e-7&&p.x+p.width<=148+1e-7,'marker placement must stay inside usable fabric');});
function polysOverlap(a,b){for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++){const p=a[i],q=a[(i+1)%a.length],u=b[j],v=b[(j+1)%b.length],cross=(x,y,z)=>(y.x-x.x)*(z.y-x.y)-(y.y-x.y)*(z.x-x.x);if(cross(p,q,u)*cross(p,q,v)<-1e-8&&cross(u,v,p)*cross(u,v,q)<-1e-8)return true;}return false;}
const polyPlaced=r.placements.map(p=>({p,pts:p.polygon.map(q=>{const b=p.sourceBounds,x=q.x-b.minX,y=q.y-b.minY;if(p.rotation===90)return{x:p.x+(b.maxY-b.minY-y),y:p.y+x};if(p.rotation===180)return{x:p.x+(b.maxX-b.minX-x),y:p.y+(b.maxY-b.minY-y)};if(p.rotation===270)return{x:p.x+y,y:p.y+(b.maxX-b.minX-x)};return{x:p.x+x,y:p.y+y};})}));for(let i=0;i<polyPlaced.length;i++)for(let j=i+1;j<polyPlaced.length;j++)assert(!polysOverlap(polyPlaced[i].pts,polyPlaced[j].pts));

const missingId=JSON.parse(JSON.stringify(parts[0]));delete missingId.id;
assert.throws(()=>M.pack([missingId],{fabricWidth:80}),/noyob ID/,'marker must reject parts without stable IDs');
const duplicateId=JSON.parse(JSON.stringify(parts[1]));duplicateId.id=parts[0].id;
assert.throws(()=>M.pack([parts[0],duplicateId],{fabricWidth:150}),/takroriy detal ID/,'marker must reject duplicate part IDs');
const excessiveQty=JSON.parse(JSON.stringify(parts[0]));excessiveQty.quantity=10001;
assert.throws(()=>M.pack([excessiveQty],{fabricWidth:80}),/1 dan 10000 gacha/,'marker must cap per-part quantities');
const excessiveTotal=[Object.assign({},parts[0],{quantity:10000}),Object.assign({},parts[1],{quantity:10000}),Object.assign({},parts[0],{id:'front-extra',quantity:1})];
assert.throws(()=>M.pack(excessiveTotal,{fabricWidth:150}),/jami detallar soni 20000/,'marker must cap total copies before allocating placement objects');
const offset=M.offsetPolygon(parts[0].contour.map(s=>s.a),1);
const ob=M.bounds(offset);
assert(Math.abs(ob.minX+1)<1e-8&&Math.abs(ob.minY+1)<1e-8,'seam allowance expands outside the cut contour');
assert(Math.abs(ob.maxX-21)<1e-8&&Math.abs(ob.maxY-31)<1e-8,'seam allowance has exact rectangular offset');
assert.throws(()=>M.offsetPolygon(parts[0].contour.map(s=>s.a),-1),/manfiy/);

assert.strictEqual(r.placements.filter(p=>p.partId==='front').length,2);assert.strictEqual(r.placements.find(p=>p.partId==='sleeve').rotation,0);assert.deepStrictEqual(r.placements.find(p=>p.partId==='sleeve').allowedRotations,[0],'grainline detail must never rotate');
const grainlineHalfTurn=M.pack([parts[1]],{fabricWidth:40,gap:1,margin:1,allowRotate:true,allowHalfTurn:true});
assert.deepStrictEqual(grainlineHalfTurn.placements[0].allowedRotations,[0,180],'grainline must remain parallel to fabric length while allowing a safe 180-degree half-turn');
assert.strictEqual(grainlineHalfTurn.placements[0].rotation,0,'half-turn is only selected when it improves the marker layout');assert.deepStrictEqual(r.placements.find(p=>p.partId==='front').allowedRotations,[0,90,270],'half-turn stays disabled unless explicitly enabled');const frontPlacement=r.placements.find(p=>p.partId==='front');assert.strictEqual(frontPlacement.seamAllowance,1,'marker output must retain the configured seam allowance');const markerSvg=M.toSvg(r);assert(markerSvg.includes('data-role="cut-line"'));assert(markerSvg.includes('data-role="stitch-line"'));assert(markerSvg.includes('stroke-dasharray'), 'stitch line must be visually distinct from the cut line');assert(markerSvg.includes('class="grain"'),'grainline must appear in marker output');assert(markerSvg.includes('data-role="notch"'),'notch marks must appear in marker output');
const notchTag=(markerSvg.match(/<line[^>]*data-role="notch"[^>]*>/)||[])[0];
assert(notchTag,'notch must be emitted as a geometric line');
const notchX1=Number((notchTag.match(/x1="([^"]+)"/)||[])[1]);
const notchX2=Number((notchTag.match(/x2="([^"]+)"/)||[])[1]);
assert(Math.abs(Math.abs(notchX2-notchX1)-0.7)<0.002,'notch must connect cut edge to projected stitch line by seam allowance width');
assert.throws(()=>M.pack(parts,{fabricWidth:2}),/noto‘g‘ri/);
const rotated=M.rotatePolygon([{x:0,y:0},{x:4,y:0},{x:4,y:2},{x:0,y:2}],180);assert.deepStrictEqual(rotated,[{x:0,y:0},{x:-4,y:0},{x:-4,y:-2},{x:0,y:-2}],'180 degree transform must preserve exact geometry');
const halfTurn=M.pack([parts[0]],{fabricWidth:60,gap:1,margin:1,allowHalfTurn:true});assert.deepStrictEqual(halfTurn.placements[0].allowedRotations,[0,180]);
const directional=Object.assign({},parts[0],{id:'nap-front',directional:true});const directionalResult=M.pack([directional],{fabricWidth:60,allowRotate:true,allowHalfTurn:true});assert.deepStrictEqual(directionalResult.placements[0].allowedRotations,[0],'directional fabric detail must not rotate');

// Concave pattern parts remain valid and use the polygon-based candidate search.
const concave={id:'notch-shape',name:'O‘yma detal',quantity:1,contour:[
 {type:'line',a:{x:0,y:0},b:{x:30,y:0}},
 {type:'line',a:{x:30,y:0},b:{x:30,y:10}},
 {type:'line',a:{x:30,y:10},b:{x:10,y:10}},
 {type:'line',a:{x:10,y:10},b:{x:10,y:30}},
 {type:'line',a:{x:10,y:30},b:{x:0,y:30}},
 {type:'line',a:{x:0,y:30},b:{x:0,y:0}}
]};
const concaveResult=M.pack([concave,parts[1]],{fabricWidth:80,gap:0.8,margin:1,allowRotate:true});
assert.strictEqual(concaveResult.placements.length,2);
assert(concaveResult.length>0&&concaveResult.efficiency>0);
assert.strictEqual(concaveResult.method,'convex-decomposed-nfp+vertex-edge-projection-bottom-left-multi-heuristic');


const largeSquare=[{x:0,y:0},{x:10,y:0},{x:10,y:10},{x:0,y:10}];
const containedSquare=[{x:2,y:2},{x:3,y:2},{x:3,y:3},{x:2,y:3}];
const nearSquare=[{x:10.4,y:2},{x:11.4,y:2},{x:11.4,y:3},{x:10.4,y:3}];
const clearSquare=[{x:10.6,y:2},{x:11.6,y:2},{x:11.6,y:3},{x:10.6,y:3}];
assert(M.polygonsConflict(largeSquare,containedSquare,0),'fully contained details must be treated as collision');
assert(M.polygonsConflict(largeSquare,nearSquare,0.5),'details closer than required gap must collide');
assert(!M.polygonsConflict(largeSquare,clearSquare,0.5),'details meeting the required clearance must be accepted');
assert(!M.polygonsConflict(largeSquare,[{x:10.5,y:2},{x:11.5,y:2},{x:11.5,y:3},{x:10.5,y:3}],0.5),'exact clearance distance must be accepted');
assert(M.polygonsConflict(largeSquare,[{x:10,y:0},{x:12,y:0},{x:12,y:2},{x:10,y:2}],0),'touching edges must not be accepted as a valid zero-gap placement');


const clockwiseSquare=largeSquare.slice().reverse();
const clockwiseOffset=M.offsetPolygon(clockwiseSquare,1);
const clockwiseBounds=M.bounds(clockwiseOffset);
assert(Math.abs(clockwiseBounds.minX+1)<1e-8&&Math.abs(clockwiseBounds.minY+1)<1e-8,'clockwise contour offset must expand outward');
assert(Math.abs(clockwiseBounds.maxX-11)<1e-8&&Math.abs(clockwiseBounds.maxY-11)<1e-8,'clockwise contour offset bounds must be orientation-independent');
const bowTie={id:'invalid-bow-tie',name:'Noto‘g‘ri kontur',quantity:1,contour:[
 {type:'line',a:{x:0,y:0},b:{x:10,y:10}},
 {type:'line',a:{x:10,y:10},b:{x:0,y:10}},
 {type:'line',a:{x:0,y:10},b:{x:10,y:0}},
 {type:'line',a:{x:10,y:0},b:{x:0,y:0}}
]};
assert.throws(()=>M.pack([bowTie],{fabricWidth:50}),/yuzasi nol|o‘zini kesib o‘tadi/,'self-intersecting contour must be rejected before nesting');

const badCoordinate={id:'bad-coordinate',name:'Noto‘g‘ri koordinata',quantity:1,contour:[
 {type:'line',a:{x:0,y:0},b:{x:10,y:0}},
 {type:'line',a:{x:10,y:0},b:{x:10,y:10}},
 {type:'line',a:{x:10,y:10},b:{x:0,y:10}},
 {type:'line',a:{x:0,y:10},b:{x:0,y:0}}
]};
badCoordinate.contour[1].b.x=NaN;
assert.throws(()=>M.pack([badCoordinate],{fabricWidth:50}),/noto‘g‘ri koordinata/,'non-finite coordinates must be rejected');
const zeroEdge={id:'zero-edge',name:'Nol qirra',quantity:1,contour:[
 {type:'line',a:{x:0,y:0},b:{x:10,y:0}},
 {type:'line',a:{x:10,y:0},b:{x:10,y:0}},
 {type:'line',a:{x:10,y:0},b:{x:0,y:10}},
 {type:'line',a:{x:0,y:10},b:{x:0,y:0}}
]};
assert.throws(()=>M.pack([zeroEdge],{fabricWidth:50}),/uzunligi nol/,'zero-length edges must be rejected');
assert.throws(()=>M.pack([],{fabricWidth:50}),/kamida bitta detal/,'empty marker documents must be rejected');
const invalidQty=Object.assign({},parts[0],{quantity:0});
assert.throws(()=>M.pack([invalidQty],{fabricWidth:60}),/musbat butun son/,'zero quantity must not silently become one piece');
const fractionalQty=Object.assign({},parts[0],{quantity:1.5});
assert.throws(()=>M.pack([fractionalQty],{fabricWidth:60}),/musbat butun son/,'fractional quantity must be rejected');
const invalidAllowance=Object.assign({},parts[0],{allowance:NaN});
assert.throws(()=>M.pack([invalidAllowance],{fabricWidth:60,includeAllowance:true}),/chok haqi/,'non-finite seam allowance must be rejected rather than treated as zero');
console.log('Marker engine tests: all tests passed');

// Adaptive Bezier flattening uses more points for tighter tolerances.
const curvedPart={id:'curve',name:'Egri detal',contour:[
 {type:'cubic',a:{x:0,y:0},c1:{x:0,y:30},c2:{x:30,y:30},b:{x:30,y:0}},
 {type:'line',a:{x:30,y:0},b:{x:30,y:-10}},
 {type:'line',a:{x:30,y:-10},b:{x:0,y:-10}},
 {type:'line',a:{x:0,y:-10},b:{x:0,y:0}}
]};
const fineCurve=M.flatten(curvedPart,20,0.01),coarseCurve=M.flatten(curvedPart,20,0.5);
assert(fineCurve.length>coarseCurve.length,'tighter curve tolerance must create more contour points');
assert(fineCurve.length>10,'high-curvature Bezier must be adaptively subdivided');
assert.throws(()=>M.flatten(curvedPart,20,0),/aniqligi/,'zero curve tolerance must be rejected');

// Offset validates its input even when called independently of marker preparation.
assert.throws(()=>M.offsetPolygon([{x:0,y:0},{x:10,y:10},{x:0,y:10},{x:10,y:0}],1),/boshlang‘ich kontur o‘zini kesib/);
assert.throws(()=>M.offsetPolygon([{x:0,y:0},{x:10,y:0},{x:10,y:0},{x:0,y:10}],1),/uzunligi nol/);
assert.throws(()=>M.offsetPolygon([{x:0,y:0},{x:10,y:0},{x:20,y:0}],1),/yuzasi nol/);
const concaveOffset=M.offsetPolygon(concave.contour.map(s=>s.a),1);
const concaveOffsetBounds=M.bounds(concaveOffset);
assert(Math.abs(concaveOffsetBounds.minX+1)<1e-8&&Math.abs(concaveOffsetBounds.minY+1)<1e-8,'concave offset must expand outward on lower/left edges');
assert(Math.abs(concaveOffsetBounds.maxX-31)<1e-8&&Math.abs(concaveOffsetBounds.maxY-31)<1e-8,'concave offset must expand outward on upper/right edges');

// Candidate search exposes vertex-to-vertex alignment while retaining collision clearance.
const pocketParts=[
 {id:'wide',name:'Keng detal',quantity:1,contour:[
  {type:'line',a:{x:0,y:0},b:{x:40,y:0}},{type:'line',a:{x:40,y:0},b:{x:40,y:10}},
  {type:'line',a:{x:40,y:10},b:{x:30,y:10}},{type:'line',a:{x:30,y:10},b:{x:30,y:30}},
  {type:'line',a:{x:30,y:30},b:{x:10,y:30}},{type:'line',a:{x:10,y:30},b:{x:10,y:10}},
  {type:'line',a:{x:10,y:10},b:{x:0,y:10}},{type:'line',a:{x:0,y:10},b:{x:0,y:0}}
 ]},
 {id:'small',name:'Kichik detal',quantity:1,contour:[
  {type:'line',a:{x:0,y:0},b:{x:8,y:0}},{type:'line',a:{x:8,y:0},b:{x:8,y:8}},
  {type:'line',a:{x:8,y:8},b:{x:0,y:8}},{type:'line',a:{x:0,y:8},b:{x:0,y:0}}
 ]}
];
const pocketResult=M.pack(pocketParts,{fabricWidth:60,gap:0.5,margin:1});
assert.strictEqual(pocketResult.placements.length,2,'vertex alignment candidate search must place both details');
assert.strictEqual(pocketResult.method,'convex-decomposed-nfp+vertex-edge-projection-bottom-left-multi-heuristic');


// Convex no-fit polygon is the Minkowski sum of the fixed polygon and -moving polygon.
const fixedSquare=[{x:0,y:0},{x:10,y:0},{x:10,y:10},{x:0,y:10}];
const movingSquare=[{x:0,y:0},{x:2,y:0},{x:2,y:2},{x:0,y:2}];
assert(M.isConvex(fixedSquare)&&M.isConvex(movingSquare),'squares must be recognized as convex');
assert(!M.isConvex(concave.contour.map(s=>s.a)),'concave piece must not be passed to convex NFP');
const squareNfp=M.noFitPolygon(fixedSquare,movingSquare);
const nfpBounds=M.bounds(squareNfp);
assert(Math.abs(nfpBounds.minX+2)<1e-8&&Math.abs(nfpBounds.minY+2)<1e-8,'NFP lower bounds must equal fixed minus moving extents');
assert(Math.abs(nfpBounds.maxX-10)<1e-8&&Math.abs(nfpBounds.maxY-10)<1e-8,'NFP upper bounds must equal fixed polygon extents');
assert.strictEqual(squareNfp.length,4,'axis-aligned square NFP must remain a four-corner convex polygon');
assert.strictEqual(M.noFitPolygon(concave.contour.map(s=>s.a),movingSquare),null,'concave polygons must use non-NFP fallback rather than convex hull approximation');

// NFP regression suite is part of the marker CI gate.


// Concave contours are ear-clipped into triangles; NFP is built for every convex pair.
const concavePoly=concave.contour.map(s=>s.a);
const triangles=M.triangulate(concavePoly);
assert(triangles&&triangles.length===concavePoly.length-2,'simple concave polygon must triangulate into n-2 triangles');
const triArea=triangles.reduce((sum,t)=>sum+Math.abs(M.bounds(t).maxX-M.bounds(t).minX)*0+Math.abs((t[0].x*(t[1].y-t[2].y)+t[1].x*(t[2].y-t[0].y)+t[2].x*(t[0].y-t[1].y))/2),0);
assert(Math.abs(triArea-Math.abs(concavePoly.reduce((sum,p,i)=>sum+p.x*concavePoly[(i+1)%concavePoly.length].y-concavePoly[(i+1)%concavePoly.length].x*p.y,0)/2))<1e-7,'triangle areas must preserve concave polygon area');
const concaveNfps=M.noFitPolygons(concavePoly,movingSquare);
assert(concaveNfps&&concaveNfps.length===triangles.length,'concave NFP decomposition must produce triangle-pair forbidden regions');
assert(concaveNfps.every(n=>n.length>=3&&M.isConvex(n)),'each decomposed NFP region must be convex');
assert.strictEqual(M.triangulate([{x:0,y:0},{x:10,y:10},{x:0,y:10},{x:10,y:0}]),null,'self-intersecting polygon must not triangulate');

// CI trigger for latest concave NFP regression coverage.


const expandedSquare=M.expandConvexPolygon(fixedSquare,1),expandedBounds=M.bounds(expandedSquare);
assert(Math.abs(expandedBounds.minX+1)<1e-8&&Math.abs(expandedBounds.minY+1)<1e-8,'NFP clearance expansion must extend each lower edge by the requested gap');
assert(Math.abs(expandedBounds.maxX-11)<1e-8&&Math.abs(expandedBounds.maxY-11)<1e-8,'NFP clearance expansion must extend each upper edge by the requested gap');
assert.throws(()=>M.expandConvexPolygon(concavePoly,1),/qavariq/,'NFP expansion must reject concave input');
const boundaryCrossings=M.polygonBoundaryIntersections([
 [{x:0,y:0},{x:10,y:0},{x:10,y:10},{x:0,y:10}],
 [{x:5,y:-5},{x:15,y:-5},{x:15,y:5},{x:5,y:5}]
]);
assert(boundaryCrossings.some(p=>Math.abs(p.x-5)<1e-8&&Math.abs(p.y)<1e-8),'decomposed NFP union candidate generation must include intersecting region boundaries');


// Marker inputs with malformed production marks must fail with a clear validation error.
const badNotchPart=JSON.parse(JSON.stringify(parts[0]));
badNotchPart.id='bad-notch';
badNotchPart.name='Noto‘g‘ri kertikli detal';
badNotchPart.notches=[{id:'bad-notch-1',at:null}];
assert.throws(()=>M.pack([badNotchPart],{fabricWidth:80,gap:1,margin:1}),/kertik koordinatasi noto‘g‘ri/,'marker must reject malformed notch coordinates before nesting');
const badGrainPart=JSON.parse(JSON.stringify(parts[0]));
badGrainPart.id='bad-grain';
badGrainPart.name='Noto‘g‘ri tanda ipli detal';
badGrainPart.grainline={a:{x:0,y:0},b:{x:0,y:0}};
assert.throws(()=>M.pack([badGrainPart],{fabricWidth:80,gap:1,margin:1}),/tanda ipi chizig‘i noto‘g‘ri/,'marker must reject zero-length grainline before nesting');

// Cut-on-fold parts must never be silently nested as full standalone pieces.
assert.throws(()=>M.flatten(parts[0],0),/1 dan 4096 gacha/,'zero curve subdivision steps must be rejected');
assert.throws(()=>M.flatten(parts[0],-1),/1 dan 4096 gacha/,'negative curve subdivision steps must be rejected');
assert.throws(()=>M.flatten(parts[0],1.5),/1 dan 4096 gacha/,'fractional curve subdivision steps must be rejected');
assert.throws(()=>M.flatten(parts[0],4097),/1 dan 4096 gacha/,'excessive curve subdivision steps must be rejected');
const foldedPart=Object.assign({},parts[0],{id:'folded-front',name:'Buklama old bo‘lak',cutOnFold:true});
assert.throws(()=>M.pack([foldedPart],{fabricWidth:80,gap:1,margin:1}),/buklab kesiladigan detal.*foldLine geometriyasi/,'cut-on-fold part must be rejected until fold-line geometry is supported');


// Marker flattening must reject disconnected/open contours instead of inventing a closing edge.
const disconnected=JSON.parse(JSON.stringify(parts[0]));
disconnected.id='disconnected';
disconnected.name='Ulanmagan detal';
disconnected.contour[1].a={x:22,y:0};
assert.throws(()=>M.pack([disconnected],{fabricWidth:80}),/segment oldingi segmentga ulanmagan/,'disconnected contour segments must be rejected');
const openContour=JSON.parse(JSON.stringify(parts[0]));
openContour.id='open-contour';
openContour.name='Ochiq detal';
openContour.contour.pop();
assert.throws(()=>M.pack([openContour],{fabricWidth:80}),/konturi yopilmagan/,'open contour must not be silently closed by marker');
const brokenCurve={id:'broken-curve',name:'Nazorat nuqtasi xato',contour:[
 {type:'cubic',a:{x:0,y:0},c1:{x:0,y:10},c2:{x:10,y:10},b:{x:10,y:0}},
 {type:'line',a:{x:10,y:0},b:{x:10,y:-5}},
 {type:'line',a:{x:10,y:-5},b:{x:0,y:-5}},
 {type:'line',a:{x:0,y:-5},b:{x:0,y:0}}
]};
brokenCurve.contour[0].c2.x=NaN;
assert.throws(()=>M.pack([brokenCurve],{fabricWidth:80}),/nazorat nuqtalari noto‘g‘ri/,'non-finite Bezier controls must be rejected');
const defaultFine=M.flatten(curvedPart,20);
assert(defaultFine.length>=fineCurve.length,'default marker curve tolerance must be at least as accurate as the 0.01 cm test tolerance');
assert.throws(()=>M.pack([curvedPart],{fabricWidth:80,curveTolerance:0}),/aniqligi/,'marker packing must reject zero curve tolerance');
