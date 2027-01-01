const C=require('../calc.js');let ok=0,mal=0;
const eq=(n,a,b)=>{if(JSON.stringify(a)===JSON.stringify(b))ok++;else{mal++;console.log('FALLA',n,'obtuve',a,'esperaba',b)}};
let id=0;const mv=(tipo,monto,fecha,x={})=>({id:'m'+(++id),tipo,monto,fecha,cat:'comida',marca:'gusto',medio:'debito',...x});
const V=()=>({mov:[],obj:[],deuda:[],fijo:[],cfg:{}});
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
let AR={...D,cfg:{reglas:{arrastrarSobrante:true},sobra:{activo:false}}};eq('arrastre',C.mes(AR,'2027-02','2027-02-01').arrastre,C.mes(D,'2027-01','2027-01-31').libre);
// tarjeta
let T=V();T.cfg={tarjeta:{activa:true,corte:20,pago:30}};T.mov=[mv('ingreso',1e6,'2027-01-02'),mv('gasto',96400,'2027-01-10',{medio:'tarjeta'}),mv('gasto',30000,'2027-01-22',{medio:'tarjeta'})];
let k=C.tarjeta(T,'2027-01-25');eq('extracto',[k.extracto,k.ciclo,k.limite,k.dias,k.corte],[96400,30000,'2027-01-30',5,'2027-02-20']);eq('tarjeta baja libre',C.mes(T,'2027-01','2027-01-25').libre,873600);
T.mov.push(mv('pagotarjeta',96400,'2027-01-26'));eq('pago tarjeta no es gasto',C.mes(T,'2027-01','2027-01-26').libre,873600);eq('extracto pagado',C.tarjeta(T,'2027-01-26').extracto,0);eq('vencida t',C.tarjeta({...T,mov:T.mov.slice(0,3)},'2027-01-31').vencida,true);
T.cfg.reglas={tarjetaAlComprar:false};eq('regla al pagar',C.mes(T,'2027-01','2027-01-26').libre,903600);
let T2=V();T2.cfg={tarjeta:{activa:true,corte:25,pago:5}};T2.mov=[mv('gasto',1000,'2027-01-20',{medio:'tarjeta'})];eq('pago mes siguiente',C.tarjeta(T2,'2027-01-26').limite,'2027-02-05');
// corte 15 y pago 4: lo de enero se paga el 4 de febrero
let TM=V();TM.cfg={tarjeta:{activa:true,corte:15,pago:4,cupo:8e5}};TM.mov=[mv('gasto',50000,'2027-01-15',{medio:'tarjeta'}),mv('gasto',70000,'2027-01-16',{medio:'tarjeta'})];
k=C.tarjeta(TM,'2027-01-15');eq('día de corte',[k.extracto,k.ciclo,k.corte,k.proxPago],[0,120000,'2027-01-15','2027-02-04']);
k=C.tarjeta(TM,'2027-01-30');eq('extracto cerrado',[k.extracto,k.ciclo,k.limite,k.dias,k.corte,k.proxPago],[50000,70000,'2027-02-04',5,'2027-02-15','2027-03-04']);
eq('avisa 5 días antes',C.avisos(TM,C.mes(TM,'2027-01','2027-01-30'),'2027-01-30').some(a=>a.t==='tarjeta'),true);eq('no avisa a 6',C.avisos(TM,C.mes(TM,'2027-01','2027-01-29'),'2027-01-29').some(a=>a.t==='tarjeta'),false);
eq('el día límite aún a tiempo',C.tarjeta(TM,'2027-02-04').vencida,false);eq('al otro día vencida',C.tarjeta(TM,'2027-02-05').vencida,true);
// diciembre de prueba: no cuenta para nada desde enero
let DP={...D,fijo:[...D.fijo,{id:'manejo',siempre:true,nombre:'Manejo',monto:12000,dia:15,cat:'otros',medio:'tarjeta',desde:'2027-01'}],deuda:[{id:'a',nombre:'A',saldo:800000,desde:'2026-12',modo:'pct',hist:{'2026-12':10},interes:2},{id:'b',nombre:'B',saldo:420000,desde:'2026-12',modo:'plazo',plazo:'2027-06-30',dia:28}],obj:[O('aho',10,{desde:'2026-12',hist:{'2026-12':10}})],cfg:{tarjeta:{activa:true,corte:15,pago:4},reglas:{arrastrarSobrante:true,inicio:'2027-01-01'}}};
const PR=[mv('gasto',45000,'2026-12-21',{medio:'tarjeta'}),mv('gasto',90000,'2026-12-05',{medio:'tarjeta'}),mv('ingreso',500000,'2026-12-22'),mv('aporte',50000,'2026-12-22',{objId:'aho'}),mv('abono',30000,'2026-12-23',{deudaId:'a'})],SP={...DP,mov:D.mov},CP={...DP,mov:[...PR,...D.mov]};
let p=C.mes({...DP,mov:PR.slice(0,2)},'2026-12','2026-12-22');eq('prueba sin cuotas ni fijos',[p.prueba,p.compromisos,p.fijosPend,p.rDeu,p.gastoTotal],[true,0,0,0,135000]);eq('prueba lista fijos',p.fijos.map(x=>x.vencido),[false,false,false]);eq('prueba sin avisos',C.avisos(DP,p,'2026-12-31').length,0);
for(const h of['2027-01-01','2027-01-13','2027-02-01'])for(const m of['2027-01','2027-02'])eq('enero limpio '+m+h,C.mes(CP,m,h),C.mes(SP,m,h));
eq('tarjeta limpia',C.tarjeta(CP,'2027-01-15'),C.tarjeta(SP,'2027-01-15'));eq('deuda sin interés de diciembre',C.mes(CP,'2027-01','2027-01-13').deudas[0].ini,800000);eq('cuotas desde enero',C.mes(CP,'2027-01','2027-01-13').deudas[1].cuota,70000);
eq('manejo en enero',C.mes(CP,'2027-01','2027-01-13').fijos.some(x=>x.f.id==='manejo'),true);eq('cierre no compara con la prueba',C.cierre(CP,'2027-01','2027-02-02').hayAntes,false);
eq('manejo va al extracto',(()=>{const z=C.tarjeta({...SP,mov:[...SP.mov,mv('gasto',12000,'2027-01-15',{medio:'tarjeta',fijoId:'manejo',cat:'otros'})]},'2027-01-20');return z.extracto})(),12000);
eq('manejo cobrado no cambia el libre',C.mes({...SP,mov:[...SP.mov,mv('gasto',12000,'2027-01-15',{medio:'tarjeta',fijoId:'manejo',cat:'otros'})]},'2027-01','2027-01-15').libre,C.mes(SP,'2027-01','2027-01-15').libre);
eq('el mes guardado a la antigua usa el día por defecto',C.reglasDe({cfg:{reglas:{inicio:'2027-01'}}}).inicio,C.REGLAS.inicio);
// empezar a mitad de mes: desde el 26 de diciembre
{const X={...DP,cfg:{tarjeta:{activa:true,corte:15,pago:4,cupo:8e5},reglas:{inicio:'2026-12-26'}},mov:[...PR,mv('gasto',30000,'2026-12-26',{medio:'tarjeta'}),mv('gasto',20000,'2026-12-27'),mv('ingreso',300000,'2026-12-26')]};
const d=C.mes(X,'2026-12','2026-12-27');eq('solo cuenta desde el 26',[d.prueba,d.parcial,d.gastoTotal,d.recibido,d.dias],[false,true,50000,300000,5]);eq('en el mes parcial cuenta el porcentaje y no el plazo',d.deudas.map(x=>[x.d.id,x.cuota,x.falta,x.prox]),[['a',30000,30000,0],['b',0,0,70000]]);eq('reserva',d.rDeu,30000);eq('proyecta los dos',d.deudas.map(x=>!!x.proy),[true,true]);eq('fijos ya pasados no cuentan',d.fijos.every(x=>x.vence>='2026-12-26'),true);eq('metas sí apartan',d.rObj,30000);eq('libre',d.libre,300000-30000-30000-50000-d.fijosPend);const da=C.mes({...X,mov:X.mov.concat(mv('abono',30000,'2026-12-27',{deudaId:'a'}))},'2026-12','2026-12-27');eq('abonar no cambia el libre y baja la deuda',[da.libre,da.deudas[0].saldo,da.deudas[0].falta],[d.libre,770000,0]);eq('día de pago ya pasado no atrasa',C.mes({...X,deuda:[{...X.deuda[0],dia:10}]},'2026-12','2026-12-27').deudas[0].atrasada,false);
const XS={...X,cfg:{...X.cfg,sobra:{activo:false}}},j=C.mes(XS,'2027-01','2027-01-02');eq('sin reparto, lo que sobra pasa a enero',j.arrastre,C.mes(X,'2026-12','2026-12-31').libre);eq('cuotas desde enero, sin interés de diciembre',[j.deudas[0].ini,j.deudas[1].cuota],[800000,70000]);eq('primer mes completo',C.primerMes(X),'2027-01');
eq('gasto sin ingreso no pasa como deuda',C.mes({...X,mov:[mv('gasto',90000,'2026-12-28')]},'2027-01','2027-01-02').arrastre,0);eq('sobra solo del mes parcial',C.mes({...X,mov:X.mov.concat(mv('ingreso',1e6,'2027-01-05'))},'2027-02','2027-02-02').arrastre,0);
eq('la tarjeta suma desde el 26',[C.tarjeta(X,'2026-12-27').ciclo,C.tarjeta(X,'2027-01-20').extracto,C.tarjeta(X,'2027-01-20').limite],[30000,30000,'2027-02-04']);eq('abono de diciembre baja la deuda',C.mes({...X,mov:[mv('abono',50000,'2026-12-28',{deudaId:'a'})]},'2027-01','2027-01-02').deudas[0].ini,750000);
eq('gasto diario sin pruebas',C.suma(C.gastoDiario(X,'2026-12')),50000);eq('cierre parcial sin ajuste ni comparación',[C.cierre(X,'2026-12','2027-01-02').ajuste,C.cierre(X,'2027-01','2027-02-02').hayAntes],[null,false]);eq('empezar el día 1 no es parcial',C.parcial({cfg:{reglas:{inicio:'2027-01-01'}}},'2027-01'),false);}
// serie termina en el libre de hoy
let s=C.serie(D,'2027-01','2027-01-13');eq('serie hoy',Math.round(s.valores[12]),L);eq('serie n',s.valores.length,31);eq('serie fin',s.valores[30],0);
eq('gasto desde emergencia',C.mes({...D,mov:[...D.mov,mv('gasto',30000,'2027-01-13',{origen:'eme'})]},'2027-01','2027-01-13').libre,L);
let x=C.cierre({...D,mov:[...D.mov,mv('gasto',300000,'2026-12-10')]},'2027-01','2027-02-02');eq('cierre ajuste',!!x.ajuste,true);
// ahorro que rinde: interés diario compuesto, lo de hoy rinde desde mañana
{const G={id:'aho',nombre:'aho',tipo:'ahorro',hist:{'2026-12':20},desde:'2026-12',tasas:[{d:'2026-12-26',ea:10}]},Y=(mov,o={})=>({...V(),obj:[{...G,...o}],mov}),t=(d,h)=>C.ahorro(d,d.obj[0],h);
const a1=mv('aporte',1e6,'2026-12-26',{objId:'aho'});
eq('el primer día no rinde',[t(Y([a1]),'2026-12-26').total,t(Y([a1]),'2026-12-26').rinde],[1e6,0]);eq('al día siguiente sí',t(Y([a1]),'2026-12-27').total,1000261);
eq('en un año rinde la tasa',Math.abs(t(Y([a1]),'2027-12-26').total-1.1e6)<=3,true);
{let s=0,tot=0;const q=Math.pow(1.1,1/365)-1;for(let i=0;i<=40;i++){if(s){const x=Math.round(s*q*100)/100;s=Math.round((s+x)*100)/100}if(i===0||i===10)s+=1e6;if(i===20)s-=5e5}const D3=Y([a1,mv('aporte',1e6,'2027-01-05',{objId:'aho'}),mv('gasto',5e5,'2027-01-15',{origen:'aho'})]);eq('varios aportes y un retiro',[t(D3,'2027-02-04').exacto,t(D3,'2027-02-04').puesto],[s,1.5e6])}
eq('sin tasa se queda quieto',t(Y([a1],{tasas:[]}),'2027-12-26').total,1e6);eq('lo que ya había rinde',t(Y([],{inicial:1e6}),'2026-12-27').total,1000261);eq('las pruebas no rinden',t(Y([mv('aporte',9e5,'2026-12-20',{objId:'aho'})]),'2027-02-01').total,0);
eq('cambio de tasa',t(Y([a1],{tasas:[{d:'2026-12-26',ea:10},{d:'2027-01-05',ea:0}]}),'2027-06-01').total,t(Y([a1]),'2027-01-04').total);
const h=t(Y([a1]),'2027-01-10').exacto,D4=Y([a1],{ajustes:[{f:'2027-01-10',v:1002000-h}]});eq('cuadrar deja el saldo del banco',[t(D4,'2027-01-10').total,t(D4,'2027-01-09').total===t(Y([a1]),'2027-01-09').total,t(D4,'2027-01-11').total],[1002000,true,1002262]);
eq('rinde desde que se movió la plata',t(Y([{...a1,fecha:'2026-12-31',real:'2027-01-03'}]),'2027-01-03').rinde,0);
const m=C.mes(Y([a1,mv('ingreso',5e6,'2026-12-26')]),'2026-12','2026-12-31');eq('el rendimiento no es ingreso ni cambia lo libre',[m.recibido,m.libre,m.objetivos[0].apartado,m.objetivos[0].rinde>0],[5e6,4e6,1e6,true]);}
// lo que sobra: mitad al ahorro, mitad a la deuda
{const Z=(x={},mov=[])=>({mov:[mv('ingreso',1e6,'2026-12-26'),mv('gasto',300000,'2026-12-28'),...mov],obj:[{id:'aho',nombre:'aho',tipo:'ahorro',hist:{'2026-12':20},desde:'2026-12'}],deuda:[{id:'f',nombre:'f',saldo:2e6,desde:'2026-12',modo:'pct',hist:{'2026-12':20}}],fijo:[],cfg:{},...x}),corto=l=>l.map(x=>[x.m,x.monto,x.ahorro,x.abono]);
eq('aún no termina el mes',corto(C.sobrantes(Z(),'2026-12-31')),[]);eq('mitad y mitad',corto(C.sobrantes(Z(),'2027-01-01')),[['2026-12',300000,150000,150000]]);eq('no pasa a enero',C.mes(Z(),'2027-01','2027-01-01').arrastre,0);
const hecho=[mv('aporte',150000,'2026-12-31',{objId:'aho',sobra:'2026-12',real:'2027-01-01'}),mv('abono',150000,'2026-12-31',{deudaId:'f',sobra:'2026-12',real:'2027-01-01'})],zz=Z({},hecho),d=C.mes(zz,'2026-12','2027-01-02');
eq('repartido queda en cero',[d.libre,d.sobro,d.repartido],[0,300000,300000]);eq('no reemplaza la cuota ni la meta',[d.objetivos[0].falta,d.deudas[0].falta],[200000,200000]);eq('ya no avisa',C.sobrantes(zz,'2027-01-02'),[]);eq('baja la deuda',C.mes(zz,'2027-01','2027-01-02').deudas[0].ini,1850000);eq('suma al ahorro',C.mes(zz,'2027-01','2027-01-02').objetivos[0].total,150000);eq('enero arranca limpio',C.mes(zz,'2027-01','2027-01-02').libre,0);
eq('deuda chica: el resto va al ahorro',corto(C.sobrantes(Z({deuda:[{id:'f',nombre:'f',saldo:50000,desde:'2026-12',modo:'pct',hist:{'2026-12':0}}]}),'2027-01-01')),[['2026-12',500000,450000,50000]]);
eq('otra proporción',corto(C.sobrantes(Z({cfg:{sobra:{pct:70}}}),'2027-01-01')),[['2026-12',300000,210000,90000]]);eq('sin deuda va todo al ahorro',corto(C.sobrantes(Z({deuda:[]}),'2027-01-01')),[['2026-12',500000,500000,0]]);
const q=Z({cfg:{sobra:{pasa:{'2026-12':true}}}});eq('dejarlo para gastar',[C.sobrantes(q,'2027-01-01').length,C.mes(q,'2027-01','2027-01-01').arrastre],[0,300000]);eq('apagado pasa como antes',[C.sobrantes(Z({cfg:{sobra:{activo:false}}}),'2027-01-01').length,C.mes(Z({cfg:{sobra:{activo:false}}}),'2027-01','2027-01-01').arrastre],[0,300000]);
const pasado=Z({cfg:{reglas:{arrastrarSobrante:true}}},[mv('gasto',9e5,'2026-12-30')]);eq('si te pasas no hay reparto ni deuda del mes parcial',[C.sobrantes(pasado,'2027-01-01').length,C.mes(pasado,'2027-01','2027-01-01').arrastre],[0,0]);
const bol=Z({obj:[{id:'aho',nombre:'aho',tipo:'ahorro',hist:{'2026-12':20},desde:'2026-12'},{id:'b',nombre:'b',tipo:'bolsa',cat:'rec',hist:{'2026-12':10},desde:'2026-12'}]});eq('lo que quedó en una bolsa también sobra',C.sobrantes(bol,'2027-01-01')[0].monto,300000);
eq('archivados no reciben',C.reglaSobra(Z({obj:[{id:'aho',nombre:'aho',tipo:'ahorro',hist:{},desde:'2026-12',hasta:'2026-12'}],deuda:[]})),null);}
// necesidad o gusto, y gastos juntos por descripción
{const X={...V(),mov:[mv('ingreso',1e6,'2027-01-02'),mv('gasto',90000,'2027-01-05',{marca:'impulso',nota:'Café'}),mv('gasto',60000,'2027-01-06',{marca:'gusto',nota:' cafe '}),mv('gasto',40000,'2027-01-07',{marca:'necesidad',nota:'Mercado'}),mv('gasto',30000,'2027-01-08',{marca:'necesidad',cat:undefined,fijoId:'s'})]},c=C.mes(X,'2027-01','2027-02-01'),z=C.cierre(X,'2027-01','2027-02-01');
eq('impulso cuenta como gusto',c.porMarca,{necesidad:70000,gusto:150000});eq('junta por descripción',z.grupos.map(g=>[g.k,g.v,g.n]),[['n:cafe',150000,2],['n:mercado',40000,1],['f:s',30000,1]]);eq('ajuste de gustos',[z.ajuste.tipo,z.ajuste.n,z.ajuste.tope],['gusto',2,120000]);
eq('una bolsa sin clave no se traga los gastos',C.mes({...X,obj:[{id:'b',nombre:'b',tipo:'bolsa',hist:{'2027-01':10},desde:'2027-01'}]},'2027-01','2027-01-20').objetivos[0].usado,0);}
// trayectos: la semana empieza el lunes y cada uno se cobra aparte
{eq('lunes',['2026-12-28','2026-12-29','2027-01-01','2027-01-03','2027-01-04'].map(C.lunes),['2026-12-28','2026-12-28','2026-12-28','2026-12-28','2027-01-04']);
const Y=(viaje,mov=[])=>({...V(),mov,viaje,cfg:{trayectos:{tarifa:3000,personas:[{id:'a',n:'Ana'},{id:'b',n:'Beto'}]}}}),w={id:'2026-12-28',v:3000,r:{a:{'00':1,'01':1,'02':1,'03':1},b:{'10':1}}};
eq('sin configurar',C.trayectos(V(),'2026-12-29'),null);let t=C.trayectos(Y([w]),'2026-12-29');eq('cuatro en un día',[t.semana.n,t.debe,t.personas.map(p=>[p.faltan,p.debe,p.listo])],[5,15000,[[4,12000,false],[1,3000,false]]]);eq('cuántos por día',t.personas.map(p=>p.semanas[0].dias),[[4,0,0,0,0],[0,1,0,0,0]]);
eq('la semana termina en enero: el ingreso es de enero',C.fechaCobro(t.personas[0].semanas,'2026-12-29'),'2027-01-01');eq('desde el viernes avisa',C.trayectos(Y([w]),'2027-01-01').personas.map(p=>p.listo),[true,true]);eq('si cobra después, la fecha es ese día',C.fechaCobro(t.personas[0].semanas,'2027-01-04'),'2027-01-04');
eq('semana dentro del mes: hoy',C.fechaCobro(C.trayectos(Y([{...w,id:'2027-01-11'}]),'2027-01-13').personas[0].semanas,'2027-01-13'),'2027-01-13');
const pago={...mv('ingreso',12000,'2027-01-01'),id:'pg'},w2={...w,r:{a:{'00':'pg','01':'pg','02':'pg','03':'pg'},b:{'10':1}}};t=C.trayectos(Y([w2],[pago]),'2027-01-01');eq('uno pagó y el otro no',[t.debe,t.personas.map(p=>[p.debe,p.listo,p.semanas.length]),t.semana.n],[3000,[[0,false,0],[3000,true,1]],5]);
eq('si se borra el ingreso vuelve a deber',C.trayectos(Y([w2]),'2027-01-01').debe,15000);
t=C.trayectos(Y([w2,{id:'2027-01-04',v:5000,r:{b:{'00':1}}}],[pago]),'2027-01-05');eq('lo pendiente pasa a la otra semana con su valor',[t.debe,t.personas[1].semanas.map(w=>[w.id,w.debe]),t.personas[1].faltan,t.personas.map(p=>p.listo)],[8000,[['2026-12-28',3000],['2027-01-04',5000]],2,[false,true]]);}
// cajita de una deuda: los abonos se juntan, rinden y bajan lo que falta
{const F={id:'f',nombre:'f',saldo:2e6,desde:'2026-12',modo:'pct',hist:{'2026-12':20},tasas:[{d:'2026-12-26',ea:10}]},G={id:'aho',nombre:'a',tipo:'ahorro',hist:{'2026-12':20},desde:'2026-12',tasas:[{d:'2026-12-26',ea:10}]},Y=(mov,d={})=>({...V(),obj:[G],deuda:[{...F,...d}],mov:[mv('ingreso',5e6,'2026-12-26'),mv('aporte',1e6,'2026-12-26',{objId:'aho'}),mv('abono',1e6,'2026-12-26',{deudaId:'f'}),...mov]}),x=(d,m,h)=>C.mes(d,m,h).deudas[0];
let a=x(Y([]),'2026-12','2026-12-26');eq('el primer día no rinde',[a.debes,a.caja.total,a.saldo],[2e6,1e6,1e6]);a=x(Y([]),'2027-01','2027-01-25');const g=C.mes(Y([]),'2027-01','2027-01-25').objetivos[0];
eq('lo mismo que el ahorro igual',[a.caja.total,a.caja.rinde],[g.total,g.rinde]);eq('los rendimientos bajan lo que falta, no lo que debe',[a.debes,a.saldo],[2e6,2e6-g.total]);eq('no cambia lo libre',C.mes(Y([]),'2026-12','2026-12-31').libre,3e6);
const pg=Y([mv('entrega',4e5,'2027-01-20',{deudaId:'f'})]);a=x(pg,'2027-01','2027-01-20');const b=x(Y([]),'2027-01','2027-01-20');eq('pagarle baja la cajita y la deuda, no lo que falta',[a.debes,a.caja.total,a.saldo,C.mes(pg,'2027-01','2027-01-20').libre],[1.6e6,b.caja.total-4e5,b.saldo,0]);
const fin=Y([mv('abono',1e6,'2027-01-05',{deudaId:'f'})]);a=x(fin,'2027-02','2027-02-10');eq('completa: falta cero y sigue a la vista',[a.saldo,a.falta,a.debes,a.caja.total>2e6],[0,0,2e6,true]);
const con=C.mes(Y([]),'2027-01','2027-01-25').deudas[0].proy.fin,sin=C.mes({...Y([]),deuda:[{...F,tasas:undefined}]},'2027-01','2027-01-25').deudas[0];eq('sin cajita queda igual que antes',[sin.saldo,sin.debes,sin.caja],[1e6,1e6,null]);
eq('saldo corregido: no cuenta dos veces lo ya rendido',(()=>{const c=C.cajaDeuda(Y([]),F,'2027-02-10'),d=Y([],{saldo:3e6-c.total,desde:'2027-02',rBase:c.ganado});return [x(d,'2027-02','2027-02-10').debes,x(d,'2027-02','2027-02-10').saldo]})(),(()=>{const c=C.cajaDeuda(Y([]),F,'2027-02-10');return [3e6,3e6-c.total]})());}
// fecha de llegada a la meta
{const o=(x={})=>({...V(),obj:[{id:'a',nombre:'a',tipo:'ahorro',hist:{'2026-12':20},desde:'2026-12',metaTotal:1e6,...x}],mov:[mv('ingreso',1e6,'2027-01-02'),mv('aporte',2e5,'2027-01-02',{objId:'a'})]}),l=(d,p,m='2027-01',h='2027-01-10')=>C.llegada(d,C.mes(d,m,h).objetivos[0],m,p);
eq('sin rendimientos: 200 mil al mes',l(o(),20).fin,'2027-05');eq('con más porcentaje llega antes',l(o(),40).fin,'2027-03');eq('con rendimientos altos llega antes',l(o({tasas:[{d:'2027-01-02',ea:60}]}),20).fin<='2027-05',true);eq('sin meta total no hay fecha',l(o({metaTotal:0}),20),null);eq('ya llegó',l(o({inicial:9e5}),20).listo,true);
eq('en enero sin ingresos usa el mes parcial',(()=>{const d=o();d.mov=[mv('ingreso',5e5,'2026-12-27')];d.mov.push(mv('ingreso',3e4,'2027-01-03'));return [l(d,20).prom,l(d,20).firme]})(),[5e5,false]);eq('con un mes completo usa el promedio',(()=>{const d=o();d.mov=[mv('ingreso',5e5,'2026-12-27'),mv('ingreso',9e5,'2027-01-15'),mv('ingreso',1e4,'2027-02-01')];const z=l(d,20,'2027-02','2027-02-03');return [z.prom,z.firme]})(),[9e5,true]);eq('sin ingresos no inventa',(()=>{const d=o();d.mov=[];return [l(d,20).prom,l(d,20).fin]})(),[0,null]);}
// cuánto hay en efectivo y en la cuenta
{const t=1e6,q={f:'2027-01-03',ts:t,ef:50000,cu:400000},n=(tipo,monto,fecha,x={})=>mv(tipo,monto,fecha,{creado:t+5,...x}),P=(mov,h='2027-01-06',cfg={})=>{const p=C.plata({...V(),mov,cfg:{cuadre:q,...cfg}},h);return [p.ef,p.cu]};
eq('sin cuadre no hay saldos',C.plata(V(),'2027-01-06'),null);eq('ingreso en efectivo y a la cuenta',P([n('ingreso',30000,'2027-01-04',{medio:'efectivo'}),n('ingreso',70000,'2027-01-04',{medio:'debito'})]),[80000,470000]);
eq('gastos por medio; la tarjeta no toca la cuenta hasta pagarla',P([n('gasto',10000,'2027-01-04',{medio:'efectivo'}),n('gasto',20000,'2027-01-04',{medio:'debito'}),n('gasto',90000,'2027-01-04',{medio:'tarjeta'}),n('pagotarjeta',40000,'2027-01-05',{medio:'debito'})]),[40000,340000]);
eq('las cajitas salen de la cuenta; gastar de ellas no',P([n('aporte',50000,'2027-01-04',{objId:'x'}),n('abono',50000,'2027-01-04',{deudaId:'y',medio:'debito'}),n('entrega',30000,'2027-01-04',{deudaId:'y'}),n('gasto',9000,'2027-01-04',{origen:'x',medio:''})]),[50000,300000]);
eq('retirar y consignar',[P([n('traslado',100000,'2027-01-04',{medio:'debito'})]),P([n('traslado',20000,'2027-01-04',{medio:'efectivo'})])],[[150000,300000],[30000,420000]]);
eq('lo de antes del cuadre ya estaba',P([mv('gasto',10000,'2027-01-03',{medio:'efectivo',creado:t-5}),n('gasto',10000,'2027-01-02',{medio:'efectivo'}),mv('ingreso',99,'2027-02-01',{medio:'efectivo',creado:t-1})]),[50000,400000]);eq('el mismo día, después del cuadre, cuenta',P([n('gasto',10000,'2027-01-03',{medio:'efectivo'})]),[40000,400000]);
eq('lo que sobró de diciembre se movió hoy',P([n('aporte',60000,'2026-12-31',{objId:'x',real:'2027-01-04',sobra:'2026-12'})]),[50000,340000]);
const T=h=>C.plata({...V(),cfg:{cuadre:q}},h).toca;eq('toca cada domingo',['2027-01-03','2027-01-04','2027-01-09','2027-01-10','2027-01-12'].map(T),[false,false,false,true,true]);}
// con cuadre, lo disponible sale de la plata real
{const t=1e6,O={id:'a',nombre:'a',tipo:'ahorro',hist:{'2026-12':20},desde:'2026-12'},F={id:'f',nombre:'f',saldo:5e6,desde:'2026-12',modo:'pct',hist:{'2026-12':20}},n=(tipo,monto,fecha,x={})=>mv(tipo,monto,fecha,{creado:10,medio:'debito',...x});
const B=(cu,mas=[],cfg={},ef=0)=>({...V(),obj:[O],deuda:[F],mov:[n('ingreso',1e6,'2026-12-26'),n('aporte',2e5,'2026-12-26',{objId:'a'}),n('abono',2e5,'2026-12-26',{deudaId:'f'}),n('gasto',50000,'2026-12-28'),...mas],cfg:{cuadre:{f:'2026-12-30',ts:t,ef,cu,hist:[{f:'2026-12-30',dif:0}]},...cfg}}),L=(d,h='2026-12-30')=>C.mes(d,C.mesDe(h),h);
eq('cuadra: no hay ajuste',[L(B(550000)).libre,L(B(550000)).ajuste],[550000,0]);eq('mil pesos de más en la cuenta aparecen en lo disponible',[L(B(551016)).libre,L(B(551016)).ajuste,L(B(551016)).diario],[551016,1016,275508]);eq('de menos también',L(B(540000)).libre,540000);eq('efectivo más cuenta',L(B(500000,[],{},51016)).libre,551016);
eq('es la suma si nada tiene dueño',(x=>x.libre===x.plata.total)(L(B(551016))),true);
const des=[n('gasto',10000,'2026-12-30',{creado:t+5,medio:'efectivo'}),n('gasto',7000,'2026-12-31',{creado:t+6}),n('ingreso',1e5,'2026-12-31',{creado:t+7})],x=L(B(551016,des,{},0),'2026-12-31');eq('ingreso sin repartir: lo por apartar no es libre',[x.plata.total,x.quita.apartar,x.quita.deudas,x.libre],[634016,20000,20000,594016]);
eq('un gasto con fecha vieja no baja dos veces',L(B(551016,[n('gasto',9000,'2026-12-27',{creado:t+9})])).libre,551016);
const T={tarjeta:{activa:true,nombre:'T',corte:10,pago:1}},k=L(B(551016,[n('gasto',30000,'2026-12-30',{creado:t+5,medio:'tarjeta'})],T));eq('lo comprado con la tarjeta ya no es libre',[k.plata.total,k.quita.tarjeta,k.libre],[551016,30000,521016]);
eq('lo de enero que llegó antes no se gasta en diciembre',(c=>[c.plata.total,c.quita.luego,c.libre])(L(B(551016,[n('ingreso',16000,'2027-01-01',{creado:t+5})]))),[567016,16000,551016]);
// cambio de mes: lo que sobró incluye el ajuste y espera el reparto
const e=L(B(551016),'2027-01-02');eq('en enero espera el reparto',[C.sobrantes(B(551016),'2027-01-02')[0].monto,e.quita.sobra,e.libre],[551016,551016,0]);eq('diciembre cierra con el ajuste',C.mes(B(551016),'2026-12','2027-01-02').sobro,551016);
const rep=[n('aporte',275508,'2026-12-31',{objId:'a',sobra:'2026-12',real:'2027-01-02',creado:t+20}),n('abono',275508,'2026-12-31',{deudaId:'f',sobra:'2026-12',real:'2027-01-02',creado:t+21})];eq('repartido: enero en cero',L(B(551016,rep),'2027-01-02').libre,0);
const pasa={sobra:{pasa:{'2026-12':true}}};eq('dejarlo para gastar: queda disponible',L(B(551016,[],pasa),'2027-01-02').libre,551016);
// un cuadre de enero que encuentra plata de más cuenta en enero, no en diciembre
{const d=B(551016,rep);d.mov.push(n('ingreso',1e5,'2027-01-05',{creado:t+30}),n('aporte',2e4,'2027-01-05',{objId:'a',creado:t+31}),n('abono',2e4,'2027-01-05',{deudaId:'f',creado:t+32}));d.cfg.cuadre={f:'2027-01-10',ts:t+99,ef:5000,cu:85000,hist:[{f:'2026-12-30',dif:0},{f:'2027-01-10',dif:30000}]};
eq('ajuste en su mes',[C.ajusteMes(d,'2026-12'),C.ajusteMes(d,'2027-01'),L(d,'2027-01-12').libre,L(d,'2027-01-12').ajuste],[1016,30000,90000,30000]);eq('en febrero sobra lo que de verdad hay',C.sobrantes(d,'2027-02-01').map(z=>[z.m,z.total,z.monto,z.efectivo]),[['2027-01',90000,85000,5000]]);}
eq('la curva termina en lo libre',C.serie(B(551016),'2026-12','2026-12-30').valores[29],551016);eq('sin cuadre nada cambia',C.mes({...B(1),cfg:{}},'2026-12','2026-12-30').libre,550000);}
// lo que sobra: solo se reparte lo de la cuenta; el efectivo queda para el otro mes
{const t=1e6,n=(tipo,monto,fecha,x={})=>mv(tipo,monto,fecha,{creado:10,medio:'debito',...x}),B=(mas=[],cfg={})=>({...V(),obj:[{id:'a',nombre:'a',tipo:'ahorro',hist:{'2026-12':20},desde:'2026-12'}],deuda:[{id:'f',nombre:'f',saldo:5e6,desde:'2026-12',modo:'pct',hist:{'2026-12':20}}],
mov:[n('ingreso',1e6,'2026-12-26'),n('aporte',2e5,'2026-12-26',{objId:'a'}),n('abono',2e5,'2026-12-26',{deudaId:'f'}),...mas],cfg:{cuadre:{f:'2026-12-30',ts:t,ef:150000,cu:450000,hist:[{f:'2026-12-30',dif:0}]},...cfg}}),S=(d,h)=>C.sobrantes(d,h).map(z=>[z.total,z.monto,z.efectivo,z.ahorro,z.abono]),J=(d,h='2027-01-01')=>C.mes(d,'2027-01',h),N=x=>n(x[0],x[1],x[2],{creado:t+x[4],...x[3]});
eq('reparte solo la cuenta',S(B(),'2027-01-01'),[[600000,450000,150000,225000,225000]]);eq('enero arranca con el efectivo',[J(B()).libre,J(B()).arrastre,J(B()).quita.sobra],[150000,150000,450000]);
const rep=[['aporte',225000,'2026-12-31',{objId:'a',sobra:'2026-12',real:'2027-01-01'},1],['abono',225000,'2026-12-31',{deudaId:'f',sobra:'2026-12',real:'2027-01-01'},2]].map(N);let d=B(rep);
eq('repartido: queda el efectivo y nada en la cuenta',[J(d).libre,J(d).plata.ef,J(d).plata.cu,J(d).ajuste,S(d,'2027-01-01').length],[150000,150000,0,0,0]);eq('diciembre: sobró todo, se repartió una parte',(c=>[c.sobro,c.repartido,c.libre])(C.mes(d,'2026-12','2027-01-01')),[600000,450000,150000]);
eq('consignar en enero no reabre el reparto ni lo cambia',[S(B([N(['traslado',100000,'2027-01-02',{medio:'efectivo'},5])]),'2027-01-02'),J(B([N(['traslado',100000,'2027-01-02',{medio:'efectivo'},5])]),'2027-01-02').libre],[[[600000,450000,150000,225000,225000]],150000]);
eq('consignar antes de que acabe el mes sí entra al reparto',S(B([N(['traslado',100000,'2026-12-31',{medio:'efectivo'},5])]),'2027-01-01')[0].slice(0,3),[600000,550000,50000]);
eq('gastar efectivo en enero no cambia el reparto',[S(B([N(['gasto',40000,'2027-01-02',{medio:'efectivo'},5])]),'2027-01-02')[0][1],J(B([N(['gasto',40000,'2027-01-02',{medio:'efectivo'},5])]),'2027-01-02').libre],[450000,110000]);
eq('lo cobrado en efectivo para enero no se confunde con lo de diciembre',S(B([N(['ingreso',16000,'2027-01-01',{medio:'efectivo'},5])]),'2027-01-01')[0].slice(0,3),[600000,450000,150000]);
const todo=B();todo.cfg.cuadre.ef=600000;todo.cfg.cuadre.cu=0;eq('todo en efectivo: no hay nada que repartir',[S(todo,'2027-01-01'),J(todo).libre,J(todo).arrastre],[[],600000,600000]);todo.mov.push(N(['traslado',500000,'2027-01-05',{medio:'efectivo'},9]));eq('ni después de consignar',[S(todo,'2027-01-06'),J(todo,'2027-01-06').libre],[[],600000]);
const tar=B([N(['gasto',100000,'2026-12-31',{medio:'tarjeta'},4])],{tarjeta:{activa:true,nombre:'T',corte:10,pago:1}});eq('lo de la tarjeta se queda en la cuenta para pagarla',S(tar,'2027-01-01')[0].slice(0,3),[500000,350000,150000]);
// el efectivo que pasó cuenta en el cierre de enero
d=B([...rep,N(['gasto',60000,'2027-01-10',{medio:'efectivo'},20])]);eq('enero cierra con lo que queda del efectivo',[C.mes(d,'2027-01','2027-02-01').sobro,S(d,'2027-02-01'),C.mes(d,'2027-02','2027-02-01').libre],[90000,[],90000]);
eq('dejarlo todo para gastar',J(B([],{sobra:{pasa:{'2026-12':true}}})).libre,600000);}
// la cuota de manejo duerme hasta la primera compra del mes con la tarjeta
{const F={id:'manejo',nombre:'Manejo',monto:12000,dia:15,medio:'tarjeta',desde:'2027-01'},T=(monto,f,x={})=>mv('gasto',monto,f,{medio:'tarjeta',...x}),base=[mv('ingreso',500000,'2026-12-20')];
const Q=(mov,x={},cfg={})=>({mov:[...base,...mov],obj:[],deuda:[],viaje:[],fijo:[{...F,...x}],cfg:{tarjeta:{activa:true,corte:15,pago:4},reglas:{arrastrarSobrante:true,inicio:'2026-12-01'},...cfg}}),V=(d,m,h)=>{const c=C.mes(d,m,h);return[c.libre,c.fijos.map(x=>x.vence),c.dormidos.length];};
eq('sin compras no cuenta',V(Q([]),'2027-01','2027-01-01'),[500000,[],1]);
eq('otros medios no la activan',V(Q([mv('gasto',10000,'2027-01-03'),mv('gasto',5000,'2027-01-03',{medio:'efectivo'})]),'2027-01','2027-01-05'),[485000,[],1]);
eq('la primera compra la activa',V(Q([T(20000,'2027-01-05'),T(1000,'2027-01-08')]),'2027-01','2027-01-08'),[467000,['2027-01-15'],0]);
eq('compras de diciembre no la activan en enero',V(Q([T(20000,'2026-12-28')]),'2027-01','2027-01-02'),[480000,[],1]);
eq('después del corte la cobran el mes siguiente',V(Q([T(20000,'2027-01-20')]),'2027-01','2027-01-20'),[468000,['2027-02-15'],0]);eq('y no avisa de vencida',C.mes(Q([T(20000,'2027-01-20')]),'2027-01','2027-01-20').fijos[0].vencido,false);
eq('sigue apartada hasta que la cobren',C.mes(Q([T(20000,'2027-01-20')]),'2027-02','2027-02-01').fijos.map(x=>[x.vence,x.pagado]),[['2027-02-15',false]]);
const co=T(12000,'2027-02-15',{fijoId:'manejo'});eq('cobrada en febrero',[C.mes(Q([T(20000,'2027-01-20'),co]),'2027-02','2027-02-16').fijos.map(x=>x.pagado),C.mes(Q([T(20000,'2027-01-20'),co]),'2027-03','2027-03-01').dormidos.length],[[true],1]);
eq('cobrada en su mes: el siguiente duerme',V(Q([T(20000,'2027-01-05'),T(12000,'2027-01-15',{fijoId:'manejo'})]),'2027-02','2027-02-01'),[468000,[],1]);
eq('cobrarla no cambia el libre',C.mes(Q([T(20000,'2027-01-05'),T(12000,'2027-01-15',{fijoId:'manejo'})]),'2027-01','2027-01-15').libre,468000);
eq('siempre cuenta si así se elige',V(Q([],{siempre:true}),'2027-01','2027-01-01'),[488000,['2027-01-15'],0]);
eq('otro fijo con tarjeta no duerme',C.mes({...Q([]),fijo:[{...F,id:'sus'}]},'2027-01','2027-01-01').fijos.length,1);
const s=C.serie(Q([T(20000,'2027-01-05')]),'2027-01','2027-01-06').valores;eq('la gráfica baja el día de la compra',s.slice(3,5),[500000,468000]);
// en rojo sin haber gastado: faltan, no se pasó
const R=Q([],{siempre:true});R.mov=[mv('ingreso',5000,'2026-12-20')];const a=C.mes(R,'2027-01','2027-01-01');eq('faltan',[a.libre,a.falta],[-7000,true]);const b=C.mes(Q([mv('gasto',600000,'2027-01-02')]),'2027-01','2027-01-02');eq('se pasó',[b.libre,b.falta],[-100000,false]);}
console.log(ok+' bien, '+mal+' mal');process.exit(mal?1:0);
