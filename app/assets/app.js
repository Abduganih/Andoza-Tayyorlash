/* TikuvCAD — ilova mantigʻi */
(function(){
'use strict';
var AI=[
{n:'ChatGPT',d:'OpenAI · bepul rejim',u:'https://chat.openai.com',c:'#10a37f',i:'◍'},
{n:'Gemini',d:'Google · bepul rejim',u:'https://gemini.google.com',c:'#1a73e8',i:'✦'},
{n:'Claude',d:'Anthropic · bepul rejim',u:'https://claude.ai',c:'#c96442',i:'✳'},
{n:'Meta AI',d:'Llama · bepul',u:'https://www.meta.ai',c:'#0866ff',i:'∞'},
{n:'Microsoft Copilot',d:'GPT asosida · bepul',u:'https://copilot.microsoft.com',c:'#0b7fd4',i:'◈'},
{n:'DeepSeek',d:'Bepul, cheklovsiz',u:'https://chat.deepseek.com',c:'#4d6bfe',i:'⌘'},
{n:'Grok',d:'xAI · bepul',u:'https://grok.com',c:'#111827',i:'✕'},
{n:'Perplexity',d:'Manba bilan javob',u:'https://www.perplexity.ai',c:'#20808d',i:'❋'}];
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
function renderFields(){var box=$('fields');box.innerHTML='';TC.FIELDS.forEach(function(f){var l=document.createElement('label');l.className='fl';l.innerHTML='<span>'+f[1]+' <i class="unit">('+f[2]+')</i></span><input type="number" step="0.1" min="0" inputmode="decimal" data-k="'+f[0]+'" value="'+state.m[f[0]]+'">';box.appendChild(l);});box.querySelectorAll('input').forEach(function(inp){inp.addEventListener('input',function(){var v=inp.value.trim()===''?NaN:Number(inp.value),candidate=Object.assign({},state.m);if(Number.isFinite(v))candidate[inp.dataset.k]=v;var check=TC.validateMeasurements(candidate);if(!Number.isFinite(v)||!check.ok){inp.setAttribute('aria-invalid','true');$('patInfo').textContent=!Number.isFinite(v)?'O‘lchovga son kiriting':check.errors.join(' · ');return;}inp.removeAttribute('aria-invalid');state.m=candidate;draw();save();});});}
function setType(t){state.type=t;state.m=Object.assign({},TC.DEFAULTS[t]);document.querySelectorAll('#typeChips .chip').forEach(function(c){c.classList.toggle('active',c.dataset.type===t);});var hint={ayol:'Ayollar uchun namuna o‘lchovlari. Ishlatishdan oldin tanadan o‘lchab, qiymatlarni kiriting.',erkak:'Erkaklar uchun namuna o‘lchovlari. Ishlatishdan oldin tanadan o‘lchab, qiymatlarni kiriting.',qiz:'Qizlar uchun namuna o‘lchovlari. Yoshning o‘zi razmerni belgilamaydi.',bola:'Bolalar uchun namuna o‘lchovlari. Yoshning o‘zi razmerni belgilamaydi.'};$('typeHint').textContent=hint[t]||'';renderFields();draw();save();}
function applyZoom(){var svg=svgMarkup(),label=$('zoomLabel');if(svg)svg.style.width=(zoom*100)+'%';if(label)label.textContent=Math.round(zoom*100)+'%';}
function renderSleeveFit(){
 var box=$('sleeveFitReport');if(!box)return;
 try{
  var rd=function(v){return Math.round(v*100)/100;},html='';
  if(state.pat==='libos'||state.pat==='yeng'){
   var f=TC.debug.sleeveFitInfo(state.m);
   html+='<h4>Yeng va qo‘l o‘mizi</h4><div class="grid"><div><b>Old qo‘l o‘mizi</b><br>'+rd(f.frontArmhole)+' sm</div><div><b>Orqa qo‘l o‘mizi</b><br>'+rd(f.backArmhole)+' sm</div><div><b>Old yeng boshi</b><br>'+rd(f.sleeveCapLeft)+' sm</div><div><b>Orqa yeng boshi</b><br>'+rd(f.sleeveCapRight)+' sm</div><div><b>Jami qo‘l o‘mizi</b><br>'+rd(f.totalArmhole)+' sm</div><div><b>Jami yeng boshi</b><br>'+rd(f.sleeveCap)+' sm</div></div><p>Old yeng yig‘imi: '+rd(f.frontEase)+' sm · Orqa yeng yig‘imi: '+rd(f.backEase)+' sm · Yuqori qo‘l erkinligi: '+rd(state.m.YuqoriQolQoshimcha)+' sm</p><p class="hint">'+f.warning+'</p>';
  }
  if(state.pat==='libos'||state.pat==='yoqa'){
   var n=TC.debug.neckFitInfo(state.m);
   html+='<h4>Yoqa o‘mizi</h4><div class="grid"><div><b>Old bo‘yin</b><br>'+rd(n.frontHalf)+' sm</div><div><b>Orqa bo‘yin</b><br>'+rd(n.backHalf)+' sm</div><div><b>Andoza yarim o‘mizi</b><br>'+rd(n.halfPatternTotal)+' sm</div><div><b>To‘liq hisob</b><br>'+rd(n.fullNeckline)+' sm</div></div><p class="hint">'+n.warning+'</p>';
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
function renderSummary(){var m=state.m,txt='TIKUVCAD — '+(TC.NAMES[state.pat]||'')+'\n';txt+='Guruh: '+state.type+'\n------------------------------\n';TC.FIELDS.forEach(function(f){if(m[f[0]]!==undefined)txt+=f[1]+' ('+f[2]+'): '+m[f[0]]+' sm\n';});txt+='------------------------------\n';if(state.pat==='yoqa'&&TC.debug){var ni=TC.debug.neckInfo(m),rd=function(v){return Math.round(v*10)/10;};txt+='Boʻyin choki (andoza): '+rd(ni.total)+' sm\n';txt+='Stoyka choki (yarim): '+rd(ni.half+(m.Tugma||0))+' sm\n';txt+='Manjet uzunligi: '+rd(2*m.Bilak+2+(m.Tugma||0))+' sm\n';}txt+='------------------------------\n'+(TC.NOTES[state.pat]||'');var el=$('summary');if(el)el.textContent=txt;return txt;}
function svgMarkup(){return $('canvas').querySelector('svg');}
function svgString(){var s=svgMarkup();return s?new XMLSerializer().serializeToString(s):'';}
function fileName(){return 'tikuvcad-'+state.pat+'-'+state.type+'.svg';}
function saveSvg(){var str=svgString();if(!str){toast('Chizma topilmadi');return;}if(isAndroid()&&window.Android.saveSvg){var p=window.Android.saveSvg(str,fileName());toast(p?'Saqlandi: '+p:'Saqlash imkoni boʻlmadi');return;}var blob=new Blob([str],{type:'image/svg+xml'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fileName();document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},1500);toast('SVG yuklab olindi');}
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
function renderAI(){var box=$('aiList');box.innerHTML=AI.map(function(a,i){return '<div class="ai"><div class="av" style="background:'+a.c+'">'+a.i+'</div><div class="txt"><b>'+a.n+'</b><span>'+a.d+'</span></div><button data-i="'+i+'">Ochish</button></div>';}).join('');box.querySelectorAll('button').forEach(function(b){b.addEventListener('click',function(){openUrl(AI[+b.dataset.i].u);});});}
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
 $('prodGradeCalc').addEventListener('click',function(){try{var base=JSON.parse($('gradeBase').value),rules=JSON.parse($('gradeRules').value),steps=$('gradeSteps').value.split(',').map(function(x){return Number(x.trim());});if(!Array.isArray(base)||!Array.isArray(rules)||base.length!==rules.length)throw Error('Nuqtalar va qoidalar soni teng bo‘lsin');var r=P.gradeSeries(base,rules,steps);$('prodGradeResult').innerHTML='<div class="table-wrap"><table><thead><tr><th>Razmer qadami</th><th>Nuqta</th><th>X (mm)</th><th>Y (mm)</th></tr></thead><tbody>'+r.map(function(size){return size.points.map(function(p,i){return '<tr><td>'+(i===0?size.step:'')+'</td><td>'+(i+1)+'</td><td>'+p.x.toFixed(1)+'</td><td>'+p.y.toFixed(1)+'</td></tr>';}).join('');}).join('')+'</tbody></table></div><p>'+r.length+' ta razmer hisoblandi. Har bir qadam bazaviy andoza nuqtalariga qo‘llandi.</p>';}catch(e){$('prodGradeResult').textContent='Gradatsiya xatosi: '+e.message;}});
 $('prodBatchCalc').addEventListener('click',function(){try{var r=P.cuttingBatches(Number($('prodOrder').value),Number($('prodBatch').value));$('prodBatchResult').innerHTML=r.map(function(x){return x.batch+'-partiya: '+x.quantity+' dona';}).join('<br>')+'<p>Jami: '+r.reduce(function(s,x){return s+x.quantity;},0)+' dona</p>';}catch(e){$('prodBatchResult').textContent=e.message;}});
 $('prodBomCalc').addEventListener('click',function(){try{var items=rows('prodMaterials').map(function(line){var a=line.split(',').map(function(x){return x.trim();});if(a.length<4||a.length>6)throw Error('Material qatori: nomi, sarf, birlik, chiqit %, narx, qoldiq — 4–6 ustun bo‘lsin');return{name:a[0],perUnit:Number(a[1]),unit:a[2],waste:Number(a[3]),unitCost:a[4]===''||a[4]===undefined?0:Number(a[4]),stock:a[5]===''||a[5]===undefined?undefined:Number(a[5])};});var r=P.billOfMaterials(items,Number($('prodOrder').value));$('prodBomResult').innerHTML=r.map(function(x){return '<b>'+x.name+'</b>: '+x.total.toFixed(2)+' '+x.unit+' + '+x.waste+'% chiqit = '+x.required.toFixed(2)+' '+x.unit+' · Xarajat: '+x.estimatedCost.toLocaleString('uz-UZ')+' so‘m'+(x.shortage===null?'':' · '+(x.shortage>0?'Yetishmaydi: '+x.shortage.toFixed(2)+' '+x.unit:'Ombor yetarli'));}).join('<br>')+'<p><b>Jami taxminiy material xarajati: '+r.reduce(function(s,x){return s+x.estimatedCost;},0).toLocaleString('uz-UZ')+' so‘m</b></p>';}catch(e){$('prodBomResult').textContent='Hisoblash xatosi: '+e.message;}});
 if($('nestFromCad'))$('nestFromCad').addEventListener('click',function(){try{var pieces=window.TikuvCADCAD.getClosedContours();if(!pieces.length)throw Error('CADda yopiq detal konturi topilmadi. Avval CAD oynasida detallarni chizing yoki import qiling.');$('nestPieces').value=JSON.stringify(pieces,null,2);document.querySelector('.tab[data-view="production"]').click();$('nestResult').textContent=pieces.length+' ta yopiq CAD detali markerga olindi. Miqdor va tanda yo‘nalishini tekshiring.';}catch(e){$('nestResult').textContent='CADdan olish xatosi: '+e.message;}});
 var Q=window.TikuvCADQuality;if(Q&&$('cadQualityCheck'))$('cadQualityCheck').addEventListener('click',function(){try{var items=window.TikuvCADCAD.getItems(),r=Q.audit(items,window.TikuvCADGeometry);var box=$('cadQualityResult');box.innerHTML='<b>'+ (r.ready?'TEKSHIRUVDAN O‘TDI':'KAMCHILIKLAR TOPILDI')+'</b><p>Detallar: '+r.pieces+' · Yopiq konturlar: '+r.closed+' · Ochiq chiziqlar: '+r.open+' · Jami maydon: '+r.totalArea.toFixed(1)+' mm²</p>'+r.checks.map(function(x){return '<p>'+(x.level==='error'?'❌':x.level==='warning'?'⚠️':'✓')+' '+x.message+'</p>';}).join('');}catch(e){$('cadQualityResult').textContent='Tekshiruv xatosi: '+e.message;}});var N=window.TikuvCADNesting;if(N&&$('nestRun'))$('nestRun').addEventListener('click',function(){try{var pieces=JSON.parse($('nestPieces').value);var r=N.nest(pieces,Number($('nestWidth').value),{gap:Number($('nestGap').value),step:Number($('nestStep').value)});$('nestResult').innerHTML='<b>Joylashtirilgan detallar: '+r.pieceCount+'</b><br>Mato uzunligi: '+r.length.toFixed(1)+' mm<br>Foydalanish: '+r.utilization.toFixed(1)+'% · Chiqit: '+r.waste.toFixed(1)+'%<br>'+r.placements.map(function(p){return p.name+': X '+p.x.toFixed(1)+' · Y '+p.y.toFixed(1)+' · '+p.rotation+'°';}).join('<br>')+'<p class="hint">'+r.method+'</p>';}catch(e){$('nestResult').textContent='Marker xatosi: '+e.message;}});
 $('seamPairCheck').addEventListener('click',function(){try{
  var first=JSON.parse($('seamPairA').value),second=JSON.parse($('seamPairB').value);
  var r=P.compareSeams(first,second,Number($('seamPairTolerance').value));
  $('seamPairResult').innerHTML='<b>'+(r.match?'✓ MOS':'⚠ MOS EMAS')+'</b><br>1-chok: '+r.first.toFixed(2)+' mm<br>2-chok: '+r.second.toFixed(2)+' mm<br>Farq: '+r.difference.toFixed(2)+' mm<br>Ruxsat: '+r.tolerance.toFixed(2)+' mm<br>'+r.recommendation;
 }catch(e){$('seamPairResult').textContent='Chok tekshiruvi xatosi: '+e.message;}});
 $('prodMeasureReport').addEventListener('click',function(){try{
  var r=TC.measurementReport(state.m),out=[];
  out.push('<b>TANA O‘LCHOVLARI</b>');
  r.body.forEach(function(x){out.push(x.label+': '+x.value.toFixed(1)+' '+x.unit);});
  out.push('<br><b>CHOK VA EGri CHIZIQ NAZORATI</b>');
  r.checks.forEach(function(x){out.push(x.label+': old '+x.front.toFixed(2)+' · orqa '+x.back.toFixed(2)+(x.total===undefined?'':' · jami '+x.total.toFixed(2))+(x.difference===undefined?'':' · farq '+x.difference.toFixed(2))+' '+x.unit);});
  out.push('<br><b>OGOHLANTIRISHLAR</b>');
  r.warnings.forEach(function(x){out.push('⚠️ '+x);});
  out.push('<p class="hint">'+r.limitation+'</p>');
  $('prodMeasureReportResult').innerHTML=out.join('<br>');
 }catch(e){$('prodMeasureReportResult').textContent='Hisobot xatosi: '+e.message;}});
 $('prodOperationCalc').addEventListener('click',function(){try{
  var operations=rows('prodOperations').map(function(line,index){var a=line.split(',').map(function(x){return x.trim();});if(a.length!==3)throw Error((index+1)+'-qator: nomi, mashina, daqiqa — 3 ta ustun kerak');return{name:a[0],machine:a[1],minutes:Number(a[2]),sequence:index+1};});
  var r=P.operationCard(operations,Number($('prodOrder').value));
  var lines=['TEXNOLOGIK OPERATSIYA KARTASI','Buyurtma: '+r.orderQuantity+' dona','Bir dona tikish vaqti: '+r.minutesPerPiece.toFixed(2)+' daqiqa','Buyurtma uchun jami: '+r.totalMinutes.toFixed(1)+' daqiqa ('+r.totalHours.toFixed(2)+' soat)','Nazariy unumdorlik: '+r.estimatedPiecesPerHour.toFixed(1)+' dona/soat',''];
  r.operations.forEach(function(x){lines.push(x.sequence+'. '+x.name+' | '+x.machine+' | '+x.minutesPerPiece.toFixed(2)+' daq/dona | jami '+x.totalMinutes.toFixed(1)+' daq');});
  $('prodOperationResult').textContent=lines.join('\n');
 }catch(e){$('prodOperationResult').textContent='Texnologik karta xatosi: '+e.message;}});
}

function init(){
if(!load())state.m=Object.assign({},TC.DEFAULTS.ayol);
document.querySelectorAll('#typeChips .chip').forEach(function(c){c.addEventListener('click',function(){setType(c.dataset.type);});c.classList.toggle('active',c.dataset.type===state.type);});
document.querySelectorAll('#patternChips .chip').forEach(function(c){c.classList.toggle('active',c.dataset.pat===state.pat);c.addEventListener('click',function(){state.pat=c.dataset.pat;document.querySelectorAll('#patternChips .chip').forEach(function(x){x.classList.toggle('active',x===c);});draw();save();});});
document.querySelectorAll('.tab').forEach(function(t){t.addEventListener('click',function(){document.querySelectorAll('.tab').forEach(function(x){x.classList.toggle('active',x===t);});document.querySelectorAll('.view').forEach(function(v){v.classList.remove('active');});var v=$('v-'+t.dataset.view);if(v)v.classList.add('active');window.scrollTo(0,0);});});
$('zoomIn').addEventListener('click',function(){zoom=Math.min(3,zoom+.25);applyZoom();});$('zoomOut').addEventListener('click',function(){zoom=Math.max(1,zoom-.25);applyZoom();});$('zoomFit').addEventListener('click',function(){zoom=1;applyZoom();});
$('btnReset').addEventListener('click',function(){state.m=Object.assign({},TC.DEFAULTS[state.type]);renderFields();draw();save();toast('Namuna o‘lchovlari tiklandi — ishlab chiqarishdan oldin tekshiring');});
$('btnToPattern').addEventListener('click',function(){document.querySelector('.tab[data-view="pattern"]').click();});
$('btnSvg').addEventListener('click',saveSvg);$('cadImportPattern').addEventListener('click',function(){try{var s=svgString();if(!s)throw Error('Avval andozani chizing');window.TikuvCADCAD.importPatternSvg(s,TC.NAMES[state.pat]||state.pat);document.querySelector('.tab[data-view="cad"]').click();}catch(e){toast('CADga olish xatosi: '+e.message);}});$('btnPdf').addEventListener('click',printPdf);$('btnSharePat').addEventListener('click',sharePat);$('btnNativeShare').addEventListener('click',sharePat);
$('btnTg').addEventListener('click',function(){openUrl(tg(digits()));});$('btnWa').addEventListener('click',function(){openUrl(wa(digits()));});
$('btnWaPhone').addEventListener('click',function(){if(!digits()){toast('Avval telefon raqamini kiriting');return;}openUrl(wa(digits()));});
$('btnTgPhone').addEventListener('click',function(){if(!digits()){toast('Avval telefon raqamini kiriting');return;}openUrl(tg(digits()));});
$('btnCopy').addEventListener('click',function(){copy(renderSummary());});$('btnHelp').addEventListener('click',function(){$('modal').classList.add('on');});$('btnCloseModal').addEventListener('click',function(){$('modal').classList.remove('on');});$('modal').addEventListener('click',function(e){if(e.target===$('modal'))$('modal').classList.remove('on');});
renderAI();renderFields();renderMeasurementDictionary();initProductionPanel();draw();$('typeHint').textContent='Ayollar uchun namuna o‘lchovlari. Ishlatishdan oldin tanadan o‘lchab, qiymatlarni kiriting.';
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();