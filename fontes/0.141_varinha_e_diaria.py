import base64
s=open('velho.html',encoding='utf8').read()
def tr(a,b,n=1):
  global s
  assert s.count(a)==n,(s.count(a),a[:90]);s=s.replace(a,b)
# ---- arma nova
tr('wp("arco_guerra","Arco de Guerra","marcial",2,6,"piercing",210,6,{two:1,rng:1,fin:1,ic:"🏹"});','wp("arco_guerra","Arco de Guerra","marcial",2,6,"piercing",210,6,{two:1,rng:1,fin:1,ic:"🏹"}),wp("varinha","Varinha","simples",1,4,"force",5,1,{ic:"🪄"}),ITENS.varinha.txt="Arma mágica do Feiticeiro: o ataque sai como magia (o truque escolhido)";')
tr('window.ITM_IMG={','window.ITM_IMG={w_varinha:"data:image/webp;base64,'+base64.b64encode(open('varinha.webp','rb').read()).decode()+'",')
tr('fav:["dagger","quarterstaff","cajado_ferro","adaga_serrilhada","arco_curto"]','fav:["varinha","quarterstaff","cajado_ferro","dagger","adaga_serrilhada","arco_curto"]')
tr('d6 de vida · sem armaduras · adagas, cajados e arco curto · magia (Carisma) · Pontos de Feitiçaria','d6 de vida · sem armaduras · varinhas e cajados (ataque mágico), adagas e arco curto (ataque físico) · magia (Carisma) · Pontos de Feitiçaria')
tr('KIT.feiticeiro={arma:"dagger"}','KIT.feiticeiro={arma:"varinha"}')
# ---- combate: varinha/cajado = magia; adaga, arco ou mão vazia = golpe físico
tr('function rodadaFeiticeiro(a){hero.cast=.3;let e=maiorEspaco(1);','const armaConjura=a=>{const e=a&&ITENS[a];return!!e&&/varinha|quarterstaff|cajado/.test((e.base||"")+" "+e.id)},feitFisico=()=>"feiticeiro"===S.classe&&!armaConjura(S.equip.arma);function rodadaFeiticeiro(a){let e=maiorEspaco(1);')
i=s.index('function rodadaFeiticeiro(a){');j=s.index('(escMagia(0)||ESCOLHAS.feiticeiro[0][0]).run(a)}',i);bl=s[i:j]
bl2=bl.replace('const t=escMagia(e)||ESCOLHAS.feiticeiro[e][0];return gastar(e)','hero.cast=.3;const t=escMagia(e)||ESCOLHAS.feiticeiro[e][0];return gastar(e)');assert bl2!=bl
s=s[:i]+bl2+s[j:]
tr('(escMagia(0)||ESCOLHAS.feiticeiro[0][0]).run(a)}','if(feitFisico()){const e=item("arma");return void(e&&e.rng&&dist(hero,a)>34?atira(a,0,null):golpe(a,null))}hero.cast=.3;const t=(escMagia(0)||ESCOLHAS.feiticeiro[0][0]).run(a),o=item("arma"),i=o&&/varinha/.test((o.base||"")+o.id)?o.ba||0:0;t>0&&i&&!a.morto&&(causar(a,i,"force"),log("🪄 <b>"+o.n+"</b>: +"+i+" de dano."))}')
tr('"bruxo"===S.classe||"feiticeiro"===S.classe?72:item("arma")','"bruxo"===S.classe||"feiticeiro"===S.classe&&!feitFisico()?72:item("arma")')
# ---- desenho nas raças que ainda são bonecos
tr('/arco|bow|besta/.test(o)?i="arco"','/varinha/.test(o)?i="varinha":/arco|bow|besta/.test(o)?i="arco"')
tr('j={cajado:230,','j={varinha:470,cajado:230,')
tr('adaga(){R(612,686,U,11)','varinha(){R(478,690,"#7a4526",10),R(604,626,M,15),d("M762 420 L788 468 L762 520 L736 468 Z","#ff7a2a",{s:0,l:0,w:9}),m(757,462,8,"#ffe2a0")},adaga(){R(612,686,U,11)')
tr('case"dagger":o(-1,-11,2,11,i)','case"varinha":o(-1,-12,2,16,l),o(-2,-2,4,2,n),o(-2,-16,4,5,"#ff7a2a"),o(-1,-15,1,2,r),d=15;break;case"dagger":o(-1,-11,2,11,i)')
k=s.index('mag:"#ff8a3d",chama:1');a=s.rindex('arma:"adaga"',0,k);assert k-a<60;s=s[:a]+'arma:"varinha"'+s[a+12:]
# arte pintada: efeito físico quando a arma é física
tr("function efeito(r,c,m,t){","const fisico=o=>o.c==='feiticeiro'&&o.eq&&'arma' in o.eq&&!armaConjura(o.eq.arma);\nfunction efeito(r,c,m,t,fis){")
tr("if(c==='patrulheiro'){","if(c==='patrulheiro'||fis==='arco'){")
tr("else if(MAGICO[c]){const px","else if(MAGICO[c]&&!fis){const px")
tr("efeito(o.r||'humano',o.c,m,t)","efeito(o.r||'humano',o.c,m,t,fisico(o)&&(ITENS[o.eq.arma]&&ITENS[o.eq.arma].rng?'arco':1))")
# ---- quem já tem feiticeiro ganha a varinha uma vez
tr('const DI_DEF=[','setInterval(()=>{if(!S||"feiticeiro"!==S.classe||S.vrn||"function"!=typeof salvar)return;S.vrn=1;if(/varinha/.test(S.equip.arma||""))return;"dagger"===S.equip.arma?(S.itens.push("dagger"),S.equip.arma="varinha"):S.itens.push("varinha"),log("🪄 Você recebeu uma <b>Varinha</b>, a nova arma do Feiticeiro"+("varinha"===S.equip.arma?" (já equipada; a Adaga foi para a Bolsa).":". Ela está na Bolsa.")),salvar()},2e3);const DI_DEF=[')
# ---- diária de tempo conectado
tr('{id:"d5",ic:"👑",n:"Conclua as 5 diárias acima",t:"todas",q:5,','{id:"d5",ic:"🕐",n:"Fique 1 hora conectado",t:"on",fmt:a=>Math.floor(a/60)+"/60 min",q:3600,')
tr('const diXp=a=>"todas"===a.t?0:','const diXp=a=>"on"===a.t?0:')
tr('"tempo"!==a&&diAtu()}}','"tempo"!==a&&"on"!==a&&diAtu()}}')
i=s.index('const i=DI_DEF.find(a=>"todas"===a.t);');j=s.index('return!0}function diRender(){',i);s=s[:i]+s[j:]
tr('log("✅ <b>Diária resgatada:</b> "+e.n+" → "+t.join(" · ")),somFx("moeda");return!0}','log("✅ <b>Diária resgatada:</b> "+e.n+" → "+t.join(" · ")),somFx("moeda");return!0}')
tr('setInterval(()=>{try{S&&"hunt"===S.local&&(void 0===DG||!DG)&&S.hp>0&&diProg("tempo",1)}catch(a){}},1e3);','setInterval(()=>{try{S&&"hunt"===S.local&&(void 0===DG||!DG)&&S.hp>0&&diProg("tempo",1)}catch(a){}},1e3);{let a=Date.now(),e=0,t=0,o=null;setInterval(()=>{try{const i=Date.now(),r=Math.max(0,Math.min(65,(i-a)/1e3));a=i;if(!S||S.nome!==o){o=S?S.nome:null,e=0;return}e+=r;const n=Math.floor(e);n>0&&(e-=n,diProg("on",n),t+=n,t>=30&&(t=0,salvar()))}catch(a){}},1e3)}')
tr('O progresso só conta enquanto você caça.</div>','Abates, poções e caçada contam enquanto você caça. O tempo conectado soma todas as suas entradas do dia, em qualquer lugar do jogo.</div>')
E='{id:"0.141",data:"16/12/2026",titulo:"Varinha do Feiticeiro e diária de 1 hora",itens:[{ic:"🪄",t:"Nova arma: Varinha",antes:"O Feiticeiro começava com uma Adaga e mesmo assim atacava lançando magia.",agora:"O Feiticeiro começa com uma <b>Varinha</b>, e o ataque dela é mágico, como o cajado do Mago. Varinhas mágicas (+1 ou mais) somam o bônus ao dano. Quem já tinha um Feiticeiro ganhou uma Varinha."},{ic:"🗡️",t:"Adaga e arco agora são ataque físico",antes:"A arma não mudava o ataque do Feiticeiro.",agora:"Com Adaga, arco curto ou sem arma, o ataque básico do Feiticeiro é físico. As magias que gastam espaço continuam funcionando."},{ic:"🕐",t:"Diária: fique 1 hora conectado",antes:"A última diária pedia concluir as outras cinco.",agora:"Agora ela pede <b>1 hora conectado</b> no dia. O tempo soma todas as suas entradas e conta em qualquer lugar do jogo."}]},'
tr('const CHANGELOG=[','const CHANGELOG=['+E)
open('index.html','w',encoding='utf8').write(s);print(len(s))
