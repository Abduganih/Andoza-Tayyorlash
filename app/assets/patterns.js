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
    ['Bilak', 'Bilak yarim aylana', 'Oz'], ['YuqoriQol', 'Yuqori qo‘l yarim aylanasi', 'Yuqori qo‘l'],
    ['YuqoriQolQoshimcha', 'Yuqori qo‘l uchun erkinlik', 'sm'], ['YengYigimOld', 'Old yeng boshi yig‘imi', 'sm'], ['YengYigimOrqa', 'Orqa yeng boshi yig‘imi', 'sm'], ['YoqaK', 'Yoqa kengligi', 'Shq'],
    ['ManjB', 'Manjet balandligi', 'Vm'], ['Tugma', 'Tugma haqi (ustma-ust)', 'Th']
  ];
  var DEFAULTS = {
    ayol:{Sg:46,St:36,Sb:50,Boyin:18,Shp:13.5,Shg:17.5,Dts:40,Dtp:43,Bal:19,Otir:28,Uzunlik:100,Yeng:58,Bilak:9,YuqoriQol:16,YuqoriQolQoshimcha:2,YengYigimOld:0,YengYigimOrqa:0,YoqaK:4.5,ManjB:6,Tugma:2.5},
    erkak:{Sg:50,St:43,Sb:51,Boyin:20,Shp:15,Shg:19,Dts:44,Dtp:46,Bal:22,Otir:29,Uzunlik:105,Yeng:62,Bilak:10,YuqoriQol:18,YuqoriQolQoshimcha:2,YengYigimOld:0,YengYigimOrqa:0,YoqaK:5,ManjB:6.5,Tugma:3},
    qiz:{Sg:34,St:28,Sb:37,Boyin:15,Shp:10.5,Shg:14,Dts:30,Dtp:31,Bal:14,Otir:22,Uzunlik:70,Yeng:44,Bilak:7,YuqoriQol:12,YuqoriQolQoshimcha:1.5,YengYigimOld:0,YengYigimOrqa:0,YoqaK:4,ManjB:5,Tugma:2},
    bola:{Sg:27,St:24,Sb:30,Boyin:13,Shp:9,Shg:11.5,Dts:24,Dtp:25,Bal:11,Otir:17,Uzunlik:48,Yeng:34,Bilak:6,YuqoriQol:10.5,YuqoriQolQoshimcha:1.5,YengYigimOld:0,YengYigimOrqa:0,YoqaK:3.5,ManjB:4,Tugma:2}
  };
  function Sheet(){this.p=[];this.t=[];this.x1=1e9;this.y1=1e9;this.x2=-1e9;this.y2=-1e9;}
  Sheet.prototype.b=function(x,y){if(x<this.x1)this.x1=x;if(x>this.x2)this.x2=x;if(y<this.y1)this.y1=y;if(y>this.y2)this.y2=y;};
  Sheet.prototype.path=function(d,cls,meta){var n=d.match(/-?\d+(?:\.\d+)?/g)||[];for(var i=0;i+1<n.length;i+=2)this.b(+n[i],+n[i+1]);var a=meta?' data-piece-name="'+meta.pieceName+'" data-edge-id="'+meta.edgeId+'" data-edge-name="'+meta.edgeName+'"':'';this.p.push('<path d="'+d+'" class="'+(cls||'edge')+'"'+a+'/>');};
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
      g.path(d,'edge',{pieceName:front?'Old bo‘lak':'Orqa bo‘lak',edgeId:front?'BODICE_FRONT_OUTER':'BODICE_BACK_OUTER',edgeName:'Tashqi kontur'});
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
    function panel(kind){var g=new Sheet(),wu=ww+dt,p='M0,'+R(kind==='old'?1.5:0)+' L'+R(wu)+','+R(kind==='old'?1.2:0)+' C'+R(wu+side*.4)+','+R(hipY*.45)+' '+R(hw-.6)+','+R(hipY*.6)+' '+R(hw)+','+R(hipY)+' L'+R(hw)+','+R(L)+' L0,'+R(L)+' Z';g.path(p,'edge',{pieceName:kind==='old'?'Yubka old bo‘lak':'Yubka orqa bo‘lak',edgeId:kind==='old'?'SKIRT_FRONT_OUTER':'SKIRT_BACK_OUTER',edgeName:'Tashqi kontur'});var d1=wu*.30,d2=wu*.68;if(dEach>1.2){dart(g,d1,kind==='old'?1.5:0,Math.min(dEach,3),kind==='old'?11:14);dart(g,d2,kind==='old'?1.5:0,Math.min(dEach,3),kind==='old'?9:12);}g.line(1.6,hipY+3,1.6,L-10,'grain');g.path('M1.6,'+R(L-10)+' l-1,2.6 l2,0 Z','grainfill');g.txt(wu*.5,L-3,kind==='old'?'OLD':'ORQA','panel','middle');g.txt(.6,L+4,'oʻrta chiziq','lbl');return g;}
    s.merge(panel('orqa'),0,0);s.merge(panel('old'),hw+14,0);calib(s,2,L+12);s.txt(2,L+26,'yubka · bel '+m.St+' · boʻksa '+m.Sb,'ttl');return{sheet:s,w:hw*2+14,h:L};
  }
  function shim(m){
    var s=new Sheet(),e=4,hip=(m.Sb+e)/4,waist=(m.St+2)/4,S=Math.max(m.Otir,16),L=Math.max(m.Uzunlik*.95,S+30),stepF=hip*.22+1,stepB=stepF+hip*.14+2,hemF=Math.max(10,hip*.62),hemB=hemF+3;
    var f=new Sheet(),cf=waist+1.5,crotchX=cf+stepF,hemIn=.6+hemF;
    var p='M0,0 L'+R(cf)+',0 L'+R(cf)+','+R(S*.55)+' C'+R(cf+stepF*.45)+','+R(S*.78)+' '+R(crotchX-.8)+','+R(S*.9)+' '+R(crotchX)+','+R(S)+' C'+R(crotchX-.4)+','+R(S+(L-S)*.45)+' '+R(hemIn+1.2)+','+R(L-8)+' '+R(hemIn)+','+R(L)+' L.6,'+R(L)+' L0,0 Z';
    f.path(p,'edge',{pieceName:'Shim old bo‘lak',edgeId:'TROUSER_FRONT_OUTER',edgeName:'Tashqi kontur'});f.line(cf*.5,4,cf*.5,L-12,'grain');f.path('M'+R(cf*.5)+','+R(L-12)+' l-1,2.6 l2,0 Z','grainfill');f.txt(cf*.55,L-3,'OLD','panel','middle');f.txt(.4,S+4,'yon','lbl');f.txt(crotchX-8,S-1.5,'qadam','lbl');s.merge(f,0,0);
    var bk=new Sheet(),cfB=waist+3.5,crotchXB=cfB+stepB,hemInB=2.5+hemB;
    var q='M0,0 L'+R(cfB)+',0 L'+R(cfB)+','+R(S*.5)+' C'+R(cfB+stepB*.5)+','+R(S*.8)+' '+R(crotchXB-1)+','+R(S*.9)+' '+R(crotchXB)+','+R(S)+' C'+R(crotchXB-.5)+','+R(S+(L-S)*.45)+' '+R(hemInB+1.4)+','+R(L-8)+' '+R(hemInB)+','+R(L)+' L2.5,'+R(L)+' L0,0 Z';
    bk.path(q,'edge',{pieceName:'Shim orqa bo‘lak',edgeId:'TROUSER_BACK_OUTER',edgeName:'Tashqi kontur'});dart(bk,cfB*.5,0,2.4,12);bk.line(cfB*.72,4,cfB*.72,L-12,'grain');bk.path('M'+R(cfB*.72)+','+R(L-12)+' l-1,2.6 l2,0 Z','grainfill');bk.txt(cfB*.6,L-3,'ORQA','panel','middle');bk.txt(.4,S+4,'yon','lbl');s.merge(bk,crotchXB+14,0);calib(s,2,L+12);s.txt(2,L+26,'shim · bel '+m.St+' · oʻtirish '+m.Otir,'ttl');return{sheet:s,w:crotchXB*2+14,h:L};
  }
  // Old va orqa qo'l o'mizi alohida o'lchanadi; har bir yeng boshi egri chizig'i
  // o'zining chok uzunligiga moslab kubik Bezier sifatida quriladi.
  // Qo'shimcha yig'im hozircha 0 sm: mato/model bo'yicha andazachi belgilaydi.
  function armholeLengths(m){
    var chest=(m.Sg+4)/2,underY=Math.max(m.Bal,8);
    var slope=Math.min(3.2,Math.max(1.6,m.Shp*.19)),shoulderX=m.Shp;
    function arm(front){
      var shoulderY=.35+slope+(front?.35:0),armX=chest;
      var arm1x=shoulderX+(front?3.8:2.6),arm2x=armX-(front?2.8:3.4);
      return plen(bezPts([shoulderX,shoulderY],[arm1x,underY*.34],[arm2x,underY*.57],[armX,underY],600));
    }
    return {front:arm(true),back:arm(false),underY:underY};
  }
  function fitCubicLength(p0,p3,target,side){
    var dx=p3[0]-p0[0],dy=p3[1]-p0[1],dist=Math.hypot(dx,dy);
    if(!(target>=dist))throw new Error('Yeng boshi uchun kerakli chok uzunligi geometrik jihatdan juda qisqa');
    var nx=dy/dist,ny=-dx/dist;
    function make(h){
      return {p0:p0,p1:[p0[0]+dx/3+nx*h,p0[1]+dy/3+ny*h],
        p2:[p0[0]+2*dx/3+nx*h,p0[1]+2*dy/3+ny*h],p3:p3};
    }
    function length(c){return plen(bezPts(c.p0,c.p1,c.p2,c.p3,600));}
    var lo=0,hi=Math.max(1,dist),c=make(0),k;
    while(length(make(hi))<target&&hi<dist*128)hi*=2;
    if(length(make(hi))<target)throw new Error('Yeng boshi uzunligiga mos egri chiziq topilmadi');
    for(k=0;k<56;k++){var mid=(lo+hi)/2;if(length(make(mid))<target)lo=mid;else hi=mid;}
    c=make((lo+hi)/2);c.length=length(c);c.target=target;c.bulge=(lo+hi)/2;return c;
  }
  function sleeveCapGeometry(m){
    var arm=armholeLengths(m),W=m.YuqoriQol+(m.YuqoriQolQoshimcha||0),cx=W/2;
    var requestedCap=Math.max(8,m.Bal*.8),minArm=Math.min(arm.front,arm.back);
    var maxCap=Math.sqrt(Math.max(.01,minArm*minArm-cx*cx));
    var cap=Math.min(requestedCap,maxCap*.96);
    if(!(cap>0))throw new Error('Yeng eni va qo‘l o‘mizi uzunligi mos emas; yuqori qo‘l o‘lchovini tekshiring');
    var frontTarget=arm.front+(m.YengYigimOld||0),backTarget=arm.back+(m.YengYigimOrqa||0);
    var front=fitCubicLength([0,cap],[cx,0],frontTarget,'front');
    var back=fitCubicLength([cx,0],[W,cap],backTarget,'back');
    return {width:W,height:cap,frontArmhole:arm.front,backArmhole:arm.back,
      front:front,back:back,frontEase:front.length-arm.front,
      backEase:back.length-arm.back,ease:front.length+back.length-arm.front-arm.back};
  }
  function yeng(m){
    var s=new Sheet(),geo=sleeveCapGeometry(m),W=geo.width,cap=geo.height,L=Math.max(m.Yeng,cap+14),wr=Math.max(m.Bilak+4,W*.42),cx=W/2;
    var f=geo.front,b=geo.back,g=new Sheet();
    var p='M0,'+R(cap)+' C'+R(f.p1[0])+','+R(f.p1[1])+' '+R(f.p2[0])+','+R(f.p2[1])+' '+R(cx)+',0'+
      ' C'+R(b.p1[0])+','+R(b.p1[1])+' '+R(b.p2[0])+','+R(b.p2[1])+' '+R(W)+','+R(cap)+
      ' L'+R(cx+wr/2)+','+R(L)+' L'+R(cx-wr/2)+','+R(L)+' Z';
    g.path(p,'edge',{pieceName:'Yeng',edgeId:'SLEEVE_OUTER',edgeName:'Yeng tashqi konturi'});g.line(cx,3,cx,L-12,'grain');g.path('M'+R(cx)+','+R(L-12)+' l-1,2.6 l2,0 Z','grainfill');
    g.txt(cx*.5,cap*.55,'OLD yeng boshi','lbl','middle');g.txt(cx+(W-cx)*.5,cap*.55,'ORQA yeng boshi','lbl','middle');g.txt(cx,L-3,'YENG','panel','middle');
    s.merge(g,0,0);calib(s,2,L+12);s.txt(2,L+26,'yeng · eni '+R(W)+' sm · uzunligi '+m.Yeng+' sm','ttl');
    return{sheet:s,w:W,h:L};
  }
  function bezPts(p0,p1,p2,p3,n){var out=[],i,t,u;for(i=0;i<=n;i++){t=i/n;u=1-t;out.push([u*u*u*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t*t*t*p3[0],u*u*u*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t*t*t*p3[1]]);}return out;}
  function plen(pts){var L=0,dx,dy;for(var i=1;i<pts.length;i++){dx=pts[i][0]-pts[i-1][0];dy=pts[i][1]-pts[i-1][1];L+=Math.sqrt(dx*dx+dy*dy);}return L;}
  function neckInfo(m){var nw=m.Boyin/3+.6,nDep=Math.min(nw+2.4,10),back=plen(bezPts([0,1.9],[nw*.35,1.7],[nw*.82,.95],[nw,.35],48)),front=plen(bezPts([0,nDep],[nw*.16,nDep*.42],[nw*.55,.5],[nw,.35],48));return{nw:nw,back:back,front:front,half:back+front,total:2*(back+front)};}
  // Old/orqa yon choklari aynan libos panelida chiziladigan kubik egri chiziqlardan o'lchanadi.
  function bodiceSideSeamLengths(m){
    var chest=(m.Sg+4)/2,waist=(m.St+1)/2,hip=(m.Sb+3)/2;
    var backY=m.Dts,frontY=m.Dtp,underY=Math.max(m.Bal,8),hemY=Math.max(m.Uzunlik,Math.max(backY,frontY)+25),hipDrop=18;
    function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
    function side(front){
      var waistY=front?frontY:backY;
      var intake=clamp((chest-waist)*(front?.42:.58),.8,4.2),waistX=waist+intake;
      var hipY=waistY+hipDrop,armX=chest;
      var side1=waistX+(front?.7:.4),side2=hip+(front?.4:.2);
      var c1=plen(bezPts([armX,underY],[armX-.7,underY+(waistY-underY)*.48],[side1,waistY-3],[waistX,waistY],600));
      var c2=plen(bezPts([waistX,waistY],[waistX+.8,waistY+6],[side2,hipY-5],[hip,hipY],600));
      return {underarmToWaist:c1,waistToHip:c2,hipToHem:hemY-hipY,total:c1+c2+hemY-hipY};
    }
    var front=side(true),back=side(false);
    return {front:front,back:back,difference:Math.abs(front.total-back.total),unit:'sm',
      warning:'Bu libos asosining yon choklari. Old va orqa yon choklar turli balandlikdagi bel chizig‘i sabab teng bo‘lmasligi mumkin; biriktiriladigan chok juftlarini konstruktor belgilashi kerak.'};
  }
  function neckFitInfo(m){
    var n=neckInfo(m);
    return {frontHalf:n.front,backHalf:n.back,halfPatternTotal:n.half,fullNeckline:n.total,
      unit:'sm',method:'old va orqa bo‘yin Bezier egri chiziqlarini alohida 48 segmentda o‘lchash',
      warning:'Yoqa o‘mizi uzunligi tanlangan yoqa turining biriktiriladigan chetiga moslanadi. Stoyka/barg uchun qo‘shimcha tugma haqi chok uzunligiga qo‘shilmaydi.'};
  }
  function arcPts(len,sag,n){if(!(sag>.05)||len/sag<=3.2)sag=len/3.2;var target=len/sag,lo=1e-3,hi=Math.PI-1e-3,k,mid,g;for(k=0;k<90;k++){mid=(lo+hi)/2;g=2*mid/(1-Math.cos(mid));if(g>target)lo=mid;else hi=mid;}var th=(lo+hi)/2,Rr=len/(2*th),out=[],i,ph;for(i=0;i<=n;i++){ph=-th+2*th*i/n;out.push([Rr*Math.sin(ph),Rr*(1-Math.cos(ph))]);}return out;}
  function poly(pts,close){var d='';for(var i=0;i<pts.length;i++)d+=(i?' L':'M')+R(pts[i][0])+','+R(pts[i][1]);return d+(close?' Z':'');}
  function bandPts(bot,top,dy){var p=bot.slice(0);for(var i=top.length-1;i>=0;i--)p.push([top[i][0],top[i][1]+dy]);return p;}
  function tick(g,x,y,dir){g.line(R(x),R(y),R(x),R(y+dir*1.1),'seam');}
  function shift(pts,dx,dy){return pts.map(function(p){return[p[0]+dx,p[1]+dy];});}
  function yoqa(m){
    var s=new Sheet(),ni=neckInfo(m),over=Math.max(1.5,m.Tugma||2.5),cw=Math.max(2.5,m.YoqaK||4.5),sbLen=ni.half+over,sbSag=Math.max(.9,sbLen*.07),hs=Math.max(2.2,Math.min(cw*.85,4.2)),stLen=Math.max(4,sbLen-1.2),lfLen=stLen+.6;
    var g=new Sheet(),bot=arcPts(sbLen,sbSag,40),top=arcPts(stLen,sbSag*.98,40);
    g.path(poly(bandPts(bot,top,-hs),true),'edge',{pieceName:'Yoqa stoyka',edgeId:'COLLAR_STAND_OUTER',edgeName:'Tashqi kontur'});g.path(poly(bandPts(shift(bot,0,1),top,-hs-1),true),'seam');tick(g,0,0,1);tick(g,bot[bot.length-1][0],bot[bot.length-1][1],1);tick(g,bot[Math.round(bot.length/2)][0],bot[Math.round(bot.length/2)][1],1);g.txt(.5,-hs-2.4,'buklama (CB)','lbl');g.txt(sbLen*.5,-hs*.42,'STOYKA','panel','middle');g.txt(sbLen*.5,sbSag+4.4,'pastki chok '+R(sbLen)+' sm','lbl','middle');g.txt(sbLen*.5,sbSag+7.4,'balandligi '+R(hs)+' sm · haq 1 sm','lbl','middle');
    var lg=new Sheet(),lb=arcPts(lfLen,sbSag*1.25,40),lt=arcPts(lfLen*.97,sbSag*1.4,40),rb=lb[lb.length-1],pts=lb.slice(0);pts.push([rb[0]+cw*.38,rb[1]-cw*.55]);for(var i=lt.length-1;i>=0;i--)pts.push([lt[i][0],lt[i][1]-cw]);lg.path(poly(pts,true),'edge',{pieceName:'Yoqa bargi',edgeId:'COLLAR_FALL_OUTER',edgeName:'Tashqi kontur'});lg.line(lb[0][0],lb[0][1]-cw*.56,rb[0],rb[1]-cw*.56,'fold');tick(lg,lb[0][0],lb[0][1],1);tick(lg,rb[0],rb[1],1);tick(lg,lb[Math.round(lb.length/2)][0],lb[Math.round(lb.length/2)][1],1);lg.txt(lfLen*.42,-cw*.34,'YOQA','panel','middle');lg.txt(lfLen*.5,lb[Math.round(lb.length/2)][1]+5,'chok '+R(lfLen)+' sm · kenglik '+R(cw)+' sm','lbl','middle');
    var cg=new Sheet(),cLen=2*m.Bilak+2+over,cH=2*Math.max(2.5,m.ManjB||6);
    cg.path(poly([[0,0],[cLen,0],[cLen,cH],[0,cH]],true),'edge',{pieceName:'Manjet',edgeId:'CUFF_OUTER',edgeName:'Tashqi kontur'});cg.path(poly([[-1,-1],[cLen+1,-1],[cLen+1,cH+1],[-1,cH+1]],true),'seam');cg.line(0,cH/2,cLen,cH/2,'fold');cg.line(cLen-over/2-.9,cH/2,cLen-over/2+.9,cH/2,'dart');cg.path('M'+R(cLen-over)+','+R(cH/2-.55)+' L'+R(cLen-over+.55)+','+R(cH/2)+' L'+R(cLen-over)+','+R(cH/2+.55)+' L'+R(cLen-over-.55)+','+R(cH/2)+' Z','grainfill');tick(cg,cLen/2,0,1);tick(cg,cLen/2,cH,-1);cg.txt(cLen*.42,cH/2-1.2,'MANJET','panel','middle');cg.txt(cLen*.5,cH+4.6,'uzunlik '+R(cLen)+' sm · balandlik '+R(cH/2)+' sm','lbl','middle');cg.txt(cLen*.5,cH+7.6,'buklama · tugma teshigi · haq 1 sm','lbl','middle');
    s.merge(g,0,0);var y2=g.y2+16;s.merge(lg,0,y2);var xr=Math.max(g.x2,lg.x2)+22;s.merge(cg,xr,0);var bottom=Math.max(lg.y2+y2,cg.y2);calib(s,2,bottom+10);s.txt(2,bottom+26,'yoqa + manjet · boʻyin choki '+R(ni.total)+' sm · stoyka '+R(sbLen)+' · barg '+R(lfLen)+' · manjet '+R(cLen)+' sm','ttl');return{sheet:s,w:Math.max(xr+cLen,g.x2)+6,h:bottom};
  }
  // Haqiqiy chizilgan konstruksiya egri chiziqlaridan qo'l o'mizi va yeng boshi uzunligini baholash.
  // Uzunliklar 600 bo'lakli poliliniya yaqinlashuvi bilan santimetrda hisoblanadi.
  function sleeveFitInfo(m){
    var check=validateMeasurements(m);
    if(!check.ok)throw new Error(check.errors.join('; '));
    var g=sleeveCapGeometry(m);
    return{frontArmhole:g.frontArmhole,backArmhole:g.backArmhole,
      totalArmhole:g.frontArmhole+g.backArmhole,
      sleeveCap:g.front.length+g.back.length,
      sleeveCapLeft:g.front.length,sleeveCapRight:g.back.length,
      frontEase:g.frontEase,backEase:g.backEase,ease:g.ease,
      frontTarget:g.front.target,backTarget:g.back.target,
      frontControlPoints:[g.front.p0,g.front.p1,g.front.p2,g.front.p3],
      backControlPoints:[g.back.p0,g.back.p1,g.back.p2,g.back.p3],
      unit:'sm',method:'600 segmentli Bezier uzunligi va iterativ uzunlik moslashuvi',
      warning:'Old va orqa yeng boshi alohida Bezier egri chiziqlari sifatida qurildi. Yig‘im qiymatlari o‘lchov oynasida alohida kiritiladi; mato va modelga mosligini maketda tekshirish shart. Bu hali ishlab chiqarish uchun tasdiqlangan konstruksiya emas.'};
  }
  var DRAW={libos:libos,yubka:yubka,shim:shim,yeng:yeng,yoqa:yoqa};
  var NAMES={libos:'Libos asosi',yubka:'Yubka',shim:'Shim',yeng:'Yeng',yoqa:'Yoqa + manjet'};
  var NOTES={
    libos:'Old va orqa boʻlaklar alohida chiziladi. Koʻkrak erkinligi +4 sm, bel +1 sm, boʻksa +3 sm qoʻshilgan. Yelka va yon choklar 1 sm, boʻyin va qoʻl oʻmizi 0,7–1 sm haq qoldirib kesiladi.',
    yubka:'Bel ichlari (dart) yon chok bilan birga belning ortiqchasini yopadi. Yon chok uchun 1,5 sm, bel uchun 1 sm, etak uchun 3–4 sm haq qoldiriladi.',
    shim:'Oldi va orqa boʻlaklar alohida. Qadam kengaytmasi va oʻtirish chuqurligi boʻyicha nazorat chizigʻini tekshiring. Bel bogʻich uchun 3–4 sm qoʻshimcha kerak boʻladi.',
    yeng:'Old va orqa yeng boshi qoʻl oʻmiziga alohida moslanadi; hozir yigʻim 0 sm. Model va matoga kerakli yigʻimni andazachi belgilaydi va maketda tekshiradi. Yonma-yon choklar 1 sm haq bilan.',
    yoqa:'Stoykaning pastki choki boʻyin chokining yarmiga teng (bargacha tugma haqi qoʻshilgan) — shuning uchun yoqa boʻyinga aniq oʻtiradi. Bargning pastki choki stoyka yuqori chokiga mos. Manjet uzunligi = bilak aylanasi + 2 sm erkinlik + tugma haqi. Uchala boʻlak ham CB da buklanadi, haq 1 sm.'
  };
  // Yagona professional lug‘at: tana o‘lchovlari, andoza chiziqlari va tutashuv juftlari.
  // Bu lug‘at nomlash/tekshiruv sxemasi; hali mavjud bo‘lmagan konstruksiya formulalarini uydirmaydi.
  var MEASUREMENT_DICTIONARY=[
    {id:'Dts',group:'Tana o‘lchovlari',uz:'Orqa uzunligi',ru:'Длина спины',unit:'sm',kind:'body',meaning:'Orqa bo‘yin asosidan bel chizig‘igacha.'},
    {id:'Dtp',group:'Tana o‘lchovlari',uz:'Old uzunligi',ru:'Длина переда',unit:'sm',kind:'body',meaning:'Yelka-bo‘yin tutashuvidan ko‘krak ustidan belgacha.'},
    {id:'Bal',group:'Tana o‘lchovlari',uz:'Qo‘ltiq chuqurligi',ru:'Глубина проймы',unit:'sm',kind:'body',meaning:'Yelka yuqori nuqtasidan qo‘ltiq darajasigacha; o‘lchash usuli tanlangan metodikaga bog‘liq.'},
    {id:'Uzunlik',group:'Tana o‘lchovlari',uz:'Buyum uzunligi',ru:'Длина изделия',unit:'sm',kind:'body',meaning:'Belgilangan boshlang‘ich nuqtadan buyum etagigacha.'},
    {id:'Yeng',group:'Tana o‘lchovlari',uz:'Yeng uzunligi',ru:'Длина рукава',unit:'sm',kind:'body',meaning:'Yelka nuqtasidan bilakgacha, qo‘l holati metodikaga muvofiq.'},
    {id:'Bilak',group:'Tana o‘lchovlari',uz:'Bilak aylanasi (yarim)',ru:'Обхват запястья / 2',unit:'sm',kind:'body',meaning:'Dastur yarim aylana qiymatini saqlaydi; to‘liq aylana kiritilsa 2 ga bo‘ling.'},
    {id:'ArmholeFront',group:'Andoza chiziqlari',uz:'Old qo‘ltiq o‘mizi',ru:'Передняя пройма',unit:'sm',kind:'curve',meaning:'Old bo‘lakdagi yelka nuqtasidan yon/qo‘ltiq tutashuvigacha bo‘lgan egri chok.'},
    {id:'ArmholeBack',group:'Andoza chiziqlari',uz:'Orqa qo‘ltiq o‘mizi',ru:'Задняя пройма',unit:'sm',kind:'curve',meaning:'Orqa bo‘lakdagi yelka nuqtasidan yon/qo‘ltiq tutashuvigacha bo‘lgan egri chok.'},
    {id:'NeckFront',group:'Andoza chiziqlari',uz:'Old bo‘yin o‘mizi',ru:'Передняя горловина',unit:'sm',kind:'curve',meaning:'Old bo‘lak bo‘yin egri chizig‘i.'},
    {id:'NeckBack',group:'Andoza chiziqlari',uz:'Orqa bo‘yin o‘mizi',ru:'Задняя горловина',unit:'sm',kind:'curve',meaning:'Orqa bo‘lak bo‘yin egri chizig‘i.'},
    {id:'FrontEdge',group:'Andoza chiziqlari',uz:'Old bort',ru:'Борт',unit:'sm',kind:'edge',meaning:'Old ochiq chet; qaytarma, ustma-ust va ishlov haqi alohida belgilanadi.'},
    {id:'Placket',group:'Andoza chiziqlari',uz:'Planka',ru:'Планка',unit:'sm',kind:'piece',meaning:'Alohida detal; buklama va chok haqi qatlamlari alohida bo‘lishi kerak.'},
    {id:'Pocket',group:'Andoza chiziqlari',uz:'Cho‘ntak',ru:'Карман',unit:'sm',kind:'piece',meaning:'Cho‘ntak xaltasi, qopqoq va joylashuv belgisi alohida nomlanadi.'},
    {id:'Lining',group:'Andoza chiziqlari',uz:'Astarlik',ru:'Подкладка',unit:'sm',kind:'piece',meaning:'Asosiy detal bilan mos keladigan alohida astar konturi.'},
    {id:'SleeveCapFront',group:'Tutashuv nazorati',uz:'Old yeng boshi ↔ old qo‘ltiq o‘mizi',ru:'Окат рукава ↔ передняя пройма',unit:'sm',kind:'pair',meaning:'Old yeng boshi egri chizig‘i old qo‘ltiq o‘mizi bilan solishtiriladi.'},
    {id:'SleeveCapBack',group:'Tutashuv nazorati',uz:'Orqa yeng boshi ↔ orqa qo‘ltiq o‘mizi',ru:'Окат рукава ↔ задняя пройма',unit:'sm',kind:'pair',meaning:'Orqa yeng boshi egri chizig‘i orqa qo‘ltiq o‘mizi bilan solishtiriladi.'},
    {id:'ShoulderPair',group:'Tutashuv nazorati',uz:'Old va orqa yelka choki',ru:'Плечевые швы переда и спинки',unit:'sm',kind:'pair',meaning:'Yelka choklari uzunligi, yelka nuqtalari va burchaklari juft tekshiriladi.'},
    {id:'SideSeamPair',group:'Tutashuv nazorati',uz:'Old va orqa yon chok',ru:'Боковые швы переда и спинки',unit:'sm',kind:'pair',meaning:'Faqat tikiladigan mos qirralar taqqoslanadi; bel/etak balandligi farqi alohida hisobga olinadi.'},
    {id:'SleeveSeamPair',group:'Tutashuv nazorati',uz:'Yeng ichki va tashqi choklari',ru:'Внутренний и внешний швы рукава',unit:'sm',kind:'pair',meaning:'Old/orqa yeng qirralari va tirsak/bilak belgilari mosligi tekshiriladi.'},
    {id:'CollarPair',group:'Tutashuv nazorati',uz:'Yoqa ↔ bo‘yin o‘mizi',ru:'Воротник ↔ горловина',unit:'sm',kind:'pair',meaning:'Yoqa biriktiriladigan cheti bo‘yin o‘mizi bilan moslanadi; bort ustma-ust haqi chok uzunligiga qo‘shilmaydi.'},
    {id:'CuffPair',group:'Tutashuv nazorati',uz:'Manjet ↔ yeng pastki kengligi',ru:'Манжета ↔ низ рукава',unit:'sm',kind:'pair',meaning:'Yeng pastki ochiq cheti va manjet biriktiriladigan cheti solishtiriladi.'},
    {id:'HemPair',group:'Tutashuv nazorati',uz:'Old va orqa etak tutashuvi',ru:'Совмещение низа переда и спинки',unit:'sm',kind:'pair',meaning:'Yon choklarda etak balandligi va belgilangan tutashuv nuqtalari mosligi tekshiriladi.'},
    {id:'Angle',group:'Konstruktor nazorati',uz:'Burchak',ru:'Угол',unit:'gradus',kind:'numeric',meaning:'Ikki chiziq yoki nuqta yo‘nalishi orasidagi burchak.'},
    {id:'SeamAllowance',group:'Konstruktor nazorati',uz:'Chok haqi',ru:'Припуск на шов',unit:'mm',kind:'numeric',meaning:'Har bir qirra uchun alohida qiymat; barcha choklarga bitta qiymat majburiy emas.'},
    {id:'GradeDelta',group:'Konstruktor nazorati',uz:'Razmer bo‘yicha farq',ru:'Приращение по размерам',unit:'mm',kind:'numeric',meaning:'Har bir nuqtaning X/Y yo‘nalishidagi o‘zgarishi; universal bir xil qo‘shimcha emas.'},
    {id:'ControlMeasure',group:'Konstruktor nazorati',uz:'Nazorat o‘lchovi',ru:'Контрольный измерительный участок',unit:'sm',kind:'numeric',meaning:'Belgilangan ikki nuqta yoki chok oralig‘ining tekshiruv uzunligi.'}
  ];
  var PATTERN_POINT_DICTIONARY=[
    {id:'P_NECK_CF',uz:'Old o‘rta bo‘yin nuqtasi',ru:'Центр передней горловины'},
    {id:'P_NECK_CB',uz:'Orqa o‘rta bo‘yin nuqtasi',ru:'Центр задней горловины'},
    {id:'P_SHOULDER',uz:'Yelka uchi',ru:'Конец плеча'},
    {id:'P_ARMHOLE_FRONT',uz:'Old qo‘ltiq o‘mizi nazorat nuqtasi',ru:'Контрольная точка передней проймы'},
    {id:'P_ARMHOLE_BACK',uz:'Orqa qo‘ltiq o‘mizi nazorat nuqtasi',ru:'Контрольная точка задней проймы'},
    {id:'P_SIDE_WAIST',uz:'Yon chok bel nuqtasi',ru:'Точка талии бокового шва'},
    {id:'P_SIDE_HEM',uz:'Yon chok etak nuqtasi',ru:'Точка низа бокового шва'},
    {id:'P_SLEEVE_CAP_FRONT',uz:'Old yeng boshi nazorat nuqtasi',ru:'Контрольная точка переднего оката'},
    {id:'P_SLEEVE_CAP_BACK',uz:'Orqa yeng boshi nazorat nuqtasi',ru:'Контрольная точка заднего оката'},
    {id:'P_SLEEVE_WRIST',uz:'Yeng bilak nuqtasi',ru:'Точка низа рукава'}
  ];
  function validateMeasurements(m){
    var errors=[],required=FIELDS.map(function(f){return f[0];});
    if(!m||typeof m!=='object')return{ok:false,errors:['O‘lchovlar kiritilmagan']};
    required.forEach(function(k){
      var v=m[k],allowZero=k==='YuqoriQolQoshimcha'||k==='YengYigimOld'||k==='YengYigimOrqa';
      if(typeof v!=='number'||!isFinite(v)||(allowZero?v<0:v<=0)||v>300)errors.push(k+': qiymat '+(allowZero?'0 dan':'0 dan katta')+' va 300 sm dan oshmasligi kerak');
    });
    ['Sg','St','Sb','Boyin','Shp','Shg','Bilak','YuqoriQol'].forEach(function(k){
      if(k==='YuqoriQol'&&isFinite(m[k])&&m[k]>0&&m[k]<6)errors.push(k+': yuqori qo‘l yarim aylanasi juda kichik');
      if(isFinite(m[k])&&m[k]>0&&m[k]<5)errors.push(k+': qiymat juda kichik, o‘lchovni tekshiring');
    });
    if(errors.length===0){
      if(m.St>m.Sg*1.8)errors.push('Bel yarim aylanasi ko‘krak o‘lchoviga nisbatan juda katta');
      if(m.Sb>m.Sg*2)errors.push('Bo‘ksa yarim aylanasi ko‘krak o‘lchoviga nisbatan juda katta');
      if(m.Dts>m.Uzunlik+30||m.Dtp>m.Uzunlik+30)errors.push('Bel uzunligi mahsulot uzunligiga nisbatan nomuvofiq');
      if(m.Shp>m.Sg)errors.push('Yelka kengligi ko‘krak yarim aylanasidan katta bo‘lishi mumkin emas');
      if(m.Bal>m.Uzunlik)errors.push('Qo‘l o‘mizi chuqurligi mahsulot uzunligidan katta');
    }
    return{ok:errors.length===0,errors:errors};
  }
  // Tana o‘lchovlari va chizilgan konstruksiya uchun yagona nazorat hisoboti.
  // Hisobot yarim aylanalarni to‘liq aylana ko‘rinishida ko‘rsatadi; konstruksiya natijalari
  // mavjud soddalashtirilgan formulalarga asoslanadi va ishlab chiqarish tasdig‘i emas.
  function measurementReport(m){
    var check=validateMeasurements(m);
    if(!check.ok)throw new Error(check.errors.join('; '));
    var neck=neckFitInfo(m),sleeve=sleeveFitInfo(m),side=bodiceSideSeamLengths(m);
    var rows=[
      {id:'Sg',label:'Ko‘krak to‘liq aylanasi',value:m.Sg*2,unit:'sm'},
      {id:'St',label:'Bel to‘liq aylanasi',value:m.St*2,unit:'sm'},
      {id:'Sb',label:'Bo‘ksa to‘liq aylanasi',value:m.Sb*2,unit:'sm'},
      {id:'Boyin',label:'Bo‘yin to‘liq aylanasi',value:m.Boyin*2,unit:'sm'},
      {id:'YuqoriQol',label:'Yuqori qo‘l to‘liq aylanasi',value:m.YuqoriQol*2,unit:'sm'},
      {id:'Bilak',label:'Bilak to‘liq aylanasi',value:m.Bilak*2,unit:'sm'}
    ];
    var checks=[
      {id:'neck',label:'Bo‘yin o‘mizi',front:neck.frontHalf,back:neck.backHalf,total:neck.fullNeckline,unit:'sm'},
      {id:'armhole',label:'Qo‘l o‘mizi',front:sleeve.frontArmhole,back:sleeve.backArmhole,total:sleeve.totalArmhole,unit:'sm'},
      {id:'sleeve',label:'Yeng boshi',front:sleeve.sleeveCapLeft,back:sleeve.sleeveCapRight,total:sleeve.sleeveCap,unit:'sm'},
      {id:'side',label:'Yon chok',front:side.front.total,back:side.back.total,difference:side.difference,unit:'sm'}
    ];
    var warnings=[];
    if(Math.abs(sleeve.frontEase-m.YengYigimOld)>.05||Math.abs(sleeve.backEase-m.YengYigimOrqa)>.05)
      warnings.push('Yeng boshi yig‘imi kiritilgan qiymat bilan mos kelmadi; egri chiziqni qayta tekshiring.');
    if(Math.abs(side.difference)>2)
      warnings.push('Old va orqa yon chok uzunliklari orasida 2 sm dan katta farq bor. Mos tikiladigan qirralarni CADda alohida solishtiring.');
    if(Math.abs(neck.frontHalf-neck.backHalf)>3)
      warnings.push('Old va orqa bo‘yin o‘mizi uzunligi farqi katta; tanlangan yoqa turini konstruktor tekshirsin.');
    warnings.push('Bu hisobot mavjud bazaviy konstruksiya formulalaridan olingan. O‘lchov olish metodikasi, erkinlik, chok haqi va maket tikib ko‘rish alohida tasdiqlanishi shart.');
    return {ok:true,unit:'sm',body:rows,checks:checks,warnings:warnings,
      method:'Tana o‘lchovlari: kiritilgan yarim aylana × 2. Egri choklar: 600 segmentli Bezier yaqinlashuvi.',
      limitation:'Hisobot o‘lchov va choklarni ko‘rsatadi; universal razmer jadvali yoki ishlab chiqarishga tayyorlik sertifikati emas.'};
  }
  function buildSVG(key,m){
    var check=validateMeasurements(m);if(!check.ok)throw new Error(check.errors.join('; '));var res=(DRAW[key]||libos)(m),s=res.sheet,pad=8,x1=s.x1-pad,y1=s.y1-pad,w=Math.max(s.x2-s.x1+pad*2,20),h=Math.max(s.y2-s.y1+pad*2,20);
    var css='.edge{fill:#fdfefd;stroke:#12211f;stroke-width:.42;stroke-linejoin:round}.dart{fill:none;stroke:#b45309;stroke-width:.34}.fold{stroke:#b45309;stroke-width:.2;stroke-dasharray:1.2 .8}.seam{fill:none;stroke:#0f766e;stroke-width:.3;stroke-dasharray:1.4 1}.grain{stroke:#0e7490;stroke-width:.28}.grainfill{fill:#0e7490}.lbl{font-family:sans-serif;font-size:1.5px;fill:#5d716d}.panel{font-family:sans-serif;font-size:2px;font-weight:700;fill:#12211f;letter-spacing:.3px}.ttl{font-family:sans-serif;font-size:1.9px;font-weight:700;fill:#0f766e}';
    var svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+R(w)+'cm" height="'+R(h)+'cm" viewBox="'+R(x1)+' '+R(y1)+' '+R(w)+' '+R(h)+'"><style>'+css+'</style><rect x="'+R(x1)+'" y="'+R(y1)+'" width="'+R(w)+'" height="'+R(h)+'" fill="#fff"/>'+s.p.join('')+s.t.join('')+'</svg>';
    return{svg:svg,note:NOTES[key]||'',name:NAMES[key]||key,w:w,h:h};
  }
  window.TC={FIELDS:FIELDS,DEFAULTS:DEFAULTS,MEASUREMENT_DICTIONARY:MEASUREMENT_DICTIONARY,PATTERN_POINT_DICTIONARY:PATTERN_POINT_DICTIONARY,validateMeasurements:validateMeasurements,measurementReport:measurementReport,buildSVG:buildSVG,NAMES:NAMES,NOTES:NOTES,debug:{neckInfo:neckInfo,neckFitInfo:neckFitInfo,bodiceSideSeamLengths:bodiceSideSeamLengths,armholeLengths:armholeLengths,arcPts:arcPts,plen:plen,sleeveFitInfo:sleeveFitInfo,sleeveCapGeometry:sleeveCapGeometry}};
})();