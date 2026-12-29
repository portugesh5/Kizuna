/* Lit un fichier .3mf découpé par Bambu Studio : temps, poids par couleur et image de chaque plaque (Metadata/slice_info.config). Tout reste sur le téléphone. */
(root=>{
  async function entries(file){const n=file.size,tail=new DataView(await file.slice(Math.max(0,n-66000)).arrayBuffer());let i=tail.byteLength-22;while(i>=0&&tail.getUint32(i,true)!==0x06054b50)i--;if(i<0)throw Error('zip');
    const len=tail.getUint32(i+12,true),off=tail.getUint32(i+16,true),b=await file.slice(off,off+len).arrayBuffer(),v=new DataView(b),E={};
    for(let p=0;p+46<=b.byteLength&&v.getUint32(p,true)===0x02014b50;){const nl=v.getUint16(p+28,true);E[new TextDecoder().decode(new Uint8Array(b,p+46,nl)).replace(/^\//,'')]={how:v.getUint16(p+10,true),len:v.getUint32(p+20,true),off:v.getUint32(p+42,true)};p+=46+nl+v.getUint16(p+30,true)+v.getUint16(p+32,true)}
    return E}
  async function blob(file,e){const h=new DataView(await file.slice(e.off,e.off+30).arrayBuffer()),s=e.off+30+h.getUint16(26,true)+h.getUint16(28,true),raw=file.slice(s,s+e.len);
    return e.how===8?new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob():raw}
  async function read(file){const E=await entries(file),e=E['Metadata/slice_info.config'];if(!e)return[];
    const x=new DOMParser().parseFromString(await(await blob(file,e)).text(),'text/xml'),out=[];
    for(const p of x.querySelectorAll('plate')){const m=k=>{const y=[...p.querySelectorAll('metadata')].find(z=>z.getAttribute('key')===k);return y?y.getAttribute('value'):''},sec=parseFloat(m('prediction'))||0,i=m('index')||String(out.length+1);
      const L=[...p.querySelectorAll('filament')].map(f=>({type:f.getAttribute('type')||'',color:(f.getAttribute('color')||'').slice(0,7),g:parseFloat(f.getAttribute('used_g'))||0})).filter(f=>f.g>0),sum=L.reduce((a,l)=>a+l.g,0),w=parseFloat(m('weight'))||0;
      if(w>sum*1.02&&sum)L.forEach(l=>l.g*=w/sum); // si le total annoncé est plus lourd (purge), on le répartit
      if(!sec&&!sum)continue;const im=E['Metadata/plate_'+i+'.png'];out.push({i,sec,lines:L.map(l=>({...l,g:Math.round(l.g*10)/10})),img:im?await blob(file,im):null})}
    return out}
  // Le filament le plus proche : même matière d'abord, puis la couleur.
  const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)||0);
  function match(l,fil){const t=l.type.toUpperCase().split(/[ -]/)[0],a=rgb(l.color),d=f=>rgb(f.c).reduce((s,v,i)=>s+(v-a[i])**2,0);return fil.filter(f=>t&&f.t.toUpperCase().startsWith(t)).sort((x,y)=>d(x)-d(y))[0]}
  root.BAMBU={read,match};
})(window);
