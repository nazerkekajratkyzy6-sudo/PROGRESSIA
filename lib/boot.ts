// Next.js кодынан бұрын орындалатын ES5 скрипт (Chrome 69 және одан ескі панельдер үшін).
// 1) globalThis + қажет болса core-js полифилдерін синхронды жүктейді;
// 2) flex gap қолдауын тексереді (Chrome < 84) → <html class="no-flexgap">;
// 3) қателерді жинап, қосымша іске қоспаса — диагностикалық экран көрсетеді.
export const BOOT_SCRIPT = `(function(){
var w=window,d=document;w.__pgErrors=[];
try{if(typeof globalThis==='undefined'){Object.defineProperty(Object.prototype,'__pgG',{get:function(){return this},configurable:true});__pgG.globalThis=__pgG;delete Object.prototype.__pgG;}}catch(e){w.globalThis=w;}
if(typeof globalThis==='undefined'){w.globalThis=w;}
var need=!Object.fromEntries||!Promise.allSettled||!Array.prototype.at||!String.prototype.replaceAll||!w.queueMicrotask||!w.structuredClone||!Array.prototype.findLast||!Object.hasOwn||!Promise.withResolvers;
if(need){d.write('<script src="/legacy/polyfills.js"><\\/script>');}
function push(m){if(w.__pgErrors.length<12)w.__pgErrors.push(String(m).slice(0,300));}
w.addEventListener('error',function(e){var t=e&&e.target;if(t&&t!==w&&(t.src||t.href)){push('Ресурс жүктелмеді: '+(t.src||t.href));}else{push((e&&e.message)||'Қате');}if(!w.__PROGRESS_READY)setTimeout(diag,4000);},true);
w.addEventListener('unhandledrejection',function(e){push('Promise: '+(e&&e.reason&&(e.reason.message||e.reason)));});
function flexgap(){try{var f=d.createElement('div');f.style.display='flex';f.style.flexDirection='column';f.style.rowGap='1px';f.appendChild(d.createElement('div'));f.appendChild(d.createElement('div'));d.body.appendChild(f);var ok=f.scrollHeight===1;d.body.removeChild(f);if(!ok)d.documentElement.className+=' no-flexgap';}catch(e){}}
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',flexgap);else flexgap();
function ver(){var m=navigator.userAgent.match(/Chrome\\/([0-9.]+)/);return m?'Chrome '+m[1]:navigator.userAgent;}
function diag(){if(w.__PROGRESS_READY||d.getElementById('pg-diag'))return;var b=d.createElement('div');b.id='pg-diag';
b.setAttribute('style','position:fixed;top:0;left:0;right:0;bottom:0;z-index:99999;background:#f4f6fa;color:#0f1b33;font-family:Segoe UI,Roboto,Arial,sans-serif;display:flex;align-items:center;justify-content:center;padding:24px;');
var errs=w.__pgErrors.length?w.__pgErrors.join('<br>'):'Қате тіркелмеді (жүктеу баяу болуы мүмкін).';
b.innerHTML='<div style="max-width:760px;background:#fff;border:1px solid #dbe2ec;border-radius:16px;padding:24px;box-shadow:0 8px 24px rgba(15,27,51,.08)">'+
'<div style="font-weight:800;letter-spacing:.1em;color:#2563eb">PROGRESS</div><h2 style="margin:6px 0 10px">Сайт толық жүктелмеді</h2>'+
'<p style="margin:0 0 6px"><b>Браузер:</b> '+ver()+'</p><p style="margin:0 0 6px"><b>Себебі:</b></p><div style="font-size:14px;background:#f6f8fc;border-radius:10px;padding:10px;word-break:break-all">'+errs+'</div>'+
'<p style="font-size:14px;color:#5b6b82">Интернетті тексеріп, қайта жүктеңіз. Қайталанса, осы экранның суретін жіберіңіз.</p>'+
'<button onclick="location.reload()" style="font-size:16px;padding:10px 18px;border:0;border-radius:10px;background:#2563eb;color:#fff">Қайта жүктеу</button></div>';
d.body.appendChild(b);}
w.__pgDiag=diag;setTimeout(diag,20000);
})();`;
