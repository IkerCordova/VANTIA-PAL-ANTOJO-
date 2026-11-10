/* ================= Imágenes de referencia (composiciones) ================= */
const SNAPC = {};
function snap(id, actions, sel, opts){
  const host = document.createElement('div');
  let budget = 400;
  const c = {t:(fn)=>{ if (budget-- > 0) fn(); }, toast(){}, get:k => (opts && opts[k]!==undefined) ? opts[k] : PLAN.opt[k], set(){}, auto:false, snap:true};
  try {
    SIM[id](host, c);
    (actions||[]).forEach(a => { const q = '[data-a="'+a[0]+'"]'+(a[1]!==undefined?'[data-v="'+a[1]+'"]':''); const b = host.querySelector(q); if (b) b.click(); });
  } catch(e){ return ''; }
  const el = sel ? host.querySelector(sel) : host;
  return el ? el.outerHTML.replace(/\sid="[^"]*"/g,'') : '';
}
function fit(inner, w, h, bg){
  const k = Math.min(292/w, 372/h);
  return '<div class="cz" inert aria-hidden="true" style="background:'+(bg||'radial-gradient(120% 80% at 50% 0%,#222,#060606 70%)')+'">'+
    '<div class="cz-c" style="width:'+w+'px;height:'+h+'px;margin:'+(-h/2)+'px 0 0 '+(-w/2)+'px;transform:scale('+k.toFixed(3)+')"><div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;position:relative">'+inner+'</div></div></div>';
}
const COMPS = {
  qrTent: () => '<div class="cz" inert aria-hidden="true"><div style="position:absolute;inset:0;background:url(img/plate.jpg) center/cover"></div><div style="position:absolute;inset:0;background:linear-gradient(0deg,rgba(0,0,0,.7),rgba(0,0,0,.2))"></div>'+
    '<div style="position:absolute;left:50%;top:52%;transform:translate(-50%,-50%) perspective(600px) rotateX(10deg);background:#fff;color:#111;border-radius:18px;padding:16px;width:180px;display:flex;flex-direction:column;align-items:center;gap:8px;box-shadow:0 30px 60px rgba(0,0,0,.6)">'+palImg(40)+'<b style="font-size:14px">Escanea y mira el menú</b>'+QR(130)+'<span style="font-size:10px;color:#555">Sucursal Roma · Mesa 4</span></div></div>',
  qrCup: () => '<div class="cz" inert aria-hidden="true"><div style="position:absolute;inset:0;background:url(img/cup.jpg) center/cover"></div>'+
    '<div style="position:absolute;left:58%;top:60%;transform:translate(-50%,-50%) rotate(-4deg);background:#fff;border-radius:14px;padding:8px;display:flex;flex-direction:column;align-items:center;gap:4px;box-shadow:0 14px 30px rgba(0,0,0,.5)">'+QR(76)+'<b style="font-size:9px;color:#111">Pide otra vez</b></div></div>',
  qrPhone: () => fit(snap('qr',[['scan']],'.ph'), 286, 590),
  nfcMaps: () => fit('<div style="transform:rotate(-5deg)">'+nfcCard('maps')+'</div>', 240, 340),
  nfcIg: () => fit('<div style="transform:rotate(4deg)">'+nfcCard('ig')+'</div>', 240, 340),
  nfcFb: () => fit('<div style="transform:rotate(-3deg)">'+nfcCard('fb')+'</div>', 240, 340),
  nfcTap: () => fit(snap('nfc',[['tap']],'.nfc-stage'), 540, 600),
  webEsencial: () => fit('<div style="width:640px">'+snap('web',[],'.bw',{webLvl:'esencial'})+'</div>', 640, 540),
  webPro: () => fit('<div style="width:640px">'+snap('web',[['nav','menu'],['inc','ta'],['inc','fc']],'.bw',{webLvl:'pro'})+'</div>', 640, 540),
  webEco: () => fit('<div style="width:640px">'+snap('web',[['chat']],'.bw',{webLvl:'eco'})+'</div>', 640, 540),
  webMobile: () => fit(snap('web',[['dev','mob']],'.ph',{webLvl:'pro'}), 286, 590),
  chatMenu: () => fit(snap('wa',[['say','Ver menú']],'.ph'), 286, 590),
  chatOrder: () => fit(snap('wa',[['say','Hacer pedido'],['say','Tosti-Aguachile'],['say','2'],['say','Es todo'],['say','Roma']],'.ph'), 286, 590),
  chatNight: () => fit(snap('wa',[],'.ph'), 286, 590),
  mapsCard: () => fit(snap('maps',[['play']],'.gmap'), 380, 600),
  reviewReply: () => fit(snap('resenas',[['gen']],'.rv-card'), 420, 400),
  igAfter: () => fit('<div style="position:relative;width:480px;aspect-ratio:960/924;container-type:inline-size;border-radius:16px;overflow:hidden">'+igAfter()+'</div>', 480, 470),
  brandBoard: () => fit(snap('identidad',[],'.brand'), 600, 640),
  brandCup: () => '<div class="cz" inert aria-hidden="true" style="background:#0b0b0b"><div style="position:absolute;inset:0;--b:#0b0b0b;--f:#fff;--a:#d7261e;display:flex;align-items:center;justify-content:center"><div style="transform:scale(2.2)"><div class="cup">'+palImg(44)+'<span>Dulces &amp; salados</span></div></div></div></div>',
  flyer: () => fit(flyerHTML(PROMOS[0],'flyer'), 300, 400),
  eventQuote: () => fit(snap('eventos',[['send']],'.ph'), 286, 590),
  loyaltyCard: () => fit(snap('lealtad',[],'.ph'), 286, 590),
  dash: () => fit(snap('panel',[],'.dash'), 560, 600),
  pos: () => fit(snap('cobro',[['add','ta'],['add','fc'],['add','ta']],'.pos'), 640, 560),
  searchAd: () => fit(snap('anuncios',[],'.gs'), 380, 460),
  storyAd: () => fit(snap('anuncios',[],'.ph'), 286, 590),
  status: () => fit(snap('mant',[],'.mt'), 460, 440),
  lockedReel: () => fit(snap('contenido',[],'.ph'), 286, 590)
};
function refHTML(r){
  const src = r[0];
  if (src.indexOf('c:')===0){
    const k = src.slice(2);
    if (!(k in SNAPC)) { try { SNAPC[k] = COMPS[k] ? COMPS[k]() : ''; } catch(e){ SNAPC[k] = ''; } }
    return SNAPC[k];
  }
  return '<img src="'+src+'" alt="'+esc(r[1])+'" loading="lazy">';
}
function fitCZ(root){
  root.querySelectorAll('.cz').forEach(z => { const p = z.parentElement; if (!p) return; const w = p.clientWidth, h = p.clientHeight || w*1.25; if (!w) return; const k = Math.min(w/320, h/400); z.style.transform = 'translate('+((w-320*k)/2).toFixed(1)+'px,'+((h-400*k)/2).toFixed(1)+'px) scale('+k.toFixed(4)+')'; });
}
