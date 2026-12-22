/* TikuvCAD Pattern Module Catalog — dimensions in cm.
 * These are parametric accessory/detail templates. Body blocks continue to use patterns.js.
 * Never treat default dimensions as production-approved measurements.
 */
(function(root){
'use strict';
function num(v,name,min){var n=Number(v);if(!Number.isFinite(n)||n<(min||0)||n>300)throw new Error(name+' o‘lchovi noto‘g‘ri');return n;}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]);});}
function svg(title,pieces,w,h,note){
 var css='.cut{fill:#fff;stroke:#152b2a;stroke-width:.35}.stitch{fill:none;stroke:#0f766e;stroke-width:.22;stroke-dasharray:1 0.7}.fold{fill:none;stroke:#b45309;stroke-width:.22;stroke-dasharray:1.4 .8}.grain{stroke:#0e7490;stroke-width:.25}.label{font:1.7px sans-serif;fill:#263b38}.title{font:bold 2.1px sans-serif;fill:#0f766e}';
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'cm" height="'+h+'cm" viewBox="0 0 '+w+' '+h+'"><style>'+css+'</style><rect width="100%" height="100%" fill="#fff"/>'+pieces+'<text class="title" x="1" y="'+(h-1)+'">'+esc(title)+'</text></svg>';
}
function rect(x,y,w,h,label){return '<rect class="cut" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/><path class="grain" d="M'+(x+1)+' '+(y+1)+' v'+Math.max(1,h-2)+'"/><text class="label" x="'+(x+1)+'" y="'+(y+h/2)+'">'+esc(label)+'</text>';}
function hood(m){var H=num(m.height,'Kapushon balandligi',10),D=num(m.depth,'Kapushon chuqurligi',8),N=num(m.neckline,'Bo‘yin birikish uzunligi',10);var p='<path class="cut" d="M2 2 Q'+(D+2)+' 0 '+(D+4)+' '+(H*.35)+' Q'+(D+3)+' '+(H*.8)+' '+(N+3)+' '+(H+2)+' L2 '+(H+2)+' Z"/><path class="stitch" d="M3 3 Q'+(D+1)+' 2 '+(D+2)+' '+(H*.35)+'"/><path class="grain" d="M4 5 v'+(H-5)+'"/><text class="label" x="3" y="'+(H+1)+'">Kapushon yon bo‘lagi · 2 dona</text>';return svg('KAPUSHON',p,D+N+7,H+5,'Maketda tekshiring');}
function pocket(m){var W=num(m.width,'Cho‘ntak eni',5),H=num(m.height,'Cho‘ntak bo‘yi',5),R=Math.min(num(m.corner||2,'Burchak radiusi',0),W/3,H/3),p='<path class="cut" d="M2 2 H'+(W+2)+' V'+(H-R+2)+' Q'+(W+2)+' '+(H+2)+' '+(W-R+2)+' '+(H+2)+' H'+(R+2)+' Q2 '+(H+2)+' 2 '+(H-R+2)+' Z"/><path class="fold" d="M2 5 H'+(W+2)+'"/><text class="label" x="3" y="'+(H+1)+'">Cho‘ntak · buklama chizig‘i</text>';return svg('CHO‘NTAK',p,W+5,H+5,'');}
function waistband(m){var L=num(m.length,'Belbog‘ uzunligi',20),H=num(m.height,'Belbog‘ balandligi',2),p=rect(2,2,L,H,'Belbog‘ · buklash chizig‘i')+'<path class="fold" d="M2 '+(H/2+2)+' h'+L+'"/>';return svg('BELBOG‘',p,L+5,H+5,'Ulash chokini nazorat qiling');}
function placket(m){var L=num(m.length,'Planka uzunligi',10),W=num(m.width,'Planka eni',2),p=rect(2,2,W,L,'Planka')+'<path class="fold" d="M'+(2+W/2)+' 2 v'+L+'"/><circle class="stitch" cx="'+(2+W/2)+'" cy="'+(L*.3+2)+'" r=".3"/><circle class="stitch" cx="'+(2+W/2)+'" cy="'+(L*.7+2)+'" r=".3"/>';return svg('PLANKA',p,W+5,L+5,'Buklama va tugma joyini modelga qarab belgilang');}
function lining(m){var W=num(m.width,'Astar eni',15),H=num(m.length,'Astar uzunligi',20),p='<rect class="cut" x="2" y="2" width="'+W+'" height="'+H+'"/><path class="stitch" d="M3 3 h'+(W-2)+' v'+(H-2)+' h-'+(W-2)+' Z"/><path class="grain" d="M4 4 v'+(H-5)+'"/><text class="label" x="4" y="'+(H/2)+'">ASTAR</text>';return svg('ASTAR DETALI',p,W+5,H+5,'Asosiy detalga moslab qayta tekshiring');}
var builders={hood:hood,pocket:pocket,waistband:waistband,placket:placket,lining:lining};
var aliases={kapushon:'hood',hood:'hood',cho‘ntak:'pocket',cho'ntak:'pocket',pocket:'pocket',belbog:'waistband',belbog‘:'waistband',waistband:'waistband',planka:'placket',placket:'placket',astar:'lining',lining:'lining'};
function resolve(text){var s=String(text||'').toLowerCase();if(/kapushon|hood/.test(s))return'hood';if(/cho.n[t’‘]?ak|pocket/.test(s))return'pocket';if(/belbog|waistband/.test(s))return'waistband';if(/planka|placket/.test(s))return'placket';if(/astar|lining/.test(s))return'lining';if(/shim|trouser|pants/.test(s))return'trousers';if(/yubka|skirt/.test(s))return'skirt';if(/yeng|sleeve/.test(s))return'sleeve';if(/yoqa|collar/.test(s))return'collar';if(/sport|sportivka|triko/.test(s))return'sportswear';if(/kofta|bluz|ko‘ylak|koylak|libos|shirt|dress/.test(s))return'bodice';return'general';}
root.TikuvCADPatternModules={builders:builders,resolve:resolve,build:function(key,m){if(!builders[key])throw new Error('Bu detal moduli topilmadi: '+key);return builders[key](m||{});},supported:Object.keys(builders)};
if(typeof module!=='undefined'&&module.exports)module.exports=root.TikuvCADPatternModules;
})(typeof window!=='undefined'?window:globalThis);
