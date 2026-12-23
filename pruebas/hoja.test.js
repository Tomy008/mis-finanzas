const H=require('../hoja.js'),C=require('../calc.js');let ok=0,mal=0;
const eq=(n,a,b)=>{if(JSON.stringify(a)===JSON.stringify(b))ok++;else{mal++;console.log('FALLA',n,'obtuve',a,'esperaba',b)}},er=f=>{try{f();return''}catch(e){return e.m||String(e)}};
const B='https://docs.google.com/spreadsheets/d/e/2PACX-abc_1/pub';
eq('csv',H.enlace(B+'?gid=12&single=true&output=csv'),B+'?gid=12&single=true&output=csv');eq('pubhtml',H.enlace(' '+B+'html?gid=12&single=true '),B+'?gid=12&single=true&output=csv');
eq('normal',/enlace normal/.test(er(()=>H.enlace('https://docs.google.com/spreadsheets/d/1xj/edit?usp=sharing'))),true);eq('todo el documento',/todo el documento/.test(er(()=>H.enlace(B+'?output=csv'))),true);
for(const x of['','hola','http://docs.google.com/spreadsheets/d/e/a/pub?gid=1','https://docs.google.com.malo.co/spreadsheets/d/e/a/pub?gid=1','javascript:alert(1)'])eq('rechaza '+x,!!er(()=>H.enlace(x)),true);
eq('leer',H.leer('9000000,300,1050000\r\n"$9,000,000","$1,205.5","-$43,750"\n,,\n8000000,0,\n'),[{d:9000000,u:300,p:1050000},{d:9000000,u:1205.5,p:-43750},{d:8000000,u:0,p:0}]);
eq('nombres',/más que tus números/.test(er(()=>H.leer('Nombre,Total,Ganancia\nAna,5,6'))),true);eq('más columnas',/más que tus números/.test(er(()=>H.leer('1,2,3,4'))),true);eq('html',/no devolvió datos/.test(er(()=>H.leer('<!doctype html>'))),true);eq('error',/fórmula/.test(er(()=>H.leer('#N/A,,'))),true);eq('vacía',/vacía/.test(er(()=>H.leer(''))),true);
// ganancia: se ve, no suma, y desde el 30 pide el retiro
const F=(d,u,p)=>({d,u,p}),D=(inv,mov=[],x={})=>({mov,obj:[],deuda:[],fijo:[],cfg:{},inv:{url:'x',mes:'2027-01',ts:1,previa:F(9e6,300,1e6),...inv},...x}),ing=(monto,fecha,inv)=>({id:fecha+monto,tipo:'ingreso',monto,fecha,inv});
let d=D({filas:[F(9e6,300,1e6)]}),v=C.inversion(d,'2026-12-23');eq('copiado del anterior',[v.camino.copia,v.camino.pesos,v.camino.m],[true,0,'2027-01']);
d=D({filas:[F(9e6,150,5e5)]});v=C.inversion(d,'2027-01-12');eq('en camino',[v.camino.pesos,v.camino.vence,v.listas.length],[5e5,'2027-01-30',0]);eq('no suma',C.mes(d,'2027-01','2027-01-12').libre,0);
v=C.inversion(d,'2027-01-30');eq('lista el 30',[v.camino,v.listas.map(x=>x.m)],[null,['2027-01']]);
v=C.inversion(D({filas:[F(9e6,150,5e5),F(9e6,150,5e5),F(9e6,80,2e5)]},[ing(3e5,'2027-02-01','2027-01')]),'2027-03-10');eq('febrero copiado no se cobra',v.listas.length,0);eq('retirado',[v.lista[0].hecho,v.lista[0].retiro],[true,3e5]);eq('marzo en camino',v.camino.m,'2027-03');
eq('febrero termina el 28',C.inversion(D({filas:[F(1,1,1),F(2,2,2)]}),'2027-02-28').lista[1].vence,'2027-02-28');eq('reinvertido',C.inversion(D({filas:[F(1,1,1)],sinRetiro:{'2027-01':true}}),'2027-01-31').listas.length,0);eq('pérdida no se cobra',C.inversion(D({filas:[F(9e6,-10,-3e4)]}),'2027-01-31').listas.length,0);eq('sin conectar',C.inversion({mov:[],cfg:{}},'2027-01-01'),null);
console.log(ok+' bien, '+mal+' mal');process.exit(mal?1:0);
