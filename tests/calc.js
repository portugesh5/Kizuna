// node tests/calc.js : le calcul contre un exemple fait à la main
require('../calc.js');const a=require('assert'),near=(x,y)=>a(Math.abs(x-y)<1e-9,x+' != '+y),{cost,num}=KCALC;
const S={fil:[{id:'a',p:10},{id:'b',p:'20,5'}],kwh:.35,watt:200,wear:.15,hour:15,fail:5,margin:50};
const c=cost({lines:[{f:'a',g:'80'},{f:'b',g:'20'}],h:'4',m:'30',work:'12',extra:'0,25',qty:'2',price:''},S);
near(c.parts.mat,1.21);near(c.parts.elec,.315);near(c.parts.wear,.675);near(c.parts.work,3);near(c.parts.extra,.5);near(c.parts.fail,2.2/.95-2.2);near(c.total,2.2/.95+3.5);near(c.unit,c.total/2);
a.equal(c.advice,4.5); // 2,908 × 1,5 = 4,36 → 4,50
near(c.hourly,(9-(c.total-3))/.2);
a.equal(cost({lines:[{f:'zz',g:'100',p:30}],qty:''},S).parts.mat,3); // filament retiré : ancien prix gardé
a.equal(cost({lines:[{f:'a',g:''}]},S).unit,0);a.equal(num('1,5'),1.5);a.equal(num('-3'),0);console.log('✓ calcul');
