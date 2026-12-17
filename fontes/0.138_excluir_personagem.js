/* 0.138: excluir qualquer um dos personagens da conta (Perfil > Meus personagens) */
async function slExcluir(n,nome){
  if(SL.busy)return'Aguarde um instante.';
  const alvo=slLista().find(x=>x.slot===n);if(!alvo||alvo.nome!==nome)return'A lista mudou. Feche e abra o Perfil de novo.';
  if(slNaDungeon())return'Saia da dungeon antes de excluir um personagem.';
  SL.busy=true;let trocou=false,apagou=false;
  try{
    if(NUVEM){
      if(!NV.on||!NV.ses)throw{code:'sem_sessao'};
      const meu=SL.ls.find(x=>x.ativo),al=SL.ls.find(x=>x.slot===n);if(!meu||!al||!al.id)throw{msg:'A lista ainda está carregando. Tente de novo em instantes.'};
      if(!alvo.ativo){const c0=JSON.stringify(S),t0=Date.now();await nvSalvarAgora();if(!(c0===NV.sig||NV.ultOk>=t0))throw{msg:'Não consegui salvar o personagem atual agora. Tente de novo em instantes.'}}
      else while(NV.salvando)await new Promise(r=>setTimeout(r,100));
      NV.trocando=true;clearTimeout(NV.tm);NV.tm=0;
      if(!alvo.ativo){trocou=true;await nvRpc('trocar_personagem',{p_slot:n})}
      const c=await nvReq('/rest/v1/personagens?select=id,nome&ativo=eq.true&limit=1');
      if(!c||!c[0]||c[0].id!==al.id)throw{msg:'O servidor não confirmou qual personagem excluir. Nada foi apagado.'};
      await nvRpc('guilda_sair');
      await nvRpc('apagar_personagem');apagou=true;
      if(alvo.ativo){NV.existe=false;NV.pid=null;NV.sig='';NV.sujo=false;S=null;mons=[];SL.ls=[];$('perfil').hidden=true;nvLs(CHAVE,null);await nvPosLogin()}
      NV.trocando=false;SL.ls=SL.ls.filter(x=>x.id!==al.id);await slCarregar();nvRankCarregar();
    }else{
      try{nomeLiberar(nome)}catch(e){}
      if(alvo.ativo){clearTimeout(0);$('perfil').hidden=true;try{localStorage.removeItem(CHAVE)}catch(e){}S=null;mons=[];if(!slPosApagar())criarAbrir()}
      else try{localStorage.removeItem(slLocalChave(n))}catch(e){}
    }
    if(S){pfMsg='🗑️ '+nome+' foi excluído.'+(alvo.ativo?' Agora você joga com '+S.nome+'.':'');log('🗑️ O personagem <b>'+esc(nome)+'</b> foi excluído da conta.')}
    return'';
  }catch(e){
    if(NUVEM&&trocou&&!apagou){const m=SL.ls.find(x=>x.ativo);try{if(m)await nvRpc('trocar_personagem',{p_slot:m.slot})}catch(_){setTimeout(()=>location.reload(),2500);return'A conexão caiu no meio. Nada foi apagado. Recarregando…'}}
    if(apagou){setTimeout(()=>location.reload(),1500);return'O personagem foi excluído. Recarregando…'}
    return e&&e.msg&&!e.status?e.msg:nvMsg(e);
  }finally{NV.trocando=false;SL.busy=false;pfKey='';if(S&&!$('perfil').hidden)try{pfRender(true)}catch(e){}if(S&&NUVEM)nvAgendar()}
}
function slExcluirAbrir(n){
  const x=slLista().find(x=>x.slot===n);if(!x||document.getElementById('slxOv'))return;
  if(slNaDungeon()){slMsg('Saia da dungeon antes de excluir um personagem.');return}
  const unico=slLista().length<2,foco=document.activeElement,ov=document.createElement('div');ov.id='slxOv';ov.setAttribute('role','alertdialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-labelledby','slxT');
  ov.innerHTML='<form class="slx" novalidate><h3 id="slxT">🗑️ Excluir '+esc(x.nome)+'?</h3><div class="slx-c"><p><b>Esta ação não tem volta.</b> '+esc((CLASSES[x.classe]||{n:''}).n)+' de nível '+x.nivel+': nível, itens, ouro e todo o progresso serão apagados para sempre, e ele sai da guilda.</p><p>'+(unico?'Depois você vai criar um novo personagem.':'O seu outro personagem não é afetado.')+'</p><label for="slxN">Para confirmar, digite o nome <b>'+esc(x.nome)+'</b></label><input id="slxN" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="16"><p class="slx-e" role="alert"></p></div><div class="slx-b"><button type="button" class="slx-n">Cancelar</button><button type="submit" class="slx-y" disabled>Excluir para sempre</button></div></form>';
  document.body.appendChild(ov);const q=s=>ov.querySelector(s),inp=q('#slxN'),sim=q('.slx-y'),nao=q('.slx-n'),er=q('.slx-e');let fim=false;
  const ok=()=>inp.value.trim()===x.nome,fecha=()=>{if(fim)return;document.removeEventListener('keydown',tecla,true);ov.remove();try{foco.focus()}catch(e){}};
  const tecla=e=>{e.stopPropagation();if(e.key==='Escape')fecha();else if(e.key==='Tab'){const L=[inp,nao,sim].filter(b=>!b.disabled),i=L.indexOf(document.activeElement);e.preventDefault();if(L.length)L[(i+(e.shiftKey?-1:1)+L.length)%L.length].focus()}};
  document.addEventListener('keydown',tecla,true);inp.oninput=()=>{sim.disabled=!ok();er.textContent=''};nao.onclick=fecha;ov.addEventListener('mousedown',e=>{if(e.target===ov)fecha()});
  q('form').onsubmit=async e=>{e.preventDefault();if(fim||!ok())return;fim=true;sim.disabled=nao.disabled=inp.disabled=true;sim.textContent='Excluindo…';const m=await slExcluir(n,x.nome);fim=false;if(m){er.textContent=m;nao.disabled=inp.disabled=false;sim.textContent='Excluir para sempre';sim.disabled=!ok()}else fecha()};
  setTimeout(()=>inp.focus(),30);
}
document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('[data-slx]');if(b&&!b.disabled)slExcluirAbrir(+b.dataset.slx)});
(()=>{const s=document.createElement('style');s.textContent=
'#perfil .sl-box .sl-ch{flex-wrap:wrap}#perfil .sl-box .sl-ch div{flex:1 1 130px}#perfil .sl-x{border:1px solid #8a3a24;background:#3e180f;color:#ffc9b0;border-radius:8px;padding:7px 11px;font-size:12.5px;font-weight:700;cursor:pointer;margin:0}#perfil .sl-x:hover{background:#7a1f16;color:#fff}#perfil .sl-x:disabled{opacity:.5;cursor:default}'+
'#slxOv{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(8,4,2,.8)}#slxOv .slx{max-width:430px;width:100%;margin:0;background:linear-gradient(180deg,#3a2818,#2a1c10);color:#f3e6c8;border:1px solid #b8893a;border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.6);overflow:hidden}'+
'#slxOv h3{margin:0;padding:12px 16px;background:linear-gradient(180deg,#5a2418,#3e180f);border-bottom:1px solid #8a3a24;color:#ffd9a0;font-size:16px;overflow-wrap:anywhere}#slxOv .slx-c{padding:14px 16px 4px;font-size:14px;line-height:1.5}#slxOv p{margin:0 0 10px}#slxOv label{display:block;margin-bottom:6px}#slxOv input{width:100%;padding:10px;border-radius:8px;border:1px solid #8c6a30;background:#140d07;color:#f1e2c0;font-size:16px}#slxOv .slx-e{color:#ffb4a8;min-height:20px;margin:8px 0 0}'+
'#slxOv .slx-b{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;padding:8px 16px 16px}#slxOv button{margin:0;padding:11px 16px;border-radius:9px;font-size:14px;font-weight:700;cursor:pointer;color:#ffe9b8;border:1px solid #b8893a;background:#4a3420}#slxOv .slx-y{border-color:#c0392b;background:#a32a1c;color:#fff}#slxOv button:disabled{opacity:.45;cursor:default}';
document.head.appendChild(s)})();
