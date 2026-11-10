/* ================= 8. Identidad de marca ================= */
function brandApps(d){
  return '<div class="br-apps" style="--b:'+d.bg+';--f:'+d.fg+';--a:'+d.ac+'">'+
    '<div class="br-cup"><div class="cup">'+palImg(44)+'<span>Dulces &amp; salados</span></div><i class="lid"></i></div>'+
    '<div class="br-bag"><i class="hdl"></i><div class="bag">'+palImg(40)+'<b>PAL ANTOJO</b></div></div>'+
    '<div class="br-cap"><div class="bcap">'+palImg(26)+'</div><i class="brim"></i></div>'+
    '<div class="br-post"><img src="img/plate.jpg" alt=""><div><span>NUEVO</span><b>Snack del día</b><em>$99</em></div></div>'+
    '</div>';
}
SIM.identidad = function(el, ctx){
  const st = {i:0};
  function render(){
    const d = DIRS[st.i];
    el.innerHTML = '<div class="simbar" style="margin-bottom:14px">'+DIRS.map((x,i)=>'<button data-a="dir" data-v="'+i+'" aria-pressed="'+(i===st.i)+'">'+x.n+'</button>').join('')+'</div>'+
      '<div class="brand" style="--b:'+d.bg+';--f:'+d.fg+';--a:'+d.ac+'">'+
        '<div class="br-logo">'+palImg(96,'box-shadow:0 0 0 6px var(--a)')+'<div><span>{{NOMBRE}}</span><b>Dulces &amp; salados</b><em>{{CIUDAD}}, Nayarit</em></div></div>'+
        '<div class="br-sw">'+d.sw.map(s=>'<div><i style="background:'+s[0]+'"></i><b>'+s[1]+'</b><span class="mono">'+s[0]+'</span></div>').join('')+'</div>'+
        '<div class="br-type"><b>Aa</b><div><span>Títulos</span><strong>Archivo Expanded</strong><span>Textos</span><strong>Geist</strong></div></div>'+
        brandApps(d)+
      '</div><p class="smallnote" style="text-align:center;margin-top:12px">Tres rutas de ejemplo para elegir juntos. Toquen una para ver cómo cambia todo.</p>';
  }
  bindAct(el, (a,v) => { if (a==='dir'){ st.i=+v; render(); } });
  render();
};

/* ================= 9. Menú impreso y flyers ================= */
function flyerHTML(p, fmt){
  const ph = '<div class="fl-ph" style="background-image:url('+p.img+');background-size:'+p.z+';background-position:'+p.pos+'"></div>';
  const foot = '<div class="fl-ft"><div class="fl-qr">'+QR(56)+'</div><div><b>Escanea y pide</b><span>Roma · Gobernadores · La Cantera</span><span>{{TEL}}</span></div></div>';
  if (fmt==='mesa') return '<div class="fly mesa"><div class="fl-hd">'+palImg(44)+'<div><b>Menú</b><span>{{NOMBRE}}</span></div></div>'+
    MENU.slice(0,6).map(m=>'<div class="fl-row"><span>'+m.n+'</span><i></i><b>'+(m.p?money(m.p):m.tag)+'</b></div>').join('')+foot+'</div>';
  return '<div class="fly '+(fmt==='story'?'hist':fmt)+'">'+ph+'<div class="fl-in">'+palImg(fmt==='story'?40:46)+'<span class="fl-sub">'+p.sub+'</span><b class="fl-n">'+p.n+'</b><b class="fl-big">'+p.big+'</b></div>'+foot+'</div>';
}
SIM.flyers = function(el, ctx){
  const st = {p:0, f:'flyer'};
  function render(){
    el.innerHTML = '<div class="simbar">'+PROMOS.map((p,i)=>'<button data-a="p" data-v="'+i+'" aria-pressed="'+(i===st.p)+'">'+p.n+'</button>').join('')+'</div>'+
      '<div class="simbar" style="margin-top:8px">'+[['flyer','Flyer'],['story','Historia'],['mesa','Menú de mesa']].map(f=>'<button data-a="f" data-v="'+f[0]+'" aria-pressed="'+(f[0]===st.f)+'">'+f[1]+'</button>').join('')+'</div>'+
      '<div class="fly-stage"><div class="pop" style="display:flex;justify-content:center">'+flyerHTML(PROMOS[st.p], st.f)+'</div></div>'+
      '<p class="smallnote" style="text-align:center">Cada pieza trae su QR al menú. Fotos y precios de sus promos reales.</p>';
  }
  bindAct(el, (a,v) => { if (a==='p'){ st.p=+v; render(); } if (a==='f'){ st.f=v; render(); } });
  render();
};

/* ================= 10. Cotizador de eventos ================= */
SIM.eventos = function(el, ctx){
  const st = {tipo:'Cumpleaños', p:40, sel:{ta:true, fc:true}, fecha:'Diciembre', sent:false};
  function total(){ return st.p * EVP.filter(x=>st.sel[x[0]]).reduce((a,x)=>a+x[2],0); }
  function form(){
    return '<div class="ev-form">'+
      '<div class="ev-f"><span class="lbl">Tipo de evento</span><div class="opts">'+['Cumpleaños','Escuela','Empresa','Posada'].map(t=>'<button data-a="tipo" data-v="'+t+'" aria-pressed="'+(t===st.tipo)+'">'+t+'</button>').join('')+'</div></div>'+
      '<div class="ev-f"><span class="lbl">Personas</span><div class="ev-r"><input id="evP" type="range" min="10" max="200" step="5" value="'+st.p+'" aria-label="Número de personas"><b class="mono" id="evPv">'+st.p+'</b></div></div>'+
      '<div class="ev-f"><span class="lbl">¿Qué llevan?</span><div class="ev-ps">'+EVP.map(x=>'<button data-a="prod" data-v="'+x[0]+'" aria-pressed="'+!!st.sel[x[0]]+'"><span>'+I(st.sel[x[0]]?'check':'plus',14,2.4)+x[1]+'</span><em class="mono">'+money(x[2])+' p/p</em></button>').join('')+'</div></div>'+
      '<div class="ev-f"><span class="lbl">Fecha</span><div class="opts">'+['Este mes','Próximo mes','Diciembre'].map(t=>'<button data-a="fecha" data-v="'+t+'" aria-pressed="'+(t===st.fecha)+'">'+t+'</button>').join('')+'</div></div>'+
      '<div class="ev-tot"><span>Estimado</span><b id="evTot">'+money(total())+'</b><small>Precios por persona de ejemplo. Ustedes ponen los reales.</small></div>'+
      '<button class="sbtn pri" data-a="send" style="justify-content:center;min-height:44px">'+I('send',15)+' Enviar solicitud por WhatsApp</button></div>';
  }
  function chat(){
    const prods = EVP.filter(x=>st.sel[x[0]]).map(x=>x[1]).join(', ') || 'por definir';
    const msgs = [{f:'me', h:'<b>Nueva solicitud de evento</b><br>Tipo: '+st.tipo+'<br>Personas: '+st.p+'<br>Productos: '+prods+'<br>Fecha: '+st.fecha+'<br>Estimado: <b>'+money(total())+'</b>', t:'5:20 p. m.'}];
    if (st.sent) msgs.push({f:'bot', h:'¡Gracias! Recibimos tu solicitud. El equipo de {{NOMBRE}} te confirma la fecha por aquí.', t:'5:20 p. m.'});
    return waPhone(st.sent?msgs:[{sys:true,h:'Vista previa de lo que les llega'}].concat(msgs), {time:'5:20'});
  }
  function render(){ el.innerHTML = '<div class="sim-row ev">'+form()+chat()+'</div>'; }
  el.addEventListener('input', e => { if (e.target.id==='evP'){ st.p=+e.target.value; st.sent=false; el.querySelector('#evPv').textContent=st.p; el.querySelector('#evTot').textContent=money(total()); const ph = el.querySelector('.ph'); if (ph) ph.outerHTML = chat(); } });
  bindAct(el, (a,v) => {
    if (a==='tipo'){ st.tipo=v; st.sent=false; render(); }
    if (a==='fecha'){ st.fecha=v; st.sent=false; render(); }
    if (a==='prod'){ st.sel[v]=!st.sel[v]; st.sent=false; render(); }
    if (a==='send'){ st.sent=true; render(); ctx.toast('Solicitud enviada al WhatsApp de {{NOMBRE}}'); }
  });
  render();
};

/* ================= 11. Tarjeta de lealtad ================= */
SIM.lealtad = function(el, ctx){
  const st = {n:5, win:false, notif:'Te faltan 3 sellos para tus fresas gratis'};
  function card(){
    return '<div class="lc'+(st.win?' win':'')+'"><div class="lc-h">'+palImg(34)+'<div><b>{{NOMBRE}}</b><span>Club de antojo</span></div><em>'+st.n+'/8</em></div>'+
      '<div class="lc-st">'+Array.from({length:8},(_,i)=>'<i class="'+(i<st.n?'on':'')+(i===st.n-1?' new':'')+'">'+(i<st.n?I('check',14,2.6):'')+'</i>').join('')+'</div>'+
      '<div class="lc-f"><div><span>Premio</span><b>Fresas con crema gratis</b></div><div><span>Cliente</span><b>Ejemplo</b></div></div>'+
      '<div class="lc-qr">'+QR(64,'#000')+'</div></div>';
  }
  function render(){
    el.innerHTML = '<div class="sim-row">'+phone('<div class="lw"><div class="lw-n slidein">'+palImg(22)+'<div><b>{{NOMBRE}}</b><span>'+st.notif+'</span></div></div><div class="lw-t">Cartera</div>'+card()+(st.win?'<canvas class="confetti" width="268" height="572"></canvas><div class="lw-win pop"><b>¡Premio desbloqueado!</b><span>Fresas con crema gratis en cualquier sucursal</span></div>':'')+'</div>', {bg:'#000'})+
      '<div class="ownr"><span class="lbl">En caja</span><b>Registren una compra</b><p class="smallnote">Cada compra suma un sello. A la octava, el premio aparece solo.</p>'+
      '<button class="sbtn pri" data-a="stamp" '+(st.win?'disabled':'')+' style="justify-content:center">'+I('plus',15)+' Registrar compra</button><button class="sbtn" data-a="reset" style="justify-content:center">Reiniciar tarjeta</button></div></div>';
    if (st.win) confetti(el.querySelector('canvas.confetti'), ctx);
  }
  bindAct(el, a => {
    if (a==='stamp' && !st.win){ st.n++; const left = 8-st.n; st.notif = left? (left===1?'¡Te falta 1 sello para tus fresas gratis!':'Te faltan '+left+' sellos para tus fresas gratis') : 'Ganaste fresas con crema gratis'; if (!left) st.win=true; render(); }
    if (a==='reset'){ st.n=0; st.win=false; st.notif='Bienvenida al Club de antojo'; render(); }
  });
  render();
};
function confetti(cv, ctx){
  if (!cv || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const g = cv.getContext('2d'), W = cv.width, H = cv.height;
  const P = Array.from({length:90},()=>({x:W/2, y:H*.45, vx:(Math.random()-.5)*7, vy:-Math.random()*8-2, r:Math.random()*4+2, c:['#ffffff','#d7261e','#bbbbbb','#ff8a80'][Math.random()*4|0], a:Math.random()*6}));
  let f = 0;
  const tick = () => { g.clearRect(0,0,W,H); P.forEach(p=>{ p.vy+=.22; p.x+=p.vx; p.y+=p.vy; p.a+=.2; g.save(); g.translate(p.x,p.y); g.rotate(p.a); g.fillStyle=p.c; g.fillRect(-p.r,-p.r/2,p.r*2,p.r); g.restore(); }); if (++f<140 && cv.isConnected) requestAnimationFrame(tick); };
  tick();
}

/* ================= 12. Panel de ventas ================= */
SIM.panel = function(el, ctx){
  const st = {s:'all', p:'sem'};
  const BASE = {roma:4200, gob:3600, can:2900};
  const WK = [.8,.86,.92,1,1.24,1.46,1.3], DL = ['L','M','M','J','V','S','D'];
  const HR = [.4,.7,.95,1.2,1.1,1.35,1.5,.9], HL = ['2','3','4','5','6','7','8','9'];
  function data(){
    const keys = st.s==='all'?Object.keys(BASE):[st.s];
    const day = keys.reduce((a,k)=>a+BASE[k],0);
    if (st.p==='hoy') return {lab:HL.map(h=>h+' pm'), v:HR.map(x=>day/8*x), tot:day};
    if (st.p==='sem') return {lab:DL, v:WK.map(x=>day*x), tot:WK.reduce((a,x)=>a+day*x,0)};
    const w = [1,1.06,.98,1.18].map(x=>day*7*x); return {lab:['Sem 1','Sem 2','Sem 3','Sem 4'], v:w, tot:w.reduce((a,b)=>a+b,0)};
  }
  function render(){
    const d = data(), mx = Math.max.apply(null, d.v), tk = 118, ped = Math.round(d.tot/tk);
    el.innerHTML = '<div class="dash">'+
      '<div class="dash-hd"><div>'+palImg(28)+'<b>Panel de ventas</b></div><span class="chip" style="font-size:11px">Datos de ejemplo</span></div>'+
      '<div class="opts">'+[['all','Todas'],['roma','Roma'],['gob','Gobernadores'],['can','La Cantera']].map(x=>'<button data-a="s" data-v="'+x[0]+'" aria-pressed="'+(x[0]===st.s)+'">'+x[1]+'</button>').join('')+'</div>'+
      '<div class="opts">'+[['hoy','Hoy'],['sem','Semana'],['mes','Mes']].map(x=>'<button data-a="p" data-v="'+x[0]+'" aria-pressed="'+(x[0]===st.p)+'">'+x[1]+'</button>').join('')+'</div>'+
      '<div class="kpis"><div><span>Ventas</span><b class="cu" data-to="'+Math.round(d.tot)+'" data-m="1">'+money(d.tot)+'</b></div><div><span>Pedidos</span><b class="cu" data-to="'+ped+'">'+ped+'</b></div><div><span>Ticket promedio</span><b>'+money(tk)+'</b></div><div><span>Estrella</span><b style="font-size:15px">Tosti-Aguachile</b></div></div>'+
      '<div class="bars">'+d.v.map((v,i)=>'<div><i style="height:'+Math.max(6,v/mx*100).toFixed(1)+'%"><em>'+money(v)+'</em></i><span>'+d.lab[i]+'</span></div>').join('')+'</div>'+
      '<div class="tops">'+[['Tosti-Aguachile',38],['Fresas con crema',27],['Tosti-Elote',18],['Vaso de elote',11],['Otros',6]].map(t=>'<div><span>'+t[0]+'</span><i><em style="width:'+t[1]*2.4+'%"></em></i><b class="mono">'+t[1]+'%</b></div>').join('')+'</div>'+
      '</div>';
    if (ctx.snap) return;
    el.querySelectorAll('.bars i').forEach((b,i)=>{ const h=b.style.height; b.style.height='4%'; requestAnimationFrame(()=>requestAnimationFrame(()=>{ b.style.transitionDelay=(i*40)+'ms'; b.style.height=h; })); });
    el.querySelectorAll('.cu').forEach(c=>countUp(c, +c.dataset.to, !!c.dataset.m));
  }
  bindAct(el, (a,v) => { if (a==='s'){ st.s=v; render(); } if (a==='p'){ st.p=v; render(); } });
  render();
};
function countUp(node, to, isMoney){
  const t0 = performance.now(), dur = 900;
  const f = n => isMoney ? money(n) : Math.round(n).toLocaleString('en-US');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches){ node.textContent = f(to); return; }
  const step = now => { const p = Math.min(1,(now-t0)/dur), e = 1-Math.pow(1-p,3); node.textContent = f(to*e); if (p<1 && node.isConnected) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

/* ================= 13. Sistema de cobro ================= */
SIM.cobro = function(el, ctx){
  const items = MENU.filter(m=>m.p);
  const st = {t:{}, pay:'Efectivo', suc:0, ventas:0, total:0, folio:124, rec:null};
  function render(){
    const ls = Object.entries(st.t).filter(e=>e[1]>0).map(([id,q])=>({m:items.find(x=>x.id===id),q}));
    const tot = ls.reduce((a,l)=>a+l.q*l.m.p,0);
    el.innerHTML = '<div class="pos">'+
      '<div class="pos-hd">'+palImg(26)+'<b>Caja · '+SUCS[st.suc].n+'</b><div class="opts" style="width:auto">'+SUCS.map((s,i)=>'<button data-a="suc" data-v="'+i+'" aria-pressed="'+(i===st.suc)+'">'+s.n+'</button>').join('')+'</div><span class="pos-sum mono">Hoy: '+st.ventas+(st.ventas===1?' venta':' ventas')+' · '+money(st.total)+'</span></div>'+
      '<div class="pos-b"><div class="pos-g">'+items.map(m=>'<button data-a="add" data-v="'+m.id+'"><img src="'+m.img+'" alt=""><b>'+m.n+'</b><em>'+money(m.p)+'</em>'+(st.t[m.id]?'<i>'+st.t[m.id]+'</i>':'')+'</button>').join('')+'</div>'+
      '<div class="pos-t"><b>Ticket</b><div class="pos-ls">'+(ls.length?ls.map(l=>'<div><button data-a="rm" data-v="'+l.m.id+'" aria-label="Quitar uno">−</button><span>'+l.q+' × '+l.m.n+'</span><em class="mono">'+money(l.q*l.m.p)+'</em></div>').join(''):'<p class="smallnote">Toquen productos para cobrar.</p>')+'</div>'+
      '<div class="opts">'+['Efectivo','Tarjeta','Transferencia'].map(p=>'<button data-a="pay" data-v="'+p+'" aria-pressed="'+(p===st.pay)+'">'+p+'</button>').join('')+'</div>'+
      '<button class="pos-go" data-a="go" '+(ls.length?'':'disabled')+'>Cobrar '+money(tot)+'</button></div></div>'+
      (st.rec?'<div class="pos-rec"><div class="rec">'+palImg(30)+'<b>{{NOMBRE}}</b><span>Sucursal '+SUCS[st.suc].n+' · Folio #'+String(st.rec.f).padStart(6,'0')+'</span><div class="rl">'+st.rec.ls.map(l=>'<div><span>'+l.q+' × '+l.m.n+'</span><span>'+money(l.q*l.m.p)+'</span></div>').join('')+'</div><div class="rt"><span>Total · '+st.rec.pay+'</span><b>'+money(st.rec.tot)+'</b></div><em>¡Gracias por su compra!</em><button data-a="new">Nueva venta</button></div></div>':'')+
      '</div>';
  }
  bindAct(el, (a,v) => {
    if (a==='add'){ st.t[v]=(st.t[v]||0)+1; render(); }
    if (a==='rm'){ st.t[v]=Math.max(0,(st.t[v]||0)-1); render(); }
    if (a==='pay'){ st.pay=v; render(); }
    if (a==='suc'){ st.suc=+v; render(); }
    if (a==='go'){ const ls = Object.entries(st.t).filter(e=>e[1]>0).map(([id,q])=>({m:items.find(x=>x.id===id),q})); const tot = ls.reduce((s,l)=>s+l.q*l.m.p,0); st.rec={ls, tot, pay:st.pay, f:st.folio++}; st.ventas++; st.total+=tot; st.t={}; render(); }
    if (a==='new'){ st.rec=null; render(); }
  });
  render();
};

/* ================= 14. Anuncios y SEO local ================= */
SIM.anuncios = function(el, ctx){
  const st = {on:true, q:'', typing:false, run:0};
  function results(){
    const ph = n => '<div class="gs-pl"><i></i><div><b style="width:'+n+'%"></b><span></span><span style="width:60%"></span></div></div>';
    const pal = '<div class="gs-pl me pop"><img src="img/t1.jpg" alt=""><div><strong>{{NOMBRE}}</strong><em>4.8 ★★★★★ (24) · Snack</em><small>Roma #9 · Abierto · Pide por WhatsApp</small></div></div>';
    if (!st.on) return '<div class="gs-lp"><div class="gs-lt">Lugares</div>'+ph(70)+ph(56)+ph(64)+'<div class="gs-more">Más lugares</div></div><p class="gs-note">Sin anuncios ni SEO local, {{NOMBRE}} compite entre muchos resultados para aparecer.</p>';
    return '<div class="gs-ad pop"><span class="gs-sp">Patrocinado</span><div class="gs-u">'+palImg(18)+' {{DOMINIO}}</div><b>{{NOMBRE}} | Snacks dulces y salados en {{CIUDAD}}</b><p>Tosti-Aguachile, fresas con crema y elotes. 3 sucursales. Pide por WhatsApp.</p></div>'+
      '<div class="gs-lp"><div class="gs-lt">Lugares</div>'+pal+ph(62)+ph(70)+'</div>';
  }
  function render(){
    el.innerHTML = '<div class="simbar" style="margin-bottom:14px"><button data-a="on" data-v="0" aria-pressed="'+!st.on+'">Sin Vantia</button><button data-a="on" data-v="1" aria-pressed="'+st.on+'">Con Vantia</button></div>'+
      '<div class="sim-row ads"><div class="gs"><div class="gs-logo"><span style="color:#4285F4">G</span><span style="color:#EA4335">o</span><span style="color:#FBBC05">o</span><span style="color:#4285F4">g</span><span style="color:#34A853">l</span><span style="color:#EA4335">e</span></div>'+
      '<div class="gs-box">'+I('search',16)+'<span>'+esc(st.q)+(st.typing?'<i class="caret dark"></i>':'')+'</span></div>'+(st.typing?'':results())+'</div>'+
      (st.on? phone('<div class="story"><img src="img/t4.jpg" alt=""><div class="story-t">'+palImg(26)+'<div><b>{{IG}}</b><span>Publicidad</span></div></div><div class="story-p"><i style="width:62%"></i></div><button class="story-c">Enviar mensaje</button></div>', {bg:'#000'}) : '')+
      '</div><p class="smallnote" style="text-align:center;margin-top:10px">Simulación de cómo los encuentra la gente de la zona. La inversión en anuncios va aparte.</p>';
  }
  function type(){
    const full = 'snacks en tepic', r = ++st.run; st.q=''; st.typing=true; render(); let i=0;
    const step=()=>{ if(r!==st.run) return; i++; st.q=full.slice(0,i); if(i>=full.length){ st.typing=false; } render(); if(st.typing) ctx.t(step,70); };
    ctx.t(step, 300);
  }
  bindAct(el, (a,v) => { if (a==='on'){ st.on = v==='1'; type(); } });
  type();
};

/* ================= 15. Mantenimiento ================= */
SIM.mant = function(el, ctx){
  const CH = [['Sitio en línea','shield'],['Certificado de seguridad activo','check'],['Carga en 0.9 segundos','bolt'],['Respaldo de hoy guardado','report'],['Menú sincronizado con los QR','qr']];
  const REQ = [['Cambiar Tosti-Aguachile a $105','ta'],['Agregar promo 2x1 de fresas','fc'],['Nuevo horario de domingo','hr']];
  const st = {ok:0, req:null, step:0, price:99};
  function render(){
    el.innerHTML = '<div class="mt"><div class="mt-hd"><div><span class="lbl">Su página</span><b>{{DOMINIO}}</b></div><span class="mt-live"><i></i>En línea</span></div>'+
      '<div class="mt-ch">'+CH.map((c,i)=>'<div class="'+(i<st.ok?'on':'')+'">'+I(c[1],16)+'<span>'+c[0]+'</span><em>'+(i<st.ok?I('check',14,2.6):'')+'</em></div>').join('')+'</div>'+
      '<div class="mt-rq"><span class="lbl">Pidan un cambio por WhatsApp</span><div class="opts">'+REQ.map(r=>'<button data-a="req" data-v="'+r[1]+'" aria-pressed="'+(st.req===r[1])+'">'+r[0]+'</button>').join('')+'</div>'+
      (st.req?'<div class="mt-tl">'+['Recibido','En proceso','Publicado'].map((t,i)=>'<div class="'+(i<st.step?'on':'')+'"><i></i><span>'+t+'</span></div>').join('')+'</div>':'')+
      (st.step>=3?'<div class="mt-prev pop"><div class="ws-it"><img src="img/'+(st.req==='fc'?'t7':'t1')+'.jpg" alt=""><div class="ws-it-t"><b>'+(st.req==='fc'?'Fresas con crema 2x1':st.req==='hr'?'Horario de domingo':'Tosti-Aguachile')+'</b><span>Actualizado en la página y en los QR</span><div class="ws-it-f"><em>'+(st.req==='fc'?'2x1':st.req==='hr'?'1:00 a 9:00 p. m.':'$105')+'</em></div></div></div></div>':'')+
      '</div></div>';
  }
  function runChecks(){ st.ok=0; render(); const s=()=>{ st.ok++; render(); if(st.ok<CH.length) ctx.t(s,380); }; ctx.t(s,400); }
  bindAct(el, (a,v) => {
    if (a==='req'){ st.req=v; st.step=0; render(); const s=()=>{ st.step++; render(); if(st.step<3) ctx.t(s,900); else ctx.toast('Cambio publicado'); }; ctx.t(s,300); }
  });
  runChecks();
};

/* ================= 16. Contenido (bloqueado) ================= */
SIM.contenido = function(el, ctx){
  const st = {peek:false, left:0, i:0, run:0};
  function render(){
    const f = REEL[st.i];
    el.innerHTML = '<div class="sim-row">'+phone('<div class="reel'+(st.peek?'':' locked')+'"><div class="reel-img kb" style="background-image:url('+f[0]+')"></div><div class="reel-sh"></div>'+
      '<div class="reel-cap pop">'+f[1]+'</div><div class="reel-side">'+I('heart',22)+I('wa',22)+I('send',22)+'</div>'+
      '<div class="reel-u">'+palImg(26)+'<b>{{TIKTOK}}</b></div><div class="reel-pr"><i style="width:'+((st.i+1)/REEL.length*100)+'%"></i></div>'+
      (st.peek?'<div class="reel-cd mono">'+st.left+'</div>':'<div class="reel-lock"><div class="lockb" style="width:72px;height:72px">'+I('lock',30,2)+'</div><b>Contenido bloqueado</b><span>Se desbloquea con su primer servicio</span></div>')+'</div>', {bg:'#000'})+
      '<div class="ownr"><span class="lbl">Muestra</span><b>Vean 5 segundos</b><p class="smallnote">Así se ve el estilo de reel que haríamos para {{NOMBRE}}. Lo completo se entrega al confirmar su primer servicio.</p><button class="sbtn pri" data-a="peek" '+(st.peek?'disabled':'')+' style="justify-content:center">'+I('eye',15)+' Ver 5 segundos</button>'+
      '<div class="ownr-l">'+SV.contenido.inc.map(x=>'<span>'+I('lock',13)+x+'</span>').join('')+'</div></div></div>';
  }
  const cyc = () => { st.i=(st.i+1)%REEL.length; render(); ctx.t(cyc, 2300); };
  bindAct(el, a => {
    if (a==='peek' && !st.peek){ st.peek=true; st.left=5; render(); const r=++st.run; const tk=()=>{ if(r!==st.run) return; st.left--; if(st.left<=0){ st.peek=false; render(); return; } render(); ctx.t(tk,1000); }; ctx.t(tk,1000); }
  });
  render(); ctx.t(cyc, 2300);
};
