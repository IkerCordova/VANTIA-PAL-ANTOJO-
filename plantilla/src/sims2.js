/* ================= 4. WhatsApp con IA ================= */
function waPhone(msgs, o){
  o = o || {};
  const chips = o.chips || [];
  return phone('<div class="wa">'+
    '<div class="wa-hd">'+I('arrowL',18)+palImg(34)+'<div><b>{{NOMBRE}}</b><span>'+(o.typing?'escribiendo…':'en línea')+'</span></div></div>'+
    '<div class="wa-body view">'+msgs.map(m=>m.sys?'<div class="wa-sys">'+m.h+'</div>':'<div class="wa-m '+m.f+'">'+m.h+'<i>'+m.t+(m.f==='me'?' ✓✓':'')+'</i></div>').join('')+
      (o.typing?'<div class="wa-m bot typing"><span></span><span></span><span></span></div>':'')+'</div>'+
    (chips.length?'<div class="wa-chips">'+chips.map(c=>'<button data-a="say" data-v="'+esc(c)+'">'+esc(c)+'</button>').join('')+'</div>':'')+
    (o.input?'<form class="wa-in" data-f="1"><input id="waInput" type="text" placeholder="Escribe un mensaje" autocomplete="off" aria-label="Escribe un mensaje"><button type="submit" aria-label="Enviar">'+I('send',17)+'</button></form>':'<div class="wa-in"><span>Escribe un mensaje</span></div>')+
    '</div>', {bg:'#0b141a', time:o.time||'3:47'});
}
SIM.wa = function(el, ctx){
  let min = 47;
  const st = {msgs:[], typing:false, chips:[], flow:null, order:[], cur:null, ev:0};
  const tm = () => '3:'+String(min).padStart(2,'0')+' a. m.';
  const MAIN = ['Ver menú','Hacer pedido','Sucursales y horario','Cotizar evento'];
  function render(){
    el.innerHTML = '<div class="sim-row">'+waPhone(st.msgs, {typing:st.typing, chips:st.typing?[]:st.chips, input:true})+
      '<div class="ownr"><span class="lbl">Pruébenlo</span><b>Escriban como cliente</b><p class="smallnote">Toquen una opción o escriban: “¿cuánto cuesta el tosti?”, “¿dónde están?”, “quiero pedir”, “cotizar fiesta”.</p>'+
      '<div class="tgl" style="font-size:13px"><span>Hora del mensaje</span><b class="mono">3:47 a. m.</b></div><p class="smallnote">El local está cerrado y aun así contesta al instante.</p><button class="sbtn" data-a="restart">'+I('refresh',14)+' Empezar de nuevo</button></div></div>';
    const b = el.querySelector('.wa-body'); if (b) b.scrollTop = b.scrollHeight;
  }
  function me(t){ st.msgs.push({f:'me', h:esc(t), t:tm()}); }
  function bot(h, chips, d){
    st.typing = true; st.chips = []; render();
    ctx.t(()=>{ min = Math.min(59, min+1); st.typing=false; st.msgs.push({f:'bot', h, t:tm()}); st.chips = chips||[]; render(); }, d||900);
  }
  const menuTxt = () => '<b>Menú {{NOMBRE}}</b><br>'+MENU.map(m=>'• '+m.n+' — '+(m.p?money(m.p):m.tag)).join('<br>')+'<br><br>¿Te preparo algo?';
  const sucTxt = () => '<b>Nuestras sucursales</b><br>'+SUCS.map(s=>'• '+s.n+': '+s.a).join('<br>')+'<br><br>Roma abre de lunes a domingo de 2:00 a 9:00 p. m.';
  function route(raw){
    const t = raw.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
    if (st.flow==='prod'){
      const it = BOT_ITEMS.find(x=>t.includes(x[0].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').slice(0,12)));
      if (it){ st.cur=it; st.flow='qty'; return bot('¿Cuántos <b>'+it[0]+'</b> te preparo?', ['1','2','3']); }
    }
    if (st.flow==='qty' && /^\d+$/.test(t.trim())){ st.order.push([st.cur[0], st.cur[1], +t.trim()]); st.flow='more'; return bot('Listo, agregué '+t.trim()+' × '+st.cur[0]+'. ¿Algo más?', ['Agregar otro','Es todo']); }
    if (st.flow==='more' && t.includes('agregar')){ st.flow='prod'; return bot('¿Qué más se te antoja?', BOT_ITEMS.map(x=>x[0])); }
    if (st.flow==='more' && (t.includes('todo')||t.includes('no'))){ st.flow='suc'; return bot('¿En qué sucursal lo recoges?', SUCS.map(s=>s.n)); }
    if (st.flow==='suc'){
      const s = SUCS.find(x=>t.includes(x.n.toLowerCase().slice(0,4)));
      if (s){ st.flow=null; const tot = st.order.reduce((a,o)=>a+o[1]*o[2],0);
        const h = '<b>Pedido registrado</b><br>'+st.order.map(o=>'• '+o[2]+' × '+o[0]).join('<br>')+'<br>Total: <b>'+money(tot)+'</b><br>Recoges en: '+s.n+'<br><br>Te escribimos cuando esté listo.';
        st.order=[]; bot(h, ['Ver menú','Gracias'], 1200);
        ctx.t(()=>{ st.msgs.push({sys:true, h:'Aviso enviado al equipo de {{NOMBRE}}'}); render(); }, 1700);
        return; }
    }
    if (st.flow==='evp' && /\d+/.test(t)){ st.ev = +t.match(/\d+/)[0]; st.flow='evd'; return bot('¡Qué buena fiesta! ¿Para qué fecha?', ['Este fin de semana','El próximo mes','Diciembre']); }
    if (st.flow==='evd'){ st.flow=null; return bot('<b>Cotización estimada</b><br>'+st.ev+' personas × $90 = <b>'+money(st.ev*90)+'</b><br>Incluye Tosti-Aguachile o fresas con crema por persona.<br><small>Precio de ejemplo.</small><br><br>Le paso tus datos al equipo para confirmar la fecha: <b>'+esc(raw)+'</b>.', ['Ver menú','Gracias'], 1300); }
    if (/(evento|fiesta|cumple|posada|escuela|empresa|cotiz)/.test(t)){ st.flow='evp'; return bot('Hacemos paquetes para eventos. ¿Para cuántas personas?', ['20','50','100']); }
    if (/(pedi|pedir|orden|quiero|antoja)/.test(t)){ st.flow='prod'; return bot('¡Va! ¿Qué te preparamos?', BOT_ITEMS.map(x=>x[0])); }
    if (/(menu|carta|precio|cuanto|cuesta|tosti|fresa|elote)/.test(t)) return bot(menuTxt(), ['Hacer pedido','Promos de hoy']);
    if (/(promo|oferta|2x1|descuento)/.test(t)) return bot('<b>Promos de hoy</b><br>• Tosti-Aguachile a $99<br>• Fresas con crema 2x$99<br>• Tosti-Elote 3x2<br>• Vaso de elote 2x1', ['Hacer pedido','Ver menú']);
    if (/(donde|ubica|sucursal|direcc|horario|abren|hora|cierran|llegar)/.test(t)) return bot(sucTxt(), ['Hacer pedido','Ver menú']);
    if (/(gracias|grax|thank)/.test(t)) return bot('¡A ti! Aquí estoy a cualquier hora. Que lo disfrutes.', MAIN);
    if (/(hola|buenas|hey|que tal)/.test(t)) return bot('¡Hola! Soy el asistente de {{NOMBRE}}. ¿Qué se te antoja?', MAIN);
    return bot('Te ayudo con el menú, pedidos, sucursales o eventos. ¿Qué necesitas?', MAIN);
  }
  function say(t){ if (!t || st.typing) return; me(t); render(); route(t); }
  function start(){ min=47; Object.assign(st,{msgs:[],typing:false,chips:[],flow:null,order:[],cur:null}); render();
    ctx.t(()=>{ me('Hola, ¿siguen abiertos? Se me antojó algo'); render(); ctx.t(()=>bot('¡Hola! El local abre a las 2:00 p. m., pero yo te atiendo a cualquier hora. Puedo apartarte tu pedido o cotizar un evento. ¿Qué se te antoja?', MAIN, 1100), 300); }, 500); }
  bindAct(el, (a, v) => { if (a==='say') say(v); if (a==='restart') start(); });
  el.addEventListener('submit', e => { e.preventDefault(); const i = el.querySelector('#waInput'); if (i){ const v = i.value.trim(); i.value=''; say(v); ctx.t(()=>{ const n = el.querySelector('#waInput'); if(n) n.focus(); }, 30); } });
  start();
};

/* ================= 5. Google Maps ================= */
SIM.maps = function(el, ctx){
  const st = {d:0};
  const PH = ['img/t1.jpg','img/plate.jpg','img/t4.jpg','img/cup.jpg','img/t7.jpg','img/t5.jpg'];
  function card(){
    const d = st.d, k = d/60;
    const rev = Math.round(24*k), photos = Math.min(PH.length, Math.floor(d/9)), vis = Math.round(12 + 73*k);
    const rating = rev ? (4.5 + .3*k).toFixed(1) : null;
    return '<div class="gmap">'+
      '<div class="gmap-s">'+I('search',16)+'<span>snacks cerca de mí</span></div>'+
      '<div class="gmap-m"><div class="gmap-grid"></div>'+[[18,30],[70,24],[30,72],[82,66],[55,48]].map((p,i)=>'<i class="gpin'+(i===4?' me':'')+'" style="left:'+p[0]+'%;top:'+p[1]+'%;'+(i===4?'transform:translate(-50%,-100%) scale('+(1+.5*k).toFixed(2)+')':'')+'">'+(i===4?palImg(22):'')+'</i>').join('')+'</div>'+
      '<div class="gmap-c">'+
        '<div class="gmap-ph">'+(photos? PH.slice(0,photos).map(p=>'<img src="'+p+'" alt="">').join('') : '<div class="gmap-noph">Sin fotos del negocio</div>')+'</div>'+
        '<div class="gmap-t"><b>{{NOMBRE}}</b>'+(rating?'<div class="gmap-r"><span>'+rating+'</span><span class="gst">★★★★★</span><span>('+rev+')</span></div>':'<div class="gmap-r muted2">Sin reseñas</div>')+
        '<div class="gmap-k">Snack · Roma #9, Cd. del Valle</div><div class="gmap-o">'+(d>=6?'<b>Abierto</b> · Cierra 9 p. m.':'Horario no disponible')+'</div></div>'+
        '<div class="gmap-btns"><span>'+I('route',15)+' Cómo llegar</span><span>'+I('phone',15)+' Llamar</span>'+(d>=15?'<span>'+I('menu',15)+' Menú</span><span>'+I('wa',15)+' Pedir</span>':'')+'</div>'+
        '<div class="gmap-bar"><div><span>Aparece en búsquedas</span><b>'+vis+'%</b></div><i><em style="width:'+vis+'%"></em></i></div>'+
      '</div></div>';
  }
  el.innerHTML = '<div id="mapsCard"></div><div class="maps-ctl"><div class="maps-lab"><span class="lbl">Días con Vantia</span><b class="mono" id="mapsLab">Día 0</b></div>'+
    '<input id="mapsDay" type="range" min="0" max="60" step="1" value="0" aria-label="Días con Vantia">'+
    '<div class="simbar"><button class="sbtn pri" data-a="play">'+I('play',14)+' Reproducir 60 días</button><button data-a="zero">Día 0</button></div>'+
    '<p class="smallnote">Simulación ilustrativa de metas de trabajo. No es una garantía de resultados.</p></div>';
  function upd(fromInput){ el.querySelector('#mapsCard').innerHTML = card(); el.querySelector('#mapsLab').textContent = 'Día '+st.d; if(!fromInput) el.querySelector('#mapsDay').value = st.d; }
  let run = 0;
  el.addEventListener('input', e => { if (e.target.id==='mapsDay'){ run++; st.d = +e.target.value; upd(true); } });
  bindAct(el, a => {
    if (a==='zero'){ run++; st.d=0; upd(); }
    if (a==='play'){ const r = ++run; st.d=0; upd(); const step=()=>{ if(r!==run) return; st.d=Math.min(60,st.d+2); upd(); if(st.d<60) ctx.t(step,70); else ctx.toast('Día 60: perfil completo y reseñas creciendo'); }; ctx.t(step,200); }
  });
  upd();
  if (ctx.auto) ctx.t(()=>{ const b = el.querySelector('[data-a="play"]'); if (b && st.d===0) b.click(); }, 800);
};

/* ================= 6. Reseñas con IA ================= */
SIM.resenas = function(el, ctx){
  const st = {i:0, tone:'c', out:'', done:false, run:0};
  function render(){
    const r = REVIEWS[st.i];
    el.innerHTML = '<div class="rv-card">'+
      '<div class="rv-h"><span class="rv-av">'+r.n[0]+'</span><div><b>'+r.n+'</b><span>Reseña en Google · hace 2 horas</span></div></div>'+
      '<div class="rv-st">'+'★'.repeat(r.s)+'<span>'+'★'.repeat(5-r.s)+'</span></div><p class="rv-t">'+r.t+'</p>'+
      '<div class="rv-reply'+(st.out?' on':'')+'"><div class="rv-o">'+palImg(26)+'<div><b>{{NOMBRE}} (propietario)</b><span>'+(st.done?'Respondido con IA · revisado':'Redactando con IA…')+'</span></div></div>'+
      '<p>'+(st.out?esc(st.out)+(st.done?'':'<i class="caret"></i>'):'')+'</p></div>'+
      '</div>'+
      '<div class="simbar" style="margin-top:16px"><button data-a="tone" data-v="c" aria-pressed="'+(st.tone==='c')+'">Tono cercano</button><button data-a="tone" data-v="f" aria-pressed="'+(st.tone==='f')+'">Tono formal</button></div>'+
      '<div class="simbar" style="margin-top:10px"><button class="sbtn pri" data-a="gen">'+I('spark',15)+' Responder con IA</button><button data-a="next">Siguiente reseña '+I('arrow',14)+'</button></div>'+
      '<p class="smallnote" style="text-align:center;margin-top:12px">Reseñas de ejemplo. Ustedes aprueban el tono una sola vez.</p>';
  }
  function gen(){
    const full = REVIEWS[st.i].r[st.tone]; st.out=''; st.done=false; const run = ++st.run; let i=0;
    const step=()=>{ if(run!==st.run) return; i+=2; st.out=full.slice(0,i); if(i>=full.length){ st.out=full; st.done=true; } render(); if(!st.done) ctx.t(step,22); };
    step();
  }
  bindAct(el, (a,v) => {
    if (a==='gen') gen();
    if (a==='next'){ st.i=(st.i+1)%REVIEWS.length; st.out=''; st.done=false; st.run++; render(); }
    if (a==='tone'){ st.tone=v; if (st.out) gen(); else render(); }
  });
  render();
  if (ctx.auto) ctx.t(gen, 700);
};

/* ================= 7. Perfil de redes ================= */
function igAfter(){
  const hl = [['menu','Menú'],['star','Promos'],['pin','Sucursales'],['event','Eventos'],['heart','Reseñas']];
  return '<div class="iga">'+
    '<div class="iga-top"><b>{{IG}}</b>'+I('menu',18)+'</div>'+
    '<div class="iga-h">'+palImg(70,'box-shadow:0 0 0 2px #000,0 0 0 4px #fff')+'<div class="iga-s"><div><b>24</b><span>publicaciones</span></div><div><b>300</b><span>meta seguidores</span></div><div><b>2</b><span>seguidos</span></div></div></div>'+
    '<div class="iga-b"><b>{{NOMBRE}} · Snacks en {{CIUDAD}}</b><span>Restaurante de snacks</span>Dulces y salados que se antojan.<br>Roma · Gobernadores · La Cantera<br>Lun a dom · 2 a 9 p. m. · Pide aquí abajo<br><a>{{DOMINIO}}/menu</a></div>'+
    '<div class="iga-btn"><span class="p">Seguir</span><span>Mensaje</span><span>Pedir</span></div>'+
    '<div class="iga-hl">'+hl.map(h=>'<div><i>'+I(h[0],18)+'</i><span>'+h[1]+'</span></div>').join('')+'</div>'+
    '<div class="iga-g">'+['t1','plate','t4','cup','t7','t9'].map(x=>'<img src="img/'+x+'.jpg" alt="">').join('')+'</div></div>';
}
function ttAfter(){
  return '<div class="tta"><div class="tta-l">'+palImg(64)+'<b>{{NOMBRE}} Tpc</b><span>@{{TIKTOK}}</span>'+
    '<div class="tta-s"><div><b>11</b><span>Siguiendo</span></div><div><b>1,006</b><span>Seguidores</span></div><div><b>7,573</b><span>Me gusta</span></div></div>'+
    '<div class="tta-btn"><span class="p">Seguir</span><span>Mensaje</span></div>'+
    '<p>Snacks dulces y salados en {{CIUDAD}} · 3 sucursales<br>'+I('route',12)+' {{DOMINIO}}/menu</p></div>'+
    '<div class="tta-v">'+[['tt1','Menú','62.6K'],['tt3','Sucursales','24.4K'],['tt2','Promos','14.6K']].map(v=>'<div><img src="img/'+v[0]+'.jpg" alt=""><em>Fijado</em><b>'+v[1]+'</b><span>'+I('play',10)+' '+v[2]+'</span></div>').join('')+'</div></div>';
}
function fbAfter(){
  return '<div class="fba"><div class="fba-c"><img src="img/super.jpg" alt=""></div><div class="fba-a">'+palImg(80,'border:4px solid #fff')+'</div>'+
    '<b class="fba-n">{{NOMBRE}}</b><div class="fba-f">364 seguidores · Snack · {{CIUDAD}}</div><div class="fba-o"><b>Abierto ahora</b> · 3 sucursales · Pide por WhatsApp</div>'+
    '<div class="fba-btn"><span class="p">'+I('wa',14)+' Pedir ahora</span><span>Mensaje</span><span>Seguir</span></div>'+
    '<div class="fba-t"><span class="on">Todo</span><span>Menú</span><span>Reseñas</span><span>Fotos</span><span>Reels</span></div>'+
    '<div class="fba-g">'+['t1','t4','t7'].map(x=>'<img src="img/'+x+'.jpg" alt="">').join('')+'</div></div>';
}
SIM.perfil = function(el, ctx){
  const st = {k:'ig', x:50};
  function render(){
    const p = PROF[st.k];
    el.innerHTML = '<div class="simbar" style="margin-bottom:14px">'+Object.keys(PROF).map(k=>'<button data-a="tab" data-v="'+k+'" aria-pressed="'+(k===st.k)+'">'+PROF[k].n+'</button>').join('')+'</div>'+
      '<div class="ba-wrap" style="aspect-ratio:'+p.ar+'"><img class="ba-before" src="'+p.img+'" alt="Perfil actual de '+p.n+'">'+
        '<div class="ba-after" style="clip-path:inset(0 0 0 '+st.x+'%)">'+p.after()+'</div>'+
        '<div class="ba-line" style="left:'+st.x+'%"><span>'+I('arrowL',12)+I('arrow',12)+'</span></div>'+
        '<span class="ba-tag l">HOY</span><span class="ba-tag r">CON VANTIA</span>'+
        '<input id="baRange" class="ba-range" type="range" min="0" max="100" value="'+st.x+'" aria-label="Comparar antes y después"></div>'+
      '<div class="ba-fix">'+p.fixes.map(f=>'<span>'+I('check',13,2.4)+f+'</span>').join('')+'</div>'+
      '<p class="smallnote" style="text-align:center;margin-top:10px">Izquierda: captura real de hoy. Derecha: propuesta de Vantia. Arrastren la línea.</p>';
  }
  el.addEventListener('input', e => { if (e.target.id==='baRange'){ st.x=+e.target.value; const a=el.querySelector('.ba-after'), l=el.querySelector('.ba-line'); if(a) a.style.clipPath='inset(0 0 0 '+st.x+'%)'; if(l) l.style.left=st.x+'%'; } });
  bindAct(el, (a,v) => { if (a==='tab'){ st.k=v; st.x=50; render(); } });
  render();
  if (ctx.auto){ let x=50, dir=-1; const sw=()=>{ x+=dir*2; if(x<=18) dir=1; if(dir===1&&x>=50){ st.x=50; const a=el.querySelector('.ba-after'),l=el.querySelector('.ba-line'),r=el.querySelector('#baRange'); if(a)a.style.clipPath='inset(0 0 0 50%)'; if(l)l.style.left='50%'; if(r) r.value=50; return; } st.x=x; const a=el.querySelector('.ba-after'),l=el.querySelector('.ba-line'),r=el.querySelector('#baRange'); if(a)a.style.clipPath='inset(0 0 0 '+x+'%)'; if(l)l.style.left=x+'%'; if(r) r.value=x; ctx.t(sw,16); }; ctx.t(sw,700); }
};
