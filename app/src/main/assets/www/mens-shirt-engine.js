/* TikuvCAD men's classic shirt block. Units: cm. Draft geometry only; fit must be validated with a toile. */
(function(root){
'use strict';
function n(v,k){v=Number(v);if(!Number.isFinite(v)||v<=0||v>300)throw new Error(k+' o‘lchovi noto‘g‘ri yoki kiritilmagan');return v;}
function r(v){return Math.round(v*1000)/1000;}
function Sheet(){this.p=[];this.t=[];this.x1=Infinity;this.y1=Infinity;this.x2=-Infinity;this.y2=-Infinity;}
Sheet.prototype.bounds=function(x,y){this.x1=Math.min(this.x1,x);this.y1=Math.min(this.y1,y);this.x2=Math.max(this.x2,x);this.y2=Math.max(this.y2,y);};
Sheet.prototype.path=function(d,name,id,edge){var nums=d.match(/-?\d+(?:\.\d+)?/g)||[];for(var i=0;i+1<nums.length;i+=2)this.bounds(+nums[i],+nums[i+1]);this.p.push('<path d="'+d+'" class="edge" data-piece-name="'+name+'" data-edge-id="'+id+'" data-edge-name="'+edge+'"/>');};
Sheet.prototype.line=function(x1,y1,x2,y2,cls){this.bounds(x1,y1);this.bounds(x2,y2);this.p.push('<line x1="'+r(x1)+'" y1="'+r(y1)+'" x2="'+r(x2)+'" y2="'+r(y2)+'" class="'+(cls||'seam')+'"/>');};
Sheet.prototype.text=function(x,y,s,cls){this.bounds(x,y);this.t.push('<text x="'+r(x)+'" y="'+r(y)+'" class="'+(cls||'lbl')+'">'+s+'</text>');};
function d(v){return r(v).toFixed(3).replace(/\.000$/,'');}
function addPanel(s,o){
 var x=o.x,y=o.y,w=o.w,L=o.L,front=o.front;
 var neckW=o.neckW,neckD=front?Math.max(7,neckW*.95):2.5;
 var shoulderDrop=3.0,shoulderX=neckW+o.shoulder;
 var armY=o.armY,waistY=o.waistY,hipY=Math.min(L-18,waistY+18);
 var sideW=w,armIn=w*.88;
 var armP0={x:x+shoulderX,y:y+shoulderDrop},armP1={x:x+shoulderX+(front?3.4:1.8),y:y+armY*(front?.30:.34)},armP2={x:x+armIn-(front?5.2:2.8),y:y+armY*(front?.66:.62)},armP3={x:x+armIn,y:y+armY};
 var p='M'+d(x)+','+d(y+neckD)+
 ' C'+d(x+neckW*.18)+','+d(y+neckD*.28)+' '+d(x+neckW*.58)+','+d(y+.15)+' '+d(x+neckW)+','+d(y)+
 ' L'+d(armP0.x)+','+d(armP0.y)+
 ' C'+d(armP1.x)+','+d(armP1.y)+' '+d(armP2.x)+','+d(armP2.y)+' '+d(armP3.x)+','+d(armP3.y)+
 ' C'+d(x+armIn+1)+','+d(y+armY+(waistY-armY)*.48)+' '+d(x+sideW+1)+','+d(y+waistY-3)+' '+d(x+sideW)+','+d(y+waistY)+
 ' L'+d(x+sideW)+','+d(y+L)+' L'+d(x)+','+d(y+L)+' Z';
 s.path(p,front?'Old bo‘lak':'Orqa bo‘lak',front?'MENS_FRONT':'MENS_BACK','Kesish konturi');
 s.line(x+1.5,y+8,x+1.5,y+L-10,'grain');
 s.line(x+1.5,y+L-10,x+.8,y+L-12,'grain');s.line(x+1.5,y+L-10,x+2.2,y+L-12,'grain');
 s.line(x+neckW,y+neckD+2,x+shoulderX,y+shoulderDrop,'seam');
 s.text(x+4,y+L*.58,front?'OLD BO‘LAK':'ORQA BO‘LAK','panel');
 return{armhole:{p0:armP0,p1:armP1,p2:armP2,p3:armP3},neckW:neckW};
}
function bezierPoint(c,t){var u=1-t;return{x:u*u*u*c.p0.x+3*u*u*t*c.p1.x+3*u*t*t*c.p2.x+t*t*t*c.p3.x,y:u*u*u*c.p0.y+3*u*u*t*c.p1.y+3*u*t*t*c.p2.y+t*t*t*c.p3.y};}
function bezierLength(c){var total=0,last=bezierPoint(c,0);for(var i=1;i<=100;i++){var p=bezierPoint(c,i/100);total+=Math.hypot(p.x-last.x,p.y-last.y);last=p;}return total;}
function sleeveCap(x,y,halfWidth,height,frontSide){
 var p0={x:x,y:y+height},p3={x:x+halfWidth,y:y},p1={x:x+halfWidth*.08,y:y+height*.30},p2={x:x+halfWidth*.62,y:y-height*.08};
 var curve={p0:p0,p1:p1,p2:p2,p3:p3};
 return{curve:curve,length:bezierLength(curve),height:height};
}
function markNotch(sheet,curve,t,count){
 var p=bezierPoint(curve,t),a=bezierPoint(curve,Math.max(0,t-.01)),b=bezierPoint(curve,Math.min(1,t+.01)),dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;
 for(var i=0;i<count;i++){var shift=(i-(count-1)/2)*.35,ox=dx/L*shift,oy=dy/L*shift;sheet.line(p.x+ox-nx*.45,p.y+oy-ny*.45,p.x+ox+nx*.45,p.y+oy+ny*.45,'notch');}
}
function fitSleeveCap(x,y,halfWidth,target,maxHeight){
 var lo=.1,hi=Math.max(.2,maxHeight),best=sleeveCap(x,y,halfWidth,hi);
 for(var i=0;i<36;i++){var mid=(lo+hi)/2,q=sleeveCap(x,y,halfWidth,mid);if(q.length<target)lo=mid;else{hi=mid;best=q;}}
 best=sleeveCap(x,y,halfWidth,(lo+hi)/2);
 return{curve:best.curve,length:best.length,height:best.height,matched:Math.abs(best.length-target)<=.08,target:target};
}
function build(m){
 m=m||{};
 var chest=n(m.Sg,'Ko‘krak yarim aylanasi')*2;
 var waist=n(m.St,'Bel yarim aylanasi')*2;
 var hip=n(m.Sb,'Bo‘ksa yarim aylanasi')*2;
 var neck=n(m.Boyin,'Bo‘yin yarim aylanasi')*2;
 var shoulder=n(m.Shp,'Yelka kengligi')*2;
 var backWidth=n(m.Shg,'Orqa kengligi')*2;
 var frontWidth=n(m.KokrakKengligi,'Ko‘krak kengligi')*2;
 var backLen=n(m.Dts,'Orqa bel uzunligi'),frontLen=n(m.Dtp,'Old bel uzunligi');
 var armDepth=n(m.Bal,'Qo‘ltiq chuqurligi'),length=n(m.Uzunlik,'Ko‘ylak uzunligi');
 var sleeveLen=n(m.Yeng,'Yeng uzunligi'),wrist=n(m.Bilak,'Bilak yarim aylanasi')*2;
 var upper=n(m.YuqoriQol,'Yuqori qo‘l yarim aylanasi')*2;
 if(chest<waist*.65||chest>waist*2.2||length<backLen||length<frontLen)throw new Error('Ko‘krak, bel yoki uzunlik o‘lchovlari o‘zaro mos emas');
 if(shoulder>chest*.7||armDepth>length*.65)throw new Error('Yelka yoki qo‘ltiq chuqurligi qiymatini qayta tekshiring');
 var ease=8,halfWidth=(chest+ease)/4,backW=Math.max(halfWidth,backWidth/2+2),frontW=Math.max(halfWidth,frontWidth/2+2);
 var s=new Sheet(),gap=12,top=12,backX=10,frontX=backX+backW+gap;
 var armY=armDepth,waistY=(backLen+frontLen)/2;
 var back=addPanel(s,{x:backX,y:top,w:backW,L:length,front:false,neckW:Math.max(7,neck/12),shoulder:shoulder/2,armY:armY,waistY:waistY});
 var front=addPanel(s,{x:frontX,y:top,w:frontW,L:length,front:true,neckW:Math.max(7,neck/12),shoulder:shoulder/2,armY:armY,waistY:waistY});
 // Back yoke: shallow curved upper panel, cut on fold.
 var yokeY=top+length+14,yokeW=backW,yokeH=Math.max(10,backLen*.28);
 s.path('M'+d(backX)+','+d(yokeY)+' C'+d(backX+yokeW*.28)+','+d(yokeY+2)+' '+d(backX+yokeW*.72)+','+d(yokeY+2)+' '+d(backX+yokeW)+','+d(yokeY)+' L'+d(backX+yokeW)+','+d(yokeY+yokeH)+' L'+d(backX)+','+d(yokeY+yokeH)+' Z','Orqa koketka','MENS_YOKE','Kesish konturi');
 s.line(backX,yokeY+yokeH,backX+yokeW,yokeY+yokeH,'seam');s.line(backX+1,yokeY+3,backX+1,yokeY+yokeH-2,'grain');
 // Sleeve body, with a shaped cap and underarm seams.
 var sx=frontX+frontW+gap,sy=top,sw=Math.max(upper/2+3,18),sh=sleeveLen,crown=sx+sw/2;
 var frontArmLength=bezierLength(front.armhole),backArmLength=bezierLength(back.armhole),capEase=.5;
 var capFront=fitSleeveCap(sx,sy,sw/2,frontArmLength+capEase,Math.min(sh*.45,armDepth*1.2));
 var capBack=fitSleeveCap(crown,sy,sw/2,backArmLength+capEase,Math.min(sh*.45,armDepth*1.2));
 var fp=capFront.curve,bp=capBack.curve;
 var sleevePath='M'+d(fp.p0.x)+','+d(fp.p0.y)+' C'+d(fp.p1.x)+','+d(fp.p1.y)+' '+d(fp.p2.x)+','+d(fp.p2.y)+' '+d(fp.p3.x)+','+d(fp.p3.y)+
 ' C'+d(bp.p1.x)+','+d(bp.p1.y)+' '+d(bp.p2.x)+','+d(bp.p2.y)+' '+d(bp.p3.x)+','+d(bp.p3.y)+' L'+d(sx+sw*.88)+','+d(sy+sh)+' L'+d(sx+sw*.12)+','+d(sy+sh)+' Z';
 s.path(sleevePath,'Uzun yeng','MENS_SLEEVE','Kesish konturi');
 s.line(crown,sy+2,crown,sy+sh-2,'grain');
 s.line(sx+sw*.12,sy+sh-3,sx+sw*.88,sy+sh-3,'seam');
 markNotch(s,fp,.5,1);
 markNotch(s,bp,.5,2);
 // Collar stand and collar fall.
 var cx=10,cy=yokeY+yokeH+18,collarLen=Math.max(34,neck/2+2),standH=3.5,fallH=6.5;
 s.path('M'+d(cx)+','+d(cy)+' Q'+d(cx+collarLen/2)+','+d(cy-1)+' '+d(cx+collarLen)+','+d(cy)+' L'+d(cx+collarLen)+','+d(cy+standH)+' Q'+d(cx+collarLen/2)+','+d(cy+standH+1)+' '+d(cx)+','+d(cy+standH)+' Z','Yoqa stoykasi','MENS_COLLAR_STAND','Kesish konturi');
 s.path('M'+d(cx)+','+d(cy+standH+8)+' Q'+d(cx+collarLen/2)+','+d(cy+standH+6)+' '+d(cx+collarLen)+','+d(cy+standH+8)+' L'+d(cx+collarLen-2)+','+d(cy+standH+8+fallH)+' Q'+d(cx+collarLen/2)+','+d(cy+standH+8+fallH+2)+' '+d(cx+2)+','+d(cy+standH+8+fallH)+' Z','Yoqa bargi','MENS_COLLAR','Kesish konturi');
 // Cuff pair.
 var cuffY=cy+standH+fallH+25,cuffW=wrist+5,cuffH=6;
 s.path('M'+d(cx)+','+d(cuffY)+' L'+d(cx+cuffW)+','+d(cuffY)+' L'+d(cx+cuffW)+','+d(cuffY+cuffH)+' L'+d(cx)+','+d(cuffY+cuffH)+' Z','Manjet (2 dona)','MENS_CUFF','Kesish konturi');
 s.line(cx+2,cuffY+cuffH/2,cx+cuffW-2,cuffY+cuffH/2,'fold');
 // Front placket and sleeve placket.
 var py=top+length+14,px=frontX+frontW+gap;
 s.path('M'+d(px)+','+d(py)+' L'+d(px+3.5)+','+d(py)+' L'+d(px+3.5)+','+d(py+length*.72)+' L'+d(px)+','+d(py+length*.72)+' Z','Old planka (2 dona)','MENS_FRONT_PLACKET','Kesish konturi');
 for(var bi=0;bi<7;bi++){var by=py+8+bi*(length*.72-16)/6;s.line(px+1.75,by,px+2.2,by,'buttonhole');}
 s.path('M'+d(px+7)+','+d(py)+' L'+d(px+10)+','+d(py)+' L'+d(px+10)+','+d(py+12)+' L'+d(px+7)+','+d(py+12)+' Z','Yeng planka (2 dona)','MENS_SLEEVE_PLACKET','Kesish konturi');
 // Chest pocket.
 var pocketX=frontX+frontW*.55,pocketY=top+armY+9,pocketW=Math.max(10,chest*.11),pocketH=13;
 s.path('M'+d(pocketX)+','+d(pocketY)+' L'+d(pocketX+pocketW)+','+d(pocketY)+' L'+d(pocketX+pocketW)+','+d(pocketY+pocketH-2)+' Q'+d(pocketX+pocketW/2)+','+d(pocketY+pocketH+2)+' '+d(pocketX)+','+d(pocketY+pocketH-2)+' Z','Ko‘krak cho‘ntagi','MENS_POCKET','Kesish konturi');
 s.line(pocketX+1,pocketY+2,pocketX+pocketW-1,pocketY+2,'fold');
 var report={unit:'cm',baseMeasurements:{chest:chest,waist:waist,hip:hip,neck:neck,shoulder:shoulder,backWidth:backWidth,frontWidth:frontWidth,backLength:backLen,frontLength:frontLen,armDepth:armDepth,shirtLength:length,sleeveLength:sleeveLen,upperArm:upper,wrist:wrist},ease:{chest:ease},pieceCount:10,pieces:['Old bo‘lak','Orqa bo‘lak','Orqa koketka','Uzun yeng','Yoqa stoykasi','Yoqa bargi','Manjet','Old planka','Yeng planka','Ko‘krak cho‘ntagi'],checks:[{name:'Ko‘krak erkinligi',value:ease,unit:'cm',status:'draft'},{name:'Old qo‘ltiq / yeng boshi',bodyLength:frontArmLength,capLength:capFront.length,difference:Math.abs(frontArmLength+capEase-capFront.length),unit:'cm',passed:capFront.matched},{name:'Orqa qo‘ltiq / yeng boshi',bodyLength:backArmLength,capLength:capBack.length,difference:Math.abs(backArmLength+capEase-capBack.length),unit:'cm',passed:capBack.matched},{name:'Yoqa va bo‘yin o‘mizi',status:'needs_curve_length_audit'},{name:'Manjet va yeng bilagi',status:'needs_curve_length_audit'}],warnings:['Bu boshlang‘ich erkaklar ko‘ylagi bloki; yeng boshi, qo‘ltiq, yoqa va manjet egri uzunliklari hali aniq yoy uzunligi bo‘yicha moslanmagan.','Gradatsiya qoidalari tasdiqlanmaguncha 42–54 razmerlar ishlab chiqarish uchun tasdiqlanmaydi.','Chok haqi alohida offset bosqichida qo‘llanishi kerak. Maket tikib tekshiring.']};
 return{sheet:s,report:report,constructionStatus:'draft',unit:'cm'};
}
var api={build:build};
root.TikuvCADMensShirt=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
