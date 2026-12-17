/* BLUE DRESS parametric block preview.
 * Standardized draft assumptions for size 48; verify with a toile before production.
 * Coordinates and output SVG units are centimetres. This is a graded draft preview,
 * not a factory-approved pattern block.
 */
(function(root){
'use strict';
var SIZES=[42,44,46,48,50,52,54];
var COLORS={42:'#e4572e',44:'#f3a712',46:'#65a30d',48:'#111827',50:'#0e9f9a',52:'#2563eb',54:'#9333ea'};
var BASE={
 42:{bust:84,waist:68,hip:92},44:{bust:88,waist:72,hip:96},
 46:{bust:92,waist:76,hip:100},48:{bust:96,waist:80,hip:104},
 50:{bust:100,waist:84,hip:108},52:{bust:104,waist:88,hip:112},
 54:{bust:108,waist:92,hip:116}
};
function n(v,label){if(!Number.isFinite(v)||v<=0)throw new TypeError((label||'O‘lchov')+' musbat son bo‘lishi kerak');return v;}
function r(v){return Math.round(v*100)/100;}
function path(d,cls){return '<path class="'+cls+'" d="'+d+'"/>';}
function line(x1,y1,x2,y2,cls){return '<path class="'+cls+'" d="M'+r(x1)+' '+r(y1)+' L'+r(x2)+' '+r(y2)+'"/>';}
function text(x,y,value,cls,anchor){return '<text class="'+(cls||'label')+'" x="'+r(x)+'" y="'+r(y)+'"'+(anchor?' text-anchor="'+anchor+'"':'')+'>'+value+'</text>';}
function sizeMeasurements(size,custom){
 var b=BASE[size],scale=(size-48)/2;
 var bust=custom&&size===48&&Number.isFinite(custom.bust)?n(custom.bust,'Ko‘krak aylanasi'):b.bust;
 var waist=custom&&size===48&&Number.isFinite(custom.waist)?n(custom.waist,'Bel aylanasi'):b.waist;
 var hip=custom&&size===48&&Number.isFinite(custom.hip)?n(custom.hip,'Bo‘ksa aylanasi'):b.hip;
 return{size:size,bust:bust,waist:waist,hip:hip,backLength:39+scale*.25,frontLength:42+scale*.25,shoulder:13.5+scale*.12,neckHalf:7.2+scale*.08,armDepth:20+scale*.18,sleeveLength:43,finishedCuff:6,peplumLength:19,beltFinishedWidth:5};
}
function bodice(m,front){
 var bustW=m.bust/4+1.2,waistW=m.waist/4+.5,neck=m.neckHalf,shoulder=m.shoulder,arm=m.armDepth,len=front?m.frontLength:m.backLength,sideWaistY=(m.frontLength+m.backLength)/2,neckDepth=front?8.2:2.2;
 var shoulderDrop=front?3.8:2.8,shoulderX=neck+shoulder,armX=bustW;
 var dart=Math.max(1.2,Math.min(3.4,(bustW-waistW)*.58)),waistSide=waistW+dart*.25;
 // Half-pattern geometry: centre-front/back neckline -> neck/shoulder point -> armhole -> side seam.
 var d='M0 '+r(neckDepth)+
 ' C'+r(neck*.18)+' '+r(neckDepth*.38)+' '+r(neck*.68)+' 0 '+r(neck)+' 0'+
 ' L'+r(shoulderX)+' '+r(shoulderDrop)+
 ' C'+r(shoulderX+1.8)+' '+r(arm*.22)+' '+r(armX-2.6)+' '+r(arm*.58)+' '+r(armX)+' '+r(arm)+
 ' C'+r(armX-1)+' '+r(arm+(sideWaistY-arm)*.38)+' '+r(waistSide+1)+' '+r(sideWaistY-3)+' '+r(waistSide)+' '+r(sideWaistY)+
 ' L0 '+r(len)+' Z';
 var armholeLength=root.TCCAD.cubicLength({x:shoulderX,y:shoulderDrop},{x:shoulderX+1.8,y:arm*.22},{x:armX-2.6,y:arm*.58},{x:armX,y:arm},.0005);
 var necklineLength=root.TCCAD.cubicLength({x:0,y:neckDepth},{x:neck*.18,y:neckDepth*.38},{x:neck*.68,y:0},{x:neck,y:0},.0005);
 var shoulderLength=Math.hypot(shoulder,shoulderDrop);
 var dx=Math.max(waistW*.34,Math.min(waistW*.62,waistW*.48));
 var dartTop=front?len-2:len-2, dartEnd=len-14;
 var details=path(d,'edge')+
 // Explicit construction references on the base-size layer.
 line(neck,0,shoulderX,shoulderDrop,'shoulderMeasure')+
 text(neck+shoulder*.5,shoulderDrop-1.1,'YELKA '+r(shoulder)+' sm','measureLabel','middle')+
 text(neck*.48,front?neckDepth*.58:neckDepth*.72,'YOQA '+r(neck*2)+' × '+r(neckDepth)+' sm','measureLabel','middle')+
 line(1.8,7,1.8,len-5,'grain')+
 path('M1.8 '+r(len-5)+' l-0.7 1.8 h1.4 z','grainFill')+
 path('M'+r(dx-dart/2)+' '+r(dartTop)+' L'+r(dx)+' '+r(dartEnd)+' L'+r(dx+dart/2)+' '+r(dartTop),'dart')+
 line(dx,dartEnd,dx,len+1,'fold');
 var sideSeamLength=root.TCCAD.cubicLength({x:armX,y:arm},{x:armX-1,y:arm+(sideWaistY-arm)*.38},{x:waistSide+1,y:sideWaistY-3},{x:waistSide,y:sideWaistY},.0005);
 return{svg:details,width:bustW,height:len,waistWidth:waistW,armX:armX,armY:arm,sideSeamLength:sideSeamLength,armholeLength:armholeLength,necklineLength:necklineLength,shoulderLength:shoulderLength};
}
function peplum(m,front){
 var waistW=m.waist/4+.5,hemW=waistW*1.48,depth=m.peplumLength;
 var d='M0 0 C'+r(waistW*.34)+' -0.2 '+r(waistW*.72)+' 0 '+r(waistW)+' 0'+
 ' C'+r(waistW+2)+' '+r(depth*.34)+' '+r(hemW+1)+' '+r(depth*.68)+' '+r(hemW)+' '+r(depth)+
 ' L0 '+r(depth)+' C-1 '+r(depth*.68)+' -1 '+r(depth*.34)+' 0 0 Z';
 return{svg:path(d,'edge')+line(1.8,2,1.8,depth-2,'grain')+path('M1.8 '+r(depth-2)+' l-.7 1.8 h1.4 z','grainFill'),width:hemW,height:depth};
}
function sleeve(m,targetCapLength){
 var capW=m.bust*.205+3,half=capW/2,length=m.sleeveLength;
 function capLength(h){
  var a=root.TCCAD.cubicLength({x:0,y:h},{x:capW*.08,y:h*.18},{x:half*.56,y:0},{x:half,y:0},.0005);
  var b=root.TCCAD.cubicLength({x:half,y:0},{x:capW-half*.56,y:0},{x:capW*.92,y:h*.18},{x:capW,y:h},.0005);
  return a+b;
 }
 // Fit sleeve-cap curve to front + back armhole length with 1 cm ease.
 var desired=targetCapLength+1,lo=4,hi=32,capH=10.5;
 if(desired>=capLength(lo)&&desired<=capLength(hi)){
  for(var it=0;it<48;it++){capH=(lo+hi)/2;if(capLength(capH)<desired)lo=capH;else hi=capH;}
 }else capH=Math.abs(capLength(lo)-desired)<Math.abs(capLength(hi)-desired)?lo:hi;
 var actualCapLength=capLength(capH),capEase=actualCapLength-targetCapLength;
 var d='M0 '+r(capH)+' C'+r(capW*.08)+' '+r(capH*.18)+' '+r(half*.56)+' 0 '+r(half)+' 0 C'+r(capW-half*.56)+' 0 '+r(capW*.92)+' '+r(capH*.18)+' '+r(capW)+' '+r(capH)+
 ' C'+r(capW*.94)+' '+r(length*.58)+' '+r(capW*.88)+' '+r(length*.84)+' '+r(capW*.84)+' '+r(length)+
 ' L'+r(capW*.16)+' '+r(length)+' C'+r(capW*.12)+' '+r(length*.84)+' '+r(capW*.06)+' '+r(length*.58)+' 0 '+r(capH)+' Z';
 return{svg:path(d,'edge')+line(half,capH+2,half,length-8,'grain')+path('M'+r(half)+' '+r(length-8)+' l-.7 1.8 h1.4 z','grainFill')+line(half-1,capH+1,half-1,capH+2,'notch')+line(half+1,capH+1,half+1,capH+2,'notch'),width:capW,height:length,capHeight:capH,capLength:actualCapLength,capEase:capEase,targetCapLength:targetCapLength};
}
function cuff(m){
 var width=2*m.finishedCuff+2, length=m.bust*.205+5;
 return{svg:path('M0 0 H'+r(length)+' V'+r(width)+' H0 Z','edge')+line(0,width/2,length,width/2,'fold')+line(length/2,0,length/2,2,'notch'),width:length,height:width};
}
function belt(m){
 var waist=m.waist, length=waist+70, width=m.beltFinishedWidth*2+2;
 return{svg:path('M0 0 H'+r(length)+' V'+r(width)+' H0 Z','edge')+line(0,width/2,length,width/2,'fold')+line(length*.5,0,length*.5,width,'grain'),width:length,height:width};
}
function makeSize(m){
 var front=bodice(m,true),back=bodice(m,false),pf=peplum(m,true),pb=peplum(m,false),targetArmhole=front.armholeLength+back.armholeLength,sl=sleeve(m,targetArmhole),cu=cuff(m),be=belt(m);
 var pieces=[],x=0,y=0;
 function add(name,p,dx,dy,repeat){pieces.push({name:name,shape:p,x:dx,y:dy,repeat:repeat||1});}
 add('OLD LIF',front,0,0,1);
 add('ORQA LIF',back,front.width+8,0,1);
 add('OLD BASKA',pf,0,Math.max(front.height,back.height)+12,1);
 add('ORQA BASKA',pb,pf.width+8,Math.max(front.height,back.height)+12,1);
 var sleeveY=Math.max(front.height,back.height)+12+Math.max(pf.height,pb.height)+12;
 add('YENG ×2',sl,0,sleeveY,2);
 add('MANJET ×2',cu,sl.width+8,sleeveY,2);
 add('BELBOG‘',be,0,sleeveY+sl.height+10,1);
 return{pieces:pieces,width:Math.max(front.width+back.width+8,pf.width+pb.width+8,sl.width+cu.width+8,be.width),height:sleeveY+Math.max(sl.height,cu.height)+be.height+14,fit:{frontArmhole:front.armholeLength,backArmhole:back.armholeLength,totalArmhole:targetArmhole,sleeveCap:sl.capLength,sleeveCapHeight:sl.capHeight,sleeveEase:sl.capEase,frontNeckline:front.necklineLength,backNeckline:back.necklineLength,frontShoulder:front.shoulderLength,backShoulder:back.shoulderLength,frontSideSeam:front.sideSeamLength,backSideSeam:back.sideSeamLength,sideSeamDifference:Math.abs(front.sideSeamLength-back.sideSeamLength),landmarks:{frontNeck:{x:0,y:8.2},backNeck:{x:0,y:2.2},shoulder:{x:m.neckHalf+m.shoulder,y:3.3},armhole:{x:front.armX,y:m.armDepth},waistSide:{x:front.waistWidth+0.5,y:(m.frontLength+m.backLength)/2}}}};
}
function productionSvg(layout,allowanceCm){
 if(!root.TikuvCADDxf||!root.TCMarker)throw new Error('Ishlab chiqarish eksport modullari yuklanmagan');
 var body='',cutCount=0,notchCount=0,grainCount=0,cutList=[];
 layout.pieces.forEach(function(piece){
  var match=piece.shape.svg.match(/<path class="edge" d="([^"]+)"/);
  if(!match)throw new Error(piece.name+': yopiq chok konturi topilmadi');
  var parsed=root.TikuvCADDxf.parsePath(match[1],64);
  if(!parsed.closed||parsed.points.length<3)throw new Error(piece.name+': kontur yopiq emas');
  var seam=[];parsed.points.forEach(function(p){var q={x:p[0],y:p[1]},last=seam[seam.length-1];if(!last||Math.hypot(q.x-last.x,q.y-last.y)>0.00001)seam.push(q);});
  if(seam.length>3&&Math.hypot(seam[0].x-seam[seam.length-1].x,seam[0].y-seam[seam.length-1].y)<0.00001)seam.pop();
  var cut=root.TCMarker.offsetPolygon(seam,allowanceCm);
  var foldPiece=piece.name==='OLD LIF'||piece.name==='OLD BASKA';
  if(foldPiece)cut=cut.map(function(p,i){return Math.abs(seam[i].x)<0.001?{x:0,y:p.y}:p;});
  function d(points,ox,oy,close){return'M'+points.map(function(p){return r(p.x+ox)+','+r(p.y+oy);}).join(' L')+(close===false?'':' Z');}
  var copies=piece.repeat||1;
  for(var copy=0;copy<copies;copy++){
   var dx=piece.x+(copy?piece.shape.width+3:0),dy=piece.y;
   var foldPiece=piece.name==='OLD LIF'||piece.name==='OLD BASKA';
   body+='<g data-piece="'+piece.name+'" data-cut-on-fold="'+(foldPiece?'true':'false')+'" data-cut-quantity="'+(piece.name==='ORQA LIF'||piece.name==='ORQA BASKA'?2:1)+'">';
   body+='<path class="edge seam" data-role="seam-line" d="'+d(seam,dx,dy)+'" fill="none" stroke="#2563eb" stroke-width=".035"/>';
   body+='<path class="cut" data-role="cut-line" d="'+d(cut,dx,dy)+'" fill="none" stroke="#111827" stroke-width=".05"/>';
   // One or two clearly marked reference notches on the sleeve cap; bodice side/armhole notch reference.
   var notchIndexes=piece.name.indexOf('YENG')===0?[Math.floor(seam.length*.22),Math.floor(seam.length*.42)]:piece.name.indexOf('LIF')>=0?[Math.floor(seam.length*.23)]:[];
   notchIndexes.forEach(function(idx,k){
    idx=Math.max(0,Math.min(seam.length-1,idx));
    var prev=seam[(idx+seam.length-1)%seam.length],next=seam[(idx+1)%seam.length],at=seam[idx],dxv=next.x-prev.x,dyv=next.y-prev.y,len=Math.hypot(dxv,dyv)||1;
    var nx=-dyv/len,ny=dxv/len;
    body+='<path class="notch" data-role="notch" d="M'+r(at.x+dx-nx*.35)+','+r(at.y+dy-ny*.35)+' L'+r(at.x+dx+nx*.35)+','+r(at.y+dy+ny*.35)+'" fill="none" stroke="#dc2626" stroke-width=".07"/>';
    notchCount++;
   });
   body+='<line class="grain" data-role="grainline" x1="'+r(dx+1.8)+'" y1="'+r(dy+2)+'" x2="'+r(dx+1.8)+'" y2="'+r(dy+Math.max(3,piece.shape.height-2))+'" stroke="#0f766e" stroke-width=".05" stroke-dasharray=".5 .25"/>';
   grainCount++;
   body+='<text x="'+r(dx+piece.shape.width/2)+'" y="'+r(dy+piece.shape.height+1.8)+'" font-size="1.4" text-anchor="middle">'+piece.name+'</text></g>';
   cutCount++;
  }
  cutList.push({name:piece.name,quantity:(piece.name==='ORQA LIF'||piece.name==='ORQA BASKA'?2:copies),copiesInLayout:copies,cutOnFold:piece.name==='OLD LIF'||piece.name==='OLD BASKA',allowanceCm:allowanceCm});
 });
 var width=layout.width+2*allowanceCm+8,height=layout.height+2*allowanceCm+8;
 return{svg:'<svg xmlns="http://www.w3.org/2000/svg" data-allowance-cm="'+r(allowanceCm)+'" width="'+r(width)+'cm" height="'+r(height)+'cm" viewBox="-4 -4 '+r(width)+' '+r(height)+'"><style>text{font-family:sans-serif;fill:#334155}</style><text x="0" y="-1.5" font-size="1.5">BLUE DRESS · 48 · CHOK HAQI '+r(allowanceCm)+' sm · ISHLAB CHIQARISH NAZORATI</text>'+body+'</svg>',cutCount:cutCount,notchCount:notchCount,grainCount:grainCount,cutList:cutList,allowanceCm:allowanceCm};
}
function build(options){
 options=options||{};
 var baseSize=options.baseSize===undefined?48:options.baseSize;
 if(baseSize!==48)throw new RangeError('BLUE DRESS bazaviy razmeri hozircha 48');
 var custom=options.measurements||null,all=SIZES.map(function(size){return{size:size,m:sizeMeasurements(size,custom)};});
 var layouts=all.map(function(item){return{size:item.size,layout:makeSize(item.m)};});
 var baseFit=layouts.filter(function(x){return x.size===48;})[0].layout.fit;
 var fitOk=Math.abs(baseFit.sleeveEase-1)<=0.15;
 var sideSeamOk=Math.abs(baseFit.frontSideSeam-baseFit.backSideSeam)<=0.05;
 var production=productionSvg(layouts.filter(function(x){return x.size===48;})[0].layout,1);
 var maxW=Math.max.apply(null,layouts.map(function(x){return x.layout.width;})),maxH=Math.max.apply(null,layouts.map(function(x){return x.layout.height;}));
 var markup='',legend='',pieceNames=['OLD LIF','ORQA LIF','OLD BASKA','ORQA BASKA','YENG ×2','MANJET ×2','BELBOG‘'];
 layouts.forEach(function(item,index){
  var color=COLORS[item.size],stroke=item.size===48?0.42:0.32,opacity=item.size===48?1:.86;
  markup+='<g class="size-layer size-'+item.size+'" data-size="'+item.size+'" style="color:'+color+';opacity:'+opacity+'">';
  item.layout.pieces.forEach(function(p){
   for(var k=0;k<p.repeat;k++){
    var dx=p.x+(k? p.shape.width+3:0),dy=p.y;
    var pieceSvg=p.shape.svg.replace(/class="edge"/g,'class="edge size-edge"');
    if(item.size===48){
     pieceSvg=pieceSvg.replace(/class="grain"/g,'class="grain size-detail"').replace(/class="grainFill"/g,'class="grainFill size-detail"').replace(/class="dart"/g,'class="dart size-detail"').replace(/class="fold"/g,'class="fold size-detail"').replace(/class="notch"/g,'class="notch size-detail"');
    }else{
     pieceSvg=pieceSvg.replace(/<path class="(?:grain|grainFill|dart|fold|notch)"[^>]*\/>/g,'');
     pieceSvg=pieceSvg.replace(/<text class="measureLabel"[^>]*>[\s\S]*?<\/text>/g,'').replace(/<path class="shoulderMeasure"[^>]*\/>/g,'');
    }
    markup+='<g transform="translate('+r(dx)+' '+r(dy)+')">'+pieceSvg+'</g>';
   }
  });
  markup+='</g>';
  legend+='<g transform="translate('+r(maxW+10)+' '+r(index*4)+' )"><path d="M0 0 h5" stroke="'+color+'" stroke-width="1.1"/><text x="7" y=".7" class="legendText">'+item.size+'</text></g>';
 });
 // Labels are positioned once so the seven nested outlines remain legible.
 var labels='',base=makeSize(sizeMeasurements(48,custom));
 base.pieces.forEach(function(p){labels+=text(p.x+p.shape.width/2,p.y+p.shape.height+3,p.name,'pieceLabel','middle');});
 var width=maxW+30,height=maxH+34;
 var svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+r(width)+'cm" height="'+r(height)+'cm" viewBox="-3 -8 '+r(width)+' '+r(height)+'">'+
 '<style>.edge{fill:none;stroke:currentColor;stroke-width:.28;stroke-linejoin:round;stroke-linecap:round}.size-edge{stroke-width:.3}.grain{fill:none;stroke:currentColor;stroke-width:.24}.grainFill{fill:currentColor}.dart,.fold{fill:none;stroke:currentColor;stroke-width:.24;stroke-dasharray:1.1 .7}.notch{fill:none;stroke:currentColor;stroke-width:.7}.shoulderMeasure{fill:none;stroke:#b45309;stroke-width:.2;stroke-dasharray:.8 .5}.measureLabel{font:1.15px sans-serif;fill:#b45309}.pieceLabel{font:1.7px sans-serif;fill:#334155;font-weight:700}.legendText{font:2px sans-serif;fill:#334155}.title{font:2.4px sans-serif;font-weight:700;fill:#0f172a}.note{font:1.5px sans-serif;fill:#475569}</style>'+
 '<text x="0" y="-3" class="title">BLUE DRESS · 48 BAZA · GRADATSIYA 42–54</text>'+markup+labels+
 '<g transform="translate(0 '+r(maxH+13)+' )">'+legend+'</g>'+
 '<text x="0" y="'+r(maxH+29)+'" class="note">Standart taxminiy o‘lchovlar · chok haqi 1 sm alohida qo‘shiladi · maketda tekshiring</text></svg>';
 return{svg:svg,productionSvg:production.svg,name:'BLUE DRESS · 42–54',w:width,h:height,note:'48-razmer bazasi: ko‘krak 96 sm, bel 80 sm, bo‘ksa 104 sm deb olindi. 42–54 gradatsiyasi har 2 razmerda ko‘krak/bel/bo‘ksa +4 sm. Erkinlik: ko‘krak +4.8 sm, bel +2 sm. Lif, old/orqa baskalar, yeng ×2, manjet ×2 va belbog‘ chizildi. Bu standart taxminiy konstruksiya; old/orqa yoqa va yelka chizig‘i belgilangan; yeng boshi egri chizig‘i qo‘ltiq o‘mizi yig‘indi uzunligiga 1 sm erkinlik bilan hisoblab moslashtiriladi. Yon chok va maket tekshiruvi baribir shart. Chok haqi 1 sm; kesim konturi alohida chiqariladi. Kertiklar va tanda ipi ishlab chiqarish SVG/DXF qatlamlarida ko‘rsatiladi.',diagnostics:{baseSize:48,sizes:SIZES.slice(),sizeMeasurements:all.map(function(item){return{size:item.size,bust:item.m.bust,waist:item.m.waist,hip:item.m.hip,backLength:item.m.backLength,frontLength:item.m.frontLength,shoulder:item.m.shoulder,neckWidth:item.m.neckHalf*2,frontNeckDepth:8.2,backNeckDepth:2.2,frontShoulderDrop:3.8,backShoulderDrop:2.8,armDepth:item.m.armDepth,sleeveLength:item.m.sleeveLength};}),geometryBySize:layouts.map(function(item){return{size:item.size,frontArmholeCm:r(item.layout.fit.frontArmhole),backArmholeCm:r(item.layout.fit.backArmhole),sleeveCapCm:r(item.layout.fit.sleeveCap),sleeveEaseCm:r(item.layout.fit.sleeveEase),frontSideSeamCm:r(item.layout.fit.frontSideSeam),backSideSeamCm:r(item.layout.fit.backSideSeam),sideSeamDifferenceMm:r(item.layout.fit.sideSeamDifference*10),landmarks:item.layout.fit.landmarks};}),pieceCount:7,production:{allowanceCm:production.allowanceCm,cutCount:production.cutCount,notchCount:production.notchCount,grainCount:production.grainCount,cutList:production.cutList},fitCheck:{frontArmholeCm:r(baseFit.frontArmhole),backArmholeCm:r(baseFit.backArmhole),totalArmholeCm:r(baseFit.totalArmhole),sleeveCapCm:r(baseFit.sleeveCap),sleeveCapHeightCm:r(baseFit.sleeveCapHeight),sleeveEaseCm:r(baseFit.sleeveEase),targetEaseCm:1,withinTolerance:fitOk},cutList:[{name:'Old lif',cut:1,fold:true},{name:'Orqa lif',cut:2,fold:false},{name:'Old baska',cut:1,fold:true},{name:'Orqa baska',cut:2,fold:false},{name:'Yeng',cut:2},{name:'Manjet',cut:2},{name:'Belbog‘',cut:1}],assumedMeasurements:BASE,productionReady:false,fitCheckPassed:fitOk,sideSeamCheckPassed:sideSeamOk,sideSeamCheck:{frontCm:r(baseFit.frontSideSeam),backCm:r(baseFit.backSideSeam),differenceMm:r(baseFit.sideSeamDifference*10),withinTolerance:sideSeamOk}}};
}
root.TCBlueDress={sizes:SIZES.slice(),colors:Object.assign({},COLORS),standardMeasurements:BASE,build:build};
})(typeof window!=='undefined'?window:globalThis);
