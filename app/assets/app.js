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
var state={type:'ayol',m:null,pat:'tunika'},zoom=1.5;
var $=function(id){return document.getElementById(id);};
function toast(t){var el=$('toast');el.textContent=t;el.classList.add('on');clearTimeout(el._t);el._t=setTimeout(function(){el.classList.remove('on');},2200);}
function isAndroid(){return typeof window.Android!=='undefined';}
function openUrl(u){if(isAndroid()&&window.Android.openUrl){window.Android.openUrl(u);return;}var w=window.open(u,'_blank','noopener');if(!w)location.href=u;}
function renderFields(){
 var box=$('fields');if(!box)return;
 if(!window.TC||!Array.isArray(TC.FIELDS)||!TC.FIELDS.length){box.innerHTML='<p class="field-error">O‘lchovlar ro‘yxati yuklanmadi. Ilovani qayta oching.</p>';return;}
 if(!state.m||typeof state.m!=='object')state.m=Object.assign({},TC.DEFAULTS[state.type]||TC.DEFAULTS.ayol);
 box.innerHTML='';
 TC.FIELDS.forEach(function(f){
  var value=state.m[f[0]];
  if(!Number.isFinite(Number(value))||Number(value)<=0)value=(TC.DEFAULTS[state.type]||TC.DEFAULTS.ayol)[f[0]];
  var l=document.createElement('label');l.className='fl';
  var title=document.createElement('span');title.textContent=f[1]+' ('+f[2]+')';
  var input=document.createElement('input');input.type='number';input.step='0.1';input.min='0.1';input.inputMode='decimal';input.dataset.k=f[0];input.value=String(value);
  l.appendChild(title);l.appendChild(input);box.appendChild(l);
  input.addEventListener('input',function(){
   var v=Number(input.value);
   if(input.value.trim()===''||!Number.isFinite(v)||v<=0){input.setCustomValidity('0 dan katta o‘lchov kiriting');return;}
   input.setCustomValidity('');state.m[f[0]]=v;draw();save();
  });
  input.addEventListener('change',function(){if(input.value.trim()===''||!Number.isFinite(Number(input.value))||Number(input.value)<=0){input.value=String(state.m[f[0]]);input.setCustomValidity('');}});
 });
 box.dataset.ready='true';
}
function setType(t){state.type=t;state.m=Object.assign({},TC.DEFAULTS[t]);document.querySelectorAll('#typeChips .chip').forEach(function(c){c.classList.toggle('active',c.dataset.type===t);});var hint={ayol:'Ayollar uchun 44–48 oʻlcham andozasi. Qiymatlarni oʻz oʻlchovingizga almashtiring.',erkak:'Erkaklar uchun 48–50 oʻlcham andozasi.',qiz:'7–12 yosh qizlar uchun andoza.',bola:'3–6 yosh bolalar uchun andoza.'};$('typeHint').textContent=hint[t]||'';renderFields();draw();save();}
function applyZoom(){var editor=window.TikuvCADEditor;if(editor&&editor.setZoom)editor.setZoom(zoom);var label=$('zoomLabel');if(label)label.textContent=Math.round(zoom*100)+'%';}
function draw(){if(window.TikuvCADEditor&&window.TikuvCADEditor.setDocumentKey)window.TikuvCADEditor.setDocumentKey(state.type+'-'+state.pat);var r=TC.buildSVG(state.pat,state.m);$('canvas').innerHTML=r.svg;var note=r.note||'';if(r.diagnostics){var d=r.diagnostics;if(d.cutList&&d.sizeMeasurements){note+='\n\nRAZMERLAR: '+d.sizes.join(', ')+'\nDETALLAR KESISH RO‘YXATI:\n'+d.cutList.map(function(p){return p.name+' — '+p.cut+' dona'+(p.fold?' (buklamada)':'');}).join('\n')+'\n48-razmer bazasi; boshqa razmerlar matematik gradatsiya.';}if(d.fitCheck){note+='\n\nYENG MOSLIGI (48): old qo‘ltiq '+d.fitCheck.frontArmholeCm+' sm; orqa qo‘ltiq '+d.fitCheck.backArmholeCm+' sm; jami '+d.fitCheck.totalArmholeCm+' sm; yeng boshi '+d.fitCheck.sleeveCapCm+' sm; erkinlik '+d.fitCheck.sleeveEaseCm+' sm. '+(d.fitCheck.withinTolerance?'Hisobiy moslik: 1 sm.':'DIQQAT: moslik toleransdan tashqarida.');}if(d.sideSeamCheck){note+='\nOld yon chok: '+d.sideSeamCheck.frontCm+' sm · orqa yon chok: '+d.sideSeamCheck.backCm+' sm · farq: '+d.sideSeamCheck.differenceMm+' mm · '+(d.sideSeamCheck.withinTolerance?'MOS':'MOS EMAS');}if(d.production){note+='\n\nISHLAB CHIQARISH: chok haqi '+d.production.allowanceCm+' sm · kesim konturi '+d.production.cutCount+' ta · kertik '+d.production.notchCount+' ta · tanda ipi '+d.production.grainCount+' ta.';}if(Number.isFinite(d.sleeveEaseCm)){note+='\n\nCHOK MOSLIGI NAZORATI\nQo‘ltiq o‘mizi: '+d.armholeTotalCm.toFixed(2)+' sm\nYeng boshi: '+d.sleeveCapCm.toFixed(2)+' sm\nYeng o‘tqazmasi: '+d.sleeveEaseCm.toFixed(2)+' sm\nBo‘yin o‘mizi: '+d.necklineHalfCm.toFixed(2)+' sm\nStoyka pastki choki: '+d.standSeamCm.toFixed(2)+' sm\nBo‘yin erkinligi: '+d.necklineEaseCm.toFixed(2)+' sm\nOld yon chok: '+d.frontSideSeamCm.toFixed(2)+' sm\nOrqa yon chok: '+d.backSideSeamCm.toFixed(2)+' sm\nYon chok farqi: '+(d.sideSeamDifferenceCm*10).toFixed(1)+' mm — '+(d.sideSeamStatus==='mos'?'MOS':'DIQQAT: QAYTA KONSTRUKSIYA QILING');}else if(Number.isFinite(d.necklineEaseCm))note+='\n\nBo‘yin choki: '+d.necklineHalfCm.toFixed(2)+' sm · stoyka: '+d.standSeamCm.toFixed(2)+' sm · erkinlik: '+d.necklineEaseCm.toFixed(2)+' sm';}$('patInfo').textContent=note;renderSummary();if(window.TikuvCADEditor){window.TikuvCADEditor.attach(svgMarkup());applyZoom();}}
function renderSummary(){var m=state.m,txt='TIKUVCAD — '+(TC.NAMES[state.pat]||'')+'\n';txt+='Guruh: '+state.type+'\n------------------------------\n';TC.FIELDS.forEach(function(f){if(m[f[0]]!==undefined)txt+=f[1]+' ('+f[2]+'): '+m[f[0]]+' sm\n';});txt+='------------------------------\n';if(state.pat==='yoqa'&&TC.debug){var ni=TC.debug.neckInfo(m),rd=function(v){return Math.round(v*10)/10;};txt+='Boʻyin choki (andoza): '+rd(ni.total)+' sm\n';txt+='Stoyka choki (yarim): '+rd(ni.half+(m.Tugma||0))+' sm\n';txt+='Manjet uzunligi: '+rd(2*m.Bilak+2+(m.Tugma||0))+' sm\n';}txt+='------------------------------\n'+(TC.NOTES[state.pat]||'');var el=$('summary');if(el)el.textContent=txt;return txt;}
function svgMarkup(){return $('canvas').querySelector('svg');}
function svgString(){if(state.pat==='blueDress'&&window.TC){var model=TC.buildSVG(state.pat,state.m);if(model&&model.productionSvg)return model.productionSvg;}var s=svgMarkup();if(!s)return '';var copy=s.cloneNode(true);copy.querySelectorAll('[data-editor-only]').forEach(function(n){n.remove();});return new XMLSerializer().serializeToString(copy);}
function fileName(){return 'tikuvcad-'+state.pat+'-'+state.type+'.svg';}
function saveSvg(){var str=svgString();if(!str){toast('Chizma topilmadi');return;}if(isAndroid()&&window.Android.saveSvg){var p=window.Android.saveSvg(str,fileName());toast(p?'Saqlandi: '+p:'Saqlash imkoni boʻlmadi');return;}var blob=new Blob([str],{type:'image/svg+xml'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fileName();document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},1500);toast('SVG yuklab olindi');}
function saveDxf(){var str=svgString();if(!str||!window.TikuvCADDxf){toast('DXF moduli topilmadi');return;}var dxf=window.TikuvCADDxf.svgToDxf(str,32),name='tikuvcad-'+state.pat+'-'+state.type+'.dxf';if(isAndroid()&&window.Android.saveDxf){var p=window.Android.saveDxf(dxf,name);toast(p?'DXF saqlandi: '+p:'Faylni saqlash imkoni boʻlmadi');return;}var blob=new Blob([dxf],{type:'application/dxf'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},1500);toast('DXF fayl tayyor — mm birlikda');}
function printPdf(){
 var sourceText=svgString();if(!sourceText){toast('Chizma topilmadi');return;}var source=new DOMParser().parseFromString(sourceText,'image/svg+xml').documentElement;if(!source||source.querySelector('parsererror')){toast('PDF uchun ishlab chiqarish SVG xato');return;}
 var vb=(source.getAttribute('viewBox')||'').trim().split(/[ ,]+/).map(Number);
 if(vb.length!==4||vb.some(function(v){return !Number.isFinite(v);})||vb[2]<=0||vb[3]<=0){toast('Chizma masshtabini aniqlab bo‘lmadi');return;}
 var pageW=19,pageH=27.7,stepX=18.5,stepY=27.2,cols=Math.max(1,Math.ceil(Math.max(0,vb[2]-pageW)/stepX)+1),rows=Math.max(1,Math.ceil(Math.max(0,vb[3]-pageH)/stepY)+1);
 if(cols*rows>400){toast('Andoza juda katta: chop etish 400 sahifadan oshadi');return;}
 var rootPrint=document.getElementById('printRoot');if(rootPrint)rootPrint.remove();
 rootPrint=document.createElement('div');rootPrint.id='printRoot';
 var calibration=document.createElement('section');calibration.className='print-page print-calibration';
 calibration.innerHTML='<h2>TikuvCAD — chop etish kalibrlashi</h2><p>Kesishdan oldin printer masshtabini tekshiring. Quyidagi chiziq 100 mm, kvadrat 100 × 100 mm bo‘lishi kerak.</p><div class="cal-line"></div><div class="cal-square"></div><p>Agar o‘lcham farq qilsa, chop etish sozlamasida “Haqiqiy o‘lcham / 100%” ni tanlang. “Sahifaga moslash”ni o‘chiring.</p>';
 rootPrint.appendChild(calibration);
 for(var y=0;y<rows;y++)for(var x=0;x<cols;x++){
  var page=document.createElement('section');page.className='print-page';
  var clone=source.cloneNode(true),vx=vb[0]+x*stepX,vy=vb[1]+y*stepY;clone.querySelectorAll('[data-editor-only]').forEach(function(n){n.remove();});
  clone.setAttribute('viewBox',[vx,vy,pageW,pageH].join(' '));clone.setAttribute('width','190mm');clone.setAttribute('height','277mm');clone.setAttribute('preserveAspectRatio','xMinYMin meet');
  clone.style.width='190mm';clone.style.height='277mm';clone.style.maxWidth='none';
  var label=document.createElement('div');label.className='print-label';label.textContent='TikuvCAD · '+(state.pat||'andoza')+' · varaq '+(y*cols+x+1)+'/'+(rows*cols);
  page.appendChild(clone);page.appendChild(label);rootPrint.appendChild(page);
 }
 document.body.appendChild(rootPrint);document.body.classList.add('print-mode');
 var cleanup=function(){document.body.classList.remove('print-mode');var p=document.getElementById('printRoot');if(p)p.remove();window.removeEventListener('afterprint',cleanup);};
 window.addEventListener('afterprint',cleanup);
 if(isAndroid()&&window.Android.printPage){window.Android.printPage();}else{window.print();}
 toast('Kalibrlash sahifasi + '+(rows*cols)+' ta A4 andoza varag‘i. Avval 100 mm ni o‘lchang.');
}
function sharePat(){var txt=renderSummary();if(isAndroid()&&window.Android.shareText){window.Android.shareText(txt);return;}if(navigator.share){navigator.share({title:'TikuvCAD andoza',text:txt}).catch(function(){});return;}copy(txt);}
function copy(t){var ta=document.createElement('textarea');ta.value=t;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');toast('Nusxalandi');}catch(e){toast('Nusxalab boʻlmadi');}ta.remove();}
function renderAI(){var box=$('aiList');if(!box)return;box.innerHTML=AI.map(function(a,i){return '<div class="ai"><div class="av" style="background:'+a.c+'">'+a.i+'</div><div class="txt"><b>'+a.n+'</b><span>'+a.d+'</span></div><button data-i="'+i+'">Ochish</button></div>';}).join('');box.querySelectorAll('button').forEach(function(b){b.addEventListener('click',function(){openUrl(AI[+b.dataset.i].u);});});}
function digits(){return($('phone').value||'').replace(/[^0-9]/g,'');}
function wa(phone){return phone?'https://wa.me/'+phone:'https://web.whatsapp.com';}
function tg(phone){return phone?'https://t.me/+'+phone:'https://web.telegram.org';}
function save(){try{localStorage.setItem('tc.v1',JSON.stringify({t:state.type,m:state.m,p:state.pat}));}catch(e){}}
function load(){try{var raw=localStorage.getItem('tc.v1');if(!raw)return false;var o=JSON.parse(raw);if(!o||!o.m)return false;state.type=o.t||'ayol';state.pat=TC.NAMES[o.p]?o.p:'tunika';state.m=Object.assign({},TC.DEFAULTS[state.type],o.m);return true;}catch(e){return false;}}

var gradeDoc=null,gradeRules=null,gradeSvg='';
var markerDoc=null,markerSvg='';
function markerStatus(t){$('markerStatus').textContent=t;}
function loadMarkerFile(file){if(!file)return;var reader=new FileReader();reader.onerror=function(){markerStatus('Faylni o‘qib bo‘lmadi.');};reader.onload=function(){try{var data=JSON.parse(String(reader.result||'')),doc=TCPatternDocument.fromJSON(data.document||data),v=doc.validate();if(!v.valid)throw new Error(v.errors.join('; '));markerDoc=doc;$('btnMarkerRun').disabled=false;markerStatus(doc.parts.length+' ta detal yuklandi. Hujjat birliklari: cm.');}catch(e){markerDoc=null;$('btnMarkerRun').disabled=true;markerStatus('Xato: '+e.message);}};reader.readAsText(file);}

function externalStatus(t){$('externalImportStatus').textContent=t;}
function showExternalPreview(html){$('externalPatternPreview').innerHTML=html;}
function importExternalPattern(file){
 if(!file)return;
 var name=file.name||'Andoza fayli',ext=name.split('.').pop().toLowerCase(),reader=new FileReader();
 externalStatus(name+' o‘qilmoqda…');showExternalPreview('');
 reader.onerror=function(){externalStatus('Faylni o‘qib bo‘lmadi.');};
 reader.onload=function(){
  try{
   if(ext==='pdf'||ext==='ai'){
    var bytes=new Uint8Array(reader.result),head=String.fromCharCode.apply(null,Array.from(bytes.slice(0,Math.min(bytes.length,2048))));
    if(ext==='ai'&&head.indexOf('%PDF-')<0){externalStatus('Bu AI fayli PDF-mos formatda emas. Illustrator’da SVG yoki PDF qilib qayta saqlang.');return;}
    if(isAndroid()&&window.Android.openPickedFile){window.Android.openPickedFile('application/pdf');externalStatus(name+' telefonning PDF/AI ko‘ruvchisida ochildi. Geometriya importi uchun SVG yoki DXF kerak.');}
    else{externalStatus('PDF/AI ko‘rish uchun qurilmadagi PDF ko‘ruvchidan foydalaning. Tahrirlanadigan andoza uchun SVG yoki DXF eksport qiling.');}
    return;
   }
   var textData=new TextDecoder('utf-8').decode(reader.result);
   if(ext==='svg'){
    var imported=TCMarkerImport.fromSvg(textData,{name:name.replace(/\.svg$/i,'')});
    markerDoc=imported.document;$('btnMarkerRun').disabled=false;
    externalStatus(imported.parts+' ta SVG detal import qilindi. '+imported.warnings.join(' '));
    var blob=new Blob([textData],{type:'image/svg+xml'}),url=URL.createObjectURL(blob);
    showExternalPreview('<img alt="Import qilingan SVG andoza" style="display:block;width:100%;height:auto" src="'+url+'">');
    return;
   }
   if(ext==='dxf'){
    var units=$('externalDxfUnits').value;
    var importedDxf=TCMarkerImport.fromDxf(textData,{name:name.replace(/\.dxf$/i,''),units:units});
    markerDoc=importedDxf.document;$('btnMarkerRun').disabled=false;
    externalStatus(importedDxf.parts+' ta yopiq DXF detal import qilindi. '+importedDxf.warnings.join(' '));
    toast('DXF andoza marker moduliga yuklandi');
    return;
   }
   if(ext==='json'){
    var data=JSON.parse(textData),doc=TCPatternDocument.fromJSON(data.document||data),valid=doc.validate();
    if(!valid.valid)throw new Error(valid.errors.join('; '));
    markerDoc=doc;$('btnMarkerRun').disabled=false;
    externalStatus(doc.parts.length+' ta JSON detal yuklandi. Birlik: cm.');
    return;
   }
   externalStatus('Bu format tanilmaydi. SVG, DXF, PDF, AI yoki JSON fayl tanlang.');
  }catch(e){markerDoc=null;$('btnMarkerRun').disabled=true;externalStatus('Import xatosi: '+e.message);}
 };
 if(ext==='pdf'||ext==='ai')reader.readAsArrayBuffer(file);else reader.readAsText(file);
}

function loadCurrentPatternToMarker(){try{var svg=svgString();if(!svg)throw new Error('Joriy chizma topilmadi');var imported=TCMarkerImport.fromSvg(svg,{name:(TC.NAMES[state.pat]||state.pat)+' · '+state.type});markerDoc=imported.document;$('btnMarkerRun').disabled=false;markerStatus(imported.parts+' ta detal import qilindi. '+(imported.warnings||[]).join(' '));toast('Joriy andoza markerga uzatildi');}catch(e){markerDoc=null;$('btnMarkerRun').disabled=true;markerStatus('Import xatosi: '+e.message);}}
function runMarker(){if(!markerDoc)return;try{var width=Number($('markerWidth').value),gap=Number($('markerGap').value),margin=Number($('markerMargin').value),result=TCMarker.pack(markerDoc.parts,{fabricWidth:width,gap:gap,margin:margin,includeAllowance:$('markerAllowance').checked,allowRotate:$('markerRotate').checked,allowHalfTurn:$('markerHalfTurn').checked});markerSvg=TCMarker.toSvg(result);$('markerPreview').innerHTML=markerSvg;var svg=$('markerPreview').querySelector('svg');if(svg){svg.style.width='100%';svg.style.height='auto';}var pct=(result.efficiency*100).toFixed(1);$('markerStats').innerHTML='<div><b>'+result.length.toFixed(1)+' cm</b><span>Mato uzunligi</span></div><div><b>'+result.area.toFixed(0)+' cm²</b><span>Umumiy mato maydoni</span></div><div><b>'+pct+'%</b><span>Andoza joylashish samaradorligi</span></div><div><b>'+result.placements.length+'</b><span>Joylashtirilgan detallar</span></div>';markerStatus(result.warning);}catch(e){markerSvg='';$('markerPreview').innerHTML='';$('markerStats').innerHTML='';$('btnMarkerSvg').disabled=true;markerStatus('Hisoblash xatosi: '+e.message);return;}$('btnMarkerSvg').disabled=false;}
function saveMarkerSvg(){if(!markerSvg)return;var blob=new Blob([markerSvg],{type:'image/svg+xml'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='tikuvcad-marker.svg';document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(url);a.remove();},1200);}

function gradeMessage(t){var el=$('gradeStatus');if(el)el.textContent=t;}
function loadGradeFile(file){
 if(!file)return;var reader=new FileReader();
 reader.onerror=function(){gradeMessage('Faylni o‘qib bo‘lmadi.');};
 reader.onload=function(){try{
  var data=JSON.parse(String(reader.result||''));if(!data||!data.document||!data.rules)throw new Error('JSON ichida document va rules bo‘lishi shart.');
  var doc=TCPatternDocument.fromJSON(data.document);if(!doc.parts.length)throw new Error('Hujjatda detallar yo‘q.');
  if(!doc.meta.baseSize||!TCGrading.sizes.includes(Number(doc.meta.baseSize)))throw new Error('document.meta.baseSize 42–54 oralig‘ida bo‘lishi kerak.');
  gradeDoc=doc;gradeRules=data.rules;
  var sel=$('gradePartSelect');sel.innerHTML='';doc.parts.forEach(function(p){var o=document.createElement('option');o.value=p.id;o.textContent=p.name;sel.appendChild(o);});sel.disabled=false;$('btnGradePreview').disabled=false;
  gradeMessage('Yuklandi: '+doc.parts.length+' detal. Bazaviy razmer '+doc.meta.baseSize+'.');
 }catch(e){gradeDoc=null;gradeRules=null;$('gradePartSelect').disabled=true;$('btnGradePreview').disabled=true;gradeMessage('Xato: '+e.message);}};
 reader.readAsText(file);
}
function previewGrading(){
 if(!gradeDoc||!gradeRules)return;try{
  var part=gradeDoc.part($('gradePartSelect').value),base=Number($('gradeBaseSize').value);
  if(base!==Number(gradeDoc.meta.baseSize))throw new Error('Tanlangan bazaviy razmer hujjatdagi '+gradeDoc.meta.baseSize+' razmerga mos bo‘lishi kerak.');
  var series=TCGrading.gradePartSeries(base,part,gradeRules);gradeSvg=TCGrading.renderSeriesSvg(series,{title:part.name+' · gradatsiya 42–54',padding:2});
  var box=$('gradePreview');box.innerHTML=gradeSvg;var svg=box.querySelector('svg');if(svg){svg.style.width='100%';svg.style.height='auto';}
  $('btnGradeSvg').disabled=false;gradeMessage('Tayyor: 7 razmer rangli ustma-ust ko‘rsatildi. Qoidalar hujjatdan olindi.');
 }catch(e){gradeSvg='';$('gradePreview').innerHTML='';$('btnGradeSvg').disabled=true;gradeMessage('Gradatsiya xatosi: '+e.message);}
}
function saveGradeSvg(){if(!gradeSvg)return;var blob=new Blob([gradeSvg],{type:'image/svg+xml'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='tikuvcad-gradatsiya-42-54.svg';document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(url);a.remove();},1200);}
function init(){
if(!window.TC||!TC.DEFAULTS||!TC.FIELDS||!$('fields')){var fieldBox=$('fields');if(fieldBox)fieldBox.innerHTML='<p class="field-error">O‘lchov moduli yuklanmadi. Ilovani qayta oching yoki yangilang.</p>';return;}
if(!load())state.m=Object.assign({},TC.DEFAULTS.ayol);
renderFields();
document.querySelectorAll('#typeChips .chip').forEach(function(c){c.addEventListener('click',function(){setType(c.dataset.type);});c.classList.toggle('active',c.dataset.type===state.type);});
document.querySelectorAll('#patternChips .chip').forEach(function(c){c.classList.toggle('active',c.dataset.pat===state.pat);c.addEventListener('click',function(){state.pat=c.dataset.pat;document.querySelectorAll('#patternChips .chip').forEach(function(x){x.classList.toggle('active',x===c);});draw();save();});});
document.querySelectorAll('.tab').forEach(function(t){t.addEventListener('click',function(){document.querySelectorAll('.tab').forEach(function(x){x.classList.toggle('active',x===t);});document.querySelectorAll('.view').forEach(function(v){v.classList.remove('active');});var v=$('v-'+t.dataset.view);if(v)v.classList.add('active');window.scrollTo(0,0);});});
$('zoomIn').addEventListener('click',function(){zoom=Math.min(3,zoom+.25);applyZoom();});$('zoomOut').addEventListener('click',function(){zoom=Math.max(1,zoom-.25);applyZoom();});$('zoomFit').addEventListener('click',function(){zoom=1;if(window.TikuvCADEditor&&window.TikuvCADEditor.fitView)window.TikuvCADEditor.fitView();applyZoom();});
$('btnReset').addEventListener('click',function(){state.m=Object.assign({},TC.DEFAULTS[state.type]);renderFields();draw();save();toast('Standart qiymatlar tiklandi');});
$('btnToPattern').addEventListener('click',function(){document.querySelector('.tab[data-view="pattern"]').click();});
$('btnMarkerCurrent').addEventListener('click',loadCurrentPatternToMarker);$('externalPatternFile').addEventListener('change',function(){importExternalPattern(this.files&&this.files[0]);});$('markerFile').addEventListener('change',function(){loadMarkerFile(this.files&&this.files[0]);});$('btnMarkerRun').addEventListener('click',runMarker);$('btnMarkerSvg').addEventListener('click',saveMarkerSvg);$('gradeFile').addEventListener('change',function(){loadGradeFile(this.files&&this.files[0]);});$('btnGradePreview').addEventListener('click',previewGrading);$('btnGradeSvg').addEventListener('click',saveGradeSvg);$('btnSvg').addEventListener('click',saveSvg);$('btnDxf').addEventListener('click',saveDxf);$('btnPdf').addEventListener('click',printPdf);$('btnSharePat').addEventListener('click',sharePat);$('btnNativeShare').addEventListener('click',sharePat);
$('btnTg').addEventListener('click',function(){openUrl(tg(digits()));});$('btnWa').addEventListener('click',function(){openUrl(wa(digits()));});
$('btnWaPhone').addEventListener('click',function(){if(!digits()){toast('Avval telefon raqamini kiriting');return;}openUrl(wa(digits()));});
$('btnTgPhone').addEventListener('click',function(){if(!digits()){toast('Avval telefon raqamini kiriting');return;}openUrl(tg(digits()));});
$('btnCopy').addEventListener('click',function(){copy(renderSummary());});$('btnHelp').addEventListener('click',function(){$('modal').classList.add('on');});$('btnCloseModal').addEventListener('click',function(){$('modal').classList.remove('on');});$('modal').addEventListener('click',function(e){if(e.target===$('modal'))$('modal').classList.remove('on');});
renderAI();draw();$('typeHint').textContent='Ayollar uchun 44–48 oʻlcham andozasi. Qiymatlarni oʻz oʻlchovingizga almashtiring.';
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();