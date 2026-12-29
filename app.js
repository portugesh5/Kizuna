(()=>{
'use strict';
const {num,cost}=KCALC,$=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eur=n=>n.toLocaleString('fr-BE',{style:'currency',currency:'EUR'}),nb=n=>n.toLocaleString('fr-BE',{maximumFractionDigits:1});
const hex=c=>/^#[0-9a-f]{6}$/i.test(c)?c:'#888888',img=s=>/^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(s||'')?s:'';
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6),day=t=>new Date(t).toLocaleDateString('fr-BE',{day:'numeric',month:'short',year:'numeric'});
const dur=h=>{const m=Math.round(h*60);return m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+String(m%60).padStart(2,'0'):'')};

/* ---- Données ---- réglages et brouillon : localStorage. Objets et photos : IndexedDB. */
const LS={get(k,d){try{return JSON.parse(localStorage.getItem('kizuna-'+k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem('kizuna-'+k,JSON.stringify(v))}catch(e){}}};
const F=(t,p,list)=>list.map(([n,c],i)=>({id:t.toLowerCase().replace(/\W/g,'')+i,t,n,c,p}));
const DEF={kwh:.35,watt:200,wear:.15,hour:15,fail:5,margin:50,fil:[
  ...F('PLA Matte',10,[['Blanc ivoire','#f3efe2'],['Charbon','#232326'],['Rouge écarlate','#c8302e'],['Orange mandarine','#f2873f'],['Bleu marine','#24365e'],['Jaune citron','#f5d94e'],['Rose sakura','#e9aebd'],['Vert gazon','#61b15a'],['Gris nardo','#74787a'],['Blanc cassé','#ddd6c6'],['Brun désert','#dcc09a'],['Terre cuite','#b1573f'],['Bleu glacé','#a5cfe3'],['Bleu foncé','#2f5d8f'],['Violet lilas','#ab98d3']]),
  ...F('PLA Basic',10,[['Marron','#7a4a2b']]),...F('PLA Silk+',12,[['Argenté','#c3c6ca']]),...F('PLA Marble',28.5,[['Marbre blanc','#e2e1de']]),
  ...F('PETG Matte',9,[['Noir','#17171a'],['Blanc','#f5f5f3'],['Gris','#8c8f92']])]};
let S=Object.assign({},DEF,LS.get('reglages',{}));const saveS=()=>{LS.set('reglages',S);dirty()};
const blank=()=>({name:'',lines:[{f:LS.get('dernier',S.fil[0]&&S.fil[0].id),g:''}],h:'',m:'',work:'',extra:'',qty:'1',price:'',notes:'',link:'',thumb:''});
let D=Object.assign(blank(),LS.get('brouillon',{})),photo='',O=[],tab='calc',q='',sort='recent',db=null;
const saveD=()=>LS.set('brouillon',D),dirty=()=>LS.set('modifs',LS.get('modifs',0)+1);
const open=()=>new Promise((ok,no)=>{const r=indexedDB.open('kizuna',1);r.onupgradeneeded=()=>{r.result.createObjectStore('objets',{keyPath:'id'});r.result.createObjectStore('photos')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=(st,mode,f)=>new Promise((ok,no)=>{if(!db)return no(Error('stockage indisponible'));const t=db.transaction(st,mode),r=f(t);t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>no(t.error||Error('écriture refusée'))});
const getPhoto=id=>tx('photos','readonly',t=>t.objectStore('photos').get(id)).then(img).catch(()=>'');
const setPhoto=(id,p)=>tx('photos','readwrite',t=>p?t.objectStore('photos').put(p,id):t.objectStore('photos').delete(id));
const putObj=(o,p)=>tx(['objets','photos'],'readwrite',t=>{t.objectStore('objets').put(o);if(p!==undefined)p?t.objectStore('photos').put(p,o.id):t.objectStore('photos').delete(o.id)});

/* ---- Petites pièces ---- */
let tt;function toast(m,act,fn){const e=$('#toast');e.innerHTML='<span>'+esc(m)+'</span>'+(act?'<button>'+esc(act)+'</button>':'');e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,act?7000:3000);if(act)$('button',e).onclick=()=>{e.hidden=true;fn()}}
const oops=e=>toast('Pas enregistré : '+(e&&e.message||e)+'. Vérifie la place libre sur ton téléphone.');
let lastFocus;function sheet(t,h){if($('#sheet').hidden)lastFocus=document.activeElement;$('#sheet-in').innerHTML='<div class="sh"><h2 id="sheet-t">'+esc(t)+'</h2><button id="shut" aria-label="Fermer">×</button></div>'+h;$('#sheet').hidden=false;$('#sheet-in').scrollTop=0;document.body.style.overflow='hidden';$('#shut').onclick=shut;$('#shut').focus({preventScroll:true})}
function shut(){$('#sheet').hidden=true;document.body.style.overflow='';if(lastFocus&&lastFocus.isConnected)lastFocus.focus({preventScroll:true})}
$('#sheet').onclick=e=>{if(e.target.id==='sheet')shut()};addEventListener('keydown',e=>{if(e.key==='Escape')shut()});
const field=(id,l,u,v,ph='0')=>`<div><label for="${id}">${l}</label><span class="u"><input id="${id}" inputmode="decimal" autocomplete="off" value="${esc(String(v??'').replace('.',','))}" placeholder="${ph}"><span>${u}</span></span></div>`;
const CAM='<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.4"/></svg>',CUBE='<svg viewBox="0 0 24 24"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/></svg>';
const PARTS=[['mat','Matière','#f0c24b'],['work','Travail','#1b1717'],['elec','Électricité','#8fc7e8'],['wear','Machine','#6d6462'],['fail','Ratés','#f0a3b4'],['extra','Accessoires','#fbf6f0']];
// Le daruma s'imprime en couches : la hauteur de chaque couleur = sa part du coût.
function daruma(c){let y=122,s='';for(const [k,,col] of PARTS){const h=c.total?c.parts[k]/c.total*116:0;y-=h;if(h>0)s+=`<rect x="0" y="${y}" width="128" height="${h+.6}" fill="${col}"/>`}
  let l='';for(let i=12;i<122;i+=5)l+=`M0 ${i}H128`;
  return `<svg viewBox="0 0 128 128" stroke="none" aria-hidden="true"><clipPath id="dk"><path d="M64 6C100 6 120 34 120 68c0 32-20 54-56 54S8 100 8 68C8 34 28 6 64 6z"/></clipPath><g clip-path="url(#dk)"><rect width="128" height="128" fill="#8f1f1c"/>${s}<path d="${l}" stroke="#0002" stroke-width="1"/></g><path d="M64 32c30-10 42 6 40 22-2 18-18 24-40 24S26 72 24 54c-2-16 10-32 40-22z" fill="#fbf6f0" stroke="#0d0b0b" stroke-width="3"/><path d="M34 44q10-9 22-2M94 44q-10-9-22-2" fill="none" stroke="#0d0b0b" stroke-width="5"/><circle cx="46" cy="55" r="7.5" fill="#fff" stroke="#0d0b0b" stroke-width="2.5"/><circle cx="82" cy="55" r="7.5" fill="#fff" stroke="#0d0b0b" stroke-width="2.5"/><circle cx="46" cy="55" r="3.6" fill="#0d0b0b"/>${c.total?'<circle cx="82" cy="55" r="3.6" fill="#0d0b0b"/>':''}<path d="M56 69q8 4 16 0" fill="none" stroke="#0d0b0b" stroke-width="3"/></svg>`}
const parts=c=>PARTS.filter(p=>c.parts[p[0]]>0).map(([k,n,col])=>`<div><i style="background:${col}"></i>${n}<b>${eur(c.parts[k]/c.qty)}</b></div>`).join('');

/* ---- Écran Calculer ---- */
const opts=sel=>{const g={};S.fil.forEach(f=>(g[f.t]=g[f.t]||[]).push(f));return (S.fil.some(f=>f.id===sel)?'':'<option value="" selected>Choisir un filament</option>')+Object.keys(g).map(t=>`<optgroup label="${esc(t)}">${g[t].map(f=>`<option value="${esc(f.id)}"${f.id===sel?' selected':''}>${esc(f.n)} · ${esc(t)}</option>`).join('')}</optgroup>`).join('')};
const fil=l=>S.fil.find(f=>f.id===l.f)||{t:l.t||'',n:l.n||'Filament retiré',c:l.c||'#888888',p:l.p||0};
function lines(){$('#lines').innerHTML=D.lines.map((l,i)=>`<div class="fl"><span class="sw" style="background:${hex(fil(l).c)}"></span><select id="lf${i}" data-i="${i}" aria-label="Filament ${i+1}">${opts(l.f)}</select><span class="u"><input id="lg${i}" data-i="${i}" inputmode="decimal" autocomplete="off" placeholder="0" value="${esc(l.g)}" aria-label="Poids du filament ${i+1} en grammes"><span>g</span></span><button class="x" data-i="${i}" aria-label="Retirer ce filament"${D.lines.length<2?' hidden':''}>×</button></div>`).join('');
  $$('#lines select').forEach(e=>e.onchange=()=>{D.lines[e.dataset.i].f=e.value;LS.set('dernier',D.lines[0].f);lines();upd()});
  $$('#lines input').forEach(e=>e.oninput=()=>{D.lines[e.dataset.i].g=e.value;upd()});
  $$('#lines .x').forEach(e=>e.onclick=()=>{D.lines.splice(e.dataset.i,1);lines();upd()})}
function calc(){$('#view').innerHTML=`<div class="top"><img src="img/logo.webp" alt="Kizuna 3D"><h1>${D.id?'Modifier l’objet':'Coût de revient'}</h1><button class="lnk" id="new">${D.id?'Annuler':'Effacer'}</button></div>
<section class="hero" id="hero" aria-live="off"></section>
<section class="card id"><button class="pic" id="pic" aria-label="Photo de l’objet"></button><div><label for="name">Nom de l’objet</label><input id="name" autocomplete="off" placeholder="Porte-clés kanji" value="${esc(D.name)}"></div></section>
<section class="card"><h2>Filament</h2><div id="lines"></div><button class="lnk" id="addl">+ Ajouter une couleur</button><p class="mut">Prends le poids total de Bambu Studio : il compte aussi la purge et les supports.</p></section>
<section class="card"><h2>Temps</h2><div class="row">${field('h','Impression','h',D.h)}${field('m','&nbsp;','min',D.m)}</div><div class="gap">${field('work','Ton travail : préparer, nettoyer, assembler, emballer','min',D.work)}</div></section>
<section class="card"><h2>Quantité et accessoires</h2><div class="row">${field('qty','Pièces sur la plaque','pc',D.qty,'1')}${field('extra','Accessoires par pièce','€',D.extra)}</div><p class="mut gap">Poids, temps et travail : pour toute la plaque. Accessoires : anneau, aimant, emballage.</p></section>
<section class="card"><h2>Ton prix de vente</h2>${field('price','Par pièce, laisse vide pour prendre le prix conseillé','€',D.price,'')}<p class="tell" id="tell"></p></section>
<section class="card"><h2>Pour le réimprimer</h2><label for="notes">Réglages et astuces</label><textarea id="notes" placeholder="Buse 0,4, couche 0,2, 15 % de remplissage, plaque texturée">${esc(D.notes)}</textarea><div class="gap"><label for="link">Lien ou nom du fichier</label><input id="link" autocomplete="off" placeholder="Lien MakerWorld ou porte-cles-v3.3mf" value="${esc(D.link)}"></div></section>`;
  lines();pic();['name','h','m','work','qty','extra','price','notes','link'].forEach(k=>$('#'+k).oninput=e=>{D[k]=e.target.value;upd()});
  $('#addl').onclick=()=>{const used=D.lines.map(l=>l.f),n=S.fil.find(f=>!used.includes(f.id))||S.fil[0];D.lines.push({f:n&&n.id,g:''});lines();upd();$('#lg'+(D.lines.length-1)).focus()};
  $('#pic').onclick=photoSheet;$('#new').onclick=()=>{const id=D.id;swap(blank(),'');if(id)go('objets');else calc()};upd()}
function pic(){const e=$('#pic');if(e)e.innerHTML=img(D.thumb)?`<img alt="" src="${img(D.thumb)}">`:`<span>${CAM}Photo</span>`}
function upd(){saveD();const c=cost(D,S);$('#hero').innerHTML=`<div><p>${c.qty>1?'Coût par pièce':'Coût de revient'}</p><p class="big">${eur(c.unit)}</p><p class="adv">Prix conseillé <b>${eur(c.advice)}</b></p>${c.qty>1?`<p>La plaque : ${eur(c.total)}</p>`:''}</div>${daruma(c)}<div class="parts">${parts(c)}</div>`;
  const t=$('#tell');t.hidden=!c.total;t.className='tell '+(c.gain<0?'bad':'good');
  t.textContent=c.gain<0?`À ${eur(c.sell)}, tu perds ${eur(-c.gain)} par pièce.`:`À ${eur(c.sell)}, tu gagnes ${eur(c.gain)} par pièce${c.hourly===null?'':`, soit ${eur(c.hourly)} par heure de travail`}.`;
  $('#bar').innerHTML=`<div><p>${c.qty>1?'Par pièce':'Coût de revient'}<b>${eur(c.unit)}</b></p><button class="btn go" id="save">Enregistrer</button></div>`;$('#save').onclick=save}
// Remplace le brouillon ; s'il contenait quelque chose de neuf, on peut revenir en arrière.
function swap(n,p){const old=D,op=photo,had=!old.id&&(old.name||old.thumb||cost(old,S).total>0);D=n;photo=p;saveD();setPhoto('brouillon',p).catch(()=>{});
  if(had)toast('Brouillon effacé','Annuler',()=>{D=old;photo=op;saveD();setPhoto('brouillon',op).catch(()=>{});go('calc')})}
async function save(){if(!D.name.trim()){$('#name').focus();return toast('Donne un nom à ton objet')}
  const c=cost(D,S);if(!c.total){$('#lg0').focus();return toast('Il manque au moins le poids ou le temps')}
  const old=O.find(o=>o.id===D.id),now=Date.now(),o={...D,name:D.name.trim(),id:D.id||uid(),d:old?old.d:now,u:now,prints:old?old.prints:[{d:now,n:c.qty,c:c.unit}],
    lines:D.lines.filter(l=>num(l.g)||D.lines.length===1).map(l=>{const f=fil(l);return{f:l.f,g:l.g,t:f.t,n:f.n,c:f.c,p:f.p}})};
  try{await putObj(o,photo)}catch(e){return oops(e)}
  O=O.filter(x=>x.id!==o.id).concat(o);D=blank();photo='';saveD();setPhoto('brouillon','').catch(()=>{});dirty();go('objets');toast(old?'Modifié':'Enregistré dans tes objets')}

/* ---- Photo ---- réduite avant d'être gardée : 1280 px, et une vignette de 400 px */
function photoSheet(){sheet('Photo de l’objet',`<div class="row"><button class="btn go" id="pc">Prendre une photo</button><button class="btn" id="pg">Choisir une image</button></div>${D.thumb?'<button class="btn red full gap" id="pd">Retirer la photo</button>':''}`);
  $('#pc').onclick=()=>$('#pic-cam').click();$('#pg').onclick=()=>$('#pic-gal').click();if($('#pd'))$('#pd').onclick=()=>{D.thumb='';photo='';saveD();setPhoto('brouillon','').catch(()=>{});pic();shut()}}
const small=(im,max,sq)=>{const w=im.naturalWidth,h=im.naturalHeight,c=document.createElement('canvas'),x=c.getContext('2d');
  if(sq){const s=Math.min(w,h);c.width=c.height=max;x.fillStyle='#fff';x.fillRect(0,0,max,max);x.drawImage(im,(w-s)/2,(h-s)/2,s,s,0,0,max,max)}
  else{const k=Math.min(1,max/Math.max(w,h));c.width=Math.round(w*k);c.height=Math.round(h*k);x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height)}return c.toDataURL('image/jpeg',.82)};
async function gotPic(e){const f=e.target.files[0];e.target.value='';if(!f)return;const u=URL.createObjectURL(f);
  try{const im=new Image();im.src=u;await im.decode();photo=small(im,1280);D.thumb=small(im,400,true);saveD();setPhoto('brouillon',photo).catch(()=>{});pic();shut()}catch(x){toast('Cette image ne s’ouvre pas, essaie une photo JPG ou PNG')}finally{URL.revokeObjectURL(u)}}
$('#pic-cam').onchange=$('#pic-gal').onchange=gotPic;

/* ---- Écran Mes objets ---- */
const pieces=o=>o.prints.reduce((a,p)=>a+p.n,0),norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function objets(){const late=O.length>=3&&LS.get('modifs',0)>=5;
  $('#view').innerHTML=`<div class="top"><img src="img/logo.webp" alt="Kizuna 3D"><h1>Mes objets</h1></div>`+(O.length?`${late?'<section class="card warn" style="margin:0 0 14px"><p>Tes objets vivent seulement sur ce téléphone. Fais une sauvegarde pour ne rien perdre.</p><button class="btn go" id="bk">Sauvegarder</button></section>':''}
<div class="find"><input id="q" type="search" placeholder="Nom, couleur, note" aria-label="Chercher un objet" value="${esc(q)}"><select id="sort" aria-label="Trier"><option value="recent">Récents</option><option value="top">Les plus imprimés</option><option value="nom">Nom</option></select></div><div class="grid" id="grid"></div>`
  :`<div class="empty"><img src="img/logo.webp" alt=""><h2>Aucun objet pour l’instant</h2><p class="mut">Calcule une impression, ajoute sa photo et enregistre : tu la retrouveras ici avec tous ses réglages.</p><button class="btn go" id="first">Calculer mon premier objet</button></div>`);
  if(!O.length)return $('#first').onclick=()=>go('calc');
  $('#sort').value=sort;$('#sort').onchange=e=>{sort=e.target.value;grid()};$('#q').oninput=e=>{q=e.target.value;grid()};if(late)$('#bk').onclick=backup;grid()}
function grid(){const w=norm(q).split(/\s+/).filter(Boolean),last=o=>Math.max(o.d,...o.prints.map(p=>p.d));
  const L=O.filter(o=>{const t=norm([o.name,o.notes,o.link,...o.lines.map(l=>fil(l).n+' '+fil(l).t)].join(' '));return w.every(x=>t.includes(x))}).sort(sort==='nom'?(a,b)=>a.name.localeCompare(b.name,'fr'):sort==='top'?(a,b)=>pieces(b)-pieces(a):(a,b)=>last(b)-last(a));
  $('#grid').innerHTML=L.map(o=>{const c=cost(o,S);return `<button class="ob" data-id="${esc(o.id)}"><div class="im">${img(o.thumb)?`<img loading="lazy" alt="" src="${img(o.thumb)}">`:CUBE}</div><div><strong>${esc(o.name)}</strong><em>${eur(c.unit)}</em><p class="mut">${nb(c.grams)} g · ${dur(c.hours)}</p></div></button>`}).join('')||'<p class="mut">Rien ne correspond à ta recherche.</p>';
  $$('#grid .ob').forEach(b=>b.onclick=()=>detail(b.dataset.id))}
async function detail(id){const o=O.find(x=>x.id===id);if(!o)return;const c=cost(o,S),p=await getPhoto(id)||img(o.thumb),url=/^https?:\/\/\S+$/i.test(o.link.trim())?o.link.trim():'';
  sheet(o.name,`${p?`<img class="photo" alt="${esc(o.name)}" src="${p}">`:''}
<div class="kp"><p><b>${eur(c.unit)}</b>coût aujourd’hui</p><p><b>${eur(c.sell)}</b>${num(o.price)?'ton prix':'prix conseillé'}</p><p><b>${eur(c.gain)}</b>gain par pièce</p></div>
<button class="btn go full gap" id="re">Je le réimprime</button><div class="acts"><button class="btn" id="ed">Modifier</button><button class="btn" id="du">Dupliquer</button><button class="btn red" id="rm">Supprimer</button></div>
<h2 style="margin-top:20px">Pour la machine</h2>${o.lines.map(l=>`<div class="li"><i class="sw" style="background:${hex(fil(l).c)}"></i><span>${esc(fil(l).n)} <span class="mut">${esc(fil(l).t)}</span></span><b>${nb(num(l.g))} g</b></div>`).join('')}
<div class="li"><span>Impression</span><b>${dur(c.hours)}</b></div>${num(o.work)?`<div class="li"><span>Ton travail</span><b>${nb(num(o.work))} min</b></div>`:''}${c.qty>1?`<div class="li"><span>Pièces sur la plaque</span><b>${c.qty}</b></div>`:''}
${o.notes?`<h2 style="margin:18px 0 6px">Réglages et astuces</h2><p class="pre">${esc(o.notes)}</p>`:''}${o.link?`<h2 style="margin:18px 0 6px">Fichier</h2><p class="pre">${url?`<a style="color:var(--gold)" href="${esc(url)}" target="_blank" rel="noopener">${esc(url)}</a>`:esc(o.link)}</p>`:''}
<h2 style="margin:18px 0 0">${pieces(o)} ${pieces(o)>1?'pièces imprimées':'pièce imprimée'}</h2>${o.prints.slice().reverse().map(x=>`<div class="li"><span>${day(x.d)}</span><span class="mut">${x.n} × ${eur(x.c)}</span></div>`).join('')}`);
  $('#re').onclick=()=>{sheet('Réimprimer',`<p>${o.lines.map(l=>`${nb(num(l.g))} g de ${esc(fil(l).n)}`).join(', ')}, ${dur(c.hours)} pour ${c.qty} pièce${c.qty>1?'s':''}.</p><div class="gap">${field('rn','Combien de pièces en tout ?','pc',c.qty)}</div><button class="btn go full gap" id="rok">Noter cette impression</button>`);
    $('#rok').onclick=async()=>{const n=Math.floor(num($('#rn').value));if(!n)return toast('Indique au moins 1 pièce');const t=Date.now(),z={...o,u:t,prints:o.prints.concat({d:t,n,c:c.unit})};try{await putObj(z)}catch(e){return oops(e)}O=O.map(x=>x.id===id?z:x);dirty();if(tab==='objets')objets();detail(id);toast('Impression notée')}};
  const load=async copy=>{const ph=await getPhoto(id),n=JSON.parse(JSON.stringify(o));delete n.prints;delete n.d;delete n.u;if(copy){delete n.id;n.name+=' (copie)'}shut();swap(n,ph);go('calc')};
  $('#ed').onclick=()=>load(false);$('#du').onclick=()=>load(true);
  $('#rm').onclick=async()=>{const ph=await getPhoto(id);try{await tx(['objets','photos'],'readwrite',t=>{t.objectStore('objets').delete(id);t.objectStore('photos').delete(id)})}catch(e){return oops(e)}
    O=O.filter(x=>x.id!==id);if(D.id===id){D=blank();photo='';saveD()}shut();objets();dirty();toast('« '+o.name+' » supprimé','Annuler',async()=>{try{await putObj(o,ph);O.push(o);if(tab==='objets')objets()}catch(e){oops(e)}})}}

/* ---- Écran Réglages ---- */
function reglages(){$('#view').innerHTML=`<div class="top"><img src="img/logo.webp" alt="Kizuna 3D"><h1>Réglages</h1></div>
<section class="card"><h2>Tes tarifs</h2><div class="row">${field('hour','Ton heure de travail','€/h',S.hour)}${field('margin','Bénéfice voulu','%',S.margin)}</div><div class="row">${field('kwh','Électricité','€/kWh',S.kwh)}${field('watt','Puissance imprimante','W',S.watt)}</div><div class="row">${field('wear','Usure de la machine','€/h',S.wear)}${field('fail','Impressions ratées','%',S.fail)}</div>
<p class="mut gap">Bénéfice : ajouté au coût pour le prix conseillé. 200 W : valeur Bambu Lab pour la P2S en PLA. Usure : prix de l’imprimante divisé par ses heures de vie, plus les pièces à changer. Un changement ici recalcule tous tes objets.</p></section>
<section class="card"><h2>Tes filaments <button class="lnk" id="addf">+ Ajouter</button></h2><div id="fils"></div></section>
<section class="card"><h2>Sauvegarde</h2><p class="mut">Un fichier avec tout : objets, photos et réglages. Garde-le dans ton Drive. ${LS.get('sauve',0)?'Dernière : '+day(LS.get('sauve',0))+'.':'Aucune pour l’instant.'}</p><div class="row gap"><button class="btn go" id="bk">Sauvegarder</button><button class="btn" id="rs">Restaurer</button></div></section>`;
  $$('#view .u input').forEach(e=>e.oninput=()=>{S[e.id]=e.value;saveS()});
  $('#fils').innerHTML=S.fil.map(f=>`<button class="li" data-id="${esc(f.id)}"><i class="sw" style="background:${hex(f.c)}"></i><span>${esc(f.n)} <span class="mut">${esc(f.t)}</span></span><b>${eur(num(f.p))}/kg</b></button>`).join('');
  $$('#fils button').forEach(b=>b.onclick=()=>filSheet(S.fil.find(f=>f.id===b.dataset.id)));$('#addf').onclick=()=>filSheet();$('#bk').onclick=backup;$('#rs').onclick=()=>$('#restore').click()}
function filSheet(f){const n=f||{t:'PLA Matte',n:'',c:'#c5322d',p:''},same=f?S.fil.filter(x=>x.t===f.t).length:0;
  sheet(f?'Modifier le filament':'Nouveau filament',`<div class="row"><div><label for="ft">Matière</label><input id="ft" list="mats" value="${esc(n.t)}"><datalist id="mats">${[...new Set(S.fil.map(x=>x.t))].map(t=>`<option value="${esc(t)}">`).join('')}</datalist></div><div><label for="fn">Couleur</label><input id="fn" autocomplete="off" value="${esc(n.n)}" placeholder="Rouge écarlate"></div></div><div class="row">${field('fp','Prix au kilo','€/kg',n.p)}<div><label for="fc">Pastille</label><input type="color" id="fc" value="${hex(n.c)}"></div></div>${same>1?`<label class="gap" style="display:flex;gap:10px;align-items:center;min-height:44px"><input type="checkbox" id="fa" style="width:22px;min-height:22px;flex:none"> Même prix pour les ${same} ${esc(f.t)}</label>`:''}<button class="btn go full gap" id="fs">Enregistrer</button>${f?'<button class="btn red full gap" id="fd">Retirer ce filament</button>':''}`);
  $('#fs').onclick=()=>{const v={id:n.id||uid(),t:$('#ft').value.trim()||'PLA',n:$('#fn').value.trim(),c:$('#fc').value,p:$('#fp').value};if(!v.n){$('#fn').focus();return toast('Donne un nom à la couleur')}if(!num(v.p)){$('#fp').focus();return toast('Indique le prix au kilo')}
    const all=$('#fa')&&$('#fa').checked,t0=n.t;S.fil=f?S.fil.map(x=>x.id===f.id?v:all&&x.t===t0?{...x,p:v.p}:x):S.fil.concat(v);saveS();shut();reglages()};
  if(f)$('#fd').onclick=()=>{const old=S.fil;S.fil=old.filter(x=>x.id!==f.id);saveS();shut();reglages();toast('Filament retiré','Annuler',()=>{S.fil=old;saveS();if(tab==='reglages')reglages()})}}

/* ---- Sauvegarde ---- */
async function backup(){try{const photos={};for(const o of O){const p=await getPhoto(o.id);if(p)photos[o.id]=p}
  const d=new Date(),name=`kizuna-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.json`,data=JSON.stringify({app:'kizuna',v:1,date:Date.now(),reglages:S,objets:O,photos});
  if(window.claude&&window.claude.use){const w=await window.claude.use('downloads');if(!w)return toast('La sauvegarde n’est pas possible dans cette vue');await w.save({filename:name,data})}
  else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000)}
  LS.set('sauve',Date.now());LS.set('modifs',0);render();toast('Sauvegarde créée : '+name)}catch(e){toast('Sauvegarde annulée ou refusée')}}
$('#restore').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let j;
  try{j=JSON.parse(await f.text());if(j.app!=='kizuna'||!Array.isArray(j.objets))throw 0}catch(x){return toast('Ce fichier n’est pas une sauvegarde Kizuna')}
  let n=0;try{for(const o of j.objets){if(!o||!o.id||!Array.isArray(o.lines)||!Array.isArray(o.prints))continue;const mine=O.find(x=>x.id===o.id);if(mine&&mine.u>=o.u)continue; // la plus récente gagne
      const z=Object.assign(blank(),o,{id:String(o.id),name:String(o.name||'Sans nom'),link:String(o.link||''),notes:String(o.notes||''),prints:o.prints.map(p=>({d:num(p.d),n:num(p.n),c:num(p.c)}))});await putObj(z,img((j.photos||{})[o.id]));O=O.filter(x=>x.id!==z.id).concat(z);n++}}catch(x){return oops(x)}
  const r=j.reglages||{},fl=Array.isArray(r.fil)?r.fil.filter(x=>x&&x.id):[];
  if(!LS.get('reglages',null)&&fl.length)S=Object.assign({},DEF,r,{fil:fl});else S.fil=S.fil.concat(fl.filter(x=>!S.fil.some(y=>y.id===x.id)));LS.set('reglages',S);
  render();toast(n?n+(n>1?' objets restaurés':' objet restauré'):'Tout était déjà à jour')};

/* ---- Navigation ---- */
const V={calc,objets,reglages};
function render(){document.body.dataset.tab=tab;$('#bar').hidden=tab!=='calc';$$('#nav button').forEach(b=>b.dataset.tab===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));V[tab]()}
function go(t){tab=t;render();scrollTo(0,0)}
$$('#nav button').forEach(b=>b.onclick=()=>go(b.dataset.tab));
(async()=>{try{db=await open();O=await tx('objets','readonly',t=>t.objectStore('objets').getAll())||[];photo=await getPhoto('brouillon')}catch(e){toast('Le stockage du téléphone est bloqué : rien ne sera gardé')}
  render();
  if(window.top===window){RETOUR.init({home:'calc',id:()=>tab,go,layers:()=>$('#sheet').hidden?0:1,up:shut});
    try{if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}}
})();
})();
