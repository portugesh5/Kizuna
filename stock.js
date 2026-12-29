/* Le stock, sans écran : testé par tests/calc.js. Une bobine ouverte (f.open, en g) et des bobines fermées (f.shut). Rien de rempli = pas encore compté. */
(root=>{
  const {num}=root.KCALC,r=n=>Math.round(n*10)/10,size=f=>num(f.size)||1000,has=v=>v!==undefined&&v!==null&&v!=='';
  const counted=f=>has(f.open)||has(f.shut),total=f=>num(f.open)+Math.floor(num(f.shut))*size(f);
  // Prend g grammes : finit la bobine ouverte, puis en ouvre une fermée si besoin.
  function take(f,g){let left=num(f.open)-g,shut=Math.floor(num(f.shut)),opened=0;while(left<-1e-6&&shut>0){shut--;opened++;left+=size(f)}return{f:{...f,open:r(Math.max(0,left)),shut},opened,short:r(Math.max(0,-left))}}
  // Grammes par filament pour n pièces d'un objet.
  function needs(o,n){const k=n/Math.max(1,Math.floor(num(o.qty))||1),m={};o.lines.forEach(l=>{if(num(l.g))m[l.f]=(m[l.f]||0)+num(l.g)*k});return m}
  root.KSTOCK={size,counted,total,take,needs};
})(typeof window==='undefined'?globalThis:window);
