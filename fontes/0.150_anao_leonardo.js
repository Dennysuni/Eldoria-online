/* 0.150: Anão com a arte do Leonardo (12 classes, aprovada pelo jogador). Imagem fixa por classe; nas lutas o código dá movimento
   (respira, anda com as pernas alternando, gira o tronco ao atacar, recua e fica vermelho ao levar dano, tomba ao morrer). Para voltar ao anão antigo nas lutas: ANAO_LUTA=false. */
(function(){
if(typeof figuraRaw!=='function'||!window.ANAO_IMG)return;
const IM={},KK=.26,TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v;let falta=Object.keys(ANAO_IMG).length;
window.ANAO_LUTA=true;
const refaz=()=>{try{if(typeof racaRender==='function'&&!$('raca').hidden)racaRender();if(typeof criarRender==='function'&&!$('criar').hidden)criarRender()}catch(e){}};
const ROUPA={mago:1,clerigo:1,druida:1,bruxo:1,feiticeiro:1,bardo:1};
function parte(img,sx,sy,sw,sh){const cv=document.createElement('canvas');cv.width=sw+4;cv.height=sh+4;cv.getContext('2d').drawImage(img,sx,sy,sw,sh,2,2,sw,sh);return cv}
// acha a linha de corte (perto dos joelhos/botas) onde há menos coisa fora do meio: assim não corta escudo nem arma
function cintura(img,w,h,ax){const cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d');x.drawImage(img,0,0);const d=x.getImageData(0,0,w,h).data;
  let best=Math.round(h*.82),bs=1e9;for(let r=Math.round(h*.74);r<=Math.round(h*.9);r++){let s=0;for(let c=0;c<w;c++){if(Math.abs(c-ax)>w*.2&&d[(r*w+c)*4+3]>40)s++}if(s<bs){bs=s;best=r}}return best}
function corta(k,img){const A=ANAO_IMG[k],w=A.w,h=A.h,bx=Math.round(A.ax),yw=cintura(img,w,h,bx),bw=Math.round(w*.2),x0=Math.max(0,bx-bw),x1=Math.min(w,bx+bw);
  const up=document.createElement('canvas');up.width=w+4;up.height=h+4;const u=up.getContext('2d');u.drawImage(img,2,2);if(!ROUPA[k])u.clearRect(2+x0,2+yw,x1-x0,h-yw+2);   // o corpo fica inteiro; só as botas (faixa do meio) se soltam
  const vz=()=>document.createElement('canvas');return{up,lL:ROUPA[k]?vz():parte(img,x0,yw-2,bx-x0,h-yw+2),lR:ROUPA[k]?vz():parte(img,bx,yw-2,x1-bx,h-yw+2),yw,bx,x0,x1}}
for(const k in ANAO_IMG){const i=new Image();i.onload=()=>{IM[k]=Object.assign({i},ANAO_IMG[k],{p:corta(k,i)});if(--falta===0)refaz()};i.src=ANAO_IMG[k].s}
const eAnao=o=>o&&(o.r||'humano')==='anao'&&!!IM[o.c];
// retratos (perfil, ficha, criação)
window.ANAO_DRAW=function(ctx,o,cx,cy,s){
  const a=IM[o.c];if(!a)return false;const k=KK*s,w=a.w*k,h=a.h*k;
  ctx.save();ctx.translate(cx,cy);if(o.face<0)ctx.scale(-1,1);
  if(o.eq&&o.eq.arma===null&&o.eq.escudo===null){ctx.beginPath();ctx.rect(-a.ax*k+w*.5-w*.23,-h,w*.46,h);ctx.clip();ctx.translate(-(w*.5-a.ax*k),0)}
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(a.i,-a.ax*k,-h,w,h);ctx.restore();return true};
const oG=window.heroiGrande;
window.heroiGrande=function(ctx,o,cx,cy,s,ct){if(eAnao(o)&&window.ANAO_DRAW(ctx,o,cx,cy,s))return;return oG.apply(this,arguments)};
// combate: boneco de papel — pernas e tronco se mexem separados
const SH=(()=>{const cv=document.createElement('canvas');cv.width=64;cv.height=16;const x=cv.getContext('2d');const gr=x.createRadialGradient(32,8,1,32,8,30);gr.addColorStop(0,'rgba(0,0,0,.38)');gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.save();x.scale(1,.26);x.fillRect(0,0,64,62);x.restore();return cv})();
function pose(t,o,hero){
  const rd=o.rd||1.2,ph=o.ph||0,P={dx:0,dy:0,lean:0,sx:1,sy:1,lL:0,lR:0,rot:0,al:1,tint:0};
  if(hero&&S.hp<=0){P.rot=-1.45;P.al=.85;return P}
  if(o.cd>rd-.4&&o.cd<=rd+.01){                                    // ataque: prepara, golpeia, volta
    const p=clamp((rd-o.cd+.01)/.41,0,.999);
    if(p<.35){const q=p/.35;P.lean=-.16*q;P.dx=-3*q;P.sy=1+.03*q;P.lR=2*q}
    else if(p<.62){const q=(p-.35)/.27;P.lean=-.16+.5*q;P.dx=-3+14*q;P.sy=1-.04*q;P.lL=3*q;P.dy=-2*Math.sin(q*Math.PI)}
    else{const q=(p-.62)/.38;P.lean=.34*(1-q);P.dx=11*(1-q);P.lL=3*(1-q)}
    return P}
  if(hero&&typeof abalo!=='undefined'&&abalo>0){P.dx=-4;P.lean=-.2;P.sy=.97;P.tint=.5;return P}
  if(o.mov){const w=t/105+ph*8,s=Math.sin(w);                       // andar
    const LF=(typeof ROUPA!=='undefined'&&ROUPA[o.c])?.7:1;P.lL=Math.max(0,s)*3.2*LF;P.lR=Math.max(0,-s)*3.2*LF;P.dy=-Math.abs(s)*2.4;P.lean=Math.sin(w)*.06+.04;P.dx=Math.sin(w)*.8;P.sy=1+Math.cos(w*2)*.012;return P}
  const b=Math.sin(t/330+ph*5);P.sy=1+b*.032;P.sx=1-b*.014;P.dy=-b*.5;P.lean=Math.sin(t/900+ph)*.012;return P}      // respirar
const orig=figuraRaw;
figuraRaw=function(t,o){
  if(!window.ANAO_LUTA||!eAnao(o))return orig(t,o);
  try{
    const a=IM[o.c],hero=typeof S!=='undefined'&&S&&o.eq===S.equip,P=pose(t,o,hero);
    const k=KK,f=o.face<0?-1:1,p=a.p,hb=(a.h-p.yw)*k;
    g.save();g.translate(Math.round(o.x),Math.round(o.y+14));g.scale(f,1);
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
    g.globalAlpha=.9;g.drawImage(SH,-30,-6,60,15);g.globalAlpha=P.al;
    g.translate(P.dx,0);if(P.rot)g.rotate(P.rot);
    if(p.lL.width>1)g.drawImage(p.lL,(p.x0-p.bx-2)*k,-hb-P.lL-2*k,p.lL.width*k,p.lL.height*k);   // bota esquerda
    if(p.lR.width>1)g.drawImage(p.lR,-2*k,-hb-P.lR-2*k,p.lR.width*k,p.lR.height*k);                          // bota direita
    g.translate(0,-hb+P.dy);g.rotate(P.lean);g.scale(P.sx,P.sy);                              // corpo gira na cintura
    g.drawImage(p.up,-(p.bx+2)*k,-(p.yw+2)*k,p.up.width*k,p.up.height*k);
    
    g.restore();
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
