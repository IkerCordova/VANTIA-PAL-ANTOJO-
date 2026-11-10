/* ================= Utilidades de simulador ================= */
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function phone(inner, o){
  o = o || {};
  const bg = o.bg || '#0b0b0b', fg = o.fg || '#fff';
  return '<div class="ph'+(o.cls?' '+o.cls:'')+'"'+(o.id?' id="'+o.id+'"':'')+'><div class="scr" style="background:'+bg+';color:'+fg+'">'+
    '<div class="sbar" style="color:'+(o.sb||fg)+'"><span>'+(o.time||'2:47')+'</span><i><svg width="16" height="11" viewBox="0 0 16 11" fill="currentColor"><rect x="0" y="7" width="3" height="4" rx=".6"/><rect x="4.3" y="5" width="3" height="6" rx=".6"/><rect x="8.6" y="2.5" width="3" height="8.5" rx=".6"/><rect x="12.9" y="0" width="3" height="11" rx=".6"/></svg><b></b></i></div>'+
    inner+'</div></div>';
}
function bindAct(el, fn){
  el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || !el.contains(b)) return; fn(b.dataset.a, b.dataset.v, b, e); });
}
function keepScroll(el, sel, fn){
  const v = el.querySelector(sel); const y = v ? v.scrollTop : 0; fn(); const n = el.querySelector(sel); if (n) n.scrollTop = y;
}
const PAL = 'img/logo.png';
const palImg = (s, extra) => '<img src="'+PAL+'" alt="" style="width:'+s+'px;height:'+s+'px;border-radius:50%;background:#fff;object-fit:cover;flex:none;'+(extra||'')+'">';

/* ================= 1. Menú QR ================= */
const SIM = {};
SIM.qr = function(el, ctx){
  const st = {screen:'cam', suc:0, pTA:99, soldF:false, flash:null};
  function menuView(){
    const s = SUCS[st.suc];
    const items = MENU.map(m => {
      const p = m.id === 'ta' ? st.pTA : m.p;
      const sold = st.soldF && m.cat === 'Fresas';
      return '<div class="qm-it'+(st.flash===m.id?' flash':'')+'" style="opacity:'+(sold?.45:1)+'">'+
        '<img src="'+m.img+'" alt="">'+
        '<div class="t"><b>'+m.n+'</b><span>'+(sold?'Agotado hoy':m.d)+'</span></div>'+
        '<em>'+(p?money(p):m.tag)+'</em></div>';
    }).join('');
    return '<div class="view qm slidein">'+
      '<div class="qm-hd">'+palImg(40)+'<div><b>{{NOMBRE}}</b><span>Menú digital · Sucursal '+s.n+'</span></div></div>'+
      '<div class="qm-sucs">'+SUCS.map((x,i)=>'<button data-a="suc" data-v="'+i+'" aria-pressed="'+(i===st.suc)+'">'+x.n+'</button>').join('')+'</div>'+
      '<div class="qm-addr">'+I('pin',13)+'<span>'+s.a+'</span></div>'+
      '<div class="qm-promo"><img src="img/t1.jpg" alt=""><img src="img/t4.jpg" alt=""><img src="img/t7.jpg" alt=""></div>'+
      '<div class="qm-sec">Menú</div>'+items+
      '<div style="height:70px"></div></div>'+
      '<button class="qm-cta" data-a="order">'+I('wa',16)+' Pedir por WhatsApp</button>';
  }
  function camView(){
    return '<div class="qc"><div class="qc-bg"></div>'+
      '<div class="qc-tent"><div class="qc-qr">'+QR(108)+'</div><b>Escanea y mira el menú</b>'+palImg(20,'margin-top:4px')+'</div>'+
      '<div class="qc-frame'+(st.screen==='scan'?' on':'')+'"><i></i><i></i><i></i><i></i>'+(st.screen==='scan'?'<span class="qc-line"></span>':'')+'</div>'+
      '<div class="qc-tip">'+(st.screen==='scan'?'Leyendo código…':'Apunta la cámara al QR de la mesa')+'</div></div>';
  }
  function render(){
    keepScroll(el, '.view', () => {
      el.innerHTML = '<div class="sim-row">'+
        phone(st.screen==='menu'?menuView():camView(), {bg:st.screen==='menu'?'#0b0b0b':'#000'})+
        '<div class="ownr"><span class="lbl">Panel del dueño</span><b>Cambien el menú en vivo</b>'+
          '<div><div style="font-size:13px;color:var(--fg2);margin-bottom:6px">Precio de Tosti-Aguachile</div>'+
          '<div class="stepper"><button data-a="pm" aria-label="Bajar precio">−</button><span>'+money(st.pTA)+'</span><button data-a="pp" aria-label="Subir precio">+</button></div></div>'+
          '<div class="tgl"><span>Fresas agotadas hoy</span><button data-a="sold" aria-pressed="'+st.soldF+'" aria-label="Marcar fresas agotadas"></button></div>'+
          '<p class="smallnote">'+(st.screen==='menu'?'El cambio se ve al instante en las 3 sucursales.':'Escaneen el QR para ver el menú y luego prueben cambiar el precio.')+'</p>'+
        '</div></div>'+
        '<div class="simbar" style="margin-top:18px">'+
          (st.screen==='menu'?'<button data-a="reset">'+I('refresh',15)+' Volver a escanear</button>':'<button class="sbtn pri" data-a="scan" '+(st.screen==='scan'?'disabled':'')+'>'+I('qr',15)+' Escanear el QR</button>')+
        '</div>';
    });
  }
  bindAct(el, (a, v) => {
    if (a==='scan'){ st.screen='scan'; render(); ctx.t(()=>{ st.screen='menu'; render(); }, 1500); }
    if (a==='reset'){ st.screen='cam'; render(); }
    if (a==='suc'){ st.suc=+v; render(); }
    if (a==='pp'||a==='pm'){ st.pTA = Math.max(59, Math.min(149, st.pTA + (a==='pp'?5:-5))); st.flash='ta'; render(); ctx.toast(st.screen==='menu'?'Precio actualizado en las 3 sucursales':'Precio guardado. Escaneen para verlo'); st.flash=null; }
    if (a==='sold'){ st.soldF=!st.soldF; render(); ctx.toast(st.soldF?'Fresas marcadas como agotadas':'Fresas disponibles otra vez'); }
    if (a==='order'){ ctx.toast('Abre WhatsApp de {{NOMBRE}} con el pedido listo'); }
  });
  render();
  if (ctx.auto) ctx.t(()=>{ if(st.screen==='cam'){ st.screen='scan'; render(); ctx.t(()=>{ st.screen='menu'; render(); },1500);} }, 900);
};

/* ================= 2. Tarjetas NFC ================= */
const NFC_TAP = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#141414" stroke-width="2.4"><path d="M6 12a6 6 0 0 1 12 0"/><path d="M4 12a8 8 0 0 1 16 0"/><circle cx="12" cy="18" r="1.2" fill="#141414" stroke="none"/></svg>';
const NFC_QR = '<svg class="f-qr" viewBox="0 0 10 10"><rect x="0" y="0" width="3" height="3"/><rect x="7" y="0" width="3" height="3"/><rect x="0" y="7" width="3" height="3"/><rect x="4" y="0" width="1" height="1"/><rect x="4" y="2" width="1" height="1"/><rect x="6" y="1" width="1" height="1"/><rect x="4.5" y="4.5" width="1.5" height="1.5"/><rect x="7" y="4" width="1" height="1"/><rect x="9" y="4" width="1" height="1"/><rect x="7" y="6" width="1" height="1"/><rect x="4" y="7" width="1" height="1"/><rect x="4" y="9" width="1" height="1"/><rect x="6" y="8" width="1" height="1"/></svg>';
const NFC_DEF = {
  maps:{n:'Google Maps', logo:'<div><div class="f-logo"><span style="color:#4285F4">G</span><span style="color:#EA4335">o</span><span style="color:#FBBC05">o</span><span style="color:#4285F4">g</span><span style="color:#34A853">l</span><span style="color:#EA4335">e</span></div><div class="f-stars">★ ★ ★ ★ ★</div></div>', cap:'REVIEW US ON<br>GOOGLE', col:'#1a1a1a',
    back:[['star','Más reseñas = más clientes','Cada toque lleva directo a dejar 5 estrellas.'],['chart','Mejor posición en Google','Más reseñas, más arriba en las búsquedas.'],['bolt','Sin fricción','El cliente no tiene que buscar el negocio.']]},
  ig:{n:'Instagram', logo:'<div><div class="f-logo" style="color:#fff;font-style:italic"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5.5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r=".9" fill="#fff" stroke="none"/></svg>Instagram</div></div>', cap:'SÍGUENOS EN<br>INSTAGRAM', col:'#fff',
    back:[['heart','Seguidores sin pedirlo','Cada cliente que entra es un seguidor posible.'],['ads','Más alcance','Más seguidores ven cada publicación.'],['users','Comunidad que crece sola','Mientras atienden, la tarjeta trabaja.']]},
  fb:{n:'Facebook', logo:'<div><div class="f-logo" style="color:#fff"><svg width="17" height="17" viewBox="0 0 24 24" fill="#fff"><circle cx="12" cy="12" r="10" fill="rgba(255,255,255,.15)"/><path d="M14.5 8.7h-1.3c-.4 0-.9.3-.9 1v1.4h2.1l-.3 2.1h-1.8v5.3H9.9v-5.3H8.4v-2.1h1.5V9.4c0-1.5 1-2.7 2.5-2.7h1.6z"/></svg>facebook</div></div>', cap:'SÍGUENOS EN<br>FACEBOOK', col:'#fff',
    back:[['heart','Más likes, más alcance','Cada toque suma un seguidor a su página.'],['ads','Promos que llegan','Con más fans, sus ofertas llegan a más gente.'],['clock','Trabaja las 24 horas','Suma seguidores aunque no estén.']]}
};
function nfcCard(k){
  const d = NFC_DEF[k];
  return '<div class="nfc '+k+'">'+d.logo+'<div class="f-cap" style="color:'+d.col+'">'+d.cap+'</div>'+
    '<div class="f-actions"><div class="f-box"><span class="fl">TAP</span><div class="f-ring">'+NFC_TAP+'</div></div><span class="f-or">O</span><div class="f-box"><span class="fl">QR</span>'+NFC_QR+'</div></div>'+
    '<div class="f-url" style="color:'+d.col+'">vantia.mx/tap</div></div>';
}
function nfcFlip(k, flipped){
  const d = NFC_DEF[k];
  return '<div class="nfc-flip'+(flipped?' flipped':'')+'" data-a="flip" role="button" tabindex="0" aria-label="Voltear tarjeta '+d.n+'"><div class="in"><div class="fa">'+nfcCard(k)+'</div>'+
    '<div class="ba"><div class="bh">'+d.n+'</div>'+d.back.map(b=>'<div class="bb">'+I(b[0],16)+'<div><strong>'+b[1]+'</strong><p>'+b[2]+'</p></div></div>').join('')+'<div class="hint2">Toca para regresar</div></div></div></div>';
}
SIM.nfc = function(el, ctx){
  const st = {card:'maps', scr:'lock', stars:0, txt:'', posted:false, ig:19, igF:false, fb:364, fbF:false, flipped:false, tapping:false};
  function screen(){
    if (st.scr==='lock') return '<div class="nl"><div class="nl-t">2:47</div><div class="nl-d">martes, 10 de noviembre</div>'+
      '<div class="nl-n">'+I('nfc',18)+'<div><b>Acerca tu celular</b><span>a la tarjeta del mostrador</span></div></div></div>';
    if (st.scr==='maps'){
      if (st.posted) return '<div class="gm gm-ok slidein"><div class="gm-ck">'+I('check',34,2.4)+'</div><b>¡Gracias por tu reseña!</b><span>Ya aparece en el perfil de {{NOMBRE}} en Google Maps.</span><div class="gm-cnt">Reseñas de este mes <strong>+1</strong></div></div>';
      return '<div class="gm slidein"><div class="gm-top">'+palImg(36)+'<div><b>{{NOMBRE}}</b><span>Snack · {{CIUDAD}}, Nayarit</span></div></div>'+
        '<div class="gm-q">Califica tu experiencia</div><div class="gm-stars">'+[1,2,3,4,5].map(i=>'<button data-a="star" data-v="'+i+'" aria-label="'+i+' estrellas" class="'+(i<=st.stars?'on':'')+'">★</button>').join('')+'</div>'+
        '<div class="gm-box">'+(st.txt?esc(st.txt)+'<i class="caret"></i>':'<span style="color:#80868b">Comparte detalles de tu experiencia</span>')+'</div>'+
        '<button class="gm-post" data-a="post" '+(st.stars?'':'disabled')+'>Publicar</button><div class="gm-note">Simulación de la pantalla de reseñas de Google</div></div>';
    }
    if (st.scr==='ig') return '<div class="igp slidein"><div class="igp-u">{{IG}}</div><div class="igp-h">'+palImg(74,'box-shadow:0 0 0 2px #000,0 0 0 4px #fff')+
      '<div class="igp-s"><div><b>2</b><span>publicaciones</span></div><div><b class="'+(st.igF?'bumpn':'')+'">'+st.ig+'</b><span>seguidores</span></div><div><b>2</b><span>seguidos</span></div></div></div>'+
      '<div class="igp-b"><b>{{NOMBRE}} Tpc</b><br>Roma #9 entre Madrid y Cartagena. Cd del Valle.<br>Lunes a Domingo de 2:00pm a 9:00pm.</div>'+
      '<div class="igp-btns"><button data-a="igf" class="'+(st.igF?'off':'')+'">'+(st.igF?'Siguiendo':'Seguir')+'</button><button>Mensaje</button></div>'+
      '<div class="igp-g"><img src="img/plate.jpg" alt=""><img src="img/cup.jpg" alt=""><div></div></div>'+(st.igF?'<div class="burst">'+I('heart',60,1.4)+'</div>':'')+'</div>';
    if (st.scr==='fb') return '<div class="fbp slidein"><div class="fbp-c"><img src="img/super.jpg" alt=""></div><div class="fbp-a">'+palImg(84,'border:4px solid #fff')+'</div>'+
      '<b class="fbp-n">{{NOMBRE}}</b><div class="fbp-f"><strong class="'+(st.fbF?'bumpn':'')+'">'+st.fb+'</strong> seguidores · 0 seguidos</div><div class="fbp-k">Snack · Comida y bebida</div>'+
      '<div class="fbp-btns"><button data-a="fbf" class="'+(st.fbF?'off':'')+'">'+(st.fbF?'Siguiendo':'Seguir')+'</button><button>Mensaje</button></div></div>';
    return '';
  }
  function render(){
    el.innerHTML = '<div class="sim-row nfc-stage">'+
      '<div class="nfc-col"><div class="nfc-holder'+(st.tapping?' pulse':'')+'">'+nfcFlip(st.card, st.flipped)+'<div class="waves"><i></i><i></i><i></i></div></div>'+
        '<div class="simbar">'+Object.keys(NFC_DEF).map(k=>'<button data-a="card" data-v="'+k+'" aria-pressed="'+(k===st.card)+'">'+NFC_DEF[k].n+'</button>').join('')+'</div></div>'+
      '<div class="nfc-phone'+(st.tapping?' tap':'')+'">'+phone(screen(), {bg: st.scr==='maps'||st.scr==='fb'?'#fff':'#000', fg: st.scr==='maps'||st.scr==='fb'?'#202124':'#fff'})+'</div>'+
      '</div><div class="simbar" style="margin-top:18px"><button class="sbtn pri" data-a="tap" '+(st.tapping?'disabled':'')+'>'+I('nfc',15)+' Acercar el celular</button><button data-a="flip">'+I('refresh',15)+' Voltear tarjeta</button><button data-a="reset">Reiniciar</button></div>';
  }
  function typeReview(){
    const full = 'Las fresas con crema están increíbles y el Tosti-Aguachile bien servido. ¡Volvemos!';
    let i = st.txt.length;
    const step = () => { if (st.scr!=='maps'||st.posted) return; i++; st.txt = full.slice(0,i); render(); if (i<full.length) ctx.t(step, 28); };
    ctx.t(step, 200);
  }
  bindAct(el, (a, v) => {
    if (a==='card'){ st.card=v; st.scr='lock'; st.flipped=false; st.stars=0; st.txt=''; st.posted=false; render(); }
    if (a==='flip'){ st.flipped=!st.flipped; render(); }
    if (a==='tap'){ st.tapping=true; render(); ctx.t(()=>{ st.tapping=false; st.scr=st.card; render(); if(st.card==='maps') ctx.t(()=>{ if(!st.stars){ st.stars=5; render(); typeReview(); } }, 900); }, 1300); }
    if (a==='star'){ st.stars=+v; render(); if(!st.txt) typeReview(); }
    if (a==='post'){ st.posted=true; render(); ctx.toast('Nueva reseña de 5 estrellas para {{NOMBRE}}'); }
    if (a==='igf' && !st.igF){ st.igF=true; st.ig++; render(); }
    if (a==='fbf' && !st.fbF){ st.fbF=true; st.fb++; render(); }
    if (a==='reset'){ Object.assign(st,{scr:'lock',stars:0,txt:'',posted:false,ig:19,igF:false,fb:364,fbF:false,flipped:false}); render(); }
  });
  el.addEventListener('keydown', e => { if ((e.key==='Enter'||e.key===' ') && e.target.closest('.nfc-flip')){ e.preventDefault(); st.flipped=!st.flipped; render(); } });
  render();
};

/* ================= 3. Web profesional ================= */
const LV = {esencial:1, pro:2, eco:3};
function siteHTML(st){
  const lv = LV[st.lvl];
  const nav = [['inicio','Inicio'],['menu','Menú'],['sucursales','Sucursales']].concat(lv>=2?[['eventos','Eventos']]:[]);
  const cartN = Object.values(st.cart).reduce((a,b)=>a+b,0);
  let body = '';
  if (st.page==='inicio'){
    body = '<div class="ws-hero"><img src="img/plate.jpg" alt=""><div class="ws-hero-t"><span>Dulces y salados · {{CIUDAD}}</span><b>Snacks para<br>antojarse.</b><div class="ws-btns"><button data-a="nav" data-v="menu" class="ws-b1">Ver menú</button><button data-a="wadirect" class="ws-b2">Pedir por WhatsApp</button></div></div></div>'+
      (lv>=2?'<div class="ws-sec"><div class="ws-h">Promos de hoy</div><div class="ws-promos"><img src="img/t1.jpg" alt=""><img src="img/t4.jpg" alt=""><img src="img/t7.jpg" alt=""></div></div>':'')+
      '<div class="ws-sec"><div class="ws-h">3 sucursales en {{CIUDAD}}</div><div class="ws-sl">'+SUCS.map(s=>'<button data-a="nav" data-v="sucursales">'+I('pin',13)+' '+s.n+'</button>').join('')+'</div></div>';
  } else if (st.page==='menu'){
    body = '<div class="ws-sec"><div class="ws-h">Menú</div><div class="ws-menu">'+MENU.map(m=>{
      const q = st.cart[m.id]||0;
      const act = !m.p ? '<span class="ws-na">Precio en sucursal</span>' : (lv>=2 ? (q? '<div class="ws-q"><button data-a="dec" data-v="'+m.id+'">−</button><span>'+q+'</span><button data-a="inc" data-v="'+m.id+'">+</button></div>' : '<button class="ws-add" data-a="inc" data-v="'+m.id+'">Agregar</button>') : '<button class="ws-add" data-a="wadirect">Pedir</button>');
      return '<div class="ws-it"><img src="'+m.img+'" alt=""><div class="ws-it-t"><b>'+m.n+'</b><span>'+m.d+'</span><div class="ws-it-f"><em>'+(m.p?money(m.p):m.tag)+'</em>'+act+'</div></div></div>';
    }).join('')+'</div></div>';
  } else if (st.page==='sucursales'){
    body = '<div class="ws-sec"><div class="ws-h">Sucursales</div>'+SUCS.map(s=>'<div class="ws-suc"><div class="ws-map"><i></i></div><div><b>'+s.n+'</b><span>'+s.a+'</span><span>'+s.h+'</span><div class="ws-btns"><button class="ws-b1" data-a="route">Cómo llegar</button><button class="ws-b2" data-a="wadirect">WhatsApp</button></div></div></div>').join('')+'</div>';
  } else if (st.page==='eventos'){
    const per = 90, tot = st.ev*per;
    body = '<div class="ws-sec"><div class="ws-h">Eventos y fiestas</div><p class="ws-p">Cumpleaños, escuelas, empresas y posadas. Cotiza en un minuto.</p>'+
      '<div class="ws-ev"><label>Personas</label><div class="ws-q big"><button data-a="evm">−</button><span>'+st.ev+'</span><button data-a="evp">+</button></div>'+
      '<div class="ws-est"><span>Estimado</span><b>'+money(tot)+'</b><small>'+st.ev+' × $90 por persona · precio de ejemplo</small></div>'+
      '<button class="ws-b1 wide" data-a="evsend">Enviar solicitud por WhatsApp</button></div></div>';
  }
  return '<div class="ws">'+
    '<div class="ws-nav">'+palImg(28)+'<b>{{NOMBRE}}</b><div class="ws-links">'+nav.map(n=>'<button data-a="nav" data-v="'+n[0]+'" class="'+(st.page===n[0]?'on':'')+'">'+n[1]+'</button>').join('')+'</div>'+
      (lv>=2?'<button class="ws-cart" data-a="cart" aria-label="Ver pedido">'+I('cart',18)+(cartN?'<i>'+cartN+'</i>':'')+'</button>':'')+'</div>'+
    '<div class="ws-body view">'+body+'<div class="ws-foot">'+palImg(20)+' {{NOMBRE}} · {{CIUDAD}}, Nayarit · {{TEL}}</div></div>'+
    (st.cartOpen? cartHTML(st):'')+
    (st.sent? sentHTML(st):'')+
    (lv>=3? '<button class="ws-bub" data-a="chat" aria-label="Abrir chat">'+I('wa',22)+'</button>'+(st.chat?miniChat(st):''):'')+
    '</div>';
}
function cartLines(st){ return Object.entries(st.cart).filter(e=>e[1]>0).map(([id,q])=>{ const m = MENU.find(x=>x.id===id); return {m,q}; }); }
function cartHTML(st){
  const ls = cartLines(st), tot = ls.reduce((a,l)=>a+l.q*l.m.p,0);
  return '<div class="ws-drawer slidein"><div class="ws-dh"><b>Tu pedido</b><button data-a="cart" aria-label="Cerrar">'+I('x',16)+'</button></div>'+
    (ls.length? ls.map(l=>'<div class="ws-dl"><span>'+l.q+' × '+l.m.n+'</span><em>'+money(l.q*l.m.p)+'</em></div>').join('') : '<p class="ws-p">Agrega productos desde el menú.</p>')+
    '<div class="ws-dl tot"><span>Total</span><em>'+money(tot)+'</em></div>'+
    '<div class="ws-h" style="margin-top:10px">¿En qué sucursal lo recoges?</div><div class="ws-sl">'+SUCS.map((s,i)=>'<button data-a="csuc" data-v="'+i+'" class="'+(st.suc===i?'on':'')+'">'+s.n+'</button>').join('')+'</div>'+
    '<button class="ws-b1 wide" data-a="send" '+(ls.length?'':'disabled')+'>Enviar pedido por WhatsApp</button></div>';
}
function sentHTML(st){
  const ls = st.sentLines || [];
  const txt = st.sentKind==='ev' ? 'Hola, quiero cotizar un evento para <b>'+st.ev+' personas</b>. Estimado: '+money(st.ev*90)+'.' :
    'Hola, quiero pedir:<br>'+ls.map(l=>'• '+l.q+' × '+l.m.n).join('<br>')+'<br>Total: <b>'+money(ls.reduce((a,l)=>a+l.q*l.m.p,0))+'</b><br>Recojo en: '+SUCS[st.suc].n;
  return '<div class="ws-sent"><div class="ws-sent-in pop"><div class="lbl" style="color:#667">Así le llega a {{NOMBRE}}</div><div class="wa-bub">'+txt+'<i>3:12 p. m. ✓✓</i></div><button class="ws-b1 wide" data-a="sentok">Listo</button></div></div>';
}
function miniChat(st){
  const m = st.chatMsgs || [];
  return '<div class="ws-chat slidein"><div class="ws-ch">'+palImg(26)+'<div><b>{{NOMBRE}}</b><span>Asistente · responde al instante</span></div><button data-a="chat" aria-label="Cerrar chat">'+I('x',15)+'</button></div>'+
    '<div class="ws-cm">'+m.map(x=>'<div class="'+x[0]+'">'+x[1]+'</div>').join('')+'</div>'+
    '<div class="ws-cq">'+[['¿Qué promos hay?','promo'],['¿Dónde están?','donde'],['Quiero pedir','pedir']].map(q=>'<button data-a="cq" data-v="'+q[1]+'">'+q[0]+'</button>').join('')+'</div></div>';
}
SIM.web = function(el, ctx){
  const st = {lvl: ctx.get('webLvl')||'pro', page:'inicio', dev:'desk', cart:{}, cartOpen:false, sent:false, chat:false, ev:40, suc:0, chatMsgs:[['b','¡Hola! ¿Qué se te antoja hoy?']]};
  function frame(){
    const site = siteHTML(st);
    if (st.dev==='desk') return '<div class="bw"><div class="bw-bar"><i></i><i></i><i></i><span>{{DOMINIO}}'+(st.page==='inicio'?'':'/'+st.page)+'</span></div><div class="bw-in">'+site+'</div></div>';
    return phone('<div class="pw">'+site+'</div>', {bg:'#faf8f4', fg:'#111', sb:'#111'});
  }
  function render(){
    keepScroll(el, '.ws-body', () => {
      el.innerHTML = '<div class="simbar" style="margin-bottom:14px">'+
        [['esencial','Esencial'],['pro','Profesional'],['eco','Ecosistema']].map(l=>'<button data-a="lvl" data-v="'+l[0]+'" aria-pressed="'+(st.lvl===l[0])+'">'+l[1]+'</button>').join('')+
        '<span style="width:1px;background:var(--line2);margin:0 4px"></span>'+
        '<button data-a="dev" data-v="desk" aria-pressed="'+(st.dev==='desk')+'" aria-label="Vista computadora">'+I('desk',15)+'</button><button data-a="dev" data-v="mob" aria-pressed="'+(st.dev==='mob')+'" aria-label="Vista celular">'+I('phone',15)+'</button></div>'+
        '<div class="web-stage">'+frame()+'</div>'+
        '<p class="smallnote" style="text-align:center;margin-top:12px">'+({esencial:'Esencial: menú por sucursal, ubicación y botón de WhatsApp.',pro:'Profesional: agreguen productos al pedido y prueben la sección de eventos.',eco:'Ecosistema: todo lo anterior y el asistente con IA en la burbuja.'})[st.lvl]+'</p>';
    });
  }
  bindAct(el, (a, v) => {
    if (a==='lvl'){ st.lvl=v; if(LV[v]<2 && st.page==='eventos') st.page='inicio'; st.cartOpen=false; st.chat=false; ctx.set('webLvl', v); render(); }
    if (a==='dev'){ st.dev=v; render(); }
    if (a==='nav'){ st.page=v; st.cartOpen=false; render(); const b = el.querySelector('.ws-body'); if (b) b.scrollTop = 0; }
    if (a==='inc'){ st.cart[v]=(st.cart[v]||0)+1; render(); }
    if (a==='dec'){ st.cart[v]=Math.max(0,(st.cart[v]||0)-1); render(); }
    if (a==='cart'){ st.cartOpen=!st.cartOpen; render(); }
    if (a==='csuc'){ st.suc=+v; render(); }
    if (a==='send'){ st.sentLines=cartLines(st); st.sentKind='cart'; st.sent=true; st.cartOpen=false; render(); }
    if (a==='evm'){ st.ev=Math.max(10,st.ev-10); render(); }
    if (a==='evp'){ st.ev=Math.min(300,st.ev+10); render(); }
    if (a==='evsend'){ st.sentKind='ev'; st.sent=true; render(); }
    if (a==='sentok'){ st.sent=false; if(st.sentKind==='cart') st.cart={}; render(); ctx.toast('Pedido recibido en el WhatsApp de {{NOMBRE}}'); }
    if (a==='wadirect'){ ctx.toast('Abre el WhatsApp de {{NOMBRE}}'); }
    if (a==='route'){ ctx.toast('Abre Google Maps con la ruta a la sucursal'); }
    if (a==='chat'){ st.chat=!st.chat; render(); }
    if (a==='cq'){
      const Q={promo:['¿Qué promos hay?','Hoy: Tosti-Aguachile a $99 y fresas con crema 2x$99.'],donde:['¿Dónde están?','Roma #9 (Cd. del Valle), Blvd. Gobernadores #45 y Plaza La Cantera.'],pedir:['Quiero pedir','¡Va! Agrega tus productos en el menú y te lo preparamos.']}[v];
      st.chatMsgs.push(['u',Q[0]]); render();
      ctx.t(()=>{ st.chatMsgs.push(['b',Q[1]]); render(); const c=el.querySelector('.ws-cm'); if(c) c.scrollTop=c.scrollHeight; }, 650);
      ctx.t(()=>{ const c=el.querySelector('.ws-cm'); if(c) c.scrollTop=c.scrollHeight; }, 20);
    }
  });
  render();
};
