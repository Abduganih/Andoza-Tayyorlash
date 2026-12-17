/* TikuvCAD DXF R12 export. SVG source geometry uses centimetres. */
(function(root){
'use strict';
function n(v){if(!Number.isFinite(v))throw new TypeError('DXF koordinatasi noto‘g‘ri');return Number(v.toFixed(4));}
function parsePath(d,steps){
 var t=d.match(/[a-zA-Z]|[-+]?(?:\d*\.)?\d+(?:[eE][-+]?\d+)?/g)||[],i=0,cmd=null,x=0,y=0,sx=0,sy=0,out=[],closed=false;
 function add(px,py){if(!Number.isFinite(px)||!Number.isFinite(py))throw new Error('SVG koordinatasi noto‘g‘ri');out.push([px,py]);x=px;y=py;}
 while(i<t.length){
  if(/[a-zA-Z]/.test(t[i]))cmd=t[i++];
  if(!cmd)throw new Error('SVG path buyrug‘i topilmadi');
  var rel=cmd===cmd.toLowerCase(),c=cmd.toUpperCase();
  if(c==='Z'){closed=true;x=sx;y=sy;cmd=null;continue;}
  if(c==='M'||c==='L'){
   var a=Number(t[i++]),b=Number(t[i++]);if(!Number.isFinite(a)||!Number.isFinite(b))throw new Error('SVG koordinatalari jufti yetishmaydi yoki noto‘g‘ri');
   if(rel){a+=x;b+=y;}add(a,b);
   if(c==='M'){sx=x;sy=y;cmd=rel?'l':'L';}
  }else if(c==='C'){
   var v=[];for(var k=0;k<6;k++)v.push(Number(t[i++]));
   if(v.some(function(q){return !Number.isFinite(q);}))throw new Error('Bezier koordinatalari to‘liq emas');
   if(rel){for(k=0;k<6;k+=2){v[k]+=x;v[k+1]+=y;}}
   var p0=[x,y],p1=[v[0],v[1]],p2=[v[2],v[3]],p3=[v[4],v[5]];
   for(var j=1;j<=steps;j++){var z=j/steps,u=1-z;add(u*u*u*p0[0]+3*u*u*z*p1[0]+3*u*z*z*p2[0]+z*z*z*p3[0],u*u*u*p0[1]+3*u*u*z*p1[1]+3*u*z*z*p2[1]+z*z*z*p3[1]);}
  }else if(c==='A'){
   var rx=Math.abs(Number(t[i++])),ry=Math.abs(Number(t[i++])),rot=Number(t[i++])*Math.PI/180,large=Number(t[i++]),sweep=Number(t[i++]),ex=Number(t[i++]),ey=Number(t[i++]);
   if(![rx,ry,rot,large,sweep,ex,ey].every(Number.isFinite))throw new Error('SVG yoy parametrlari to‘liq emas');
   if(rel){ex+=x;ey+=y;}
   if(rx<1e-9||ry<1e-9){add(ex,ey);continue;}
   var cos=Math.cos(rot),sin=Math.sin(rot),dx=(x-ex)/2,dy=(y-ey)/2;
   var xp=cos*dx+sin*dy,yp=-sin*dx+cos*dy;
   var lam=xp*xp/(rx*rx)+yp*yp/(ry*ry);
   if(lam>1){var sc=Math.sqrt(lam);rx*=sc;ry*=sc;}
   var num=rx*rx*ry*ry-rx*rx*yp*yp-ry*ry*xp*xp,den=rx*rx*yp*yp+ry*ry*xp*xp;
   var factor=(large===sweep?-1:1)*Math.sqrt(Math.max(0,num/Math.max(den,1e-18)));
   var cxp=factor*(rx*yp/ry),cyp=factor*(-ry*xp/rx);
   var cx=cos*cxp-sin*cyp+(x+ex)/2,cy=sin*cxp+cos*cyp+(y+ey)/2;
   var ux=(xp-cxp)/rx,uy=(yp-cyp)/ry,vx=(-xp-cxp)/rx,vy=(-yp-cyp)/ry;
   var theta=Math.atan2(uy,ux),delta=Math.atan2(ux*vy-uy*vx,ux*vx+uy*vy);
   if(!sweep&&delta>0)delta-=2*Math.PI;if(sweep&&delta<0)delta+=2*Math.PI;
   var arcSteps=Math.max(4,Math.ceil(Math.abs(delta)/(2*Math.PI)*steps));
   for(var ai=1;ai<=arcSteps;ai++){var ang=theta+delta*ai/arcSteps,ca=Math.cos(ang),sa=Math.sin(ang);add(cx+rx*cos*ca-ry*sin*sa,cy+rx*sin*ca+ry*cos*sa);}
  }else if(c==='H'||c==='V'){
   var q=Number(t[i++]);if(!Number.isFinite(q))throw new Error('SVG H/V koordinatasi noto‘g‘ri');if(rel)q+=(c==='H'?x:y);add(c==='H'?q:x,c==='V'?q:y);
  }else{throw new Error('DXF eksportida qo‘llanmaydigan SVG buyruq: '+cmd);}
 }
 return{points:out,closed:closed};
}
function layer(cls,role){if(role==='notch'||cls==='notch')return'NOTCH';if(role==='cut-line')return'CUT';if(role==='seam-line'||cls==='seam'||cls==='edge')return'SEAM';if(cls==='dart')return'DART';if(cls==='fold')return'FOLD';if(cls==='grain'||cls==='grainfill')return'GRAIN';return'CUT';}
function point(m,x,y){return[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];}
function poly(points,closed,lay,m){if(points.length<2)return'';var s='0\nPOLYLINE\n8\n'+lay+'\n66\n1\n70\n'+(closed?1:0)+'\n';points.forEach(function(p){var q=point(m,p[0],p[1]);s+='0\nVERTEX\n8\n'+lay+'\n10\n'+n(q[0]*10)+'\n20\n'+n(-q[1]*10)+'\n30\n0.0\n';});return s+'0\nSEQEND\n8\n'+lay+'\n';}
function line(x1,y1,x2,y2,lay,m){var a=point(m,x1,y1),b=point(m,x2,y2);return'0\nLINE\n8\n'+lay+'\n10\n'+n(a[0]*10)+'\n20\n'+n(-a[1]*10)+'\n30\n0.0\n11\n'+n(b[0]*10)+'\n21\n'+n(-b[1]*10)+'\n31\n0.0\n';}
function multiply(a,b){return[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];}
function parseTransform(value){var m=[1,0,0,1,0,0],re=/([a-zA-Z]+)\s*\(([^)]*)\)/g,hit,last=0;while((hit=re.exec(value||''))){if(value.slice(last,hit.index).trim())throw new Error('SVG transform sintaksisi noto‘g‘ri');last=re.lastIndex;var name=hit[1],v=(hit[2].match(/[-+]?(?:\d*\.)?\d+(?:[eE][-+]?\d+)?/g)||[]).map(Number),t=[1,0,0,1,0,0];if(v.some(function(x){return!Number.isFinite(x);}))throw new Error('SVG transform sonlari noto‘g‘ri');if(name==='matrix'&&v.length===6)t=v;else if(name==='translate'&&(v.length===1||v.length===2)){t[4]=v[0];t[5]=v.length===2?v[1]:0;}else if(name==='scale'&&(v.length===1||v.length===2)){t[0]=v[0];t[3]=v.length===2?v[1]:v[0];}else if(name==='rotate'&&(v.length===1||v.length===3)){var r=v[0]*Math.PI/180,c=Math.cos(r),z=Math.sin(r);t=[c,z,-z,c,0,0];if(v.length===3)t=multiply(multiply([1,0,0,1,v[1],v[2]],t),[1,0,0,1,-v[1],-v[2]]);}else if(name==='skewX'&&v.length===1)t[2]=Math.tan(v[0]*Math.PI/180);else if(name==='skewY'&&v.length===1)t[1]=Math.tan(v[0]*Math.PI/180);else throw new Error('Qo‘llanmaydigan SVG transform: '+name);m=multiply(m,t);}if(value&&value.slice(last).trim())throw new Error('SVG transform sintaksisi noto‘g‘ri');return m;}
function svgToDxf(svgText,steps){
 steps=Math.max(8,Math.min(64,steps||32));
 var out=[],stack=[[1,0,0,1,0,0]],ignoredDepth=0,tokens=svgText.match(/<g\b[^>]*>|<\/g\s*>|<path\b[^>]*>|<line\b[^>]*>/g)||[];
 tokens.forEach(function(tag){
  if(/^<\/g/.test(tag)){if(ignoredDepth){ignoredDepth--;return;}if(stack.length===1)throw new Error('SVG group yopilishi mos emas');stack.pop();return;}
  if(/^<g\b/.test(tag)){if(ignoredDepth){ignoredDepth++;return;}if(/\bdata-editor-only="true"/.test(tag)){ignoredDepth=1;return;}var tr=(tag.match(/\btransform="([^"]*)"/)||[])[1]||'';stack.push(multiply(stack[stack.length-1],parseTransform(tr)));return;}
  if(ignoredDepth)return;
  var own=(tag.match(/\btransform="([^"]*)"/)||[])[1]||'',matrix=multiply(stack[stack.length-1],parseTransform(own)),cl=(tag.match(/\bclass="([^"]*)"/)||[])[1]||'edge',role=(tag.match(/\bdata-role="([^"]*)"/)||[])[1]||'';
  if(/^<path\b/.test(tag)){var d=(tag.match(/\bd="([^"]*)"/)||[])[1];if(!d)return;var p=parsePath(d,steps);out.push(poly(p.points,p.closed,layer(cl,role),matrix));}
  else{var a={};['x1','y1','x2','y2'].forEach(function(k){var z=tag.match(new RegExp('\\b'+k+'="([^"]*)"'));a[k]=z?Number(z[1]):0;if(!Number.isFinite(a[k]))throw new Error('SVG line koordinatasi noto‘g‘ri');});out.push(line(a.x1,a.y1,a.x2,a.y2,layer(cl,role),matrix));}
 });
 if(stack.length!==1)throw new Error('SVG group yopilmagan');
 var layers=['CUT','SEAM','NOTCH','DART','FOLD','GRAIN'];
 var head='0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1009\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n0\nSECTION\n2\nTABLES\n0\nTABLE\n2\nLAYER\n70\n'+layers.length+'\n';
 layers.forEach(function(l){head+='0\nLAYER\n2\n'+l+'\n70\n0\n62\n7\n6\nCONTINUOUS\n';});
 head+='0\nENDTAB\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n';
 return head+out.join('')+'0\nENDSEC\n0\nEOF\n';
}
root.TikuvCADDxf={svgToDxf:svgToDxf,parsePath:parsePath};
})(typeof window!=='undefined'?window:globalThis);
