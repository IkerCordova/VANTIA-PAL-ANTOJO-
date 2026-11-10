/* ================= Estado del plan ================= */
const PLAN = {sel:new Set(['qr','nfc','web']), opt:{webLvl:'pro', nfcQty:3, mapsLvl:'basico'}, pack:null, more:false};
try { const raw = localStorage.getItem('pa-plan-v1'); if (raw){ const o = JSON.parse(raw); if (o && Array.isArray(o.sel)){ PLAN.sel = new Set(o.sel.filter(id => SV[id] && id!=='contenido')); Object.assign(PLAN.opt, o.opt||{}); PLAN.pack = PACKS.some(p=>p.id===o.pack) ? o.pack : null; } } } catch(e){}
function savePlan(){ try { localStorage.setItem('pa-plan-v1', JSON.stringify({sel:[...PLAN.sel], opt:PLAN.opt, pack:PLAN.pack})); } catch(e){} }

function priceOf(id){
  if (id==='web') return {esencial:2999, pro:4999, eco:7999}[PLAN.opt.webLvl] || 4999;
  if (id==='nfc') return PLAN.opt.nfcQty===1 ? 499 : 1000;
  if (id==='maps') return PLAN.opt.mapsLvl==='premium' ? 1499 : 899;
  return SV[id].price;
}
function optName(id){
  if (id==='web') return 'Nivel '+({esencial:'Esencial', pro:'Profesional', eco:'Ecosistema'})[PLAN.opt.webLvl];
  if (id==='nfc') return PLAN.opt.nfcQty===1 ? '1 tarjeta' : 'Pack de 3 tarjetas';
  if (id==='maps') return PLAN.opt.mapsLvl==='premium' ? 'Premium' : 'Básico';
  return SV[id].per ? 'Mensual' : 'Pago único';
}
function priceTxt(id){ const s = SV[id]; if (id==='contenido') return 'Regalo'; return (s.from && id!=='maps' ? 'desde ' : '') + money(priceOf(id)) + (s.per||''); }
function tileTxt(id){ const s = SV[id]; if (id==='maps') return '<small>desde</small>$899'; return (s.from?'<small>desde</small>':'')+money(s.price)+(s.per?'<small>al mes</small>':''); }
function inPlan(id){ return PLAN.sel.has(id); }

function extras(pk){ return ORDER.filter(id => PLAN.sel.has(id) && !pk.set.includes(id)); }
function totals(){
  const pk = PLAN.pack && PACKS.find(p=>p.id===PLAN.pack);
  let one = 0, mon = 0;
  const ids = pk ? extras(pk) : [...PLAN.sel];
  ids.forEach(id => { const s = SV[id]; if (s.per==='/mes') mon += priceOf(id); else one += priceOf(id); });
  if (pk) one += pk.p;
  return {one, mon, pk:pk||null};
}
function suggestion(){
  if (PLAN.pack || !PLAN.sel.size) return null;
  const ids = [...PLAN.sel];
  if (PLAN.sel.has('web') && PLAN.opt.webLvl==='eco') return null;
  const t = totals();
  const cost = t.one + (PLAN.sel.has('mant') ? 3*priceOf('mant') : 0);
  if (ids.some(id => SV[id].per && id!=='mant')) return null;
  const c = PACKS.filter(pk => ids.every(id => pk.set.includes(id)) && !(PLAN.sel.has('maps') && PLAN.opt.mapsLvl==='premium' && pk.id!=='todo')).filter(pk => pk.p < cost).sort((a,b)=>a.p-b.p)[0];
  if (!c) return null;
  const extra = c.set.filter(id => !PLAN.sel.has(id)).map(id => SV[id].name);
  return {pk:c, cost, extra};
}

/* ================= Construcción de la página ================= */
const $ = s => document.querySelector(s);
function toast(msg){ const t = document.createElement('div'); t.className='toast'; t.setAttribute('role','status'); t.textContent=msg; document.body.appendChild(t); setTimeout(()=>t.remove(), 2700); }

function buildOrbit(){
  const nodes = ORBITA;
  const R = 38, n = nodes.length;
  const pts = nodes.map((x,i) => { const a = (-90 + i*360/n) * Math.PI/180; return [50 + R*Math.cos(a), 50 + R*Math.sin(a)]; });
  let svg = '<svg class="rings" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="none" stroke="rgba(255,255,255,.08)" vector-effect="non-scaling-stroke"/><circle cx="50" cy="50" r="'+R+'" fill="none" stroke="rgba(255,255,255,.22)" stroke-dasharray="2 6" vector-effect="non-scaling-stroke"/><circle cx="50" cy="50" r="24" fill="none" stroke="rgba(255,255,255,.1)" vector-effect="non-scaling-stroke"/>';
  pts.forEach(p => { svg += '<line x1="50" y1="50" x2="'+p[0].toFixed(2)+'" y2="'+p[1].toFixed(2)+'" stroke="rgba(255,255,255,.14)" vector-effect="non-scaling-stroke"/><line class="flow" x1="50" y1="50" x2="'+p[0].toFixed(2)+'" y2="'+p[1].toFixed(2)+'" stroke="rgba(255,255,255,.75)" stroke-width="1.4" vector-effect="non-scaling-stroke"/>'; });
  svg += '</svg>';
  const html = nodes.map((x,i) => '<div class="onode '+x[1]+'" style="left:'+pts[i][0].toFixed(2)+'%;top:'+pts[i][1].toFixed(2)+'%"><div class="inner"><button data-open="'+x[0]+'" aria-label="Ver '+x[2]+'">'+I(SV[x[0]].ic, 24)+'</button><span class="nm">'+x[2]+'</span>'+(x[1]==='lock'?'<span class="tg">Exclusivo</span>':'')+'</div></div>').join('');
  $('#orbit').innerHTML = '<div class="spin">'+svg+html+'</div><div class="ocenter"><img src="img/logo.png" alt="{{NOMBRE}}"></div>';
}
function buildStats(){
  const S = CIFRAS;
  $('#stats').innerHTML = S.map(s => '<button class="stat rv" data-open="'+s[3]+'"><span class="s">'+s[2]+'</span><span class="n" data-count="'+s[4]+'" data-suf="'+s[5]+'">'+s[0]+'</span><span class="t">'+s[1]+'</span></button>').join('');
}
function buildMarq(){
  const L = MARQUESINA;
  const one = L.map((x,i) => '<button data-lb="'+i+'" aria-label="Ver promo de {{NOMBRE}}"><img src="img/'+x+'.jpg" alt="" loading="lazy"></button>').join('');
  $('#marq').innerHTML = one + one.replace(/<button /g, '<button tabindex="-1" aria-hidden="true" ');
  window.MARQ = L.map(x => ['img/'+x+'.jpg','Promoción real de {{NOMBRE}}']);
}
function buildJourney(){
  const J = RECORRIDO;
  $('#journey').innerHTML = J.map((j,i) => '<button class="jstep spot" data-open="'+j[0]+'"><div class="k"><span>0'+(i+1)+'</span>'+I(SV[j[0]].ic,22)+'</div><h3>'+j[1]+'</h3><p>'+j[2]+'</p><span class="go">Ver demo '+I('arrow',14)+'</span></button>').join('');
}
function webPreview(){
  return '<div class="ws" style="position:relative;inset:auto;height:auto;overflow:visible">'+
    '<div class="ws-nav">'+palImg(24)+'<b>{{NOMBRE}}</b><div class="ws-links"><button class="on">Inicio</button><button>Menú</button><button>Sucursales</button></div></div>'+
    '<div class="ws-hero" style="height:200px"><img src="img/plate.jpg" alt=""><div class="ws-hero-t"><span>Dulces y salados · {{CIUDAD}}</span><b>Snacks para<br>antojarse.</b></div></div>'+
    '<div class="ws-sec"><div class="ws-h">Promos de hoy</div><div class="ws-promos"><img src="img/t1.jpg" alt=""><img src="img/t4.jpg" alt=""><img src="img/t7.jpg" alt=""></div></div>'+
    '<div class="ws-sec" style="display:flex;flex-direction:column;gap:8px">'+MENU.slice(0,3).map(m=>'<div class="ws-it"><img src="'+m.img+'" alt=""><div class="ws-it-t"><b>'+m.n+'</b><span>'+m.d+'</span><div class="ws-it-f"><em>'+money(m.p)+'</em><span class="ws-add">Agregar</span></div></div></div>').join('')+'</div></div>';
}
function previewOf(id){
  if (id==='qr') return '<div class="pvq"><div class="mini-ph"><div class="scr"><div class="cam"></div><div class="frame"><i></i><i></i><i></i><i></i><div class="qrimg">'+QR(60)+'</div><div class="scan"></div></div>'+
    '<div class="menu"><div style="display:flex;align-items:center;gap:6px;margin-bottom:4px">'+palImg(22)+'<b style="font-size:11px">{{NOMBRE}}</b></div>'+MENU.slice(0,4).map(m=>'<div class="mrow"><img src="'+m.img+'" alt=""><div><b>'+m.n+'</b><span>'+m.d+'</span></div><em>'+(m.p?money(m.p):m.tag)+'</em></div>').join('')+'</div></div></div></div>';
  if (id==='nfc') return '<div class="pvn">'+['maps','ig','fb'].map(k=>'<div class="nfc-mini"><div style="transform:scale(.64);transform-origin:top left;width:182px;height:294px">'+nfcCard(k)+'</div></div>').join('')+'<div class="waves"><i></i><i></i><i></i></div></div>';
  if (id==='web') return '<div class="pvw"><div class="bar"><i></i><i></i><i></i><span>{{DOMINIO}}</span></div><div class="page">'+webPreview()+'</div></div>';
  return '';
}
function addBtn(id, short){ return '<button class="add" data-add="'+id+'" aria-pressed="'+inPlan(id)+'">'+I('plus',16,2.2)+'<span>'+(inPlan(id)?'En mi plan':(short?'Agregar':'Agregar a mi plan'))+'</span></button>'; }
function buildCore(){
  $('#coreGrid').innerHTML = ['qr','nfc','web'].map((id,i) => { const s = SV[id];
    const sub = id==='web' ? 'Esencial $2,999 · Ecosistema $7,999' : id==='nfc' ? 'Pack de 3 · $499 cada una' : 'Pago único, 3 sucursales';
    return '<article class="ctile spot rv"><div class="pv" data-open="'+id+'" role="button" tabindex="0" aria-label="Ver demo de '+s.name+'">'+previewOf(id)+'</div>'+
      '<div class="bd"><div class="nb"><span class="lbl">0'+(i+1)+' · '+(id==='qr'?'Menú QR':id==='nfc'?'Tarjetas NFC':'Web')+'</span><span class="ic" style="width:40px;height:40px">'+I(s.ic,20)+'</span></div>'+
      '<h3>'+s.name+'</h3><p>'+s.short+'</p><div class="pr"><b>'+money(s.price)+'</b><span>'+sub+'</span></div>'+
      '<div class="acts"><button class="btn btn-w btn-s" data-open="'+id+'">'+I('play',15)+' Ver funcionando</button>'+addBtn(id, true)+'</div></div></article>';
  }).join('');
}
function buildEco(){
  $('#ecoGrid').innerHTML = SERVICES.filter(s=>s.tier==='sec').map(s =>
    '<div class="stile spot rv" data-open="'+s.id+'" role="button" tabindex="0" aria-label="Ver demo de '+s.name+'"><div class="hd"><span class="ic">'+I(s.ic,22)+'</span><span class="pr">'+tileTxt(s.id)+'</span></div>'+
    '<div><h3>'+s.name+'</h3><p style="margin-top:6px">'+s.short+'</p></div><div class="ft"><span class="demo">Ver demo '+I('arrow',14)+'</span>'+addBtn(s.id, true)+'</div></div>').join('');
}
function buildVault(){
  const v = $('#vault'), un = PLAN.sel.size>0;
  v.classList.toggle('unlocked', un);
  v.dataset.open = 'contenido';
  v.innerHTML = '<div class="mos"><div class="row">'+['plate','cup','tt1','tt2','tt3','t4'].map(x=>'<div class="vreel"><img src="img/'+x+'.jpg" alt=""></div>').join('')+'</div>'+
    '<div class="row"><div class="doc"><img src="img/b-ig.jpg" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:8px"></div><div class="doc" style="display:grid;grid-template-columns:repeat(10,1fr);gap:4px">'+Array.from({length:30},(_,i)=>'<i style="aspect-ratio:1/1;border-radius:3px;background:'+([2,5,9,12,16,19,23,26].includes(i)?'#fff':'#2a2a2a')+'"></i>').join('')+'</div><div class="doc"><div style="height:10px;width:60%;background:#fff;border-radius:5px;margin-bottom:12px"></div><div style="height:8px;width:80%;background:#333;border-radius:5px;margin-bottom:8px"></div><div style="height:8px;width:70%;background:#333;border-radius:5px"></div></div></div></div>'+
    '<div class="veil"><div><div class="lockb">'+I(un?'unlock':'lock',40,2)+'</div><span class="st">'+(un?'Incluido con su plan':'Exclusivo para clientes')+'</span><h3 class="d">'+(un?'Se abre al confirmar<br>su primer servicio.':'Se desbloquea con<br>su primer servicio.')+'</h3><p>'+(un?'Ya tienen piezas en su plan: al confirmar, les entregamos todo lo de abajo.':'Elijan cualquier pieza del ecosistema y esta sección se abre completa.')+'</p><span class="btn btn-w btn-s" style="margin-top:6px">'+I('eye',15)+' Ver qué hay adentro</span></div></div>';
  const IT = BOVEDA;
  $('#inside').innerHTML = IT.map(x=>'<button data-open="contenido" class="rv"><div class="k">'+I(x[0],20)+'<span class="lk">'+I(un?'unlock':'lock',16)+'</span></div><b>'+x[1]+'</b><span>'+x[2]+'</span></button>').join('');
}
function buildPacks(){
  $('#packs').innerHTML = PACKS.map(pk => '<div class="pack'+(pk.hi?' hi':'')+(PLAN.pack===pk.id?' sel':'')+' rv">'+(pk.tag?'<span class="tag">'+pk.tag+'</span>':'')+
    '<span class="nm">'+pk.n+'</span><span class="pz">'+money(pk.p)+'</span><span class="nt">'+pk.nt+'</span>'+
    '<button class="gift" data-open="contenido">'+I('unlock',18)+'<span>Desbloquea Contenido · 5 reels de regalo</span></button>'+
    '<ul>'+pk.it.map(x=>'<li>'+(x[1]?'<button data-open="'+x[1]+'">'+I('check',16,2.4)+'<span>'+x[0]+'</span></button>':'<button disabled style="cursor:default">'+I('check',16,2.4)+'<span>'+x[0]+'</span></button>')+'</li>').join('')+'</ul>'+
    '<div class="worth">'+pk.worth+'</div><button class="btn '+(pk.hi?'btn-w':'btn-o')+'" data-pack="'+pk.id+'">'+(PLAN.pack===pk.id?I('check',16,2.4)+' Elegido':'Elegir '+pk.n)+'</button></div>').join('');
}
function buildCommits(){
  const C = COMPROMISOS;
  $('#commits').innerHTML = C.map(c=>'<div class="stile" style="cursor:default"><div class="hd"><span class="ic">'+I(c[0],22)+'</span></div><div><h3>'+c[1]+'</h3><p style="margin-top:6px">'+c[2]+'</p></div></div>').join('');
}

/* ================= Plan + roadmap ================= */
function planIds(){ return ORDER.filter(id => PLAN.sel.has(id)); }
function waPlanLink(){
  const t = totals(), ids = planIds();
  let msg = 'Hola, soy de {{NOMBRE}}. Vimos la propuesta de Vantia y nos interesa este plan:\n';
  if (t.pk){ msg += '• Paquete '+t.pk.n+' — '+money(t.pk.p)+'\n'; extras(t.pk).forEach(id => { msg += '• '+SV[id].name+' ('+optName(id)+') — '+priceTxt(id)+'\n'; }); }
  else ids.forEach(id => { msg += '• '+SV[id].name+' ('+optName(id)+') — '+priceTxt(id)+'\n'; });
  if (ids.length){ msg += 'Total: '+money(t.one)+(t.mon? ' + '+money(t.mon)+' al mes':'')+'\n'; msg += 'Incluye el Contenido desbloqueado (5 reels de regalo).'; }
  else msg = 'Hola, vi la propuesta de Vantia para {{NOMBRE}} y quiero platicar.';
  return 'https://wa.me/'+WA_VANTIA+'?text='+encodeURIComponent(msg);
}
function renderPlan(){
  const t = totals(), ids = planIds(), sg = suggestion();
  let items = '';
  if (t.pk){
    items += '<div class="citem"><span class="ic">'+I('gift',17)+'</span><div class="nm">Paquete '+t.pk.n+'<small>'+t.pk.it.map(x=>x[0]).join(' · ')+'</small></div><span class="p">'+money(t.pk.p)+'</span><button class="rm" data-unpack="1" aria-label="Quitar paquete">'+I('x',14,2.2)+'</button></div>';
    items += extras(t.pk).map(id => '<div class="citem"><span class="ic">'+I(SV[id].ic,17)+'</span><button class="nm" data-open="'+id+'" style="text-align:left">'+SV[id].name+'<small>Extra · '+optName(id)+'</small></button><span class="p">'+priceTxt(id)+'</span><button class="rm" data-add="'+id+'" aria-label="Quitar '+SV[id].name+'">'+I('x',14,2.2)+'</button></div>').join('');
  } else {
    items += ids.map(id => '<div class="citem"><span class="ic">'+I(SV[id].ic,17)+'</span><button class="nm" data-open="'+id+'" style="text-align:left">'+SV[id].name+'<small>'+optName(id)+'</small></button><span class="p">'+priceTxt(id)+'</span><button class="rm" data-add="'+id+'" aria-label="Quitar '+SV[id].name+'">'+I('x',14,2.2)+'</button></div>').join('');
  }
  if (ids.length) items += '<div class="citem gift"><span class="ic">'+I('unlock',17)+'</span><button class="nm" data-open="contenido" style="text-align:left">Contenido desbloqueado<small>5 reels de regalo · valen $1,950</small></button><span class="p">$0</span></div>';
  else items = '<div class="empty">Su plan está vacío. Agreguen cualquier pieza para ver su roadmap.</div>';
  $('#cart').innerHTML = '<h3>Su plan</h3><div class="items">'+items+'</div>'+
    '<div class="ptot"><div class="r big"><span>Pago único</span><b class="tnum">'+money(t.one)+'</b></div>'+(t.mon?'<div class="r"><span>Mensual</span><span class="mono">'+money(t.mon)+' al mes</span></div>':'')+(t.pk&&t.pk.sep&&!extras(t.pk).length?'<div class="r"><span>Por separado</span><span class="mono" style="text-decoration:line-through">'+money(t.pk.sep)+'</span></div>':'')+'</div>'+
    (sg?'<div class="sugg"><b>Les conviene el paquete '+sg.pk.n+'</b><span>Pagan '+money(sg.pk.p)+' en lugar de '+money(sg.cost)+(sg.extra.length?' y además incluye: '+sg.extra.join(', ')+'.':'.')+'</span><button data-pack="'+sg.pk.id+'">Cambiar a '+sg.pk.n+'</button></div>':'')+
    '<div class="ctas"><a class="btn btn-k" target="_blank" rel="noopener" href="'+waPlanLink()+'">'+I('wa',18)+' Enviar mi plan por WhatsApp</a></div>'+
    '<div class="quick">'+[['Lo principal',['qr','nfc','web']],['Ventas',['wa','eventos','lealtad']],['Reputación',['maps','resenas','perfil']]].map(q=>'<button data-quick="'+q[1].join(',')+'">+ '+q[0]+'</button>').join('')+'<button data-clear="1">Vaciar</button></div>'+
    '<p class="note">Se abre WhatsApp con su plan ya escrito para Vantia.</p>';
  // roadmap
  const R = {}; PHASES.forEach(p => R[p[0]] = []);
  const rIds = ids.length ? ids.concat(['contenido']) : [];
  rIds.forEach(id => SV[id].rm.forEach(m => R[m[0]].push({id, t:m[1], d:m[2]})));
  if (ids.length){ R.M3.push({id:'contenido', t:'Crecemos juntos', d:'Revisión mensual de resultados y siguiente paso.'}); if (ids.some(id=>SV[id].per)) R.M3.push({id:ids.find(id=>SV[id].per), t:'Servicio continuo', d:'Mantenimiento y campañas cada mes.'}); }
  const CAP = PLAN.more ? 99 : 5;
  let hidden = 0;
  const ph = PHASES.map(p => { const L = R[p[0]]; const show = L.slice(0, CAP); hidden += Math.max(0, L.length - CAP);
    return '<div class="phase"><div class="ph-hd"><i></i><b>'+p[1]+'</b></div><div class="ms">'+(show.length? show.map((m,i)=>'<button data-open="'+m.id+'" style="animation-delay:'+(i*60)+'ms">'+I(SV[m.id].ic,15)+'<span><b>'+m.t+'</b><br><span style="color:#5a5a56;font-size:12.5px">'+SV[m.id].name+'</span></span></button>').join('') : '<div class="none">—</div>')+'</div></div>'; }).join('');
  const goals = rIds.map(id => SV[id].goal);
  $('#road').innerHTML = '<div class="road-hd"><div><div class="lbl" style="color:var(--invfg2)">Roadmap</div><h3>Lo que vamos a lograr</h3></div><span>'+(ids.length? rIds.length+' piezas · toquen un punto para ver su demo':'Agreguen piezas para ver el camino')+'</span></div>'+
    '<div class="phases">'+ph+'</div>'+(hidden||PLAN.more?'<button class="more-btn" data-more="1">'+(PLAN.more?'Ver menos':'Ver '+hidden+(hidden===1?' paso más':' pasos más'))+'</button>':'')+
    (goals.length?'<div class="wins"><h4>Lo que se llevan</h4><ul>'+goals.map(g=>'<li>'+I('check',17,2.4)+'<span><b>'+g[0]+'.</b> '+g[1]+'</span></li>').join('')+'</ul><p class="disc">Las metas son objetivos de trabajo con {{NOMBRE}}, no garantías de resultados.</p></div>':'');
  $('#waPlan2').href = waPlanLink();
}
function syncAll(bump){
  document.querySelectorAll('[data-add]').forEach(b => { if (!b.classList.contains('add')) return; const on = inPlan(b.dataset.add); b.setAttribute('aria-pressed', on); const sp = b.querySelector('span'); if (sp) sp.textContent = on ? 'En mi plan' : (b.closest('.stile,.ctile') ? 'Agregar' : 'Agregar a mi plan'); });
  const n = PLAN.sel.size;
  const c = $('#planCnt'); c.textContent = n; if (bump){ c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
  buildVault(); buildPacks(); renderPlan(); refreshXPPrice(); savePlan();
  document.querySelectorAll('#vault,#inside .rv,#packs .rv').forEach(e=>e.classList.add('in'));
}
function toggle(id){
  if (id==='contenido'){ openXP('contenido'); return; }
  const was = PLAN.sel.has(id);
  if (PLAN.pack && was && PACKS.find(p=>p.id===PLAN.pack).set.includes(id)) PLAN.pack = null;
  if (was) PLAN.sel.delete(id); else PLAN.sel.add(id);
  syncAll(true);
  toast(was ? SV[id].name+' salió de su plan' : SV[id].name+' agregado a su plan');
}
function choosePack(pid){ const pk = PACKS.find(p=>p.id===pid); PLAN.pack = pid; PLAN.sel = new Set(pk.set); PLAN.opt.webLvl='pro'; if (pid==='todo') PLAN.opt.mapsLvl='premium'; syncAll(true); toast('Paquete '+pk.n+' en su plan'); }

/* ================= Modal de experiencia ================= */
let CUR = null, TIMERS = [], LASTF = null;
function clearTimers(){ TIMERS.forEach(h => clearTimeout(h)); TIMERS = []; }
function mkCtx(){ return {t:(fn,ms)=>{ const h = setTimeout(fn, ms); TIMERS.push(h); return h; }, toast, get:k=>PLAN.opt[k], set:(k,v)=>{ PLAN.opt[k]=v; if (PLAN.pack && k==='webLvl' && v!=='pro') PLAN.pack=null; syncAll(false); paintInfo(); }, auto:true}; }
function mountSim(){
  clearTimers();
  const st = $('#xpStage'); st.innerHTML = '';
  const box = document.createElement('div'); box.style.width='100%'; st.appendChild(box);
  try { SIM[CUR](box, mkCtx()); } catch(e){ box.innerHTML = '<p class="smallnote">No se pudo cargar esta demo.</p>'; console.error(e); }
}
function paintInfo(){
  const s = SV[CUR], on = inPlan(CUR), lock = CUR==='contenido';
  const opts = s.opts ? '<div class="opts" role="group" aria-label="Opciones">'+s.opts.list.map(o=>'<button data-opt="'+s.opts.k+'" data-v="'+o[0]+'" aria-pressed="'+(String(PLAN.opt[s.opts.k])===String(o[0]))+'">'+o[1]+'</button>').join('')+'</div>' : '';
  const rm = '<div class="rm-list">'+s.rm.map((m,i)=>'<div class="rm-it" style="animation-delay:'+(i*90+150)+'ms"><span class="w">'+PHASES.find(p=>p[0]===m[0])[1]+'</span><b>'+m[1]+'</b><p>'+m[2]+'</p></div>').join('')+'</div>';
  const ask = 'https://wa.me/'+WA_VANTIA+'?text='+encodeURIComponent('Hola, vi la propuesta de Vantia para {{NOMBRE}} y me interesa: '+s.name+'.');
  $('#xpInfo').innerHTML =
    '<div><div class="lbl">'+(s.tag || (lock?'Sección exclusiva':'Ecosistema {{NOMBRE}}'))+'</div><h2 class="d" style="margin-top:12px">'+s.name+'</h2><p class="lead">'+s.lead+'</p></div>'+
    '<div class="xp-price"><div class="v"><b>'+(lock?'Regalo':priceTxt(CUR))+'</b><span>'+(s.note || (s.per?'Servicio mensual':'Pago único'))+'</span></div>'+
      '<div class="bts">'+(lock?'<a class="btn btn-w btn-s" href="#plan" data-close-go="1">'+I('unlock',15)+' Elegir mi primer servicio</a>':'<button class="add" data-add="'+CUR+'" aria-pressed="'+on+'">'+I('plus',16,2.2)+'<span>'+(on?'En mi plan':'Agregar a mi plan')+'</span></button>')+
      '<a class="btn btn-o btn-s" target="_blank" rel="noopener" href="'+ask+'">'+I('wa',15)+' Preguntar</a></div>'+opts+'</div>'+
    '<div class="blk"><h4>Lo que vamos a lograr</h4>'+rm+'<div class="goal">'+I('target',22)+'<div><b>'+s.goal[0]+'</b><p>'+s.goal[1]+'</p></div></div></div>'+
    '<div class="blk"><h4>Qué incluye</h4><ul class="incl">'+s.inc.map(x=>'<li>'+I('check',17,2.4)+'<span>'+x+'</span></li>').join('')+'</ul></div>'+
    '<div class="blk"><h4>Imágenes de referencia</h4><div class="refs">'+s.refs.map((r,i)=>'<div class="ref" role="button" tabindex="0" data-ref="'+i+'" aria-label="Ampliar: '+esc(r[1])+'"><div class="rimg">'+refHTML(r)+'</div><span class="cap">'+r[1]+'</span><span class="zoom">'+I('zoom',14)+'</span></div>').join('')+'</div>'+
      '<p class="smallnote" style="margin-top:10px">Fotos reales de {{NOMBRE}} y maquetas de Vantia hechas con su marca.</p></div>';
  requestAnimationFrame(()=>fitCZ($('#xpInfo')));
}
function refreshXPPrice(){ if (!CUR || $('#xp').hidden) return; const b = $('#xpInfo .add'); if (b){ const on = inPlan(CUR); b.setAttribute('aria-pressed', on); b.querySelector('span').textContent = on?'En mi plan':'Agregar a mi plan'; } const v = $('#xpInfo .xp-price .v b'); if (v && CUR!=='contenido') v.textContent = priceTxt(CUR); }
function openXP(id){
  if (!SV[id]) return;
  const first = $('#xp').hidden;
  if (first) LASTF = document.activeElement;
  CUR = id; const s = SV[id], idx = ORDER.indexOf(id);
  $('#xpIc').innerHTML = I(s.ic, 18);
  $('#xpTitle').textContent = s.name;
  $('#xpTag').textContent = (s.tier==='core'?'Lo principal':s.tier==='lock'?'Exclusivo':'Ecosistema')+' · '+(idx+1)+' de '+ORDER.length;
  $('#xpHint').textContent = s.tier==='lock' ? 'Vista previa' : 'Datos de ejemplo';
  $('#xp').hidden = false; document.body.style.overflow = 'hidden';
  $('#xpBody').scrollTop = 0; $('#xpInfo').scrollTop = 0; document.querySelector('.xp-sim').scrollTop = 0;
  paintInfo(); mountSim();
  if (first) setTimeout(()=>$('#xpClose').focus(), 50);
}
function closeXP(){ clearTimers(); $('#xp').hidden = true; $('#xpStage').innerHTML=''; document.body.style.overflow=''; CUR = null; if (LASTF && LASTF.focus) LASTF.focus(); }
function stepXP(d){ const i = ORDER.indexOf(CUR); openXP(ORDER[(i + d + ORDER.length) % ORDER.length]); }

/* ================= Lightbox ================= */
let LBL = [], LBI = 0;
function openLB(list, i){ LBL = list; LBI = i; $('#lb').hidden = false; paintLB(); setTimeout(()=>$('#lbClose').focus(), 30); }
function paintLB(){ const r = LBL[LBI]; const st = $('#lbStage');
  st.innerHTML = r[0].indexOf('c:')===0 ? '<div class="rimg">'+refHTML(r)+'</div>' : '<img src="'+r[0]+'" alt="'+esc(r[1])+'">';
  $('#lbCap').textContent = r[1] + '  ·  ' + (LBI+1) + ' de ' + LBL.length; requestAnimationFrame(()=>fitCZ(st)); }
function closeLB(){ $('#lb').hidden = true; $('#lbStage').innerHTML=''; }

/* ================= Eventos globales ================= */
document.addEventListener('click', e => {
  const t = e.target;
  const add = t.closest('[data-add]'); if (add && !add.closest('.cz')){ e.preventDefault(); e.stopPropagation(); toggle(add.dataset.add); return; }
  const pk = t.closest('[data-pack]'); if (pk){ e.preventDefault(); choosePack(pk.dataset.pack); return; }
  if (t.closest('[data-unpack]')){ const p = PACKS.find(x=>x.id===PLAN.pack); if (p) p.set.forEach(id=>PLAN.sel.delete(id)); PLAN.pack = null; syncAll(true); return; }
  const q = t.closest('[data-quick]'); if (q){ q.dataset.quick.split(',').forEach(id=>PLAN.sel.add(id)); syncAll(true); toast('Piezas agregadas a su plan'); return; }
  if (t.closest('[data-clear]')){ PLAN.sel = new Set(); PLAN.pack = null; syncAll(true); return; }
  if (t.closest('[data-more]')){ PLAN.more = !PLAN.more; renderPlan(); return; }
  const op = t.closest('[data-opt]'); if (op){ const k = op.dataset.opt; let v = op.dataset.v; if (k==='nfcQty') v = +v; PLAN.opt[k] = v; if (PLAN.pack && PACKS.find(x=>x.id===PLAN.pack).set.includes(CUR)) PLAN.pack = null; syncAll(false); paintInfo(); if (k==='webLvl') mountSim(); return; }
  const rf = t.closest('[data-ref]'); if (rf && CUR){ openLB(SV[CUR].refs, +rf.dataset.ref); return; }
  const lb = t.closest('[data-lb]'); if (lb){ openLB(window.MARQ, +lb.dataset.lb); return; }
  if (t.closest('[data-close-go]')){ e.preventDefault(); closeXP(); document.getElementById('ecosistema').scrollIntoView({behavior:'smooth'}); return; }
  const op2 = t.closest('[data-open]'); if (op2 && !op2.closest('.xp-stage')){ e.preventDefault(); openXP(op2.dataset.open); return; }
  if (t.closest('[data-close]')) closeXP();
});
document.addEventListener('keydown', e => {
  if (!$('#lb').hidden){ if (e.key==='Escape') closeLB(); if (e.key==='ArrowRight'){ LBI=(LBI+1)%LBL.length; paintLB(); } if (e.key==='ArrowLeft'){ LBI=(LBI-1+LBL.length)%LBL.length; paintLB(); } return; }
  if (!$('#xp').hidden){
    if (e.key==='Escape') closeXP();
    if ((e.key==='Enter'||e.key===' ') && e.target.matches('[data-ref]')){ e.preventDefault(); openLB(SV[CUR].refs, +e.target.dataset.ref); return; }
    if (e.key==='Tab'){ const f = [...$('#xp .xp-panel').querySelectorAll('button:not([disabled]),a[href],input,[tabindex="0"]')].filter(x=>x.offsetParent!==null); if (f.length){ const a=f[0], z=f[f.length-1]; if (e.shiftKey && document.activeElement===a){ e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement===z){ e.preventDefault(); a.focus(); } } }
    return;
  }
  if ((e.key==='Enter'||e.key===' ') && e.target.matches('[role="button"][data-open]')){ e.preventDefault(); openXP(e.target.dataset.open); }
});

/* ================= Arranque ================= */
function boot(){
  document.documentElement.classList.add('js');
  $('#topLogo').innerHTML = VLOGO(22);
  $('#closeLogo').innerHTML = VLOGO(64, true);
  $('#footLogo').innerHTML = VLOGO(18);
  $('#xpPrev').innerHTML = I('arrowL',17); $('#xpNext').innerHTML = I('arrow',17); $('#xpClose').innerHTML = I('x',17);
  $('#lbPrev').innerHTML = I('arrowL',17); $('#lbNext').innerHTML = I('arrow',17); $('#lbClose').innerHTML = I('x',17);
  $('#xpPrev').onclick = () => stepXP(-1); $('#xpNext').onclick = () => stepXP(1); $('#xpClose').onclick = closeXP;
  $('#lbPrev').onclick = () => { LBI=(LBI-1+LBL.length)%LBL.length; paintLB(); }; $('#lbNext').onclick = () => { LBI=(LBI+1)%LBL.length; paintLB(); }; $('#lbClose').onclick = closeLB;
  $('#lb').addEventListener('click', e => { if (e.target.id==='lb') closeLB(); });
  buildOrbit(); buildStats(); buildMarq(); buildJourney(); buildCore(); buildEco(); buildCommits(); buildVault(); buildPacks(); renderPlan();
  syncAll(false);
  // revelado y contadores
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(en => { if (!en.isIntersecting) return; en.target.classList.add('in'); const n = en.target.querySelector('[data-count]'); if (n) cnt(n); io.unobserve(en.target); }), {threshold:.12, rootMargin:'0px 0px -5% 0px'}) : null;
  document.querySelectorAll('.rv').forEach(el => { if (io) io.observe(el); else el.classList.add('in'); });
  // foco de luz
  document.addEventListener('pointermove', e => { const s = e.target.closest && e.target.closest('.spot'); if (!s) return; const r = s.getBoundingClientRect(); s.style.setProperty('--mx', (e.clientX-r.left)+'px'); s.style.setProperty('--my', (e.clientY-r.top)+'px'); }, {passive:true});
  window.addEventListener('resize', () => { if (!$('#xp').hidden) fitCZ($('#xpInfo')); if (!$('#lb').hidden) fitCZ($('#lbStage')); });
}
function cnt(n){
  const to = +n.dataset.count, suf = n.dataset.suf || '';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const t0 = performance.now(), dur = 1300;
  const f = v => suf==='K' ? v.toFixed(1)+'K' : Math.round(v).toLocaleString('en-US');
  const st = now => { const p = Math.min(1,(now-t0)/dur), e = 1-Math.pow(1-p,3); n.textContent = f(to*e); if (p<1) requestAnimationFrame(st); else n.textContent = f(to); };
  requestAnimationFrame(st);
}
boot();
