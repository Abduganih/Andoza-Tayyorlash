from pathlib import Path
import sys
root = Path(sys.argv[1])
js_paths = [root/'assets/cad-workbench.js', root/'app/src/main/assets/www/cad-workbench.js']
html_paths = [root/'assets/index.html', root/'app/src/main/assets/www/index.html']
state_old = "dartPickMode:null,dartDraft:null};"
state_new = "dartPickMode:null,dartDraft:null,seamPreview:null};"
render_old = "el('cadPieceSave').disabled=!piece;el('cadPieceApplySeam').disabled=!piece;}"
render_new = "el('cadPieceSave').disabled=!piece;el('cadPiecePreviewSeam').disabled=!piece;el('cadPieceApplySeam').disabled=!piece||!state.seamPreview;el('cadPieceCancelSeam').disabled=!state.seamPreview;}"
old_fn_start = 'function applyPieceSeamAllowance(){'
old_fn_end = '\n\nfunction contourArcMap'
new_fn = r'''function buildPieceSeamAllowance(){
 var selected=selectedItem(),piece=selectedPiece(),it=piece?state.items.find(function(x){return x.id===piece.geometryItemId;}):selected;
 if(!it||!piece||!PM)throw new Error('Avval yopiq konturdan detal kartasini yarating');
 if(!ensureLayerEditable(it))throw new Error('Detal qatlamini tahrirlash uchun qulfini oching');
 if(layerIsLocked('SEAM')||layerIsLocked('CUT'))throw new Error('SEAM yoki CUT qatlamidan biri qulflangan. Avval qulfini oching.');
 var points=it.type==='polygon'?it.p.map(function(p){return{x:p.x,y:p.y};}):G.flattenBezierPath(it.segments,.05);
 if(points.length>1&&G.distance(points[0],points[points.length-1])<G.EPS)points.pop();
 var raw=el('cadPieceEdgeSeams').value.trim(),allowances=raw?JSON.parse(raw):null;
 if(!allowances){var uniform=piece.seamAllowanceMm;if(uniform===null)throw new Error('Umumiy yoki chetlar bo‘yicha chok haqini kiriting');allowances=points.map(function(){return uniform;});}
 if(!Array.isArray(allowances)||allowances.length!==points.length)throw new Error('Chetlar bo‘yicha qiymatlar soni kontur chetlari soniga teng bo‘lishi kerak: '+points.length);
 var out=G.offsetPolygonByEdges(points,allowances,8);
 var signature=JSON.stringify({sourceId:it.id,pieceId:piece.id,points:points,allowances:allowances});
 return{source:it,piece:piece,points:points,allowances:allowances,out:out,signature:signature};
}
function previewPieceSeamAllowance(){try{var calc=buildPieceSeamAllowance();state.seamPreview={sourceId:calc.source.id,pieceId:calc.piece.id,points:calc.out,allowances:calc.allowances,signature:calc.signature};draw();renderPieceMeta();el('cadStatus').textContent='Chok haqi oldindan ko‘rildi · '+calc.allowances.length+' chet · qiymatlarni tekshirib, Tasdiqlashni bosing.';}catch(e){state.seamPreview=null;draw();renderPieceMeta();el('cadStatus').textContent='Chok haqi oldindan ko‘rish xatosi: '+e.message;}}
function cancelPieceSeamPreview(){state.seamPreview=null;draw();renderPieceMeta();el('cadStatus').textContent='Chok haqi oldindan ko‘rishi bekor qilindi';}
function applyPieceSeamAllowance(){if(!state.seamPreview){el('cadStatus').textContent='Avval chok haqini oldindan ko‘ring';return;}try{var calc=buildPieceSeamAllowance();if(calc.signature!==state.seamPreview.signature){state.seamPreview={sourceId:calc.source.id,pieceId:calc.piece.id,points:calc.out,allowances:calc.allowances,signature:calc.signature};draw();renderPieceMeta();el('cadStatus').textContent='Kontur yoki chok qiymati o‘zgargan. Yangi oldindan ko‘rishni tekshirib, yana Tasdiqlashni bosing.';return;}var oldAllowanceId=calc.piece.seamAllowanceGeometryItemId;var made=add({type:'polygon',p:clone(state.seamPreview.points),label:(calc.piece.name||'Detal')+' · bichish chizig‘i',pieceId:calc.piece.id,parentPieceId:calc.piece.id,layer:'CUT'});if(!made)return;calc.source.layer='SEAM';layerRecord('SEAM');layerRecord('CUT');var index=state.pieces.findIndex(function(p){return p.id===calc.piece.id;});state.pieces[index]=PM.update(calc.piece,{edgeAllowancesMm:calc.allowances,seamAllowanceGeometryItemId:made.id});if(oldAllowanceId){state.items=state.items.filter(function(x){return x.id!==oldAllowanceId;});}state.seamPreview=null;draw();renderPieceMeta();el('cadStatus').textContent='Chok chizig‘i SEAM, bichish chizig‘i CUT qatlamida saqlandi · '+calc.allowances.length+' chet · '+mm(G.validatePolygon(calc.out).perimeter)+' mm.';}catch(e){el('cadStatus').textContent='Chok haqi xatosi: '+e.message;}}
'''
for p in js_paths:
    if not p.exists(): raise SystemExit('Missing JS file: '+str(p))
    s=p.read_text()
    if state_new not in s:
        if state_old not in s: raise SystemExit('State target missing: '+str(p))
        s=s.replace(state_old,state_new,1)
    if render_new not in s:
        if render_old not in s: raise SystemExit('Render target missing: '+str(p))
        s=s.replace(render_old,render_new,1)
    if 'function previewPieceSeamAllowance()' not in s:
        a=s.find(old_fn_start); b=s.find(old_fn_end,a)
        if a<0 or b<0: raise SystemExit('Seam function boundaries missing: '+str(p))
        s=s[:a]+new_fn+s[b+2:]
    draw_marker=" state.annotations.forEach(function(note){"
    preview_draw=" if(state.seamPreview){group.appendChild(svgEl('polygon',{points:state.seamPreview.points.map(function(p){return p.x+','+p.y;}).join(' '),fill:'rgba(245,158,11,.10)',stroke:'#f59e0b','stroke-width':1.8,'stroke-dasharray':'5 3','vector-effect':'non-scaling-stroke','pointer-events':'none'}));}\n"
    if "if(state.seamPreview){group.appendChild" not in s:
        if draw_marker not in s: raise SystemExit('Draw insertion marker missing: '+str(p))
        s=s.replace(draw_marker,preview_draw+draw_marker,1)
    init_marker="el('cadPieceSave').onclick=savePieceMeta;el('cadPieceApplySeam').onclick=applyPieceSeamAllowance;"
    init_new="el('cadPieceSave').onclick=savePieceMeta;el('cadPiecePreviewSeam').onclick=previewPieceSeamAllowance;el('cadPieceCancelSeam').onclick=cancelPieceSeamPreview;el('cadPieceApplySeam').onclick=applyPieceSeamAllowance;['cadPieceSeam','cadPieceEdgeSeams'].forEach(function(id){el(id).addEventListener('input',function(){if(state.seamPreview){state.seamPreview=null;draw();renderPieceMeta();}});});"
    if init_new not in s:
        if init_marker not in s: raise SystemExit('Init marker missing: '+str(p))
        s=s.replace(init_marker,init_new,1)
    p.write_text(s)
for p in html_paths:
    if not p.exists(): continue
    s=p.read_text()
    old='<button type="button" id="cadPieceApplySeam" disabled>Chok haqini konturga qo‘llash</button>'
    new='<button type="button" id="cadPiecePreviewSeam" disabled>Chok haqini oldindan ko‘rish</button><button type="button" id="cadPieceApplySeam" disabled>Chok haqini tasdiqlash</button><button type="button" id="cadPieceCancelSeam" disabled>Oldindan ko‘rishni bekor qilish</button>'
    if new not in s:
        if old not in s: raise SystemExit('HTML button target missing: '+str(p))
        s=s.replace(old,new,1)
    p.write_text(s)
print('PATCH_OK')
