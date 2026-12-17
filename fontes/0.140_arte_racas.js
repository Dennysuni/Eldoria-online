// ===== ARTE PINTADA POR RAÇA (0.139: Elfo · 0.140: Humano) =====
// Humano Guerreiro e Paladino não entram aqui: seguem com a arte original do jogador.
// Quadros prontos (parado 4, andar 8, ataque 7, dano 2, queda 2) + retrato grande. Para outra raça: acrescente em ARTE_RACA.
(function(){
if(typeof figuraRaw!=='function'||!window.ARTE_RACA)return;
const TAU=Math.PI*2,lim=(v,a,b)=>v<a?a:v>b?b:v,IM={};
const COR={mago:'#58b4ff',druida:'#9ae05a',bruxo:'#b65cff',feiticeiro:'#ff8a2a',bardo:'#ff9be0',clerigo:'#ffe27a',paladino:'#ffe27a'};
const MAGICO={mago:1,druida:1,bruxo:1,feiticeiro:1,bardo:1,clerigo:1};
const usa=o=>{const r=IM[o.r||'humano'];return !!(r&&r.ok&&r.d.f[o.c])};
function escolhe(t,o){
  const hero=typeof S!=='undefined'&&S&&o.eq===S.equip,rd=o.rd||1.2,now=performance.now();
  if(hero&&S.hp<=0)return['die',1];
  if(hero&&typeof habAtiva!=='undefined'&&habAtiva){const q=now-habAtiva.t0,tp=habAtiva.tipo;
    if(q<650){if(tp==='cura')return['atk',1,'cura'];if(tp==='buf')return['atk',0,'protege'];return q<230?['atk',2,'ergue']:['atk',lim(Math.floor(3+(q-230)/105),0,6)]}}
  if(hero&&typeof abalo!=='undefined'&&abalo>0)return['dano',abalo>.06?0:1];
  if(o.cd>rd-.42&&o.cd<=rd+.01)return['atk',lim(Math.floor((rd-o.cd+.01)/.43*7),0,6)];
  if(o.cast>0)return['atk',2,'ergue'];
  if(o.mov)return['walk',Math.floor(t/95+(o.ph||0)*8)%8];
  return['idle',Math.floor(t/240+(o.ph||0)*4)%4]}
const FX={elfo:{f:[38,-39],o:[48,-40],m:[42,-38]},humano:{f:[24,-30],o:[30,-43],m:[26,-36]}};   // de onde saem flecha, orbe e soco
function efeito(r,c,m,t){
  const cor=COR[c]||'#8fd8ff',x=g;x.lineCap='round';
  if(m[2]==='protege'){x.globalAlpha=.2;x.fillStyle=cor;x.beginPath();x.ellipse(0,-32,32,40,0,0,TAU);x.fill();x.globalAlpha=.9;x.strokeStyle=cor;x.lineWidth=2;x.stroke();x.globalAlpha=1;return}
  if(m[2]==='cura'||m[2]==='ergue'){x.globalAlpha=.75;x.strokeStyle=m[2]==='cura'?'#6fe08f':cor;x.lineWidth=2;x.beginPath();x.ellipse(0,-1,27,7,0,0,TAU);x.stroke();
    x.fillStyle=m[2]==='cura'?'#d6ffe0':'#fff';for(let i=0;i<5;i++){const a=i*TAU/5+t/400;x.fillRect(Math.round(Math.cos(a)*24),Math.round(-14-((t/14+i*13)%46)),2,2)}x.globalAlpha=1;return}
  if(m[0]!=='atk'||m[1]<3||m[1]>4)return;
  const k=m[1]-3,P=FX[r]||FX.elfo;
  if(c==='patrulheiro'){x.strokeStyle='rgba(255,250,235,.85)';x.lineWidth=2;x.beginPath();x.moveTo(P.f[0]+k*14,P.f[1]);x.lineTo(P.f[0]+28+k*20,P.f[1]);x.stroke()}
  else if(MAGICO[c]){const px=P.o[0]+k*13,py=P.o[1];x.globalAlpha=.35;x.fillStyle=cor;x.beginPath();x.arc(px,py,9,0,TAU);x.fill();x.globalAlpha=1;x.beginPath();x.arc(px,py,5.5,0,TAU);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(px+1,py-1,2.6,0,TAU);x.fill()}
  else if(c==='monge'){x.strokeStyle='rgba(255,226,150,'+(.9-k*.35)+')';x.lineWidth=2;x.beginPath();x.arc(P.m[0]+k*5,P.m[1],7+k*4,-1.2,1.2);x.stroke()}
  else{x.strokeStyle='rgba(255,246,214,'+(.85-k*.3)+')';x.lineWidth=3;x.beginPath();x.arc(2,-32,36,k?-.7:-1.5,k?.75:.15);x.stroke()}}
const orig=figuraRaw;
figuraRaw=function(t,o){
  if(!usa(o))return orig(t,o);
  const R=IM[o.r||'humano'],m=escolhe(t,o),q=R.d.f[o.c][m[0]][m[1]];
  g.save();g.imageSmoothingEnabled=false;g.translate(Math.round(o.x),Math.round(o.y+14));if(o.face<0)g.scale(-1,1);
  g.drawImage(R.im,q[0],q[1],q[2],q[3],-q[4],-q[5],q[2],q[3]);
  try{efeito(o.r||'humano',o.c,m,t)}catch(e){}g.restore()};
// retratos grandes (perfil, ficha, criação)
function grande(ctx,o,cx,cy,s){const M=IM[o.r||'humano'];const h=M.d.hd[o.c],k=M.d.s*s;ctx.save();ctx.translate(cx,cy);if(o.face<0)ctx.scale(-1,1);
  // sem arma nem escudo = retrato do rosto: mostra só a faixa da cabeça
  if(o.eq&&o.eq.arma===null&&o.eq.escudo===null){const l=h[3]*.23*k,hx=(h[6]-h[4])*k;ctx.translate(-hx,0);ctx.beginPath();ctx.rect(hx-l,-h[5]*k,l*2,h[3]*k);ctx.clip()}
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(M.hd,h[0],h[1],h[2],h[3],-h[4]*k,-h[5]*k,h[2]*k,h[3]*k);ctx.restore()}
const oG=window.heroiGrande;
window.heroiGrande=function(ctx,o,cx,cy,s,ct){if(!usa(o))return oG(ctx,o,cx,cy,s,ct);grande(ctx,o,cx,cy,s)};
function cartao(r,c,w,h){const k=2,cv=document.createElement('canvas');cv.width=w*k;cv.height=h*k;cv.className='sheetimg krimg';cv.dataset.arte=r;const x=cv.getContext('2d');
  const gr=x.createLinearGradient(0,0,0,cv.height);gr.addColorStop(0,'#8fc65a');gr.addColorStop(1,'#4f9a2c');x.fillStyle=gr;x.fillRect(0,0,cv.width,cv.height);
  x.fillStyle='rgba(20,50,15,.35)';x.beginPath();x.ellipse(cv.width*.5,cv.height*.92,cv.width*.38,cv.height*.04,0,0,TAU);x.fill();
  const q=IM[r].d.hd[c],e=Math.min(cv.width*.96/q[2],cv.height*.86/q[3]);x.imageSmoothingQuality='high';
  x.drawImage(IM[r].hd,q[0],q[1],q[2],q[3],(cv.width-q[2]*e)/2,cv.height*.94-q[3]*e,q[2]*e,q[3]*e);return cv}
const MODELO={elfo:'patrulheiro'};
const oR=racaRender,oC=criarRender;
racaRender=function(){oR();try{document.querySelectorAll('#rcards button.rc').forEach(b=>{const r=b.dataset.r,im=b.querySelector('.sheetimg,canvas[data-rs]');if(im&&MODELO[r]&&usa({r,c:MODELO[r]}))im.replaceWith(cartao(r,MODELO[r],108,132))})}catch(e){console.error('arte raça',e)}};
criarRender=function(){oC();try{const r=CR.raca||'humano';
  document.querySelectorAll('#cclasses .cls').forEach(b=>{const c=b.dataset.c,im=b.querySelector('.sheetimg,.ci');if(im&&usa({r,c}))im.replaceWith(cartao(r,c,76,92))});
  const par=$('craca')&&$('craca').querySelector('.sheetpar');if(par&&CR.classe&&usa({r,c:CR.classe})){par.innerHTML='';par.appendChild(cartao(r,CR.classe,62,76))}}catch(e){console.error('arte classe',e)}};
for(const r in ARTE_RACA){const d=ARTE_RACA[r],e=IM[r]={d,ok:false,im:new Image(),hd:new Image()};let n=2;
  const ok=()=>{if(--n)return;e.ok=true;try{if(!$('raca').hidden)racaRender();if(!$('criar').hidden)criarRender()}catch(q){}};
  e.im.onload=ok;e.hd.onload=ok;e.im.src=d.src;e.hd.src=d.hdsrc}
// quanto o nome precisa subir para não tapar o rosto
const extra=(r,c)=>usa({r,c})?Math.max(0,IM[r].d.f[c].idle[0][5]-14+3-42)+(c==='mago'?0:0):0;
window.ARTEPINT={extra,usa,escolhe,IM};
})();
