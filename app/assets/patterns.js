/* TikuvCAD — andoza chizish yadrosi. Barcha koordinatalar santimetrda. */
(function () {
  'use strict';
  var R = function (v) { return Math.round(v * 100) / 100; };
  var FIELDS = [
    ['Sg', 'Koʻkrak yarim aylana', 'Sg'], ['St', 'Bel yarim aylana', 'St'],
    ['Sb', 'Boʻksa yarim aylana', 'Sb'], ['Boyin', 'Boʻyin yarim aylana', 'Ssh'],
    ['Shp', 'Yelka kengligi (bir tomoni)', 'Shp'], ['Shg', 'Orqa kenglik (yarim)', 'Shs'],
    ['Dts', 'Orqa bel uzunligi', 'Dts'], ['Dtp', 'Old bel uzunligi', 'Dtp'],
    ['Bal', 'Qoʻl oʻmiz chuqurligi', 'Vpr'], ['Otir', 'Oʻtirish balandligi', 'Vs'],
    ['Uzunlik', 'Mahsulot uzunligi', 'Di'], ['Yeng', 'Yeng uzunligi', 'Dr'],
    ['Bilak', 'Bilak yarim aylana', 'Oz'], ['YoqaK', 'Yoqa kengligi', 'Shq'],
    ['ManjB', 'Manjet balandligi', 'Vm'], ['Tugma', 'Tugma haqi (ustma-ust)', 'Th']
  ];
  var DEFAULTS = {
    ayol:{Sg:46,St:36,Sb:50,Boyin:18,Shp:13.5,Shg:17.5,Dts:40,Dtp:43,Bal:19,Otir:28,Uzunlik:100,Yeng:58,Bilak:9,YoqaK:4.5,ManjB:6,Tugma:2.5},
    erkak:{Sg:50,St:43,Sb:51,Boyin:20,Shp:15,Shg:19,Dts:44,Dtp:46,Bal:22,Otir:29,Uzunlik:105,Yeng:62,Bilak:10,YoqaK:5,ManjB:6.5,Tugma:3},
    qiz:{Sg:34,St:28,Sb:37,Boyin:15,Shp:10.5,Shg:14,Dts:30,Dtp:31,Bal:14,Otir:22,Uzunlik:70,Yeng:44,Bilak:7,YoqaK:4,ManjB:5,Tugma:2},
    bola:{Sg:27,St:24,Sb:30,Boyin:13,Shp:9,Shg:11.5,Dts:24,Dtp:25,Bal:11,Otir:17,Uzunlik:48,Yeng:34,Bilak:6,YoqaK:3.5,ManjB:4,Tugma:2}
  };
  function Sheet(){this.p=[];this.t=[];this.x1=1e9;this.y1=1e9;this.x2=-1e9;this.y2=-1e9;}
  Sheet.prototype.b=function(x,y){if(x<this.x1)this.x1=x;if(x>this.x2)this.x2=x;if(y<this.y1)this.y1=y;if(y>this.y2)this.y2=y;};
  Sheet.prototype.path=function(d,cls){var n=d.match(/-?\d+(?:\.\d+)?/g)||[];for(var i=0;i+1<n.length;i+=2)this.b(+n[i],+n[i+1]);this.p.push('<path d="'+d+'" class="'+(cls||'edge')+'"/>');};
  Sheet.prototype.line=function(x1,y1,x2,y2,cls){this.b(x1,y1);this.b(x2,y2);this.p.push('<line x1="'+R(x1)+'" y1="'+R(y1)+'" x2="'+R(x2)+'" y2="'+R(y2)+'" class="'+(cls||'seam')+'"/>');};
  Sheet.prototype.txt=function(x,y,s,cls,anchor){this.b(x-1,y-1.6);this.b(x+String(s).length*.85,y+.6);this.t.push('<text x="'+R(x)+'" y="'+R(y)+'" class="'+(cls||'lbl')+'"'+(anchor?' text-anchor="'+anchor+'"':'')+'>'+s+'</text>');};
  Sheet.prototype.merge=function(o,dx,dy){dx=dx||0;dy=dy||0;this.p.push('<g transform="translate('+dx+','+dy+')">'+o.p.join('')+o.t.join('')+'</g>');if(o.x1<1e8){this.b(o.x1+dx,o.y1+dy);this.b(o.x2+dx,o.y2+dy);}};
  function calib(s,x,y){s.path('M'+x+','+y+' L'+(x+5)+','+y+' L'+(x+5)+','+(y+5)+' L'+x+','+(y+5)+' Z','seam');s.txt(x+2.5,y+3,'5 sm','lbl','middle');}
  function dart(s,x,y,w,len){s.path('M'+R(x-w/2)+','+R(y)+' L'+R(x)+','+R(y+len)+' L'+R(x+w/2)+','+R(y),'dart');s.line(x,y,x,y+len+2,'fold');}
  function libos(m){
    var s=new Sheet();
    var chest=(m.Sg+4)/2, waist=(m.St+1)/2, hip=(m.Sb+3)/2;
    var backY=m.Dts, frontY=m.Dtp, underY=Math.max(m.Bal,8);
    var hemY=Math.max(m.Uzunlik,Math.max(backY,frontY)+25), hipDrop=18;
    var neckW=Math.max(3.5,m.Boyin/3+.6);
    var slope=Math.min(3.2,Math.max(1.6,m.Shp*.19));
    function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
    function panel(front){
      var g=new Sheet(), waistY=front?frontY:backY;
      var dartIntake=clamp((chest-waist)* (front?.42:.58),.8,4.2);
      var waistX=waist+dartIntake;
      var hipY=waistY+hipDrop, neckDepth=front?Math.min(neckW+2.4,10):1.9;
      var shoulderY=.35+slope+(front?.35:0);
      var shoulderX=m.Shp, armX=chest;
      var arm1x=shoulderX+(front?3.8:2.6);
      var arm2x=armX-(front?2.8:3.4);
      var side1=waistX+(front?.7:.4);
      var side2=hip+(front?.4:.2);
      var d='M0,'+R(neckDepth)+
        ' C'+R(neckW*.18)+','+R(neckDepth*.38)+' '+R(neckW*.62)+',.48 '+R(neckW)+',.35'+
        ' L'+R(shoulderX)+','+R(shoulderY)+
        ' C'+R(arm1x)+','+R(underY*.34)+' '+R(arm2x)+','+R(underY*.57)+' '+R(armX)+','+R(underY)+
        ' C'+R(armX-.7)+','+R(underY+(waistY-underY)*.48)+' '+R(side1)+','+R(waistY-3)+' '+R(waistX)+','+R(waistY)+
        ' C'+R(waistX+.8)+','+R(waistY+6)+' '+R(side2)+','+R(hipY-5)+' '+R(hip)+','+R(hipY)+
        ' L'+R(hip)+','+R(hemY)+' L0,'+R(hemY)+' Z';
      g.path(d,'edge');
      var dartX=clamp(waistX*(front?.46:.43),waistX*.3,waistX*.68);
      var dartLen=front?14:12;
      dart(g,dartX,waistY,dartIntake,dartLen);
      g.line(1.8,6,1.8,hemY-12,'grain');
      g.path('M1.8,'+R(hemY-12)+' l-1,2.6 l2,0 Z','grainfill');
      g.txt(waistX*.55,hemY-3,front?'OLD':'ORQA','panel','middle');
      g.txt(neckW+2,front?neckDepth-1:2.2,front?'old boʻyin':'orqa boʻyin','lbl');
      g.txt(armX-8,underY-1,front?'old qoʻl oʻmizi':'orqa qoʻl oʻmizi','lbl');
      g.txt(dartX+dartIntake/2+1,waistY+6,'bel vitochkasi','lbl');
      g.txt(.8,hemY+4,front?'oʻrta old':'oʻrta orqa (bukma)','lbl');
      return g;
    }
    var back=panel(false),front=panel(true);
    s.merge(back,0,0);
    s.merge(front,chest+16,0);
    calib(s,2,hemY+12);
    s.txt(2,hemY+26,'libos asosi · koʻkrak '+m.Sg+' · bel '+m.St+' · boʻksa '+m.Sb+' sm','ttl');
    return{sheet:s,w:chest*2+16,h:hemY};
  }
  function yubka(m){
    var s=new Sheet(),hw=(m.Sb+2)/2,ww=(m.St+1)/2,hipY=Math.min(20,Math.max(14,m.Dts*.45)),L=Math.max(m.Uzunlik*.6,hipY+25),take=Math.max(.5,hw-ww),side=Math.min(take*.45,3.5),dt=Math.max(0,take-side),dEach=dt/2;
    function panel(kind){var g=new Sheet(),wu=ww+dt,p='M0,'+R(kind==='old'?1.5:0)+' L'+R(wu)+','+R(kind==='old'?1.2:0)+' C'+R(wu+side*.4)+','+R(hipY*.45)+' '+R(hw-.6)+','+R(hipY*.6)+' '+R(hw)+','+R(hipY)+' L'+R(hw)+','+R(L)+' L0,'+R(L)+' Z';g.path(p,'edge');var d1=wu*.30,d2=wu*.68;if(dEach>1.2){dart(g,d1,kind==='old'?1.5:0,Math.min(dEach,3),kind==='old'?11:14);dart(g,d2,kind==='old'?1.5:0,Math.min(dEach,3),kind==='old'?9:12);}g.line(1.6,hipY+3,1.6,L-10,'grain');g.path('M1.6,'+R(L-10)+' l-1,2.6 l2,0 Z','grainfill');g.txt(wu*.5,L-3,kind==='old'?'OLD':'ORQA','panel','middle');g.txt(.6,L+4,'oʻrta chiziq','lbl');return g;}
    s.merge(panel('orqa'),0,0);s.merge(panel('old'),hw+14,0);calib(s,2,L+12);s.txt(2,L+26,'yubka · bel '+m.St+' · boʻksa '+m.Sb,'ttl');return{sheet:s,w:hw*2+14,h:L};
  }
  function shim(m){
    var s=new Sheet(),e=4,hip=(m.Sb+e)/4,waist=(m.St+2)/4,S=Math.max(m.Otir,16),L=Math.max(m.Uzunlik*.95,S+30),stepF=hip*.22+1,stepB=stepF+hip*.14+2,hemF=Math.max(10,hip*.62),hemB=hemF+3;
    var f=new Sheet(),cf=waist+1.5,crotchX=cf+stepF,hemIn=.6+hemF;
    var p='M0,0 L'+R(cf)+',0 L'+R(cf)+','+R(S*.55)+' C'+R(cf+stepF*.45)+','+R(S*.78)+' '+R(crotchX-.8)+','+R(S*.9)+' '+R(crotchX)+','+R(S)+' C'+R(crotchX-.4)+','+R(S+(L-S)*.45)+' '+R(hemIn+1.2)+','+R(L-8)+' '+R(hemIn)+','+R(L)+' L.6,'+R(L)+' L0,0 Z';
    f.path(p,'edge');f.line(cf*.5,4,cf*.5,L-12,'grain');f.path('M'+R(cf*.5)+','+R(L-12)+' l-1,2.6 l2,0 Z','grainfill');f.txt(cf*.55,L-3,'OLD','panel','middle');f.txt(.4,S+4,'yon','lbl');f.txt(crotchX-8,S-1.5,'qadam','lbl');s.merge(f,0,0);
    var bk=new Sheet(),cfB=waist+3.5,crotchXB=cfB+stepB,hemInB=2.5+hemB;
    var q='M0,0 L'+R(cfB)+',0 L'+R(cfB)+','+R(S*.5)+' C'+R(cfB+stepB*.5)+','+R(S*.8)+' '+R(crotchXB-1)+','+R(S*.9)+' '+R(crotchXB)+','+R(S)+' C'+R(crotchXB-.5)+','+R(S+(L-S)*.45)+' '+R(hemInB+1.4)+','+R(L-8)+' '+R(hemInB)+','+R(L)+' L2.5,'+R(L)+' L0,0 Z';
    bk.path(q,'edge');dart(bk,cfB*.5,0,2.4,12);bk.line(cfB*.72,4,cfB*.72,L-12,'grain');bk.path('M'+R(cfB*.72)+','+R(L-12)+' l-1,2.6 l2,0 Z','grainfill');bk.txt(cfB*.6,L-3,'ORQA','panel','middle');bk.txt(.4,S+4,'yon','lbl');s.merge(bk,crotchXB+14,0);calib(s,2,L+12);s.txt(2,L+26,'shim · bel '+m.St+' · oʻtirish '+m.Otir,'ttl');return{sheet:s,w:crotchXB*2+14,h:L};
  }
  function yeng(m){
    var s=new Sheet(),W=m.Sg*.44+3,cap=Math.max(8,m.Bal*.8),L=Math.max(m.Yeng,cap+14),wr=Math.max(m.Bilak+4,W*.42),cx=W/2,g=new Sheet();
    var p='M0,'+R(cap)+' C'+R(W*.07)+','+R(cap*.34)+' '+R(cx*.58)+',0 '+R(cx)+',0 C'+R(W-cx*.58)+',0 '+R(W-W*.07)+','+R(cap*.34)+' '+R(W)+','+R(cap)+' L'+R(cx+wr/2)+','+R(L)+' L'+R(cx-wr/2)+','+R(L)+' Z';
    g.path(p,'edge');g.line(cx,3,cx,L-12,'grain');g.path('M'+R(cx)+','+R(L-12)+' l-1,2.6 l2,0 Z','grainfill');g.txt(cx,cap*.55,'yeng boshi','lbl','middle');g.txt(cx,L-3,'YENG','panel','middle');s.merge(g,0,0);calib(s,2,L+12);s.txt(2,L+26,'yeng · eni '+R(W)+' sm · uzunligi '+m.Yeng,'ttl');return{sheet:s,w:W,h:L};
  }
  function bezPts(p0,p1,p2,p3,n){var out=[],i,t,u;for(i=0;i<=n;i++){t=i/n;u=1-t;out.push([u*u*u*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t*t*t*p3[0],u*u*u*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t*t*t*p3[1]]);}return out;}
  function plen(pts){var L=0,dx,dy;for(var i=1;i<pts.length;i++){dx=pts[i][0]-pts[i-1][0];dy=pts[i][1]-pts[i-1][1];L+=Math.sqrt(dx*dx+dy*dy);}return L;}
  function addNotch(sheet,pts,fractionFromStart,count){
    if(!pts||pts.length<2)return null;
    var total=plen(pts),target=Math.max(0,Math.min(1,fractionFromStart))*total,walk=0,idx=1,seg=0;
    for(;idx<pts.length;idx++){seg=Math.hypot(pts[idx][0]-pts[idx-1][0],pts[idx][1]-pts[idx-1][1]);if(walk+seg>=target)break;walk+=seg;}
    if(idx>=pts.length)idx=pts.length-1;
    var a=pts[idx-1],b=pts[idx],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;
    var x=a[0]+dx*((target-walk)/len),y=a[1]+dy*((target-walk)/len),nx=-dy/len,ny=dx/len;
    count=count||1;
    for(var n=0;n<count;n++){var shift=(n-(count-1)/2)*.42,px=x+dx/len*shift,py=y+dy/len*shift;
      sheet.path('M'+R(px-nx*.38)+','+R(py-ny*.38)+' L'+R(px+nx*.38)+','+R(py+ny*.38),'notch');
    }
    return{point:[x,y],distanceCm:target,totalCm:total};
  }
  function neckInfo(m){var nw=m.Boyin/3+.6,nDep=Math.min(nw+2.4,10),back=plen(bezPts([0,1.9],[nw*.35,1.7],[nw*.82,.95],[nw,.35],48)),front=plen(bezPts([0,nDep],[nw*.16,nDep*.42],[nw*.55,.5],[nw,.35],48));return{nw:nw,back:back,front:front,half:back+front,total:2*(back+front)};}
  function arcPts(len,sag,n){if(!(sag>.05)||len/sag<=3.2)sag=len/3.2;var target=len/sag,lo=1e-3,hi=Math.PI-1e-3,k,mid,g;for(k=0;k<90;k++){mid=(lo+hi)/2;g=2*mid/(1-Math.cos(mid));if(g>target)lo=mid;else hi=mid;}var th=(lo+hi)/2,Rr=len/(2*th),out=[],i,ph;for(i=0;i<=n;i++){ph=-th+2*th*i/n;out.push([Rr*Math.sin(ph),Rr*(1-Math.cos(ph))]);}return out;}
  function poly(pts,close){var d='';for(var i=0;i<pts.length;i++)d+=(i?' L':'M')+R(pts[i][0])+','+R(pts[i][1]);return d+(close?' Z':'');}
  function bandPts(bot,top,dy){var p=bot.slice(0);for(var i=top.length-1;i>=0;i--)p.push([top[i][0],top[i][1]+dy]);return p;}
  function tick(g,x,y,dir){g.line(R(x),R(y),R(x),R(y+dir*1.1),'seam');}
  function shift(pts,dx,dy){return pts.map(function(p){return[p[0]+dx,p[1]+dy];});}
  function yoqa(m,neckHalfOverride){
    var s=new Sheet(),ni=neckHalfOverride===undefined?neckInfo(m):{half:neckHalfOverride,total:2*neckHalfOverride},over=Math.max(1.5,m.Tugma||2.5),cw=Math.max(2.5,m.YoqaK||4.5),sbLen=ni.half+over,sbSag=Math.max(.9,sbLen*.07),hs=Math.max(2.2,Math.min(cw*.85,4.2)),stLen=Math.max(4,sbLen-1.2),lfLen=stLen+.6;
    var g=new Sheet(),bot=arcPts(sbLen,sbSag,40),top=arcPts(stLen,sbSag*.98,40);
    g.path(poly(bandPts(bot,top,-hs),true),'edge');g.path(poly(bandPts(shift(bot,0,1),top,-hs-1),true),'seam');tick(g,0,0,1);tick(g,bot[bot.length-1][0],bot[bot.length-1][1],1);tick(g,bot[Math.round(bot.length/2)][0],bot[Math.round(bot.length/2)][1],1);g.txt(.5,-hs-2.4,'buklama (CB)','lbl');g.txt(sbLen*.5,-hs*.42,'STOYKA','panel','middle');g.txt(sbLen*.5,sbSag+4.4,'pastki chok '+R(sbLen)+' sm','lbl','middle');g.txt(sbLen*.5,sbSag+7.4,'balandligi '+R(hs)+' sm · haq 1 sm','lbl','middle');
    var lg=new Sheet(),lb=arcPts(lfLen,sbSag*1.25,40),lt=arcPts(lfLen*.97,sbSag*1.4,40),rb=lb[lb.length-1],pts=lb.slice(0);pts.push([rb[0]+cw*.38,rb[1]-cw*.55]);for(var i=lt.length-1;i>=0;i--)pts.push([lt[i][0],lt[i][1]-cw]);lg.path(poly(pts,true),'edge');lg.line(lb[0][0],lb[0][1]-cw*.56,rb[0],rb[1]-cw*.56,'fold');tick(lg,lb[0][0],lb[0][1],1);tick(lg,rb[0],rb[1],1);tick(lg,lb[Math.round(lb.length/2)][0],lb[Math.round(lb.length/2)][1],1);lg.txt(lfLen*.42,-cw*.34,'YOQA','panel','middle');lg.txt(lfLen*.5,lb[Math.round(lb.length/2)][1]+5,'chok '+R(lfLen)+' sm · kenglik '+R(cw)+' sm','lbl','middle');
    var cg=new Sheet(),cLen=2*m.Bilak+2+over,cH=2*Math.max(2.5,m.ManjB||6);
    cg.path(poly([[0,0],[cLen,0],[cLen,cH],[0,cH]],true),'edge');cg.path(poly([[-1,-1],[cLen+1,-1],[cLen+1,cH+1],[-1,cH+1]],true),'seam');cg.line(0,cH/2,cLen,cH/2,'fold');cg.line(cLen-over/2-.9,cH/2,cLen-over/2+.9,cH/2,'dart');cg.path('M'+R(cLen-over)+','+R(cH/2-.55)+' L'+R(cLen-over+.55)+','+R(cH/2)+' L'+R(cLen-over)+','+R(cH/2+.55)+' L'+R(cLen-over-.55)+','+R(cH/2)+' Z','grainfill');tick(cg,cLen/2,0,1);tick(cg,cLen/2,cH,-1);cg.txt(cLen*.42,cH/2-1.2,'MANJET','panel','middle');cg.txt(cLen*.5,cH+4.6,'uzunlik '+R(cLen)+' sm · balandlik '+R(cH/2)+' sm','lbl','middle');cg.txt(cLen*.5,cH+7.6,'buklama · tugma teshigi · haq 1 sm','lbl','middle');
    s.merge(g,0,0);var y2=g.y2+16;s.merge(lg,0,y2);var xr=Math.max(g.x2,lg.x2)+22;s.merge(cg,xr,0);var bottom=Math.max(lg.y2+y2,cg.y2);calib(s,2,bottom+10);s.txt(2,bottom+26,'yoqa + manjet · boʻyin choki '+R(ni.total)+' sm · stoyka '+R(sbLen)+' · barg '+R(lfLen)+' · manjet '+R(cLen)+' sm','ttl');return{sheet:s,w:Math.max(xr+cLen,g.x2)+6,h:bottom,diagnostics:{necklineHalfCm:ni.half,standSeamCm:sbLen,necklineEaseCm:sbLen-ni.half,standUpperCm:stLen,collarLeafCm:lfLen,cuffLengthCm:cLen}};
  }

  function tunika(m){
    var s=new Sheet(), ease=6.5, chest=m.Sg/2+ease, hip=m.Sb/2+ease;
    var backLen=m.Dts, frontLen=m.Dtp, hem=Math.max(m.Uzunlik,Math.max(backLen,frontLen)+18);
    var neckW=Math.max(3.2,m.Boyin/6+0.8), backDepth=2.2, frontDepth=Math.max(7,Math.min(11,neckW+4));
    var shoulder=Math.max(9,m.Shp), slope=Math.max(2,Math.min(4,shoulder*.22));
    var armDepth=Math.max(m.Bal, chest*.38), sideHip=Math.max(chest,hip);
    var backArm=bezPts([shoulder,slope],[shoulder+2,armDepth*.24],[chest-3,armDepth*.58],[chest,armDepth],64);
    var frontArm=bezPts([shoulder,slope+.4],[shoulder+2.6,armDepth*.26],[chest-2.4,armDepth*.62],[chest,armDepth],64);
    var backNeck=bezPts([0,backDepth],[neckW*.25,backDepth*.35],[neckW*.68,.35],[neckW,.35],48);
    var frontNeck=bezPts([0,frontDepth],[neckW*.18,frontDepth*.45],[neckW*.62,.35],[neckW,.35],48);
    function body(front){
      var g=new Sheet(),len=front?frontLen:backLen,dep=front?frontDepth:backDepth;
      var arm=front?frontArm:backArm,neck=front?frontNeck:backNeck;
      var sideX=sideHip,waistY=len,hipY=Math.min(len+17,hem-12);
      var outline=neck.slice(0);
      outline.push([shoulder,slope+(front?.4:0)]);
      for(var ai=1;ai<arm.length;ai++) outline.push(arm[ai]);
      var armNotch=addNotch(g,arm,.65,front?1:2);
      var side=bezPts([chest,armDepth],[chest+1.2,armDepth+(waistY-armDepth)*.38],[sideX+1,waistY-4],[sideX,hipY],48);
      for(var si=1;si<side.length;si++) outline.push(side[si]);
      outline.push([sideX,hem],[0,hem]);
      g.path(poly(outline,true),'edge');
      g.line(1.8,8,1.8,hem-10,'grain');g.path('M1.8,'+R(hem-10)+' l-1,2.5 l2,0 Z','grainfill');
      g.txt(sideX*.52,hem-3,front?'TUNIKA OLD':'TUNIKA ORQA','panel','middle');
      g.txt(neckW+1,dep-1,front?'old bo‘yin o‘mizi':'orqa bo‘yin o‘mizi','lbl');
      g.txt(chest-8,armDepth-1,front?'old qo‘l o‘mizi':'orqa qo‘l o‘mizi','lbl');
      g.txt(sideX+1,hipY+2,'yon chok','lbl');
      return {sheet:g,arm:arm,neck:neck,armNotch:armNotch,armLen:plen(arm),neckLen:plen(neck),sideLen:plen(side)+Math.max(0,hem-hipY),sideCurveLen:plen(side),hem:hem};
    }
    var b=body(false),f=body(true);
    s.merge(b.sheet,0,0);s.merge(f.sheet,sideHip+12,0);
    var armholeTotal=b.armLen+f.armLen,capEase=1.2,capTarget=armholeTotal+capEase,sleeveLen=m.Yeng;
    var capH=Math.max(7,Math.min(m.Bal*.82,capTarget*.32)),halfW=Math.max(7,(m.Bilak+5)/2);
    var sleeve=new Sheet(),w=Math.max(2*halfW,m.Sg*.42),cx=w/2;
    var capL=bezPts([0,capH],[w*.12,capH*.18],[w*.28,0],[cx,0],64);
    var capR=bezPts([cx,0],[w*.72,0],[w*.88,capH*.18],[w,capH],64);
    var capCurve=capL.concat(capR.slice(1)),capFront=capL,capBack=capR,rawCap=plen(capCurve),loScale=0,hiScale=1,scale=1,scaledLength=function(k){return plen(capCurve.map(function(p){return[p[0],p[1]*k];}));};
    while(scaledLength(hiScale)<capTarget&&hiScale<1024)hiScale*=2;
    if(scaledLength(hiScale)<capTarget)throw new Error('Yeng boshi uzunligini o‘mizga moslab bo‘lmadi');
    for(var si=0;si<52;si++){scale=(loScale+hiScale)/2;if(scaledLength(scale)<capTarget)loScale=scale;else hiScale=scale;}
    scale=(loScale+hiScale)/2;
    capCurve=capCurve.map(function(p){return[p[0],p[1]*scale];});
    capH*=scale;
    capFront=capFront.map(function(p){return[p[0],p[1]*scale];});capBack=capBack.map(function(p){return[p[0],p[1]*scale];});
    var sleeveFrontNotch=addNotch(sleeve,capFront,.35,1),sleeveBackNotch=addNotch(sleeve,capBack,.65,2);
    var sleevePts=capCurve.concat([[w,sleeveLen],[cx+halfW,sleeveLen],[cx-halfW,sleeveLen],[0,sleeveLen]]);
    sleeve.path(poly(sleevePts,true),'edge');
    sleeve.line(cx,capH+2,cx,sleeveLen-9,'grain');
    sleeve.txt(cx,capH*.55,'yeng boshi','lbl','middle');
    sleeve.txt(cx,sleeveLen-3,'YENG ×2','panel','middle');
    sleeve.txt(cx,capH+4,'o‘mizi bilan moslash: '+R(rawCap*scale)+' sm','lbl','middle');
    var sx=sideHip*2+25, sy=0;s.merge(sleeve,sx,sy);s.merge(sleeve,sx+w+8,sy);
    var collar=yoqa(m,b.neckLen+f.neckLen),cy=hem+22;s.merge(collar.sheet,0,cy);
    var pl=new Sheet(),pw=Math.max(3.2,(m.Tugma||2.5)+1),ph=Math.max(30,Math.min(hem*.42,45));
    pl.path(poly([[0,0],[pw,0],[pw,ph],[0,ph]],true),'edge');pl.line(pw/2,0,pw/2,ph,'fold');
    for(var k=5;k<ph-3;k+=8)pl.path('M'+R(pw/2)+','+R(k)+' a0.65,0.65 0 1,0 0,1.3 a0.65,0.65 0 1,0 0,-1.3 Z','dart');
    pl.txt(pw/2,ph+3,'OLD PLANKA ×2','panel','middle');
    s.merge(pl,sx+w*2+16,0);
    var bottom=Math.max(cy+collar.h,ph+8,hem);
    calib(s,2,bottom+10);s.txt(2,bottom+26,'ERKIN TUNIKA · old/orqa · 2 yeng · yoqa/stoyka · 2 manjet · planka','ttl');
    return{sheet:s,w:s.x2-s.x1,h:bottom,diagnostics:{frontArmholeCm:f.armLen,backArmholeCm:b.armLen,armholeTotalCm:armholeTotal,sleeveCapCm:plen(capCurve),sleeveEaseCm:plen(capCurve)-armholeTotal,necklineHalfCm:b.neckLen+f.neckLen,standSeamCm:collar.diagnostics.standSeamCm,necklineEaseCm:collar.diagnostics.necklineEaseCm,frontSideSeamCm:f.sideLen,backSideSeamCm:b.sideLen,sideSeamDifferenceCm:Math.abs(f.sideLen-b.sideLen),sideSeamToleranceCm:0.5,sideSeamStatus:Math.abs(f.sideLen-b.sideLen)<=0.5?'mos':'tekshirish',frontArmNotchCm:f.armNotch.distanceCm,backArmNotchCm:b.armNotch.distanceCm,sleeveFrontNotchCm:sleeveFrontNotch.distanceCm,sleeveBackNotchCm:sleeveBackNotch.distanceCm,sleeveFrontCapCm:plen(capFront),sleeveBackCapCm:plen(capBack)}};
  }
  function koylak(m){
    var s=new Sheet(),body=libos(m),sleeve=yeng(m),collar=yoqa(m);
    s.merge(body.sheet,0,0);
    var sx=body.w+18;
    s.merge(sleeve.sheet,sx,0);
    s.merge(sleeve.sheet,sx+sleeve.w+10,0);
    var cy=Math.max(body.h,sleeve.h)+20;
    s.merge(collar.sheet,0,cy);
    var trim=new Sheet(),chest=(m.Sg+4)/2,plW=Math.max(3,(m.Tugma||2.5)+.5),plH=Math.max(24,m.Uzunlik*.38);
    trim.path(poly([[0,0],[plW,0],[plW,plH],[0,plH]],true),'edge');
    trim.line(plW/2,0,plW/2,plH,'fold');
    for(var py=5;py<plH-2;py+=8){trim.path('M'+R(plW/2)+','+R(py-0.7)+' a0.7,0.7 0 1,0 0,1.4 a0.7,0.7 0 1,0 0,-1.4 Z','dart');}
    trim.txt(plW/2,plH+3,'OLD PLANKA ×2','panel','middle');
    trim.txt(plW/2,plH+6,'uzunlik '+R(plH)+' sm · buklama','lbl','middle');
    var pocket=new Sheet(),pw=Math.max(11,chest*.24),ph=Math.max(13,pw*1.12),cut=2;
    pocket.path('M0,0 L'+R(pw)+',0 L'+R(pw)+','+R(ph-cut)+' L'+R(pw/2)+','+R(ph)+' L0,'+R(ph-cut)+' Z','edge');
    pocket.line(0,2,pw,2,'fold');
    pocket.txt(pw/2,ph+3,'CHO‘NTAK','panel','middle');
    pocket.txt(pw/2,ph+6,'1 dona · chok haqi 1 sm','lbl','middle');
    var tx=Math.max(sx+sleeve.w*2+10,body.w+20);
    s.merge(trim,tx,0);
    s.merge(pocket,tx+plW+10,0);
    var bottom=Math.max(cy+collar.h,plH+8,ph+8);
    calib(s,2,bottom+10);
    s.txt(2,bottom+26,'KO‘YLAK TO‘LIQ KOMPLEKT · old/orqa · 2 yeng · yoqa · stoyka · 2 manjet · 2 planka · cho‘ntak','ttl');
    return{sheet:s,w:s.x2-s.x1,h:bottom};
  }
  var DRAW={tunika:tunika,koylak:koylak,libos:libos,yubka:yubka,shim:shim,yeng:yeng,yoqa:yoqa};
  var NAMES={blueDress:'BLUE DRESS · 42–54',tunika:'Uzun erkin tunika',koylak:'Ko‘ylak — to‘liq komplekt',libos:'Libos asosi',yubka:'Yubka',shim:'Shim',yeng:'Yeng',yoqa:'Yoqa + manjet'};
  var NOTES={
    blueDress:'BLUE DRESS: standart 48-razmer bazasi va 42–54 rangli gradatsiya. Barcha detallar taxminiy blok sifatida chizilgan; ishlab chiqarishdan oldin maket va chok mosligini tekshirish shart.',
    tunika:'Uzun erkin tunika: old/orqa bo‘laklar va egri qo‘l o‘mizlari namunaviy o‘lchovlar asosida chiziladi. Yeng boshi egri uzunligi old va orqa qo‘l o‘mizi yig‘indisiga 1.2 sm o‘tqazma qo‘shib moslanadi. Ko‘krak va bo‘ksaga yarim aylanada 6.5 sm erkinlik. Yoqa va stoyka hozircha alohida bazaviy hisob; bo‘yin o‘mizi bilan yakuniy tekshiruv talab qiladi. Chok haqlari alohida qo‘shilmagan. Sinov maketsiz ishlab chiqarishga yubormang.',
    koylak:'To‘liq ko‘ylak komplekti: old va orqa tana bo‘laklari, ikki yeng, yoqa bargi va stoykasi, ikki manjet, old planka jufti va ko‘krak cho‘ntagi. Mato bichishdan oldin yeng boshi uzunligini qo‘l oʻmizi bilan, yoqa chokini boʻyin oʻmizi bilan solishtirib tekshiring. Chok haqlari modelga qarab qo‘shiladi; chop etishdan oldin 5 sm nazorat kvadratini tekshiring.',
    libos:'Old va orqa boʻlaklar alohida chiziladi. Koʻkrak erkinligi +4 sm, bel +1 sm, boʻksa +3 sm qoʻshilgan. Yelka va yon choklar 1 sm, boʻyin va qoʻl oʻmizi 0,7–1 sm haq qoldirib kesiladi.',
    yubka:'Bel ichlari (dart) yon chok bilan birga belning ortiqchasini yopadi. Yon chok uchun 1,5 sm, bel uchun 1 sm, etak uchun 3–4 sm haq qoldiriladi.',
    shim:'Oldi va orqa boʻlaklar alohida. Qadam kengaytmasi va oʻtirish chuqurligi boʻyicha nazorat chizigʻini tekshiring. Bel bogʻich uchun 3–4 sm qoʻshimcha kerak boʻladi.',
    yeng:'Yeng boshi qoʻl oʻmizi uzunligiga mos boʻlishi shart: yigʻma miqdori 2–4 sm oraligʻida boʻlsin. Yonma-yon choklar 1 sm haq bilan.',
    yoqa:'Stoykaning pastki choki boʻyin chokining yarmiga teng (bargacha tugma haqi qoʻshilgan) — shuning uchun yoqa boʻyinga aniq oʻtiradi. Bargning pastki choki stoyka yuqori chokiga mos. Manjet uzunligi = bilak aylanasi + 2 sm erkinlik + tugma haqi. Uchala boʻlak ham CB da buklanadi, haq 1 sm.'
  };
  function buildSVG(key,m){
    if(key==='blueDress'&&window.TCBlueDress)return window.TCBlueDress.build();
    var res=(DRAW[key]||libos)(m),s=res.sheet,pad=8,x1=s.x1-pad,y1=s.y1-pad,w=Math.max(s.x2-s.x1+pad*2,20),h=Math.max(s.y2-s.y1+pad*2,20);
    var css='.notch{fill:none;stroke:#b91c1c;stroke-width:.55;stroke-linecap:round}.edge{fill:#fdfefd;stroke:#12211f;stroke-width:.42;stroke-linejoin:round}.dart{fill:none;stroke:#b45309;stroke-width:.34}.fold{stroke:#b45309;stroke-width:.2;stroke-dasharray:1.2 .8}.seam{fill:none;stroke:#0f766e;stroke-width:.3;stroke-dasharray:1.4 1}.grain{stroke:#0e7490;stroke-width:.28}.grainfill{fill:#0e7490}.lbl{font-family:sans-serif;font-size:1.5px;fill:#5d716d}.panel{font-family:sans-serif;font-size:2px;font-weight:700;fill:#12211f;letter-spacing:.3px}.ttl{font-family:sans-serif;font-size:1.9px;font-weight:700;fill:#0f766e}';
    var svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+R(w)+'cm" height="'+R(h)+'cm" viewBox="'+R(x1)+' '+R(y1)+' '+R(w)+' '+R(h)+'"><style>'+css+'</style><rect x="'+R(x1)+'" y="'+R(y1)+'" width="'+R(w)+'" height="'+R(h)+'" fill="#fff"/>'+s.p.join('')+s.t.join('')+'</svg>';
    return{svg:svg,note:NOTES[key]||'',name:NAMES[key]||key,w:w,h:h,diagnostics:res.diagnostics||null};
  }
  window.TC={FIELDS:FIELDS,DEFAULTS:DEFAULTS,buildSVG:buildSVG,NAMES:NAMES,NOTES:NOTES,debug:{neckInfo:neckInfo,arcPts:arcPts,plen:plen}};
})();