/* TikuvCAD parametric pattern document model. Coordinates are centimeters. */
(function(root){
'use strict';
var VERSION='1.0.0';
function uid(prefix){return (prefix||'id')+'-'+Math.random().toString(36).slice(2,9)+'-'+Date.now().toString(36);}
function finite(n,label){if(!Number.isFinite(n))throw new TypeError((label||'Qiymat')+' son bo‘lishi kerak');return n;}
function pt(p){return{x:finite(p.x,'X'),y:finite(p.y,'Y')};}
function clone(v){return JSON.parse(JSON.stringify(v));}
function PatternDocument(meta){this.schema='tikuvcad.pattern';this.version=VERSION;this.units='cm';this.meta=Object.assign({name:'Yangi andoza',category:'',baseSize:null},meta||{});this.parts=[];this.revision=0;}
PatternDocument.prototype.addPart=function(data){
 data=data||{};var part={id:data.id||uid('part'),name:String(data.name||'Detal'),quantity:Math.max(1,Math.floor(data.quantity||1)),cutOnFold:!!data.cutOnFold,material:data.material||'',grainline:data.grainline?{a:pt(data.grainline.a),b:pt(data.grainline.b)}:null,notches:clone(data.notches||[]),allowance:finite(data.allowance===undefined?1:data.allowance,'Chok haqi'),contour:clone(data.contour||[]),internal:clone(data.internal||[])};
 if(!part.contour.length)throw new RangeError('Detal konturi bo‘sh bo‘lishi mumkin emas');
 part.contour.forEach(function(s){if(s.type==='line'){s.a=pt(s.a);s.b=pt(s.b);}else if(s.type==='cubic'){s.a=pt(s.a);s.c1=pt(s.c1);s.c2=pt(s.c2);s.b=pt(s.b);}else throw new TypeError('Noma’lum kontur segmenti: '+s.type);s.id=s.id||uid('seg');});
 part.notches.forEach(function(n){n.at=pt(n.at);n.id=n.id||uid('notch');});
 this.parts.push(part);this.revision++;return part.id;
};
PatternDocument.prototype.part=function(id){var p=this.parts.find(function(x){return x.id===id;});if(!p)throw new RangeError('Detal topilmadi: '+id);return p;};
PatternDocument.prototype.movePoint=function(partId,segmentId,handle,position){var p=this.part(partId),s=p.contour.find(function(x){return x.id===segmentId;});if(!s)throw new RangeError('Kontur segmenti topilmadi');if(!['a','b','c1','c2'].includes(handle)||!(handle in s))throw new RangeError('Boshqaruv nuqtasi topilmadi');s[handle]=pt(position);this.revision++;return clone(s[handle]);};
PatternDocument.prototype.translatePart=function(partId,dx,dy){finite(dx,'DX');finite(dy,'DY');var p=this.part(partId);function move(v){if(v&&Number.isFinite(v.x)&&Number.isFinite(v.y)){v.x+=dx;v.y+=dy;}}p.contour.forEach(function(s){['a','b','c1','c2'].forEach(function(k){move(s[k]);});});p.internal.forEach(function(s){['a','b','c1','c2','p'].forEach(function(k){if(Array.isArray(s[k]))s[k].forEach(move);else move(s[k]);});});if(p.grainline){move(p.grainline.a);move(p.grainline.b);}p.notches.forEach(function(n){move(n.at);});this.revision++;};
PatternDocument.prototype.setAllowance=function(partId,cm){cm=finite(cm,'Chok haqi');if(cm<0)throw new RangeError('Chok haqi manfiy bo‘lmaydi');this.part(partId).allowance=cm;this.revision++;};
PatternDocument.prototype.validate=function(){var errors=[],ids={};this.parts.forEach(function(p){if(ids[p.id])errors.push('Takroriy detal ID: '+p.id);ids[p.id]=1;if(!p.contour.length)errors.push(p.name+': kontur yo‘q');p.contour.forEach(function(s){['a','b'].concat(s.type==='cubic'?['c1','c2']:[]).forEach(function(k){if(!s[k]||!Number.isFinite(s[k].x)||!Number.isFinite(s[k].y))errors.push(p.name+': noto‘g‘ri '+k);});if(s.type==='line'&&Math.hypot(s.b.x-s.a.x,s.b.y-s.a.y)<1e-8)errors.push(p.name+': nol uzunlikdagi chiziq');});if(p.allowance<0)errors.push(p.name+': chok haqi manfiy');});return{valid:errors.length===0,errors:errors,parts:this.parts.length};};
PatternDocument.prototype.toJSON=function(){return JSON.stringify({schema:this.schema,version:this.version,units:this.units,meta:this.meta,revision:this.revision,parts:this.parts},null,2);};
PatternDocument.fromJSON=function(raw){var o=typeof raw==='string'?JSON.parse(raw):clone(raw);if(!o||o.schema!=='tikuvcad.pattern'||o.units!=='cm'||!Array.isArray(o.parts))throw new TypeError('TikuvCAD andoza hujjati formati noto‘g‘ri');var d=new PatternDocument(o.meta);d.version=o.version||VERSION;d.parts=o.parts;d.revision=o.revision||0;var v=d.validate();if(!v.valid)throw new Error(v.errors.join('; '));return d;};
root.TCPatternDocument={version:VERSION,create:function(meta){return new PatternDocument(meta);},fromJSON:PatternDocument.fromJSON};
})(typeof window!=='undefined'?window:globalThis);
