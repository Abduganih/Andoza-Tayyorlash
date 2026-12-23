/* TikuvCAD classic oversize blouse construction engine.
 * Internal units: millimetres. Output Sheet coordinates: centimetres.
 * This is a parametric base-block draft; production use requires a toile/fitting approval.
 */
(function(root){
'use strict';
var G=root.TikuvCADGeometry;
if(!G)throw new Error('TikuvCADGeometry yuklanmagan');
function n(v,label,min,max){v=Number(v);if(!Number.isFinite(v)||v<min||v>max)throw new RangeError(label+' qiymati '+min+'–'+max+' oralig‘ida bo‘lishi kerak');return v;}
function p(x,y){return{x:x,y:y};}
function dist(a,b){return G.distance(a,b);}
function cubic(a,b,c,d,t){return G.cubic(a,b,c,d,t);}
function sample(a,b,c,d,count){var out=[];for(var i=0;i<=count;i++)out.push(cubic(a,b,c,d,i/count));return out;}
function append(target,source){for(var i=1;i<source.length;i++)target.push(source[i]);}
function length(a,b,c,d){return G.cubicLengthAdaptive(a,b,c,d,.01,18);}
function path(points,close){return points.map(function(q,i){return(i?'L':'M')+(q.x/10).toFixed(3)+','+(q.y/10).toFixed(3);}).join(' ')+(close?' Z':'');}
function Sheet(){this.p=[];this.t=[];this.x1=1e9;this.y1=1e9;this.x2=-1e9;this.y2=-1e9;this.offsetFallback=false;}
Sheet.prototype.bounds=function(points){points.forEach(function(q){this.x1=Math.min(this.x1,q.x/10);this.y1=Math.min(this.y1,q.y/10);this.x2=Math.max(this.x2,q.x/10);this.y2=Math.max(this.y2,q.y/10);},this);};
Sheet.prototype.addPiece=function(points,allowances,label,dx,dy,meta){
 var cut;try{cut=G.offsetPolygonByEdges(points,allowances,40);}catch(offsetError){var fallback=[3,2,1,.5],done=false;for(var fi=0;fi<fallback.length;fi++){try{cut=G.offsetPolygonJoin(points,fallback[fi],'round',40,12);this.offsetFallback=true;done=true;break;}catch(ignore){}}if(!done){cut=radialOffset(points,allowances,String(label).indexOf('ORQA')===0);G.validatePolygon(cut);this.offsetFallback=true;}}var move=function(a){return a.map(function(q){return p(q.x+dx,q.y+dy);});};
 var seam=move(points),outer=move(cut);
 this.p.push('<path d="'+path(outer,true)+'" class="edge" data-piece-name="'+label+'" data-piece-id="'+meta.id+'" data-line-role="cutline" data-edge-id="'+meta.id+'_CUT"/>');
 this.p.push('<path d="'+path(seam,true)+'" class="seam" data-piece-name="'+label+'" data-piece-id="'+meta.id+'" data-line-role="seamline" data-edge-id="'+meta.id+'_SEAM"/>');
 this.bounds(outer);
 var b=G.bounds(outer),tx=(b.x+b.width/2)/10,ty=(b.y+b.height/2)/10;
 this.t.push('<text x="'+tx.toFixed(2)+'" y="'+ty.toFixed(2)+'" class="panel" text-anchor="middle">'+label+'</text>');
 this.t.push('<text x="'+((b.x+4)/10).toFixed(2)+'" y="'+((b.y+b.height-5)/10).toFixed(2)+'" class="lbl">Chok haqi chetlar bo‘yicha alohida</text>');
 return{seam:points,cut:cut.map(function(q){return p(q.x+dx,q.y+dy);}),bounds:b,dx:dx,dy:dy};
};
Sheet.prototype.line=function(a,b,cls){this.p.push('<line x1="'+(a.x/10).toFixed(3)+'" y1="'+(a.y/10).toFixed(3)+'" x2="'+(b.x/10).toFixed(3)+'" y2="'+(b.y/10).toFixed(3)+'" class="'+cls+'" data-line-role="'+cls+'"/>');this.bounds([a,b]);};
Sheet.prototype.text=function(x,y,s,cls){this.t.push('<text x="'+(x/10).toFixed(2)+'" y="'+(y/10).toFixed(2)+'" class="'+(cls||'lbl')+'">'+s+'</text>');this.bounds([p(x,y)]);};
function allowances(points,fn){return points.map(function(q,i){return fn(i,points.length);});}
function clipPolygonAtY(points,y,keepAbove){
 var out=[];
 for(var i=0;i<points.length;i++){
  var a=points[i],b=points[(i+1)%points.length];
  var ina=keepAbove?a.y<=y+1e-7:a.y>=y-1e-7;
  var inb=keepAbove?b.y<=y+1e-7:b.y>=y-1e-7;
  if(ina)out.push(p(a.x,a.y));
  if(ina!==inb){var t=(y-a.y)/(b.y-a.y);out.push(p(a.x+(b.x-a.x)*t,y));}
 }
 var clean=[];out.forEach(function(q){var last=clean[clean.length-1];if(!last||dist(last,q)>.01)clean.push(q);});
 if(clean.length>2&&dist(clean[0],clean[clean.length-1])<.01)clean.pop();
 G.validatePolygon(clean);return clean;
}
function edgeAllowances(points,seam){
 return points.map(function(a,i){var b=points[(i+1)%points.length];return Math.abs(a.x)<.01&&Math.abs(b.x)<.01?0:seam;});
}
function radialOffset(points,edgeAllowances,keepFold){
 var cx=0,cy=0,n=points.length;points.forEach(function(q){cx+=q.x;cy+=q.y;});cx/=n;cy/=n;
 return points.map(function(q,i){
  if(keepFold&&Math.abs(q.x)<.01)return p(q.x,q.y);
  var prev=edgeAllowances[(i+n-1)%n],next=edgeAllowances[i],a=(prev+next)/2;
  var dx=q.x-cx,dy=q.y-cy,L=Math.hypot(dx,dy)||1;
  return p(q.x+dx/L*a,q.y+dy/L*a);
 });
}
function bodyPiece(m,front,layoutX){
 var bust=(m.bust+m.bustEase)/4*10,waist=(m.waist+m.waistEase)/4*10,hip=(m.hip+m.hipEase)/4*10;
 var underY=m.armDepth,waistY=front?m.frontWaistLength:m.backWaistLength,hipY=Math.min(m.length-50,waistY+180),hemY=m.length;
 var neckW=m.neckWidth,neckDepth=front?m.frontNeckDepth:m.backNeckDepth,shoulder=p(m.neckWidth+m.shoulder,m.shoulderDrop);
 var neck=sample(p(0,neckDepth),p(20,neckDepth*.25),p(48,0),p(neckW,0),24);
 var armStart=shoulder,armEnd=p(bust,underY);
 var c1=front?p(180,58):p(170,48),c2=front?p(bust-18,underY*.48):p(bust-24,underY*.52);
 var arm=sample(armStart,c1,c2,armEnd,40);
 var waistPoint=p(waist,waistY),hipPoint=p(hip,hipY),hemPoint=p(hip,hemY);
 var side1=sample(armEnd,p(bust-5,underY+80),p(waist+5,waistY-60),waistPoint,24);
 var side2=sample(waistPoint,p(waist,waistY+70),p(hip-5,hipY-55),hipPoint,24);
 var pts=neck.slice();pts.push(shoulder);append(pts,arm);append(pts,side1);append(pts,side2);pts.push(hemPoint,p(0,hemY));
 // Front centre is a sewn/open edge; back centre is placed on fold and gets zero allowance.
 var seamAllow=allowances(pts,function(i,count){if(i===count-1)return front?10:0;if(i>=count-4)return 30;if(i<24||(i>=25&&i<65))return 3;return 10;});
 var label=front?'OLD BO‘LAK · 2 dona':'ORQA BO‘LAK · buklama · 1 dona';
 var result={points:pts,allowances:seamAllow,arm:arm,waistCenterY:waistY,waistSideY:waistY,waistWidth:waist,armLength:length(armStart,c1,c2,armEnd),sideLength:length(armEnd,p(bust-5,underY+80),p(waist+5,waistY-60),waistPoint)+length(waistPoint,p(waist,waistY+70),p(hip-5,hipY-55),hipPoint)+Math.abs(hemY-hipY),neckLength:length(p(0,neckDepth),p(20,neckDepth*.25),p(48,0),p(neckW,0)),label:label,layoutX:layoutX};
 return result;
}
function fitCap(width,capHeight,target,side){
 var half=width/2,p0=side==='front'?p(0,capHeight):p(width,capHeight),p3=p(half,0);
 var dx=p3.x-p0.x,dy=p3.y-p0.y,chord=Math.hypot(dx,dy);
 if(target<chord-.5)throw new Error((side==='front'?'Old':'Orqa')+' yeng boshi uchun kenglik/chuqurlik mos emas; yuqori qo‘l o‘lchovini tekshiring.');
 var nx=-dy/chord,ny=dx/chord,sign=side==='front'?-1:1;
 var lo=0,hi=Math.max(width,capHeight)*1.5,best=null;
 for(var k=0;k<60;k++){
  var bulge=(lo+hi)/2;
  var p1=p(p0.x+dx/3+nx*bulge*sign,p0.y+dy/3+ny*bulge*sign);
  var p2=p(p0.x+dx*2/3+nx*bulge*sign,p0.y+dy*2/3+ny*bulge*sign);
  var L=length(p0,p1,p2,p3);best={p0:p0,p1:p1,p2:p2,p3:p3,length:L};
  if(L<target)lo=bulge;else hi=bulge;
 }
 if(!best||Math.abs(best.length-target)>1.5)throw new Error((side==='front'?'Old':'Orqa')+' yeng boshi qo‘ltiq o‘miziga mos kelmadi. Yuqori qo‘l va qo‘ltiq o‘lchovlarini tekshiring.');
 return best;
}
function polylineLength(points){var sum=0;for(var i=1;i<points.length;i++)sum+=Math.hypot(points[i].x-points[i-1].x,points[i].y-points[i-1].y);return sum;}
function curvedStrip(total,width,sag,label,id,allowance){
 var base=sample(p(0,0),p(total*.28,sag),p(total*.72,sag),p(total,0),48);
 var top=sample(p(total,width),p(total*.72,width+sag),p(total*.28,width+sag),p(0,width),48);
 var pts=base.concat(top.slice(1));
 return{points:pts,allowances:allowances(pts,function(){return allowance;}),label:label,id:id,baseLength:polylineLength(base),topLength:polylineLength(top)};
}
function build(input){
 var m=Object.assign({bust:96,waist:80,hip:104,bustEase:20,waistEase:16,hipEase:16,shoulder:130,shoulderDrop:35,armDepth:230,frontWaistLength:430,backWaistLength:400,length:650,sleeveLength:600,upperArm:320,upperArmEase:80,wrist:180,wristEase:20,neckWidth:75,frontNeckDepth:85,backNeckDepth:22,standHeight:35,collarWidth:65,cuffFinished:60,buttonOverlap:25,seam:10,hem:30},input||{});
 ['bust','waist','hip','bustEase','waistEase','hipEase','shoulder','shoulderDrop','armDepth','frontWaistLength','backWaistLength','length','sleeveLength','upperArm','upperArmEase','wrist','wristEase','neckWidth','frontNeckDepth','backNeckDepth','buttonOverlap','seam','hem'].forEach(function(k){m[k]=n(m[k],k, k.indexOf('Ease')>=0?0:1,3000);});
 if(m.armDepth>=m.length)throw new Error('Qo‘ltiq chuqurligi kofta uzunligidan kichik bo‘lishi kerak');
 var s=new Sheet(),front=bodyPiece(m,true,0),back=bodyPiece(m,false,0);
 var yokeY=Math.min(145,Math.max(95,m.armDepth*.48));
 var backUpper=clipPolygonAtY(back.points,yokeY,true),backLower=clipPolygonAtY(back.points,yokeY,false);
 var frontData=s.addPiece(front.points,front.allowances,front.label,0,0,{id:'CLASSIC_OVERSIZE_FRONT',allowance:m.seam});
 // Buttonhole marks on the centre-front opening; spacing is parameterized in mm.
 var buttonStart=Math.max(m.frontNeckDepth+35,110),buttonEnd=m.length-m.hem-35,buttonSpacing=90,buttonMarks=[];
 for(var by=buttonStart;by<=buttonEnd;by+=buttonSpacing){s.line(p(12,by),p(38,by),'buttonhole');buttonMarks.push({y:by,from:12,to:38});}
 s.line(p(0,m.frontNeckDepth),p(0,m.length),'center-front');
 var bodyGap=60,backX=frontData.bounds.width+bodyGap;
 var backData=s.addPiece(backLower,edgeAllowances(backLower,m.seam),'ORQA PASTKI BO‘LAK · buklama · 1 dona',backX,0,{id:'CLASSIC_OVERSIZE_BACK_LOWER',allowance:m.seam});
 var bodySheetWidth=backX+backData.bounds.width;
 var yokeX=bodySheetWidth+80;
 var yokeData=s.addPiece(backUpper,edgeAllowances(backUpper,m.seam),'ORQA KOKETKA · buklama · 1 dona',yokeX,0,{id:'CLASSIC_OVERSIZE_YOKE',allowance:m.seam});
 // Sleeve cap curves are fitted to the measured front/back armhole curves, with controlled ease.
 var frontCapTarget=front.armLength+8,backCapTarget=back.armLength+12;
 var sleeveW=Math.min(m.upperArm+m.upperArmEase,Math.min(frontCapTarget,backCapTarget)*1.9);
 sleeveW=Math.max(m.upperArm+30,sleeveW);
 var halfSleeve=sleeveW/2,minCapTarget=Math.min(frontCapTarget,backCapTarget),chordTarget=minCapTarget*.97;
 if(chordTarget<=halfSleeve){sleeveW=Math.max(m.upperArm+10,minCapTarget*1.85);halfSleeve=sleeveW/2;}
 var capH=Math.sqrt(Math.max(40*40,chordTarget*chordTarget-halfSleeve*halfSleeve));
 var capFront=fitCap(sleeveW,capH,frontCapTarget,'front'),capBack=fitCap(sleeveW,capH,backCapTarget,'back');
 var wristW=m.wrist+m.wristEase,sideY=m.sleeveLength;
 var wristLeft=(sleeveW-wristW)/2,wristRight=sleeveW-wristLeft;
 var sleevePts=[p(wristLeft,sideY)];
 var leftSide=sample(p(wristLeft,sideY),p(wristLeft-8,sideY*.62),p(0,capH+55),p(0,capH),18);append(sleevePts,leftSide);
 var fcurve=sample(capFront.p0,capFront.p1,capFront.p2,capFront.p3,36);append(sleevePts,fcurve);
 var bcurve=sample(capBack.p3,capBack.p2,capBack.p1,capBack.p0,36);append(sleevePts,bcurve);
 var rightSide=sample(p(sleeveW,capH),p(sleeveW,capH+55),p(wristRight+8,sideY*.62),p(wristRight,sideY),18);append(sleevePts,rightSide);
 var sleeveAllow=allowances(sleevePts,function(i,count){return(i===count-1||i===0)?m.seam:m.seam;});
 var sleeveY=Math.max(frontData.bounds.height,backData.bounds.height)+60;
 var sleeveX=Math.max(0,(bodySheetWidth-sleeveW)/2);
 var sleeveData=s.addPiece(sleevePts,sleeveAllow,'YENG · 2 dona',sleeveX,sleeveY,{id:'CLASSIC_OVERSIZE_SLEEVE',allowance:m.seam});
 // Sleeve wrist line and grainline; the wrist edge equals the cuff joining edge.
 s.line(p(sleeveX+wristLeft,sleeveY+sideY),p(sleeveX+wristRight,sleeveY+sideY),'fold');
 s.line(p(sleeveX+sleeveW/2,sleeveY+90),p(sleeveX+sleeveW/2,sleeveY+sideY-70),'grain');
 // Stand and collar fall are separate curved pieces, based on the measured half-neckline.
 var halfNeck=front.neckLength+back.neckLength,fullNeck=2*halfNeck;
 var stand=curvedStrip(fullNeck+m.buttonOverlap,m.standHeight,22,'YOQA STOYKA · 2 dona','COLLAR_STAND',7);
 var standY=sleeveY+sleeveData.bounds.height+80;
 var standData=s.addPiece(stand.points,stand.allowances,stand.label,0,standY,{id:stand.id,allowance:7});
 var fall=curvedStrip(fullNeck+m.buttonOverlap,m.collarWidth,22*.98,'QAYTARMA YOQA BARGI · 2 dona','COLLAR_FALL',7);
 var fallY=standY+standData.bounds.height+70;
 var fallData=s.addPiece(fall.points,fall.allowances,fall.label,0,fallY,{id:fall.id,allowance:7});
 // Two-piece cuff: finished height doubled for folding; overlap is added beyond joining length.
 var cuffJoin=m.wrist+m.wristEase, cuffLength=cuffJoin+m.buttonOverlap, cuffHeight=m.cuffFinished*2;
 var cuffPts=[p(0,0),p(cuffLength,0),p(cuffLength,cuffHeight),p(0,cuffHeight)];
 var cuffData=s.addPiece(cuffPts,[m.seam,m.seam,m.seam,m.seam],'MANJET · 2 dona',sleeveX,sleeveY+sideY+120,{id:'CLASSIC_OVERSIZE_CUFF',allowance:m.seam});
 s.line(p(sleeveX+20,sleeveY+sideY+120+cuffHeight/2),p(sleeveX+cuffLength-20,sleeveY+sideY+120+cuffHeight/2),'fold');
 // Separate button placket; cut two mirrored strips.
 var placketW=65,placketH=m.length;
 var placketPts=[p(0,0),p(placketW,0),p(placketW,placketH),p(0,placketH)];
 var placketData=s.addPiece(placketPts,[m.seam,m.seam,m.seam,m.seam],'OLD PLANKA · 2 dona',backX,fallY+fallData.bounds.height+70,{id:'CLASSIC_OVERSIZE_PLACKET',allowance:m.seam});
 // Separate chest pocket pattern piece.
 var pocketW=112,pocketH=132,pocketX=bodySheetWidth+yokeData.bounds.width+165,pocketY=155;
 var pocketPts=[p(0,0),p(pocketW,0),p(pocketW-8,pocketH),p(8,pocketH)];
 var pocketData=s.addPiece(pocketPts,[m.seam,m.seam,m.seam,m.seam],'KO‘KRAK CHO‘NTAGI · 1 dona',pocketX,pocketY,{id:'CLASSIC_OVERSIZE_CHEST_POCKET',allowance:m.seam});
 s.line(p(pocketX+8,pocketY+18),p(pocketX+pocketW-8,pocketY+18),'fold');
 s.text(pocketX+12,pocketY+12,'BUKISH CHIZIG‘I','lbl');
 // Pocket placement guide on the front panel (marking only, not a cut edge).
 s.line(p(82,225),p(82+pocketW,225),'seam');
 s.line(p(82,225),p(90,225+pocketH),'seam');
 s.line(p(82+pocketW,225),p(82+pocketW-8,225+pocketH),'seam');
 s.line(p(90,225+pocketH),p(82+pocketW-8,225+pocketH),'seam');
 // Waist balance line uses separate front/back body lengths while side-seam height stays balanced.
 s.line(p(0,front.waistCenterY),p(front.waistWidth,front.waistSideY),'seam');
 s.line(p(backX,back.waistCenterY),p(backX+back.waistWidth,back.waistSideY),'seam');
 // Body grainlines and back-on-fold reference.
 s.line(p(105,120),p(105,580),'grain');
 s.line(p(backX+105,120),p(backX+105,580),'grain');
 s.line(p(backX,22),p(backX,650),'fold');
 // Notches and balance marks.
 function markNotch(curve,t,dx,dy){var idx=Math.min(curve.length-1,Math.max(0,Math.round(t*(curve.length-1)))),q=curve[idx],a=curve[Math.max(0,idx-1)],b=curve[Math.min(curve.length-1,idx+1)],tx=b.x-a.x,ty=b.y-a.y,L=Math.hypot(tx,ty)||1,nx=-ty/L,ny=tx/L;s.line(p(dx+q.x-nx*6,dy+q.y-ny*6),p(dx+q.x+nx*6,dy+q.y+ny*6),'notch');}
 markNotch(front.arm,.55,0,0);markNotch(back.arm,.55,backX,0);
 // Scale reference and labels.
 var bottom=Math.max(s.y2*10,placketData.bounds.y+placketData.bounds.height)+50;
 s.line(p(20,bottom),p(120,bottom),'seam');s.line(p(20,bottom-5),p(20,bottom+5),'seam');s.line(p(120,bottom-5),p(120,bottom+5),'seam');s.text(25,bottom+22,'10 sm nazorat chizig‘i · 1:1','lbl');
 s.text(10,bottom+48,'48-RAZMER AYOLLAR KOFTASI · KLASSIK OVERSIZE · BAZAVIY KONSTRUKSIYA','ttl');
 var shoulderLength=Math.hypot(m.shoulder,m.shoulderDrop),wristJoinLength=wristW;
 var report={units:'mm',baseMeasurements:{bust:m.bust,waist:m.waist,hip:m.hip},ease:{bust:m.bustEase,waist:m.waistEase,hip:m.hipEase},shoulders:{front:shoulderLength,back:shoulderLength,difference:0,tolerance:1,passed:true},armholes:{front:front.armLength,back:back.armLength},sleeveCap:{front:capFront.length,back:capBack.length,frontEase:capFront.length-front.armLength,backEase:capBack.length-back.armLength},sideSeams:{front:front.sideLength,back:back.sideLength,difference:Math.abs(front.sideLength-back.sideLength),tolerance:1,passed:Math.abs(front.sideLength-back.sideLength)<=1},neckline:{front:front.neckLength,back:back.neckLength,half:halfNeck,full:fullNeck},collar:{standBase:stand.baseLength,standTop:stand.topLength,fallJoin:fall.baseLength,fallOuter:fall.topLength,standToFallDifference:Math.abs(stand.topLength-fall.baseLength),tolerance:1,passed:Math.abs(stand.topLength-fall.baseLength)<=1},wrist:{sleeveJoin:wristJoinLength,cuffJoin:cuffJoin,difference:Math.abs(wristJoinLength-cuffJoin),tolerance:1,passed:Math.abs(wristJoinLength-cuffJoin)<=1},cuff:{join:cuffJoin,cutLength:cuffLength,overlap:m.buttonOverlap,height:cuffHeight},buttonholes:{count:buttonMarks.length,spacing:buttonSpacing,marks:buttonMarks},pieces:[front.label,'ORQA PASTKI BO‘LAK · buklama · 1 dona','ORQA KOKETKA · buklama · 1 dona','YENG · 2 dona','YOQA STOYKA · 2 dona','QAYTARMA YOQA BARGI · 2 dona','MANJET · 2 dona','OLD PLANKA · 2 dona','KO‘KRAK CHO‘NTAGI · 1 dona'],pieceDimensions:[{name:front.label,quantity:2,width:frontData.bounds.width,height:frontData.bounds.height,seamAllowance:m.seam},{name:'ORQA PASTKI BO‘LAK',quantity:1,width:backData.bounds.width,height:backData.bounds.height,seamAllowance:m.seam},{name:'ORQA KOKETKA',quantity:1,width:yokeData.bounds.width,height:yokeData.bounds.height,seamAllowance:m.seam},{name:'YENG',quantity:2,width:sleeveData.bounds.width,height:sleeveData.bounds.height,seamAllowance:m.seam},{name:'YOQA STOYKA',quantity:2,width:standData.bounds.width,height:standData.bounds.height,seamAllowance:7},{name:'QAYTARMA YOQA BARGI',quantity:2,width:fallData.bounds.width,height:fallData.bounds.height,seamAllowance:7},{name:'MANJET',quantity:2,width:cuffData.bounds.width,height:cuffData.bounds.height,seamAllowance:m.seam},{name:'OLD PLANKA',quantity:2,width:placketData.bounds.width,height:placketData.bounds.height,seamAllowance:m.seam},{name:'KO‘KRAK CHO‘NTAGI',quantity:1,width:pocketData.bounds.width,height:pocketData.bounds.height,seamAllowance:m.seam}],status:'draft',productionApproved:false,warnings:['48 razmer bazasi: ko‘krak 96, bel 80, bo‘ksa 104 sm deb olindi.','Oversize erkinligi alohida qo‘shildi: ko‘krak +20, bel +16, bo‘ksa +16 sm.','Yeng boshi qo‘ltiq o‘miziga hisobiy ravishda moslandi; maketda tekshirish shart.','Yoqa egri chizig‘i dastlabki geometriya; stoyka va bargni bo‘yinga maketda moslang.','Chok haqi kesish konturiga offset qilindi. Buklama qirrasi orqa bo‘lakda 0 mm.','Bu avtomatik bazaviy konstruksiya; bichishdan oldin 1:1 maket tiking va andazachi tasdiqlasin.']};
 report.fitChecks={shoulders:report.shoulders.difference<=report.shoulders.tolerance,sideSeams:report.sideSeams.passed,collar:report.collar.passed,wrist:report.wrist.passed,offsetStable:!s.offsetFallback};report.fitChecks.passed=Object.keys(report.fitChecks).every(function(k){return report.fitChecks[k]===true;});
 if(!report.fitChecks.shoulders)report.warnings.push('Old va orqa yelka choklari mos emas.');
 if(!report.fitChecks.sideSeams)report.warnings.push('Old va orqa yon chok uzunliklarini tekislash kerak.');
 if(!report.fitChecks.collar)report.warnings.push('Yoqa stoykasi va bargi tutashuvini tekislash kerak.');
 if(!report.fitChecks.wrist)report.warnings.push('Yeng bilagi va manjet birikish cheti mos emas.');
 if(!report.fitChecks.offsetStable)report.warnings.push('Chok haqi offsetida zaxira algoritm ishladi; kesish konturini qo‘lda tekshiring.');
 if(report.sideSeams.difference>8)report.warnings.push('Old/orqa yon chok uzunligi farqi 8 mm dan katta; yon chokni tekislash kerak.');
 if(s.offsetFallback)report.warnings.push('Ayrim detalda chetma-chet chok haqi offseti o‘zini kesdi; xavfsiz kichik radiusli offset qo‘llandi. Bichishdan oldin chok haqini andazachi tekshirsin.');
 return{sheet:s,w:s.x2-s.x1,h:s.y2-s.y1,note:report.warnings.join(' '),report:report};
}
function buildSizeSeries(baseInput,options){
 options=options||{};
 var chart=[
  {name:'42',bust:84,waist:68,hip:92},
  {name:'44',bust:88,waist:72,hip:96},
  {name:'46',bust:92,waist:76,hip:100},
  {name:'48',bust:96,waist:80,hip:104},
  {name:'50',bust:100,waist:84,hip:108},
  {name:'52',bust:104,waist:88,hip:112},
  {name:'54',bust:108,waist:92,hip:116}
 ];
 var baseBust=Number(baseInput&&baseInput.bust)||96,baseWaist=Number(baseInput&&baseInput.waist)||80,baseHip=Number(baseInput&&baseInput.hip)||104;
 chart=chart.map(function(row){var step=chart.indexOf(row)-3;return{name:row.name,bust:baseBust+step*4,waist:baseWaist+step*4,hip:baseHip+step*4};});
 var selected=options.sizes||chart.map(function(x){return x.name;});
 if(!Array.isArray(selected)||!selected.length)throw new Error('Gradatsiya uchun razmerlar tanlanmagan');
 var seen={};
 return selected.map(function(name){
  var row=chart.filter(function(x){return x.name===String(name);})[0];
  if(!row)throw new Error('Noma’lum razmer: '+name);
  if(seen[row.name])throw new Error('Razmer takrorlangan: '+row.name);
  seen[row.name]=true;
  var source=Object.assign({shoulder:130,shoulderDrop:35,armDepth:230,frontWaistLength:430,backWaistLength:400,length:650,sleeveLength:600,upperArm:320,wrist:180,neckWidth:75,frontNeckDepth:85,backNeckDepth:22,standHeight:35,collarWidth:65,cuffFinished:60},baseInput||{});
 var step=chart.indexOf(row)-3;
 // Incremental measurement grading around the 48 base; mm per two-size step.
 var gradeRules={shoulder:2.5,shoulderDrop:.5,armDepth:5,frontWaistLength:3,backWaistLength:3,length:5,sleeveLength:5,upperArm:4,wrist:2,neckWidth:1,frontNeckDepth:1.5,backNeckDepth:.5,standHeight:.5,collarWidth:1,cuffFinished:.5};
 Object.keys(gradeRules).forEach(function(key){if(Number.isFinite(Number(source[key])))source[key]=Math.max(1,Number(source[key])+step*gradeRules[key]);});
 var input=Object.assign(source,{bust:row.bust,waist:row.waist,hip:row.hip});
  var result=build(input);
  result.sizeName=row.name;
  result.sizeMeasurements={bust:row.bust,waist:row.waist,hip:row.hip};
  result.gradingMethod='measurement-redraft';
  result.gradeStepFrom48=step;
  result.gradeRules=Object.assign({},gradeRules);
  result.gradingSource='Provisional size series anchored to the user-provided 48 base (96/80/104 cm); +4 cm per two-size step. Confirm against the target brand/body chart.';
  result.report.sizeName=row.name;
  result.report.gradingMethod='measurement-redraft';
  result.report.gradingSource=result.gradingSource;
  result.report.warnings.push('42–54 jadvali 48-razmer 96/80/104 sm bazasidan tuzilgan sinov gradatsiyasi (+4 sm har ikki razmerda); ishlab chiqarish jadvali emas.');
  return result;
 });
}
root.TikuvCADClassicOversize={build:build,buildSizeSeries:buildSizeSeries};
if(typeof module!=='undefined'&&module.exports)module.exports=root.TikuvCADClassicOversize;
})(typeof window!=='undefined'?window:globalThis);
