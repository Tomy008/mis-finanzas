const C=require('../calc.js');let ok=0,mal=0;
const eq=(n,a,b)=>{if(JSON.stringify(a)===JSON.stringify(b))ok++;else{mal++;console.log('FALLA',n,'obtuve',a,'esperaba',b)}};
let id=0;const mv=(tipo,monto,fecha,x={})=>({id:'m'+(++id),tipo,monto,fecha,cat:'comida',marca:'gusto',medio:'debito',...x});
const V=()=>({mov:[],obj:[],deuda:[],fijo:[],limite:[],espera:[],cfg:{}});
const O=(id,pct,x={})=>({id,nombre:id,tipo:'ahorro',hist:{'2027-01':pct},desde:'2027-01',...x});
// base del boceto
let D=V();D.obj=[O('aho',10),O('eme',5,{tipo:'emergencia',metaTotal:3e6}),O('rec',10,{tipo:'bolsa',cat:'rec'})];
D.deuda=[{id:'a',nombre:'A',saldo:800000,desde:'2027-01',modo:'pct',hist:{'2027-01':10}},{id:'b',nombre:'B',saldo:420000,desde:'2027-01',modo:'plazo',plazo:'2027-06-30',dia:28}];
D.fijo=[{id:'s',nombre:'Sub',monto:26900,dia:5,cat:'sus',desde:'2027-01'},{id:'p',nombre:'Sup',monto:120000,dia:20,cat:'gym',desde:'2027-01'}];
D.mov=[mv('ingreso',900000,'2027-01-01'),mv('ingreso',500000,'2027-01-10'),mv('gasto',26900,'2027-01-05',{fijoId:'s',cat:'sus'}),mv('gasto',344600,'2027-01-08'),mv('gasto',62000,'2027-01-09',{cat:'rec'}),mv('aporte',140000,'2027-01-10',{objId:'aho'}),mv('aporte',45000,'2027-01-10',{objId:'eme'}),mv('abono',100000,'2027-01-11',{deudaId:'a'})];
let c=C.mes(D,'2027-01','2027-01-13');
eq('libre',c.libre,348500);eq('diario',c.diario,18342);eq('dias',c.dias,19);eq('gastado',c.gastado,371500);
eq('cuota pct',c.deudas[0].cuota,140000);eq('falta',c.deudas[0].falta,40000);eq('cuota plazo',c.deudas[1].cuota,70000);eq('fin pct',c.deudas[0].proy.fin,'2027-06');eq('fin plazo',c.deudas[1].proy.fin,'2027-06');
eq('emergencia falta',c.objetivos[1].falta,25000);
// no contar dos veces: apartar, abonar y pagar un fijo no cambian el libre
const L=c.libre;let D2={...D,mov:[...D.mov,mv('aporte',25000,'2027-01-13',{objId:'eme'}),mv('abono',40000,'2027-01-13',{deudaId:'a'}),mv('abono',70000,'2027-01-13',{deudaId:'b'}),mv('gasto',120000,'2027-01-13',{fijoId:'p',cat:'gym'})]};
eq('sin doble conteo',C.mes(D2,'2027-01','2027-01-13').libre,L);
eq('abonar de más sí baja',C.mes({...D,mov:[...D.mov,mv('abono',60000,'2027-01-13',{deudaId:'a'})]},'2027-01','2027-01-13').libre,L-20000);
eq('bolsa agotada',C.mes({...D,mov:[...D.mov,mv('gasto',100000,'2027-01-13',{cat:'rec'})]},'2027-01','2027-01-13').libre,L-22000);
// 1 mes sin ingresos
let S={...D,mov:[]};c=C.mes(S,'2027-01','2027-01-13');eq('sin ingresos base',c.base,0);eq('sin ingresos diario',c.diario,0);eq('sin ingresos metas',c.objetivos.map(o=>o.meta),[0,0,0]);eq('sin ingresos fin',c.deudas[0].proy.fin,null);eq('sin ingresos comp',c.compromisos,216900);
// 2 varios ingresos recalculan
eq('meta con 1',C.mes({...D,mov:D.mov.slice(0,1)},'2027-01','2027-01-13').objetivos[0].meta,90000);
// 3 exceso
c=C.mes({...D,mov:[...D.mov,mv('gasto',394700,'2027-01-20')]},'2027-01','2027-01-24');eq('exceso',c.exceso,46200);eq('exceso diario',c.diario,0);eq('dias 24',c.dias,8);
// 4 deuda vencida
let W=V();W.deuda=[{id:'v',nombre:'V',saldo:300000,desde:'2026-10',modo:'plazo',plazo:'2026-12-15'}];W.mov=[mv('ingreso',1e6,'2027-01-02')];c=C.mes(W,'2027-01','2027-01-13');eq('vencida',c.deudas[0].vencida,true);eq('vencida cuota todo',c.deudas[0].cuota,300000);
// pagar menos recalcula
let R=V();R.deuda=[{id:'r',nombre:'R',saldo:600000,desde:'2027-01',modo:'plazo',plazo:'2027-06-30'}];R.mov=[mv('ingreso',1e6,'2027-01-02'),mv('abono',50000,'2027-01-10',{deudaId:'r'})];
eq('cuota enero',C.mes(R,'2027-01','2027-01-13').deudas[0].cuota,100000);eq('cuota febrero sube',C.mes(R,'2027-02','2027-02-10').deudas[0].cuota,110000);
// interés: la cuota fija deja el saldo en cero al plazo
let I=V();I.deuda=[{id:'i',nombre:'I',saldo:1e6,desde:'2027-01',modo:'plazo',plazo:'2027-12-31',interes:2}];let q=[];for(let k=0;k<12;k++){const m=C.sumaMes('2027-01',k),x=C.mes(I,m,m+'-10').deudas[0];q.push(x.cuota);I.mov.push(mv('abono',x.cuota,m+'-10',{deudaId:'i'}))}
eq('cuota estable',Math.max(...q)-Math.min(...q)<=2,true);eq('saldo final',C.saldoInicio(I,I.deuda[0],'2028-01'),0);
eq('interes no baja',C.mes({...V(),deuda:[{id:'n',saldo:1e6,desde:'2027-01',modo:'pct',hist:{'2027-01':1},interes:5}],mov:[mv('ingreso',1e6,'2027-01-01')]},'2027-01','2027-01-05').deudas[0].proy.noBaja,true);
// 5 más del 100%
let P=V();P.obj=[O('x',60),O('y',50)];P.mov=[mv('ingreso',1e6,'2027-01-02')];c=C.mes(P,'2027-01','2027-01-13');eq('sobre',C.avisos(P,c,'2027-01-13',0)[0].t,'sobre');eq('pctComp',Math.round(c.pctComp),110);
// 6 cambio de mes
c=C.mes(D,'2027-02','2027-02-01');eq('feb base',c.base,0);eq('feb dias',c.dias,28);eq('feb saldo a',c.deudas[0].ini,700000);eq('feb fijos vuelven',c.fijosPend,146900);
let PH={...D,obj:[O('aho',10,{hist:{'2027-01':10,'2027-02':20}})]};eq('pct historico',[C.mes(PH,'2027-01','2027-02-03').objetivos[0].pct,C.mes(PH,'2027-02','2027-02-03').objetivos[0].pct],[10,20]);
let AR={...D,cfg:{reglas:{arrastrarSobrante:true}}};eq('arrastre',C.mes(AR,'2027-02','2027-02-01').arrastre,C.mes(D,'2027-01','2027-01-31').libre);
// tarjeta
let T=V();T.cfg={tarjeta:{activa:true,corte:20,pago:30}};T.mov=[mv('ingreso',1e6,'2027-01-02'),mv('gasto',96400,'2027-01-10',{medio:'tarjeta'}),mv('gasto',30000,'2027-01-22',{medio:'tarjeta'})];
let k=C.tarjeta(T,'2027-01-25');eq('extracto',[k.extracto,k.ciclo,k.limite,k.dias,k.corte],[96400,30000,'2027-01-30',5,'2027-02-20']);eq('tarjeta baja libre',C.mes(T,'2027-01','2027-01-25').libre,873600);
T.mov.push(mv('pagotarjeta',96400,'2027-01-26'));eq('pago tarjeta no es gasto',C.mes(T,'2027-01','2027-01-26').libre,873600);eq('extracto pagado',C.tarjeta(T,'2027-01-26').extracto,0);eq('vencida t',C.tarjeta({...T,mov:T.mov.slice(0,3)},'2027-01-31').vencida,true);
T.cfg.reglas={tarjetaAlComprar:false};eq('regla al pagar',C.mes(T,'2027-01','2027-01-26').libre,903600);
let T2=V();T2.cfg={tarjeta:{activa:true,corte:25,pago:5}};T2.mov=[mv('gasto',1000,'2027-01-20',{medio:'tarjeta'})];eq('pago mes siguiente',C.tarjeta(T2,'2027-01-26').limite,'2027-02-05');
// limites
let B=V();B.limite=[{id:'comida',monto:100000}];for(const[v,n]of[[69000,0],[70000,1],[90000,2],[100000,3]])eq('limite '+v,C.mes({...B,mov:[mv('gasto',v,'2027-01-03')]},'2027-01','2027-01-13').limites[0].nivel,n);
// serie termina en el libre de hoy
let s=C.serie(D,'2027-01','2027-01-13');eq('serie hoy',Math.round(s.valores[12]),L);eq('serie n',s.valores.length,31);eq('serie fin',s.valores[30],0);
eq('gasto desde emergencia',C.mes({...D,mov:[...D.mov,mv('gasto',30000,'2027-01-13',{origen:'eme'})]},'2027-01','2027-01-13').libre,L);
let x=C.cierre({...D,mov:[...D.mov,mv('gasto',300000,'2026-12-10')]},'2027-01','2027-02-02');eq('cierre ajuste',!!x.ajuste,true);
console.log(ok+' bien, '+mal+' mal');process.exit(mal?1:0);
