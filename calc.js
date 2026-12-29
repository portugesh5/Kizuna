/* Le calcul, sans écran : testé par tests/calc.js. Poids, temps et travail valent pour TOUTE la plaque ; accessoires = par pièce. */
(root=>{
  const num=v=>{const n=parseFloat(String(v??'').replace(/\s/g,'').replace(',','.'));return isFinite(n)&&n>0?n:0};
  function cost(o,S){
    const price=l=>{const f=S.fil.find(x=>x.id===l.f);return num(f?f.p:l.p)};
    const h=num(o.h)+num(o.m)/60,qty=Math.max(1,Math.floor(num(o.qty))||1),w=num(o.work)/60;
    const mat=o.lines.reduce((a,l)=>a+num(l.g)/1000*price(l),0);
    const elec=h*num(S.watt)/1000*num(S.kwh),wear=h*num(S.wear);
    const p=Math.min(num(S.fail),90)/100,fail=(mat+elec+wear)*(1/(1-p)-1); // 5 % = 1 impression sur 20 à refaire
    const work=w*num(S.hour),extra=num(o.extra)*qty;
    const total=mat+elec+wear+fail+work+extra,unit=total/qty;
    const raw=unit*(1+num(S.margin)/100),advice=total?Math.ceil(raw*2-1e-9)/2:0; // arrondi aux 50 centimes au-dessus
    const sell=num(o.price)||advice,gain=sell-unit;
    return {parts:{mat,work,elec,wear,fail,extra},total,unit,qty,advice,sell,gain,grams:o.lines.reduce((a,l)=>a+num(l.g),0),hours:h,
      hourly:w?(sell*qty-(total-work))/w:null}; // ce que rapporte vraiment une heure de ton travail
  }
  root.KCALC={num,cost};
})(typeof window==='undefined'?globalThis:window);
