/* Myrmex PDF: on phones and tablets, builds a real PDF file and offers Share / Save,
   because window.print() is unreliable inside the app on mobile. Desktop keeps normal printing. */
(function(){
'use strict';
var W=794,PW=595.28,PH=841.89;
function mobile(){try{return matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1&&/Mac|iPad|iPhone|Android/i.test(navigator.userAgent)}catch(e){return false}}
function load(src){return new Promise(function(ok,no){var s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=function(){no(new Error('Could not load '+src+'. Open this page once while online, then try again.'))};document.head.appendChild(s)})}
function libs(){var p=Promise.resolve();
 if(!window.html2canvas)p=p.then(function(){return load('vendor-html2canvas.js')});
 if(!(window.jspdf&&window.jspdf.jsPDF))p=p.then(function(){return load('vendor-jspdf.js')});return p}
function safe(n){return String(n||'Myrmex').replace(/[^a-z0-9._-]+/gi,'_').replace(/^_+|_+$/g,'').slice(0,80)||'Myrmex'}
function toast(t){var d=document.getElementById('pdfToast');
 if(!t){if(d)d.remove();return}
 if(!d){d=document.createElement('div');d.id='pdfToast';d.style.cssText='position:fixed;left:50%;bottom:76px;transform:translateX(-50%);z-index:90;background:#101510;color:#EEF1EC;border:1px solid #323A2E;border-radius:20px;padding:9px 16px;font:600 13px -apple-system,Segoe UI,sans-serif;max-width:90vw;text-align:center';document.body.appendChild(d)}
 d.textContent=t}
function heads(){var h='';Array.prototype.forEach.call(document.head.children,function(n){var t=n.tagName;if(t==='STYLE'||(t==='LINK'&&/stylesheet/i.test(n.rel)))h+=n.outerHTML});return h}
function frame(el){return new Promise(function(ok){
 var f=document.createElement('iframe');f.setAttribute('aria-hidden','true');
 f.style.cssText='position:fixed;left:-10000px;top:0;width:'+W+'px;height:1200px;border:0';
 document.body.appendChild(f);var d=f.contentDocument;d.open();
 d.write('<!DOCTYPE html><html data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width='+W+'">'+heads()+'</head><body style="margin:0;padding:0;background:#fff"><div id="pdfroot" style="width:'+W+'px;background:#fff">'+el.outerHTML+'</div></body></html>');d.close();
 var tries=0;(function wait(){var im=Array.prototype.slice.call(d.images||[]);
  if(im.every(function(i){return i.complete})||tries++>40)setTimeout(function(){ok({f:f,root:d.getElementById('pdfroot')})},200);else setTimeout(wait,100)})()})}
function build(el){
 return libs().then(function(){return frame(el)}).then(function(o){
  var H=Math.max(o.root.scrollHeight,200),sc=Math.max(1.2,Math.min(2,Math.sqrt(12e6/(W*H))));
  return window.html2canvas(o.root,{scale:sc,backgroundColor:'#ffffff',useCORS:true,logging:false,width:W,windowWidth:W}).then(function(cv){o.f.remove();return cv},function(e){o.f.remove();throw e})
 }).then(function(cv){
  var pdf=new window.jspdf.jsPDF({unit:'pt',format:'a4',compress:true}),ph=Math.floor(cv.width*PH/PW),y=0,n=0;
  while(y<cv.height-2){var h=Math.min(ph,cv.height-y),c=document.createElement('canvas');c.width=cv.width;c.height=h;
   var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,h);x.drawImage(cv,0,y,cv.width,h,0,0,cv.width,h);
   if(n)pdf.addPage();pdf.addImage(c.toDataURL('image/jpeg',0.92),'JPEG',0,0,PW,h*PW/cv.width);y+=h;n++}
  return pdf.output('blob')})}
function download(blob,name){var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();
 setTimeout(function(){a.remove()},500)}
function dialog(blob,name){
 var old=document.getElementById('pdfModal');if(old)old.remove();
 var m=document.createElement('div');m.id='pdfModal';
 m.style.cssText='position:fixed;inset:0;z-index:95;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px;font-family:-apple-system,Segoe UI,sans-serif';
 var B='padding:10px 16px;border-radius:8px;border:1px solid #323A2E;background:transparent;color:#EEF1EC;font-weight:600;font-size:14px;cursor:pointer',P='padding:10px 16px;border-radius:8px;border:0;background:#388E3C;color:#fff;font-weight:600;font-size:14px;cursor:pointer';
 m.innerHTML='<div style="background:#101510;color:#EEF1EC;border:1px solid #323A2E;border-radius:12px;padding:20px;width:100%;max-width:340px"><b style="font-size:16px">PDF ready</b><p style="font-size:12.5px;color:#A9B2A6;margin:6px 0 14px;word-break:break-all"></p><div style="display:flex;gap:8px;flex-wrap:wrap"><button id="pdfS" style="'+P+'">Share / Save</button><button id="pdfO" style="'+B+'">Open</button><button id="pdfX" style="'+B+'">Close</button></div></div>';
 m.querySelector('p').textContent=name;document.body.appendChild(m);
 var file=null;try{file=new File([blob],name,{type:'application/pdf'})}catch(e){}
 m.querySelector('#pdfX').onclick=function(){m.remove()};
 m.querySelector('#pdfO').onclick=function(){var u=URL.createObjectURL(blob);var w=window.open(u,'_blank');if(!w)location.href=u};
 m.querySelector('#pdfS').onclick=function(){
  if(file&&navigator.canShare&&navigator.canShare({files:[file]}))navigator.share({files:[file],title:name}).catch(function(e){if(!e||e.name!=='AbortError')download(blob,name)});
  else download(blob,name)}}
function deliver(blob,name){name=safe(name).replace(/\.pdf$/i,'')+'.pdf';if(mobile())dialog(blob,name);else download(blob,name)}
function save(target,name){var el=typeof target==='string'?document.querySelector(target):target;
 if(!el){alert('Nothing to export yet. Fill in the form first.');return Promise.resolve()}
 toast('Preparing PDF…');
 return build(el).then(function(b){toast('');deliver(b,name)},function(e){toast('');alert('PDF export failed: '+(e&&e.message||e))})}
window.MyrmexPDF={save:save,deliver:deliver,mobile:mobile,print:function(target,name){if(mobile())return save(target,name);window.print()}};
})();
