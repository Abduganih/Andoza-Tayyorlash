/* TikuvCAD — ilova mantigʻi */
(function(){
'use strict';
var state={type:'ayol',m:null,pat:'libos'},zoom=1.5;
var $=function(id){return document.getElementById(id);};
function toast(t){var el=$('toast');el.textContent=t;el.classList.add('on');clearTimeout(el._t);el._t=setTimeout(function(){el.classList.remove('on');},2200);}
function isAndroid(){return typeof window.Android!=='undefined';}
function openUrl(u){if(isAndroid()&&window.Android.openUrl){window.Android.openUrl(u);return;}var w=window.open(u,'_blank','noopener');if(!w)location.href=u;}
function renderMeasurementDictionary(){
 var host=$('measurementDictionary');if(!host||!TC.MEASUREMENT_DICTIONARY)return;
 host.innerHTML='';
 var groups={};TC.MEASUREMENT_DICTIONARY.forEach(function(item){(groups[item.group]||(groups[item.group]=[])).push(item);});
 Object.keys(groups).forEach(function(group){
  var title=document.createElement('h4');title.textContent=group;host.appendChild(title);
  groups[group].forEach(function(item){
   var row=document.createElement('details');row.className='dictionary-row';
   var summary=document.createElement('summary');summary.textContent=item.uz+' — '+item.ru+' · '+item.unit;row.appendChild(summary);
   var desc=document.createElement('p');desc.textContent=item.meaning;row.appendChild(desc);
   var code=document.createElement('small');code.textContent='ID: '+item.id+' · turi: '+item.kind;row.appendChild(code);
   host.appendChild(row);
  });
 });
 var ptitle=document.createElement('h4');ptitle.textContent='Andoza nuqtalari uchun yagona nomlar';host.appendChild(ptitle);
 (TC.PATTERN_POINT_DICTIONARY||[]).forEach(function(item){
  var row=document.createElement('div');row.className='dictionary-point';row.textContent=item.id+' · '+item.uz+' — '+item.ru;host.appendChild(row);
 });
}
function renderFields(){var box=$('fields');box.innerHTML='';TC.FIELDS.forEach(function(f){var l=document.createElement('label');l.className='fl';var title=document.createElement('span');title.textContent=f[1]+' ('+f[2]+')'+(f[3]==='optional'?' · ixtiyoriy':'');var inp=document.createElement('input');inp.type='number';inp.step='0.1';inp.min='0';inp.inputMode='decimal';inp.dataset.k=f[0];inp.value=state.m[f[0]]==null?'':state.m[f[0]];inp.placeholder=f[3]==='optional'?'Avtomatik hisoblash':'O‘lchov kiriting';l.appendChild(title);l.appendChild(inp);box.appendChild(l);});box.querySelectorAll('input').forEach(function(inp){inp.addEventListener('input',function(){var raw=inp.value.trim(),field=TC.FIELDS.find(function(f){return f[0]===inp.dataset.k;}),candidate=Object.assign({},state.m),v=raw===''?undefined:Number(raw);if(field&&field[3]==='optional'&&v===undefined){delete candidate[inp.dataset.k];var cleared=TC.validateMeasurements(candidate);if(!cleared.ok){inp.setAttribute('aria-invalid','true');$('patInfo').textContent=cleared.errors.join(' · ');return;}inp.removeAttribute('aria-invalid');state.m=candidate;draw();save();return;}if(!Number.isFinite(v)){inp.setAttribute('aria-invalid','true');$('patInfo').textContent='O‘lchovga son kiriting';return;}candidate[inp.dataset.k]=v;var check=TC.validateMeasurements(candidate);if(!check.ok){inp.setAttribute('aria-invalid','true');$('patInfo').textContent=check.errors.join(' · ');return;}inp.removeAttribute('aria-invalid');state.m=candidate;draw();save();});});}
function setType(t){state.type=t;state.m=Object.assign({},TC.DEFAULTS[t]);document.querySelectorAll('#typeChips .chip').forEach(function(c){c.classList.toggle('active',c.dataset.type===t);});var hint={ayol:'Ayollar uchun namuna o‘lchovlari. Ishlatishdan oldin tanadan o‘lchab, qiymatlarni kiriting.',erkak:'Erkaklar uchun namuna o‘lchovlari. Ishlatishdan oldin tanadan o‘lchab, qiymatlarni kiriting.',qiz:'Qizlar uchun namuna o‘lchovlari. Yoshning o‘zi razmerni belgilamaydi.',bola:'Bolalar uchun namuna o‘lchovlari. Yoshning o‘zi razmerni belgilamaydi.'};$('typeHint').textContent=hint[t]||'';renderFields();draw();save();}
function applyZoom(){var svg=svgMarkup(),label=$('zoomLabel');if(svg)svg.style.width=(zoom*100)+'%';if(label)label.textContent=Math.round(zoom*100)+'%';}
function renderSleeveFit(){
 var box=$('sleeveFitReport');if(!box)return;
 try{
  var rd=function(v){return Math.round(v*100)/100;},html='';
  if(state.pat==='oversize'){
   var draft=TC.buildSVG('oversize',state.m),q=draft.report;
   if(!q)throw new Error('Konstruksiya hisoboti mavjud emas');
   var cm=function(v){return rd(v/10);};
   html+='<h4>Klassik oversize — konstruktiv nazorat</h4><div class="grid"><div><b>Ko‘krak / bel / bo‘ksa</b><br>'+rd(q.baseMeasurements.bust)+' / '+rd(q.baseMeasurements.waist)+' / '+rd(q.baseMeasurements.hip)+' sm</div><div><b>Erkinlik qo‘shimchasi</b><br>+'+rd(q.ease.bust)+' / +'+rd(q.ease.waist)+' / +'+rd(q.ease.hip)+' sm</div>';
   html+='<div><b>Old qo‘l o‘mizi</b><br>'+cm(q.armholes.front)+' sm</div><div><b>Orqa qo‘l o‘mizi</b><br>'+cm(q.armholes.back)+' sm</div>';
   html+='<div><b>Old yeng boshi</b><br>'+cm(q.sleeveCap.front)+' sm</div><div><b>Orqa yeng boshi</b><br>'+cm(q.sleeveCap.back)+' sm</div>';
   html+='<div><b>Old yeng yig‘imi</b><br>'+cm(q.sleeveCap.frontEase)+' sm</div><div><b>Orqa yeng yig‘imi</b><br>'+cm(q.sleeveCap.backEase)+' sm</div>';
   html+='<div><b>Old yon chok</b><br>'+cm(q.sideSeams.front)+' sm</div><div><b>Orqa yon chok</b><br>'+cm(q.sideSeams.back)+' sm</div>';
   html+='<div><b>Yon chok farqi</b><br>'+cm(q.sideSeams.difference)+' sm</div><div><b>Bo‘yin o‘mizi jami</b><br>'+cm(q.neckline.full)+' sm</div>';
   html+='<div><b>Manjet tikiladigan cheti</b><br>'+cm(q.cuff.join)+' sm</div><div><b>Manjet bichim uzunligi</b><br>'+cm(q.cuff.cutLength)+' sm</div></div>';
   html+='<h4>Yelka va yon chok muvozanati</h4>';var bf=TC.debug.oversizeBodySeamFitInfo(state.m);html+='<div class="grid"><div><b>Old / orqa yelka</b><br>'+rd(bf.front.shoulder)+' / '+rd(bf.back.shoulder)+' sm</div><div><b>Yelka farqi</b><br>'+rd(bf.shoulderDifference)+' sm</div><div><b>Old / orqa yon chok</b><br>'+rd(bf.front.side)+' / '+rd(bf.back.side)+' sm</div><div><b>Yon chok farqi</b><br>'+rd(bf.sideDifference)+' sm</div></div><p class="hint">'+(bf.shoulderMatch?'Yelka choklari ruxsat doirasida mos. ':'Yelka choklari farqi 0,3 sm dan katta — tekshiring. ')+bf.note+'</p>';var cf=TC.debug.collarFitInfo(state.m);html+='<h4>Yoqa tutashuvi — yordamchi tekshiruv</h4><div class="grid"><div><b>Bo‘yin / stoyka pasti</b><br>'+rd(cf.necklineHalf)+' / '+rd(cf.standBase)+' sm</div><div><b>Stoyka yuqori choki</b><br>'+rd(cf.standTop)+' sm</div><div><b>Yoqa bargi birikish choki</b><br>'+rd(cf.fallJoin)+' sm</div><div><b>Stoyka–barg farqi</b><br>'+rd(cf.fallDifference)+' sm</div></div><p class="hint">'+cf.note+'</p>';html+='<h4>Chok tutashuvlari — mm</h4><div class="grid"><div><b>Yelka old/orqa</b><br>'+rd(q.shoulders.front)+' / '+rd(q.shoulders.back)+' · farq '+rd(q.shoulders.difference)+' mm</div><div><b>Yon chok old/orqa</b><br>'+rd(q.sideSeams.front)+' / '+rd(q.sideSeams.back)+' · farq '+rd(q.sideSeams.difference)+' mm</div><div><b>Stoyka yuqori ↔ yoqa bargi</b><br>'+rd(q.collar.standTop)+' / '+rd(q.collar.fallJoin)+' · farq '+rd(q.collar.standToFallDifference)+' mm</div><div><b>Yeng bilagi ↔ manjet</b><br>'+rd(q.wrist.sleeveJoin)+' / '+rd(q.wrist.cuffJoin)+' · farq '+rd(q.wrist.difference)+' mm</div></div><p class="hint">Avtomatik geometriya bo‘yicha hisob. Tutashuvlar 1 mm ruxsat bilan solishtiriladi; bu mato maketi va tikuv sinovining o‘rnini bosmaydi.</p>';
   html+='<h4>Andoza detallari — kesish o‘lchamlari (mm)</h4><div class="grid">'+q.pieceDimensions.map(function(p){return '<div><b>'+p.name+' · '+p.quantity+' dona kesiladi</b><br>Eni: '+rd(p.width)+' mm · Bo‘yi: '+rd(p.height)+' mm<br>Chok haqi: '+rd(p.seamAllowance)+' mm</div>';}).join('')+'</div><p class="hint">Eni va bo‘yi kesish konturining tashqi chegarasi (bounding box); egri chok uzunligi emas.</p>';
   html+='<h4>Professional tutashuv nazorati</h4><div class="grid">'+[['Yelka',q.fitChecks.shoulders],['Yon chok',q.fitChecks.sideSeams],['Yoqa',q.fitChecks.collar],['Yeng ↔ manjet',q.fitChecks.wrist],['Chok haqi offseti',q.fitChecks.offsetStable]].map(function(it){return '<div><b>'+it[0]+'</b><br>'+(it[1]?'MOS':'TEKSHIRISH KERAK')+'</div>';}).join('')+'</div><p class="hint">'+(q.fitChecks.passed?'Geometrik tutashuv tekshiruvlari o‘tdi. Bu hali maket sinovi va andazachi tasdig‘ini almashtirmaydi.':'Kamida bitta tekshiruv talabga javob bermadi; ishlab chiqarishdan oldin tuzating.')+'</p>';
   html+='<h4>Tekshiruv ogohlantirishlari</h4><ul>'+q.warnings.map(function(w){return '<li>'+w+'</li>';}).join('')+'</ul>';
   html+='<p class="hint">Holat: '+(q.productionApproved?'Ishlab chiqarishga tasdiqlangan':'Bazaviy loyiha — maket sinovi shart')+'</p>';
   box.innerHTML=html;return;
  }
  if(state.pat==='libos'||state.pat==='yeng'||state.pat==='oversize'){
   var fitMeasures=state.m;if(state.pat==='oversize')fitMeasures=Object.assign({},state.m,{Sg:state.m.Sg+6,St:state.m.St+7,Sb:state.m.Sb+5,Bal:state.m.Bal+2,OversizeDraft:true});var f=TC.debug.sleeveFitInfo(fitMeasures);
   html+='<h4>Yeng va qo‘l o‘mizi</h4><div class="grid"><div><b>Old qo‘l o‘mizi</b><br>'+rd(f.frontArmhole)+' sm</div><div><b>Orqa qo‘l o‘mizi</b><br>'+rd(f.backArmhole)+' sm</div><div><b>Old yeng boshi</b><br>'+rd(f.sleeveCapLeft)+' sm</div><div><b>Orqa yeng boshi</b><br>'+rd(f.sleeveCapRight)+' sm</div><div><b>Jami qo‘l o‘mizi</b><br>'+rd(f.totalArmhole)+' sm</div><div><b>Jami yeng boshi</b><br>'+rd(f.sleeveCap)+' sm</div></div><p>Old yeng yig‘imi: '+rd(f.frontEase)+' sm · Orqa yeng yig‘imi: '+rd(f.backEase)+' sm · Yuqori qo‘l erkinligi: '+rd(state.m.YuqoriQolQoshimcha)+' sm</p><p class="hint">'+f.warning+'</p>';
   if(state.pat==='oversize'){var cf=TC.debug.cuffFitInfo(fitMeasures);html+='<h4>Yeng ↔ manjet tutashuvi</h4><div class="grid"><div><b>Yeng bilak choki</b><br>'+rd(cf.sleeveWristSeam)+' sm</div><div><b>Manjet tikiladigan cheti</b><br>'+rd(cf.cuffJoin)+' sm</div><div><b>Tugma ustma-ust haqi</b><br>'+rd(cf.overlap)+' sm</div><div><b>Manjet umumiy uzunligi</b><br>'+rd(cf.cuffTotal)+' sm</div><div><b>Farq</b><br>'+rd(cf.difference)+' sm</div></div><p class="hint">'+(cf.passed?'Mos: yeng va manjet tikiladigan cheti teng. ':'Tekshirish kerak: yeng va manjet cheti teng emas. ')+cf.note+'</p>';var bf=TC.debug.oversizeBodySeamFitInfo(state.m);html+='<h4>Old ↔ orqa yelka va yon chok nazorati</h4><div class="grid"><div><b>Old yelka choki</b><br>'+rd(bf.front.shoulder)+' sm</div><div><b>Orqa yelka choki</b><br>'+rd(bf.back.shoulder)+' sm</div><div><b>Yelka farqi</b><br>'+rd(bf.shoulderDifference)+' sm</div><div><b>Old yon chok</b><br>'+rd(bf.front.side)+' sm</div><div><b>Orqa yon chok</b><br>'+rd(bf.back.side)+' sm</div><div><b>Yon chok farqi</b><br>'+rd(bf.sideDifference)+' sm</div></div><p class="hint">'+(bf.shoulderMatch?'Yelka choklari ruxsat doirasida mos. ':'Yelka choklari farqi 0,3 sm dan katta — tekshiring. ')+bf.note+'</p>';}
  }
  if(state.pat==='libos'||state.pat==='yoqa'||state.pat==='oversize'){
   var n=TC.debug.neckFitInfo(state.m);
   html+='<h4>Yoqa o‘mizi</h4><div class="grid"><div><b>Old bo‘yin</b><br>'+rd(n.frontHalf)+' sm</div><div><b>Orqa bo‘yin</b><br>'+rd(n.backHalf)+' sm</div><div><b>Andoza yarim o‘mizi</b><br>'+rd(n.halfPatternTotal)+' sm</div><div><b>To‘liq hisob</b><br>'+rd(n.fullNeckline)+' sm</div></div><p class="hint">'+n.warning+'</p>';
   if(state.pat==='oversize'){var qf=TC.debug.collarFitInfo(state.m);html+='<h4>Qaytarma yoqa tutashuvi</h4><div class="grid"><div><b>Bo‘yin o‘mizi / stoyka pasti</b><br>'+rd(qf.necklineHalf)+' / '+rd(qf.standBase)+' sm</div><div><b>Stoyka yuqori choki</b><br>'+rd(qf.standTop)+' sm</div><div><b>Yoqa bargi birikish choki</b><br>'+rd(qf.fallJoin)+' sm</div><div><b>Stoyka–barg farqi</b><br>'+rd(qf.fallDifference)+' sm</div></div><p class="hint">'+qf.note+'</p>';var ap=TC.debug.oversizeSeamAllowancePlan();html+='<h4>Chok haqi jadvali — bichishdan oldin</h4><div class="grid">'+ap.items.map(function(it){return '<div><b>'+it.piece+' · '+it.edge+'</b><br>'+it.allowanceMm+' mm</div>';}).join('')+'</div><p class="hint">'+ap.warning+'</p>';}
  }
  if(state.pat==='libos'){
   var q=TC.debug.bodiceSideSeamLengths(state.m);
   html+='<h4>Old va orqa yon chok</h4><div class="grid"><div><b>Old yon chok</b><br>'+rd(q.front.total)+' sm</div><div><b>Orqa yon chok</b><br>'+rd(q.back.total)+' sm</div><div><b>Farq</b><br>'+rd(q.difference)+' sm</div><div><b>Old: qo‘ltiq–bel</b><br>'+rd(q.front.underarmToWaist)+' sm</div><div><b>Orqa: qo‘ltiq–bel</b><br>'+rd(q.back.underarmToWaist)+' sm</div></div><p class="hint">'+q.warning+'</p>';
  }
  if(!html)html='Bu detal uchun chok nazorati ma’lumoti mavjud emas.';
  box.innerHTML=html;
 }catch(e){box.textContent='Hisoblash xatosi: '+e.message;}
}
function draw(){try{var r=TC.buildSVG(state.pat,state.m);$('canvas').innerHTML=r.svg;applyZoom();$('patInfo').textContent=r.note;renderSummary();renderSleeveFit();}catch(e){$('patInfo').textContent='Andoza chizilmadi: '+e.message;}}
function renderSummary(){var m=state.m,txt='TIKUVCAD — '+(TC.NAMES[state.pat]||'')+'\n';txt+='Guruh: '+state.type+'\n------------------------------\n';TC.FIELDS.forEach(function(f){if(m[f[0]]!==undefined)txt+=f[1]+' ('+f[2]+'): '+m[f[0]]+' sm\n';});txt+='------------------------------\n';if((state.pat==='yoqa'||state.pat==='oversize')&&TC.debug){var ni=TC.debug.neckInfo(m),rd=function(v){return Math.round(v*10)/10;};txt+='Boʻyin choki (andoza): '+rd(ni.total)+' sm\n';txt+='Stoyka choki (yarim): '+rd(ni.half+(m.Tugma||0))+' sm\n';txt+='Manjet uzunligi: '+rd(2*m.Bilak+2+(m.Tugma||0))+' sm\n';}txt+='------------------------------\n'+(TC.NOTES[state.pat]||'');var el=$('summary');if(el)el.textContent=txt;return txt;}
function svgMarkup(){return $('canvas').querySelector('svg');}
function svgString(){var s=svgMarkup();return s?new XMLSerializer().serializeToString(s):'';}
function fileName(){return 'tikuvcad-'+state.pat+'-'+state.type+'.svg';}
function saveSvg(){var str=svgString();if(!str){toast('Chizma topilmadi');return;}if(isAndroid()&&window.Android.saveFile){var p=window.Android.saveFile(fileName(),'image/svg+xml',str);toast(p.indexOf('ERROR:')===0?p:'Saqlandi: '+p);return;}var blob=new Blob([str],{type:'image/svg+xml'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fileName();document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},1500);toast('SVG yuklab olindi');}
function buildTiledPrint(){
 var source=svgMarkup();if(!source)throw new Error('Avval andozani chizing');
 var vb=(source.getAttribute('viewBox')||'').trim().split(/[ ,]+/).map(Number);
 if(vb.length!==4||vb.some(function(v){return !Number.isFinite(v);}))throw new Error('Andoza o‘lchamlarini aniqlab bo‘lmadi');
 var x=vb[0],y=vb[1],w=vb[2],h=vb[3],pageW=19,pageH=27.7,overlap=.5;
 var stepX=pageW-overlap,stepY=pageH-overlap,cols=Math.max(1,Math.ceil(Math.max(0,w-overlap)/stepX)),rows=Math.max(1,Math.ceil(Math.max(0,h-overlap)/stepY));
 var markup=new XMLSerializer().serializeToString(source),openEnd=markup.indexOf('>'),closeStart=markup.lastIndexOf('</svg>');
 if(openEnd<0||closeStart<openEnd)throw new Error('SVG andoza formati noto‘g‘ri');
 var inner=markup.slice(openEnd+1,closeStart);
 var holder=document.createElement('div');holder.id='printPages';holder.className='print-pages';
 for(var r=0;r<rows;r++)for(var c=0;c<cols;c++){
  var px=x+c*stepX,py=y+r*stepY,svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('xmlns','http://www.w3.org/2000/svg');svg.setAttribute('width','190mm');svg.setAttribute('height','277mm');svg.setAttribute('viewBox',[px,py,pageW,pageH].join(' '));svg.setAttribute('preserveAspectRatio','none');
  svg.innerHTML=inner;
  var marks=document.createElementNS('http://www.w3.org/2000/svg','g');marks.setAttribute('fill','#555');marks.setAttribute('font-family','sans-serif');marks.setAttribute('font-size','.25');
  var label=document.createElementNS('http://www.w3.org/2000/svg','text');label.setAttribute('x',px+.4);label.setAttribute('y',py+.7);label.textContent='TikuvCAD · '+(r+1)+'-'+(c+1)+' / '+(rows*cols);marks.appendChild(label);
  var ruler=document.createElementNS('http://www.w3.org/2000/svg','path');ruler.setAttribute('d','M'+(px+.5)+' '+(py+pageH-.8)+'h5 m-5 -.18v.36 m5 -.18v.36');ruler.setAttribute('stroke','#555');ruler.setAttribute('stroke-width','.025');marks.appendChild(ruler);
  var scale=document.createElementNS('http://www.w3.org/2000/svg','text');scale.setAttribute('x',px+6);scale.setAttribute('y',py+pageH-.7);scale.textContent='5 sm tekshiruv chizig‘i';marks.appendChild(scale);
  var reg=document.createElementNS('http://www.w3.org/2000/svg','g');reg.setAttribute('stroke','#555');reg.setAttribute('stroke-width','.025');reg.setAttribute('fill','none');
  [[px+.35,py+.35],[px+pageW-.35,py+.35],[px+.35,py+pageH-.35],[px+pageW-.35,py+pageH-.35]].forEach(function(q){var cross=document.createElementNS('http://www.w3.org/2000/svg','path');cross.setAttribute('d','M'+(q[0]-.12)+' '+q[1]+'h.24 M'+q[0]+' '+(q[1]-.12)+'v.24');reg.appendChild(cross);});
  marks.appendChild(reg);svg.appendChild(marks);
  var page=document.createElement('div');page.className='print-page';page.appendChild(svg);holder.appendChild(page);
 }
 var oldHolder=document.getElementById('printPages');if(oldHolder)oldHolder.remove();
 document.body.appendChild(holder);document.body.classList.add('printing');
 return{pages:rows*cols,cols:cols,rows:rows};
}
function clearTiledPrint(){document.body.classList.remove('printing');var p=document.getElementById('printPages');if(p)p.remove();}
function printPdf(){
 try{var result=buildTiledPrint();toast('1:1 PDF: '+result.pages+' ta A4 sahifa. Chop etishda 100% masshtabni tanlang.');window.onafterprint=clearTiledPrint;if(isAndroid()&&window.Android.printPage){window.Android.printPage();return;}window.print();}
 catch(e){toast('PDF tayyorlash xatosi: '+e.message);}
}
function sharePat(){var txt=renderSummary();if(isAndroid()&&window.Android.shareText){window.Android.shareText(txt);return;}if(navigator.share){navigator.share({title:'TikuvCAD andoza',text:txt}).catch(function(){});return;}copy(txt);}
function copy(t){var ta=document.createElement('textarea');ta.value=t;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');toast('Nusxalandi');}catch(e){toast('Nusxalab boʻlmadi');}ta.remove();}
function renderAI(){var model=$('aiModel');if(model&&!model.value)model.value='gemini';}
function digits(){return($('phone').value||'').replace(/[^0-9]/g,'');}
function wa(phone){return phone?'https://wa.me/'+phone:'https://web.whatsapp.com';}
function tg(phone){return phone?'https://t.me/+'+phone:'https://web.telegram.org';}
function save(){try{localStorage.setItem('tc.v1',JSON.stringify({t:state.type,m:state.m,p:state.pat}));}catch(e){}}
function load(){try{var raw=localStorage.getItem('tc.v1');if(!raw)return false;var o=JSON.parse(raw);if(!o||!o.m||!TC.DEFAULTS[o.t||'ayol']||!TC.validateMeasurements(Object.assign({},TC.DEFAULTS[o.t||'ayol'],o.m)).ok)return false;state.type=o.t||'ayol';state.pat=TC.NAMES[o.p]?o.p:'libos';state.m=Object.assign({},TC.DEFAULTS[state.type],o.m);return true;}catch(e){return false;}}

function initProductionPanel(){
 var P=window.TikuvCADProduction;if(!P)return;
 function rows(id){return $(id).value.replace(/\\n/g,'\n').replace(/\r/g,'\n').split('\n').map(function(s){return s.trim();}).filter(Boolean);}
 $('prodMarker').addEventListener('click',function(){try{
  var pieces=rows('prodPieces').map(function(line){var a=line.split(',').map(function(x){return x.trim();});if(a.length!==4)throw Error('Detal qatori: nomi, eni, bo‘yi, miqdori — 4 ta ustun bo‘lsin');return{name:a[0],width:Number(a[1]),height:Number(a[2]),quantity:Number(a[3])};});
  var r=P.markerLayout(pieces,Number($('prodFabricWidth').value),{gap:Number($('prodGap').value)});
  $('prodMarkerResult').innerHTML='<b>Taxminiy natija</b><p>Mato uzunligi: '+(r.length/1000).toFixed(2)+' m · Foydalanish: '+r.utilization.toFixed(1)+'% · Chiqit: '+r.waste.toFixed(1)+'% · Detallar: '+r.quantity+'</p><p>'+r.method+'</p>'+r.placements.map(function(p){return p.name+': X '+p.x+' mm, Y '+p.y+' mm, '+p.width+'×'+p.height+' mm'+(p.rotated?' (aylantirilgan)':'');}).join('<br>');
 }catch(e){$('prodMarkerResult').textContent='Hisoblash xatosi: '+e.message;}});
 var multiGradeLast=null;
 $('multiGradeRun').addEventListener('click',function(){try{
  var G=window.TikuvCADGeometry;if(!G||!G.gradePatternPiecesByMeasurements)throw Error('Gradatsiya geometriya moduli topilmadi');
  var base=JSON.parse($('multiGradeBaseMeasures').value),sizes=JSON.parse($('multiGradeSizes').value),pieces=JSON.parse($('multiGradePieces').value);
  var result=G.gradePatternPiecesByMeasurements(pieces,base,sizes);
  if(!result.validation||!result.validation.ok)throw Error('Gradatsiya validatsiyasi o‘tmadi');
  multiGradeLast=result;$('multiGradeExport').disabled=false;
  $('multiGradeResult').innerHTML='<b>Gradatsiya hisoblandi</b><p>Razmerlar: '+result.sizes.length+' · Detallar har razmerda: '+result.validation.pieceCount+'</p>'+result.sizes.map(function(sz){return '<p><b>'+sz.name+'</b>: '+sz.pieces.map(function(pc){return pc.name+(pc.seamAllowanceMm!=null?(pc.seamAllowanceNeedsRebuild?' (chok haqi xatosi: '+pc.seamAllowanceError+')':' (chok haqi hisoblandi: '+pc.seamAllowanceMm+' mm)'):'');}).join(', ')+'</p>';}).join('')+(result.validation.warnings&&result.validation.warnings.length?'<p><b>Ogohlantirish:</b> '+result.validation.warnings.map(function(w){return w.message;}).join(' ').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')+'</p>':'')+'<p>Bezier konturlari: nazorat nuqtalari qoidalar asosida siljitildi. Har bir modelda chok uzunligi va yeng-o‘miz mosligini alohida tekshiring.</p>';
 }catch(e){multiGradeLast=null;$('multiGradeExport').disabled=true;$('multiGradeResult').textContent='Gradatsiya xatosi: '+e.message;}});
 $('multiGradeExport').addEventListener('click',function(){try{
  var G=window.TikuvCADGeometry;if(!multiGradeLast)throw Error('Avval gradatsiyani hisoblang');
  var items=[];
  multiGradeLast.sizes.forEach(function(sz){var safe=String(sz.name).replace(/[^A-Za-z0-9_-]/g,'_').slice(0,20);sz.pieces.forEach(function(pc){var layer=('R'+safe+'_'+pc.id).replace(/[^A-Za-z0-9_-]/g,'_').slice(0,31),g=pc.geometry;if(g.type==='polygon')items.push({type:'polygon',p:g.points,layer:layer});else if(g.type==='bezierPath')items.push({type:'bezierPath',segments:g.path.segments,layer:layer});else throw Error('DXF geometriya turi qo‘llanmaydi: '+g.type);if(pc.seamAllowanceGeometry&&pc.seamAllowanceGeometry.points)items.push({type:'polygon',p:pc.seamAllowanceGeometry.points,layer:('SA_'+layer).slice(0,31)});});});
  var dxf=G.toDxf(items);if(isAndroid()&&window.Android.saveFile){var saved=window.Android.saveFile('tikuvcad-gradatsiya-7-razmer.dxf','application/dxf',dxf);if(saved.indexOf('ERROR:')===0)throw Error(saved);}else{var blob=new Blob([dxf],{type:'application/dxf'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='tikuvcad-gradatsiya-7-razmer.dxf';a.click();setTimeout(function(){URL.revokeObjectURL(url);},1000);}
  $('multiGradeResult').innerHTML+='<p><b>DXF eksport qilindi.</b> Har bir detal alohida razmer qatlamida joylashgan. Birliklar geometriya kiritilgan mm qiymatlariga mos.</p>';
 }catch(e){$('multiGradeResult').textContent='DXF eksport xatosi: '+e.message;}});
 $('prodGradeCalc').addEventListener('click',function(){try{var base=JSON.parse($('gradeBase').value),rules=JSON.parse($('gradeRules').value),steps=$('gradeSteps').value.split(',').map(function(x){return Number(x.trim());});if(!Array.isArray(base)||!Array.isArray(rules)||base.length!==rules.length)throw Error('Nuqtalar va qoidalar soni teng bo‘lsin');var r=P.gradeSeries(base,rules,steps);$('prodGradeResult').innerHTML='<div class="table-wrap"><table><thead><tr><th>Razmer qadami</th><th>Nuqta</th><th>X (mm)</th><th>Y (mm)</th></tr></thead><tbody>'+r.map(function(size){return size.points.map(function(p,i){return '<tr><td>'+(i===0?size.step:'')+'</td><td>'+(i+1)+'</td><td>'+p.x.toFixed(1)+'</td><td>'+p.y.toFixed(1)+'</td></tr>';}).join('');}).join('')+'</tbody></table></div><p>'+r.length+' ta razmer hisoblandi. Har bir qadam bazaviy andoza nuqtalariga qo‘llandi.</p>';}catch(e){$('prodGradeResult').textContent='Gradatsiya xatosi: '+e.message;}});
 $('gradeOverlayRender').addEventListener('click',function(){try{
  var base=JSON.parse($('gradeBase').value),rules=JSON.parse($('gradeRules').value),steps=$('gradeSteps').value.split(',').map(function(x){return Number(x.trim());});
  if(!Array.isArray(base)||base.length<3||!Array.isArray(rules)||base.length!==rules.length)throw Error('Kamida 3 ta bazaviy nuqta va ularga teng qoidalar kerak');
  if(steps.some(function(x){return !Number.isFinite(x);})||new Set(steps).size!==steps.length)throw Error('Razmer qadamlari takrorlanmasin va son bo‘lsin');
  var series=P.gradeSeries(base,rules,steps),all=[];series.forEach(function(z){z.points.forEach(function(q){all.push(q);});});
  var minX=Math.min.apply(null,all.map(function(q){return q.x;})),maxX=Math.max.apply(null,all.map(function(q){return q.x;})),minY=Math.min.apply(null,all.map(function(q){return q.y;})),maxY=Math.max.apply(null,all.map(function(q){return q.y;}));
  var spanX=Math.max(1,maxX-minX),spanY=Math.max(1,maxY-minY),scale=Math.min(540/spanX,350/spanY),offX=(640-spanX*scale)/2-minX*scale,offY=(440-spanY*scale)/2+maxY*scale;
  function xy(q){return (offX+q.x*scale).toFixed(2)+','+(offY-q.y*scale).toFixed(2);}
  var svg=$('gradeOverlaySvg');svg.innerHTML='';var ns='http://www.w3.org/2000/svg';
  function elSvg(tag,attrs){var n=document.createElementNS(ns,tag);Object.keys(attrs).forEach(function(k){n.setAttribute(k,attrs[k]);});svg.appendChild(n);return n;}
  var colors=['#94a3b8','#38bdf8','#22c55e','#f59e0b','#ef4444','#a78bfa','#ec4899','#14b8a6','#f97316'];
  series.forEach(function(z,i){var color=colors[i%colors.length],pts=z.points.map(xy).join(' ');elSvg('polygon',{points:pts,fill:'none',stroke:color,'stroke-width':z.step===0?3:1.8,'stroke-linejoin':'round','stroke-dasharray':z.step===0?'':'5 3',opacity:z.step===0?1:.85});z.points.forEach(function(q,j){elSvg('circle',{cx:(offX+q.x*scale).toFixed(2),cy:(offY-q.y*scale).toFixed(2),r:z.step===0?4:2.5,fill:color});});});
  $('gradeOverlayLegend').innerHTML=series.map(function(z,i){return '<span style="display:inline-block;margin:3px 8px 3px 0"><i style="display:inline-block;width:12px;height:12px;background:'+colors[i%colors.length]+';border-radius:50%;vertical-align:middle"></i> '+(48+z.step*2)+' razmer ('+(z.step>0?'+':'')+z.step+')</span>';}).join('');
  var baseSize=series.find(function(z){return z.step===0;})||series[0],stats=series.map(function(z){var maxMove=0;z.points.forEach(function(q,j){var dx=q.x-base[j].x,dy=q.y-base[j].y;maxMove=Math.max(maxMove,Math.sqrt(dx*dx+dy*dy));});return (48+z.step*2)+' razmer: maksimal nuqta siljishi '+maxMove.toFixed(2)+' mm';});
  $('gradeOverlayStats').textContent='Jami '+series.length+' razmer chizildi. '+stats.join(' · ')+'. Ko‘rinishdagi bazaviy kontur '+(baseSize.step===0?'48':'kiritilgan birinchi qadam')+' razmerga asoslangan.';
 }catch(e){$('gradeOverlayStats').textContent='Ustma-ust chizish xatosi: '+e.message;}});
 $('prodGradeMeasureCalc').addEventListener('click',function(){try{
  var points=JSON.parse($('gradeMeasurePoints').value),rules=JSON.parse($('gradeMeasureRules').value),baseM=JSON.parse($('gradeBaseMeasures').value),targetM=JSON.parse($('gradeTargetMeasures').value);
  var out=P.gradeByMeasurements(points,rules,baseM,targetM),lines=['O‘LCHOVGA ASOSLANGAN GRADATSIYA','Nuqta | X (mm) | Y (mm)'];
  Object.keys(out).forEach(function(id){lines.push(id+' | '+out[id].x.toFixed(2)+' | '+out[id].y.toFixed(2));});
  lines.push('Natija: '+Object.keys(out).length+' nuqta hisoblandi. Model choklari va kontur yaxlitligi alohida tekshirilsin.');
  $('prodGradeMeasureResult').textContent=lines.join('\\n');
 }catch(e){$('prodGradeMeasureResult').textContent='Gradatsiya xatosi: '+e.message;}});
 $('prodGradeSeamCalc').addEventListener('click',function(){try{
  var base=JSON.parse($('seamGradeBase').value),pairs=JSON.parse($('seamGradePairs').value),sizes=JSON.parse($('seamGradeSizes').value),tol=Number($('seamGradeTolerance').value);
  var results=P.gradeAndCheckSeams(pairs,base,sizes,tol),html='<div class="table-wrap"><table><thead><tr><th>Razmer</th><th>Chok</th><th>1-tomon (mm)</th><th>2-tomon (mm)</th><th>Farq (mm)</th><th>Holat</th></tr></thead><tbody>';
  results.forEach(function(size){size.seams.forEach(function(seam){html+='<tr><td>'+size.name+'</td><td>'+seam.name+'</td><td>'+seam.firstLength.toFixed(2)+'</td><td>'+seam.secondLength.toFixed(2)+'</td><td>'+seam.difference.toFixed(2)+'</td><td>'+(seam.match?'MOS':'MOS EMAS')+'</td></tr>';});});
  html+='</tbody></table></div><p>'+results.filter(function(x){return x.passed;}).length+'/'+results.length+' razmerda barcha choklar ruxsat ichida. Qizil natijalarni konstruktorga qayta ko‘rsating.</p>';$('prodGradeSeamResult').innerHTML=html;
 }catch(e){$('prodGradeSeamResult').textContent='Chok gradatsiyasi xatosi: '+e.message;}});
 $('prodBatchCalc').addEventListener('click',function(){try{var r=P.cuttingBatches(Number($('prodOrder').value),Number($('prodBatch').value));$('prodBatchResult').innerHTML=r.map(function(x){return x.batch+'-partiya: '+x.quantity+' dona';}).join('<br>')+'<p>Jami: '+r.reduce(function(s,x){return s+x.quantity;},0)+' dona</p>';}catch(e){$('prodBatchResult').textContent=e.message;}});
 $('prodBomCalc').addEventListener('click',function(){try{var items=rows('prodMaterials').map(function(line){var a=line.split(',').map(function(x){return x.trim();});if(a.length<4||a.length>6)throw Error('Material qatori: nomi, sarf, birlik, chiqit %, narx, qoldiq — 4–6 ustun bo‘lsin');return{name:a[0],perUnit:Number(a[1]),unit:a[2],waste:Number(a[3]),unitCost:a[4]===''||a[4]===undefined?0:Number(a[4]),stock:a[5]===''||a[5]===undefined?undefined:Number(a[5])};});var r=P.billOfMaterials(items,Number($('prodOrder').value));$('prodBomResult').innerHTML=r.map(function(x){return '<b>'+x.name+'</b>: '+x.total.toFixed(2)+' '+x.unit+' + '+x.waste+'% chiqit = '+x.required.toFixed(2)+' '+x.unit+' · Xarajat: '+x.estimatedCost.toLocaleString('uz-UZ')+' so‘m'+(x.shortage===null?'':' · '+(x.shortage>0?'Yetishmaydi: '+x.shortage.toFixed(2)+' '+x.unit:'Ombor yetarli'));}).join('<br>')+'<p><b>Jami taxminiy material xarajati: '+r.reduce(function(s,x){return s+x.estimatedCost;},0).toLocaleString('uz-UZ')+' so‘m</b></p>';}catch(e){$('prodBomResult').textContent='Hisoblash xatosi: '+e.message;}});
 if($('nestFromCad'))$('nestFromCad').addEventListener('click',function(){try{var pieces=window.TikuvCADCAD.getClosedContours();if(!pieces.length)throw Error('CADda yopiq detal konturi topilmadi. Avval CAD oynasida detallarni chizing yoki import qiling.');$('nestPieces').value=JSON.stringify(pieces,null,2);document.querySelector('.tab[data-view="production"]').click();$('nestResult').textContent=pieces.length+' ta yopiq CAD detali markerga olindi. Miqdor va tanda yo‘nalishini tekshiring.';}catch(e){$('nestResult').textContent='CADdan olish xatosi: '+e.message;}});
 var markerLastResult=null,markerOriginal=null,markerDrag=null,markerSelected=-1;
 function markerRender(){var svg=$('nestPreview');if(!svg||!markerLastResult)return;var w=Number($('nestWidth').value),h=Math.max(200,markerLastResult.length);svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.innerHTML='';var ns='http://www.w3.org/2000/svg';function node(tag,attrs){var e=document.createElementNS(ns,tag);Object.keys(attrs).forEach(function(k){e.setAttribute(k,attrs[k]);});svg.appendChild(e);return e;}node('rect',{x:0,y:0,width:w,height:h,class:'marker-fabric-edge'});markerLastResult.placements.forEach(function(pl,i){var pts=pl.contour.map(function(q){return q.x+','+q.y;}).join(' ');var poly=node('polygon',{points:pts,class:'marker-piece'+(markerSelected===i?' selected':''),'data-index':i});var b=pl.contour.reduce(function(a,q){a.x+=q.x;a.y+=q.y;return a;},{x:0,y:0});var cx=b.x/pl.contour.length,cy=b.y/pl.contour.length;var t=document.createElementNS(ns,'text');t.setAttribute('x',cx);t.setAttribute('y',cy);t.setAttribute('class','marker-piece-label');t.textContent=pl.name;svg.appendChild(t);poly.addEventListener('pointerdown',function(ev){ev.preventDefault();markerSelected=i;markerRender();var pt=svg.createSVGPoint();pt.x=ev.clientX;pt.y=ev.clientY;pt=pt.matrixTransform(svg.getScreenCTM().inverse());markerDrag={index:i,start:pt,origin:{x:pl.x,y:pl.y},node:poly};poly.classList.add('dragging');markerSvg.setPointerCapture&&markerSvg.setPointerCapture(ev.pointerId);});});}
 function markerValidateMove(index,targetX,targetY){var pl=markerLastResult.placements[index],dx=targetX-pl.x,dy=targetY-pl.y,w=markerLastResult.fabricWidth,gap=Number($('nestGap').value),poly=pl.contour.map(function(q){return{x:q.x+dx,y:q.y+dy};});var xs=poly.map(function(p){return p.x;}),ys=poly.map(function(p){return p.y;});if(Math.min.apply(null,xs)<-1e-6||Math.max.apply(null,xs)>w+1e-6||Math.min.apply(null,ys)<-1e-6)return false;return markerLastResult.placements.every(function(other,j){return j===index||(!N.overlap(poly,other.contour)&&N.polygonDistance(poly,other.contour)>=gap-1e-6);});}
 var markerSvg=$('nestPreview');if(markerSvg){markerSvg.addEventListener('pointermove',function(ev){if(!markerDrag)return;var pt=markerSvg.createSVGPoint();pt.x=ev.clientX;pt.y=ev.clientY;pt=pt.matrixTransform(markerSvg.getScreenCTM().inverse());var dx=pt.x-markerDrag.start.x,dy=pt.y-markerDrag.start.y,pl=markerLastResult.placements[markerDrag.index];if(markerValidateMove(markerDrag.index,markerDrag.origin.x+dx,markerDrag.origin.y+dy)){var oldX=pl.x,oldY=pl.y;pl.contour=pl.contour.map(function(q){return{x:q.x+dx,y:q.y+dy};});pl.x=markerDrag.origin.x+dx;pl.y=markerDrag.origin.y+dy;markerRender();markerDrag={index:markerDrag.index,start:pt,origin:{x:pl.x,y:pl.y},node:markerSvg.querySelector('[data-index="'+markerDrag.index+'"]')};$('nestEditStatus').textContent='Detal surildi: '+pl.name+' · X '+pl.x.toFixed(1)+' mm · Y '+pl.y.toFixed(1)+' mm';}else{$('nestEditStatus').textContent='Bu joy mumkin emas: matodan tashqariga chiqadi yoki boshqa detalga tegadi.';}});markerSvg.addEventListener('pointerup',function(){if(markerDrag){var n=markerSvg.querySelector('[data-index="'+markerDrag.index+'"]');if(n)n.classList.remove('dragging');markerDrag=null;}});markerSvg.addEventListener('pointercancel',function(){markerDrag=null;});}
 $('nestRotateSelected').addEventListener('click',function(){try{
  if(!markerLastResult||markerSelected<0)throw Error('Avval marker ichidan detalni tanlang');
  var angle=Number($('nestRotateAngle').value);if(!Number.isFinite(angle)||angle===0||Math.abs(angle)>3600)throw Error('Burish burchagini tekshiring');
  var pl=markerLastResult.placements[markerSelected],rot=N.rotatePolygon(pl.contour,angle),b=N.bounds(rot),minX=b.minX,minY=b.minY;
  var moved=rot.map(function(q){return{x:q.x-minX+pl.x,y:q.y-minY+pl.y};});
  var xs=moved.map(function(q){return q.x;}),ys=moved.map(function(q){return q.y;}),w=markerLastResult.fabricWidth;
  if(Math.min.apply(null,xs)<-1e-6||Math.max.apply(null,xs)>w+1e-6||Math.min.apply(null,ys)<-1e-6)throw Error('Burilganda detal mato chegarasidan chiqadi');
  var gap=Number($('nestGap').value),valid=markerLastResult.placements.every(function(other,j){return j===markerSelected||(!N.overlap(moved,other.contour)&&N.polygonDistance(moved,other.contour)>=gap-1e-6);});
  if(!valid)throw Error('Burilganda boshqa detal bilan kesishadi yoki oraliq yetmaydi');
  pl.contour=moved;pl.x=Math.min.apply(null,xs);pl.y=Math.min.apply(null,ys);pl.rotation=((pl.rotation+angle)%360+360)%360;pl.bounds=N.bounds(moved);markerRender();$('nestEditStatus').textContent='Detal burildi: '+pl.name+' · '+angle+'° · yangi holat tekshiruvdan o‘tdi.';
 }catch(e){$('nestEditStatus').textContent='Burish bajarilmadi: '+e.message;}});
 $('nestReset').addEventListener('click',function(){if(markerOriginal){markerLastResult=JSON.parse(JSON.stringify(markerOriginal));markerSelected=-1;markerRender();$('nestEditStatus').textContent='Avtomatik joylashuv tiklandi.';}});
 $('nestExportSvg').addEventListener('click',function(){try{if(!markerLastResult)throw Error('Avval marker hisoblang');var svg=N.exportMarkerSvg(markerLastResult);if(isAndroid()&&window.Android.saveFile){var saved=window.Android.saveFile('tikuvcad-marker.svg','image/svg+xml',svg);if(saved.indexOf('ERROR:')===0)throw Error(saved); }else{var blob=new Blob([svg],{type:'image/svg+xml;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='tikuvcad-marker.svg';a.click();setTimeout(function(){URL.revokeObjectURL(url);},1000);}$('nestEditStatus').textContent='Marker SVG fayli eksport qilindi. Chop etishda 100% / 1:1 masshtabni tanlang.';}catch(e){$('nestEditStatus').textContent='Eksport xatosi: '+e.message;}});
 $('nestExportDxf').addEventListener('click',function(){try{if(!markerLastResult)throw Error('Avval marker hisoblang');var dxf=N.exportMarkerDxf(markerLastResult);if(isAndroid()&&window.Android.saveFile){var saved=window.Android.saveFile('tikuvcad-marker-mm.dxf','application/dxf',dxf);if(saved.indexOf('ERROR:')===0)throw Error(saved);}else{var blob=new Blob([dxf],{type:'application/dxf'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='tikuvcad-marker-mm.dxf';a.click();setTimeout(function(){URL.revokeObjectURL(url);},1000);}$('nestEditStatus').textContent='Marker DXF R2000 eksport qilindi · mm · MATO/KONTUR/YORLIQ qatlamlari.';}catch(e){$('nestEditStatus').textContent='DXF eksport xatosi: '+e.message;}});
 var Q=window.TikuvCADQuality;if(Q&&$('cadQualityCheck'))$('cadQualityCheck').addEventListener('click',function(){try{var items=window.TikuvCADCAD.getItems(),r=Q.audit(items,window.TikuvCADGeometry);var box=$('cadQualityResult');box.innerHTML='<b>'+ (r.ready?'TEKSHIRUVDAN O‘TDI':'KAMCHILIKLAR TOPILDI')+'</b><p>Detallar: '+r.pieces+' · Yopiq konturlar: '+r.closed+' · Ochiq chiziqlar: '+r.open+' · Jami maydon: '+r.totalArea.toFixed(1)+' mm²</p>'+r.checks.map(function(x){return '<p>'+(x.level==='error'?'❌':x.level==='warning'?'⚠️':'✓')+' '+x.message+'</p>';}).join('');}catch(e){$('cadQualityResult').textContent='Tekshiruv xatosi: '+e.message;}});var N=window.TikuvCADNesting;if(N&&$('nestRun'))$('nestRun').addEventListener('click',function(){try{var pieces=JSON.parse($('nestPieces').value);var r=N.nest(pieces,Number($('nestWidth').value),{gap:Number($('nestGap').value),step:Number($('nestStep').value),angleStep:Number($('nestAngleStep').value)});markerLastResult=JSON.parse(JSON.stringify(r));markerOriginal=JSON.parse(JSON.stringify(r));markerRender();$('nestEditStatus').textContent='Marker tayyor. Detalni surib joyini o‘zgartiring.';$('nestResult').innerHTML='<b>Joylashtirilgan detallar: '+r.pieceCount+'</b><br>Mato uzunligi: '+r.length.toFixed(1)+' mm<br>Foydalanish: '+r.utilization.toFixed(1)+'% · Chiqit: '+r.waste.toFixed(1)+'%<br>Burilish qadami: '+r.rotationStep+'° · Sinov burchaklari: '+r.rotationAnglesTried.join('°, ')+'° · Tekshiruvlar: '+r.candidateChecks+'<br>'+r.placements.map(function(p){return p.name+': X '+p.x.toFixed(1)+' · Y '+p.y.toFixed(1)+' · '+p.rotation+'°';}).join('<br>')+'<p class="hint">'+r.method+'</p>';}catch(e){$('nestResult').textContent='Marker xatosi: '+e.message;}});
 $('sleeveCurveAudit').addEventListener('click',function(){try{
  var base=JSON.parse($('sleeveCurveBase').value),pairs=JSON.parse($('sleeveCurvePairs').value),sizes=JSON.parse($('sleeveCurveSizes').value),tol=Number($('sleeveCurveTolerance').value);
  var results=P.gradeAndCheckSeams(pairs,base,sizes,tol),box=$('sleeveCurveResult');
  var passed=results.reduce(function(n,r){return n+r.seams.filter(function(s){return s.match;}).length;},0),total=results.reduce(function(n,r){return n+r.seams.length;},0);
  box.innerHTML='<b>'+passed+'/'+total+' chok jufti ruxsat ichida · '+results.filter(function(r){return r.passed;}).length+'/'+results.length+' razmer to‘liq mos</b>'+results.map(function(r){return '<p><b>'+r.name+'</b> · '+(r.passed?'MOS':'TEKSHIRISH KERAK')+'<br>'+r.seams.map(function(s){return s.name+': qo‘ltiq '+s.firstLength.toFixed(2)+' mm / yeng '+s.secondLength.toFixed(2)+' mm · umumiy farq '+s.difference.toFixed(2)+' mm · '+(s.match?'MOS':'RUXSATDAN TASHQARI')+(s.segmentCountMismatch?'<br><b>Ogohlantirish:</b> segmentlar soni mos emas.':'')+'<br>'+s.segmentDetails.map(function(d){return d.comparable?'  Segment '+d.index+': '+d.firstLength.toFixed(2)+' / '+d.secondLength.toFixed(2)+' mm · farq '+d.difference.toFixed(2)+' mm':'  Segment '+d.index+': mos segment yo‘q';}).join('<br>');}).join('<br>')+'</p>';}).join('');
 }catch(e){$('sleeveCurveResult').textContent='Egri chok tekshiruvi xatosi: '+e.message;}});
 $('sleeveFitAudit').addEventListener('click',function(){try{
  var sizes=JSON.parse($('sleeveFitSizes').value),tol=Number($('sleeveFitTolerance').value);
  var results=TC.debug.auditSleeveFitSeries(sizes,tol),box=$('sleeveFitAuditResult');
  box.innerHTML='<b>'+results.filter(function(x){return x.passed;}).length+'/'+results.length+' razmer matematik tekshiruvdan o‘tdi</b>'+results.map(function(x){return '<p><b>'+x.name+'</b> · '+(x.passed?'MOS':'MOS EMAS')+'<br>Old: qo‘ltiq '+x.frontArmhole.toFixed(2)+' sm / yeng '+x.frontCap.toFixed(2)+' sm · farq '+x.frontDifference.toFixed(3)+' sm<br>Orqa: qo‘ltiq '+x.backArmhole.toFixed(2)+' sm / yeng '+x.backCap.toFixed(2)+' sm · farq '+x.backDifference.toFixed(3)+' sm<br>Yig‘im: old '+x.frontEase.toFixed(2)+' sm · orqa '+x.backEase.toFixed(2)+' sm</p>';}).join('');
 }catch(e){$('sleeveFitAuditResult').textContent='Yeng tekshiruvi xatosi: '+e.message;}});
 $('prodOperationCalc').addEventListener('click',function(){try{
  var operations=rows('prodOperations').map(function(line,index){var a=line.split(',').map(function(x){return x.trim();});if(a.length!==3)throw Error((index+1)+'-qator: nomi, mashina, daqiqa — 3 ta ustun kerak');return{name:a[0],machine:a[1],minutes:Number(a[2]),sequence:index+1};});
  var r=P.operationCard(operations,Number($('prodOrder').value));
  var lines=['TEXNOLOGIK OPERATSIYA KARTASI','Buyurtma: '+r.orderQuantity+' dona','Bir dona tikish vaqti: '+r.minutesPerPiece.toFixed(2)+' daqiqa','Buyurtma uchun jami: '+r.totalMinutes.toFixed(1)+' daqiqa ('+r.totalHours.toFixed(2)+' soat)','Nazariy unumdorlik: '+r.estimatedPiecesPerHour.toFixed(1)+' dona/soat',''];
  r.operations.forEach(function(x){lines.push(x.sequence+'. '+x.name+' | '+x.machine+' | '+x.minutesPerPiece.toFixed(2)+' daq/dona | jami '+x.totalMinutes.toFixed(1)+' daq');});
  $('prodOperationResult').textContent=lines.join('\n');
 }catch(e){$('prodOperationResult').textContent='Texnologik karta xatosi: '+e.message;}});
}

function aiChatMessage(text,role){var log=$('aiChatLog');if(!log)return;var el=document.createElement('div');el.className='ai-msg '+role;el.textContent=text;log.appendChild(el);log.scrollTop=log.scrollHeight;}
function aiSetStatus(text,online){var el=$('aiConnectionStatus');if(!el)return;el.textContent=text;el.classList.toggle('online',!!online);}
function applyOversize48ToPattern(){state.type='ayol';state.m={Sg:48,St:40,Sb:52,Boyin:19,Shp:13,Shg:18.5,KokrakKengligi:17.5,Dts:40,Dtp:43,Bal:19,Otir:28,Uzunlik:65,Yeng:60,Bilak:9,YuqoriQol:16,YuqoriQolQoshimcha:2,YengYigimOld:0,YengYigimOrqa:0,YengTirsakVitochka:0,YoqaK:4.5,ManjB:6,Tugma:2.5};state.pat='oversize';document.querySelectorAll('#typeChips .chip').forEach(function(c){c.classList.toggle('active',c.dataset.type==='ayol');});document.querySelectorAll('#patternChips .chip').forEach(function(c){c.classList.toggle('active',c.dataset.pat==='oversize');});renderFields();draw();save();document.querySelector('.tab[data-view="pattern"]').click();toast('48 oversize namunaviy o‘lchovlari yuklandi');}
function normalizeAiEndpoint(value){
 var u=new URL(value);u.hash='';u.search='';
 var p=u.pathname.replace(/\/+$/,'');
 if(!p||p==='/')p='/api/tikuvcad/assistant';
 else if(p.endsWith('/api/tikuvcad/yordamchi'))p=p.slice(0,-'/yordamchi'.length)+'/assistant';
 else if(p.endsWith('/api/tikuvcad/assistant')){}
 else if(p.endsWith('/api/tikuvcad'))p+='/assistant';
 else if(p.endsWith('/yordamchi'))p=p.slice(0,-'/yordamchi'.length)+'/assistant';
 else if(!p.endsWith('/assistant'))p='/api/tikuvcad/assistant';
 return u.origin+p;
}
function initAIChat(){if(!$('aiSend'))return;try{$('aiEndpoint').value=localStorage.getItem('tc.ai.endpoint')||'https://andoza-tayyorlash.onrender.com/api/tikuvcad/assistant';$('aiAppToken').value='';}catch(e){}$('aiEndpoint').addEventListener('change',function(){try{var v=normalizeAiEndpoint($('aiEndpoint').value.trim());$('aiEndpoint').value=v;localStorage.setItem('tc.ai.endpoint',v);}catch(e){aiSetStatus('Manzil noto‘g‘ri',false);}});$('aiAppToken').addEventListener('change',function(){/* App token is intentionally session-only; never persist it in WebView storage. */});
 $('aiSend').addEventListener('click',async function(){var message=$('aiPrompt').value.trim();if(!message){toast('Avval buyruq yozing');return;}var endpoint='',token=$('aiAppToken').value.trim();try{endpoint=normalizeAiEndpoint($('aiEndpoint').value.trim());$('aiEndpoint').value=endpoint;localStorage.setItem('tc.ai.endpoint',endpoint);}catch(e){aiChatMessage('Server manzili noto‘g‘ri. Masalan: https://andoza-tayyorlash.onrender.com','assistant');return;}aiChatMessage(message,'user');$('aiPrompt').value='';if(!endpoint){aiChatMessage('AI server manzili kiritilmagan. Hozircha “48 oversize namunaviy chizmasi” tugmasi mavjud Pattern Engine chizmasini ishga tushiradi. ChatGPT ulanishi uchun server manzili va token kerak.','assistant');return;}if(!token){aiSetStatus('Token kiritilmagan',false);aiChatMessage('Ilova ulanish tokeni kiritilmagan. Render dagi APP_API_TOKEN qiymatini shu maydonga kiriting. Token xavfsizlik uchun ilovada saqlanmaydi, ilova qayta ochilganda qayta kiritish kerak.','assistant');return;}$('aiSend').disabled=true;$('aiSend').textContent='Yuborilmoqda…';aiSetStatus('Ulanmoqda…',false);try{var response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token,'X-TikuvCAD-Model':$('aiModel').value},body:JSON.stringify({message:message,context:{type:state.type,pattern:state.pat,measurements:state.m,appVersion:'0.53.6-stage76'},model:$('aiModel').value})});var data=await response.json();if(!response.ok)throw Error(data.error||('Server xatosi: '+response.status));aiChatMessage(data.reply||'AI javob qaytarmadi.','assistant');aiSetStatus('Server ulandi',true);var action=$('aiPatternAction');if(data.action==='apply_oversize48'||data.action==='build_pattern'){if(data.action==='build_pattern'&&data.action_reason==='shirt'&&state.type!=='erkak')setType('erkak');action.hidden=false;action.dataset.patternKey=data.action==='apply_oversize48'?'oversize':String(data.action_reason||'');$('aiPatternActionText').textContent=data.action==='apply_oversize48'?'48 oversize namunaviy konstruksiyani CADga joylash.':(action.dataset.patternKey==='shirt'?'Erkaklar klassik ko‘ylagi: namunaviy erkaklar o‘lchovlarini tekshiring yoki o‘zingiznikiga almashtiring, so‘ng CADga hisoblang.':'Pattern Engine: '+action.dataset.patternKey+' andozasini joriy o‘lchovlar bilan CADga chizish.');}else{action.hidden=true;}}catch(e){aiSetStatus('Ulanish xatosi',false);aiChatMessage('Ulanishda xato: '+e.message+'\nServer manzili, internet va APP_API_TOKEN sozlamalarini tekshiring.','assistant');}finally{$('aiSend').disabled=false;$('aiSend').textContent='AI ga yuborish';}});
 $('aiPrompt').addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('aiSend').click();}});
 $('aiQuickOversize').addEventListener('click',function(){aiChatMessage('48-razmer oversize shkolniy kofta namunaviy andozasini tayyorla.','user');aiChatMessage('Mavjud Pattern Engine ichida 48-razmer oversize kofta konstruksiyasi bor. Bu kattalar 48 razmeri uchun sinov andozasi; tanaga mosligi va erkinlik qo‘shimchalari bichishdan oldin tasdiqlanishi shart.','assistant');$('aiPatternAction').hidden=false;$('aiPatternActionText').textContent='48 oversize namunaviy konstruksiyani hisoblash va CAD oynasiga joylash.';});
 $('aiApplyPattern').addEventListener('click',function(){try{var key=$('aiPatternAction').dataset.patternKey||'oversize';var result;if(key==='oversize'){applyOversize48ToPattern();result={svg:svgString(),name:'48 Oversize kofta'};}else{if(!window.TC||!window.TC.NAMES[key])throw Error('Pattern Engine moduli mavjud emas: '+key);result=window.TC.buildSVG(key,state.m);}if(!result.svg)throw Error('Andoza SVG hosil bo‘lmadi');window.TikuvCADCAD.importPatternSvg(result.svg,result.name||key);document.querySelector('.tab[data-view="cad"]').click();$('aiPatternAction').hidden=true;aiChatMessage('Andoza CAD oynasiga joylandi. Bu hisoblangan boshlang‘ich konstruktsiya; chok tutashuvlari va maketni tekshirmasdan bichmang.','assistant');}catch(e){aiChatMessage('Andozani CADga yuborib bo‘lmadi: '+e.message,'assistant');}});
 $('aiClearChat').addEventListener('click',function(){if(!window.confirm('Suhbatdagi barcha xabarlar tozalansinmi?'))return;$('aiChatLog').innerHTML='';$('aiPatternAction').hidden=true;aiChatMessage('Yangi suhbat boshlandi. Model va razmerni yozing.','assistant');});
 document.querySelectorAll('[data-ai-prompt]').forEach(function(b){b.addEventListener('click',function(){$('aiPrompt').value=b.dataset.aiPrompt;$('aiPrompt').focus();});});
 $('aiExpandChat').addEventListener('click',function(){var on=$('v-ai').querySelector('.ai-chat-card').classList.toggle('ai-expanded');this.setAttribute('aria-pressed',String(on));this.textContent=on?'⤢ Oddiy ko‘rinish':'⛶ Kengaytirish';});
 $('aiPrompt').addEventListener('input',function(){this.style.height='auto';this.style.height=Math.min(this.scrollHeight,150)+'px';});
}

function initGarmentProductionEngine(){
 var run=$('garmentRunGrade'),out=$('garmentGradeResult');
 if(!run||!out)return;
 function esc(v){return String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
 function mm(v,fallback){var n=Number(v);return Number.isFinite(n)&&n>0?n*fallback:undefined;}
 run.addEventListener('click',function(){
  try{
   var E=window.TikuvCADClassicOversize;
   if(!E||typeof E.buildSizeSeries!=='function')throw Error('Garment Detail Engine yuklanmagan');
   var m=state.m||TC.DEFAULTS.ayol;
   var base={
    bust:mm(m.Sg,20)||960,waist:mm(m.St,20)||800,hip:mm(m.Sb,20)||1040,
    bustEase:200,waistEase:160,hipEase:160,
    shoulder:mm(m.Shp,10)||130,shoulderDrop:35,armDepth:mm(m.Bal,10)||230,
    frontWaistLength:mm(m.Dtp,10)||430,backWaistLength:mm(m.Dts,10)||400,
    length:mm(m.Uzunlik,10)||650,sleeveLength:mm(m.Yeng,10)||600,
    upperArm:mm(m.YuqoriQol,20)||320,upperArmEase:mm(m.YuqoriQolQoshimcha,10)||20,
    wrist:mm(m.Bilak,20)||180,wristEase:20,
    neckWidth:Math.max(55,Math.min(95,(Number(m.Boyin)||18)*4.2)),
    frontNeckDepth:85,backNeckDepth:22,standHeight:35,
    collarWidth:65,cuffFinished:mm(m.ManjB,10)||60,
    buttonOverlap:mm(m.Tugma,10)||25,seam:10,hem:30
   };
   var sizes=E.buildSizeSeries(base,{sizes:['42','44','46','48','50','52','54']});
   var allPass=sizes.every(function(s){return s.report.fitChecks&&s.report.fitChecks.passed;});
   var html='<p><b>7 razmer qayta konstruksiya qilindi.</b> Bazaviy o‘lchovlar mm da; joriy kiritilgan o‘lchovlardan olindi.</p>';
   html+='<div class="table-wrap"><table><thead><tr><th>Razmer</th><th>Ko‘krak</th><th>Old/orqa yon chok</th><th>Yoqa</th><th>Manjet</th><th>Offset</th><th>Holat</th></tr></thead><tbody>';
   sizes.forEach(function(s){
    var r=s.report,f=r.fitChecks||{},ok=!!f.passed;
    html+='<tr><td><b>'+esc(s.sizeName)+'</b></td><td>'+r.baseMeasurements.bust+' mm</td><td>'+r.sideSeams.difference.toFixed(1)+' mm</td><td>'+r.collar.standToFallDifference.toFixed(1)+' mm</td><td>'+r.wrist.difference.toFixed(1)+' mm</td><td>'+(f.offsetStable?'OK':'Tekshir')+'</td><td>'+(ok?'Matematik tekshiruvdan o‘tdi':'Ogohlantirish')+'</td></tr>';
   });
   html+='</tbody></table></div>';
   html+='<h4>CADga yuboriladigan razmer</h4><div class="row wrap"><select id="garmentCadSize" aria-label="CADga yuboriladigan razmer">'+sizes.map(function(s){return '<option value="'+esc(s.sizeName)+'" '+(s.sizeName==='48'?'selected':'')+'>'+esc(s.sizeName)+' razmer</option>';}).join('')+'</select><button class="btn primary" id="garmentSendCad">Tanlangan razmerni CADga yubor</button></div>';
   html+='<h4>Har bir razmerdagi detallar</h4>';
   sizes.forEach(function(s){
    html+='<details><summary>'+esc(s.sizeName)+' razmer · '+s.report.pieceDimensions.length+' detal</summary><ul>';
    s.report.pieceDimensions.forEach(function(p){html+='<li>'+esc(p.name)+' — '+p.width.toFixed(1)+' × '+p.height.toFixed(1)+' mm · '+p.quantity+' dona · chok '+p.seamAllowance+' mm</li>';});
    html+='</ul><p>'+s.report.warnings.map(esc).join('<br>')+'</p></details>';
   });
   html+='<p><b>Natija:</b> '+(allPass?'Barcha matematik fit-checklar o‘tdi.':'Kamida bitta fit-check ogohlantirish berdi.')+'</p>';
   html+='<p class="hint">Bu 42–54 sinov gradatsiyasi: 48 bazadan har ikki razmerda tana aylanalari ±40 mm o‘zgaradi. Ishlab chiqarishdan oldin korxona razmer jadvali, maket va tikuv sinovi bilan tasdiqlang.</p>';
   out.innerHTML=html;
   out.dataset.result=JSON.stringify(sizes.map(function(s){return{name:s.sizeName,measurements:s.sizeMeasurements,fitChecks:s.report.fitChecks,pieces:s.report.pieceDimensions,warnings:s.report.warnings};}));
   var send=$('garmentSendCad');
   if(send)send.addEventListener('click',function(){
    try{
     var selected=sizes.filter(function(s){return s.sizeName===$('garmentCadSize').value;})[0];
     if(!selected)throw Error('Razmer tanlanmadi');
     var sh=selected.sheet,svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+(sh.x2-sh.x1)+'cm" height="'+(sh.y2-sh.y1)+'cm" viewBox="'+sh.x1+' '+sh.y1+' '+(sh.x2-sh.x1)+' '+(sh.y2-sh.y1)+'"><style>.edge{fill:none;stroke:#111;stroke-width:.25}.seam{fill:none;stroke:#2563eb;stroke-width:.18;stroke-dasharray:1 .6}.grain{stroke:#15803d;stroke-width:.25}.fold{stroke:#9333ea;stroke-width:.25;stroke-dasharray:1 .5}.center-front{stroke:#64748b;stroke-width:.2;stroke-dasharray:1 .5}.buttonhole{stroke:#dc2626;stroke-width:.25}.panel{font:4px sans-serif;fill:#111}.lbl{font:2px sans-serif;fill:#555}</style>'+sh.p.join('')+sh.t.join('')+'</svg>';
     window.TikuvCADCAD.importPatternSvg(svg,'TikuvCAD '+selected.sizeName+' razmer — barcha detallar');
     document.querySelector('.tab[data-view="cad"]').click();
     toast(selected.sizeName+' razmerning barcha detali CADga yuborildi');
    }catch(err){out.textContent='CADga yuborish xatosi: '+err.message;}
   });
   var save=$('garmentSaveReport');if(save)save.disabled=false;
  }catch(e){out.textContent='Hisoblash xatosi: '+e.message;var save=$('garmentSaveReport');if(save)save.disabled=true;}
 });
 var save=$('garmentSaveReport');
 if(save)save.addEventListener('click',function(){
  try{var data=out.dataset.result;if(!data)throw Error('Avval 7 razmerni hisoblang');var blob=new Blob([JSON.stringify(JSON.parse(data),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='tikuvcad-shirt-42-54-production-report.json';a.click();setTimeout(function(){URL.revokeObjectURL(url);},1000);}
  catch(e){out.textContent='Hisobotni saqlash xatosi: '+e.message;}
 });
}

function init(){
if(!load())state.m=Object.assign({},TC.DEFAULTS.ayol);
document.querySelectorAll('#typeChips .chip').forEach(function(c){c.addEventListener('click',function(){setType(c.dataset.type);});c.classList.toggle('active',c.dataset.type===state.type);});
document.querySelectorAll('#patternChips .chip').forEach(function(c){c.classList.toggle('active',c.dataset.pat===state.pat);c.addEventListener('click',function(){state.pat=c.dataset.pat;document.querySelectorAll('#patternChips .chip').forEach(function(x){x.classList.toggle('active',x===c);});draw();save();});});
document.querySelectorAll('.tab').forEach(function(t){t.addEventListener('click',function(){document.querySelectorAll('.tab').forEach(function(x){x.classList.toggle('active',x===t);});document.querySelectorAll('.view').forEach(function(v){v.classList.remove('active');});var v=$('v-'+t.dataset.view);if(v)v.classList.add('active');window.scrollTo(0,0);});});
$('zoomIn').addEventListener('click',function(){zoom=Math.min(3,zoom+.25);applyZoom();});$('zoomOut').addEventListener('click',function(){zoom=Math.max(1,zoom-.25);applyZoom();});$('zoomFit').addEventListener('click',function(){zoom=1;applyZoom();});
$('btnReset').addEventListener('click',function(){state.m=Object.assign({},TC.DEFAULTS[state.type]);renderFields();draw();save();toast('Namuna o‘lchovlari tiklandi — ishlab chiqarishdan oldin tekshiring');});
$('btnOversize48').addEventListener('click',applyOversize48ToPattern);
$('btnToPattern').addEventListener('click',function(){document.querySelector('.tab[data-view="pattern"]').click();});
$('btnSvg').addEventListener('click',saveSvg);$('cadImportPattern').addEventListener('click',function(){try{var s=svgString();if(!s)throw Error('Avval andozani chizing');window.TikuvCADCAD.importPatternSvg(s,TC.NAMES[state.pat]||state.pat);document.querySelector('.tab[data-view="cad"]').click();}catch(e){toast('CADga olish xatosi: '+e.message);}});$('btnPdf').addEventListener('click',printPdf);$('btnSharePat').addEventListener('click',sharePat);$('btnNativeShare').addEventListener('click',sharePat);
$('btnTg').addEventListener('click',function(){openUrl(tg(digits()));});$('btnWa').addEventListener('click',function(){openUrl(wa(digits()));});
$('btnWaPhone').addEventListener('click',function(){if(!digits()){toast('Avval telefon raqamini kiriting');return;}openUrl(wa(digits()));});
$('btnTgPhone').addEventListener('click',function(){if(!digits()){toast('Avval telefon raqamini kiriting');return;}openUrl(tg(digits()));});
$('btnCopy').addEventListener('click',function(){copy(renderSummary());});$('btnHelp').addEventListener('click',function(){$('modal').classList.add('on');});$('btnCloseModal').addEventListener('click',function(){$('modal').classList.remove('on');});$('modal').addEventListener('click',function(e){if(e.target===$('modal'))$('modal').classList.remove('on');});
renderAI();renderFields();renderMeasurementDictionary();initProductionPanel();initGarmentProductionEngine();initAIChat();draw();$('typeHint').textContent='Ayollar uchun namuna o‘lchovlari. Ishlatishdan oldin tanadan o‘lchab, qiymatlarni kiriting.';
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
