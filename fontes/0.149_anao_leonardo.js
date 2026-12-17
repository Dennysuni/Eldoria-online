/* 0.149: Anão com a arte do Leonardo (12 classes, aprovada pelo jogador). Imagem fixa por classe; nas lutas o código dá movimento
   (respira, balança ao andar, avança ao atacar, recua ao levar dano, tomba ao morrer). Para voltar ao anão antigo nas lutas: ANAO_LUTA=false. */
(function(){
if(typeof figuraRaw!=='function'||!window.ANAO_IMG)return;
const IM={},KK=.26,TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v;let falta=Object.keys(ANAO_IMG).length;
window.ANAO_LUTA=true;
const refaz=()=>{try{if(typeof racaRender==='function'&&!$('raca').hidden)racaRender();if(typeof criarRender==='function'&&!$('criar').hidden)criarRender()}catch(e){}};
for(const k in ANAO_IMG){const i=new Image();i.onload=()=>{IM[k]=Object.assign({i},ANAO_IMG[k]);if(--falta===0)refaz()};i.src=ANAO_IMG[k].s}
const eAnao=o=>o&&(o.r||'humano')==='anao'&&!!IM[o.c];
// retratos (perfil, ficha, criação)
window.ANAO_DRAW=function(ctx,o,cx,cy,s){
  const a=IM[o.c];if(!a)return false;const k=KK*s,w=a.w*k,h=a.h*k;
  ctx.save();ctx.translate(cx,cy);if(o.face<0)ctx.scale(-1,1);
  if(o.eq&&o.eq.arma===null&&o.eq.escudo===null){ctx.beginPath();ctx.rect(-a.ax*k+w*.5-w*.23,-h,w*.46,h);ctx.clip();ctx.translate(-(w*.5-a.ax*k),0)}
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(a.i,-a.ax*k,-h,w,h);ctx.restore();return true};
const oG=window.heroiGrande;
window.heroiGrande=function(ctx,o,cx,cy,s,ct){if(eAnao(o)&&window.ANAO_DRAW(ctx,o,cx,cy,s))return;return oG.apply(this,arguments)};
// combate
const orig=figuraRaw;
figuraRaw=function(t,o){
  if(!window.ANAO_LUTA||!eAnao(o))return orig(t,o);
  try{
    const a=IM[o.c],hero=typeof S!=='undefined'&&S&&o.eq===S.equip,rd=o.rd||1.2,ph=o.ph||0;
    let dx=0,dy=0,rot=0,sx=1,sy=1,al=1;
    if(hero&&S.hp<=0){rot=-1.45;al=.85}
    else if(o.cd>rd-.4&&o.cd<=rd+.01){const pa=clamp((rd-o.cd+.01)/.41,0,.999),q=Math.sin(pa*Math.PI);dx=q*7;rot=q*.12;sy=1-.04*q}
    else if(hero&&typeof abalo!=='undefined'&&abalo>0){dx=-3;rot=-.08}
    else if(o.mov){dy=-Math.abs(Math.sin(t/95+ph*8))*2.6;rot=Math.sin(t/190+ph)*.05}
    else{const b=Math.sin(t/260+ph*5);sy=1+b*.012;sx=1-b*.008}
    const k=KK,f=o.face<0?-1:1;
    g.save();g.translate(Math.round(o.x),Math.round(o.y+14));g.scale(f,1);g.translate(dx,dy);g.rotate(rot);g.scale(sx,sy);
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.globalAlpha=al;
    g.drawImage(a.i,-a.ax*k,-a.h*k,a.w*k,a.h*k);g.restore();
  }catch(e){return orig(t,o)}
};
// altura da placa de nome acompanha a altura do personagem
if(window.ARTEPINT&&ARTEPINT.extra){const oE=ARTEPINT.extra;ARTEPINT.extra=function(r,c){return(r==='anao'&&IM[c])?Math.max(0,Math.round(IM[c].h*KK)-53):oE(r,c)}}
// cartões de raça e de classe
function cartao(c,w,h){const k=2,cv=document.createElement('canvas');cv.width=w*k;cv.height=h*k;cv.className='sheetimg krimg';cv.dataset.arte='anao';const x=cv.getContext('2d');
  const gr=x.createLinearGradient(0,0,0,cv.height);gr.addColorStop(0,'#8fc65a');gr.addColorStop(1,'#4f9a2c');x.fillStyle=gr;x.fillRect(0,0,cv.width,cv.height);
  x.fillStyle='rgba(20,50,15,.35)';x.beginPath();x.ellipse(cv.width*.5,cv.height*.92,cv.width*.38,cv.height*.04,0,0,TAU);x.fill();
  const a=IM[c],e=Math.min(cv.width*.96/a.w,cv.height*.86/a.h);x.imageSmoothingQuality='high';
  x.drawImage(a.i,0,0,a.w,a.h,cv.width/2-a.ax*e,cv.height*.94-a.h*e,a.w*e,a.h*e);return cv}
if(typeof racaRender==='function'&&typeof criarRender==='function'){
  const oR=racaRender,oC=criarRender;
  racaRender=function(){oR();try{document.querySelectorAll('#rcards button.rc').forEach(b=>{if(b.dataset.r==='anao'&&IM.guerreiro){const im=b.querySelector('.sheetimg,canvas[data-rs]');if(im)im.replaceWith(cartao('guerreiro',108,132))}})}catch(e){console.error('anao raça',e)}};
  criarRender=function(){oC();try{if((CR.raca||'humano')!=='anao')return;
    document.querySelectorAll('#cclasses .cls').forEach(b=>{const c=b.dataset.c,im=b.querySelector('.sheetimg,.ci');if(im&&IM[c])im.replaceWith(cartao(c,76,92))});
    const par=$('craca')&&$('craca').querySelector('.sheetpar');if(par&&CR.classe&&IM[CR.classe]){par.innerHTML='';par.appendChild(cartao(CR.classe,62,76))}}catch(e){console.error('anao classe',e)}};
  refaz()}
})();
