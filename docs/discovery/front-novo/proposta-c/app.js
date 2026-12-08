/* Mãozinha · Proposta C — só demonstração. Estado vem do hash (#cena=plano&tema=escuro&ajustes=contas). */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];

/* 1. Ícones: <x-i n="nome" c="extra"> vira <svg class="i extra"><use href="#i-nome"/></svg> */
$$('x-i').forEach(x=>{const c=x.getAttribute('c');
  x.outerHTML=`<svg class="i${c?' '+c:''}" aria-hidden="true"><use href="#i-${x.getAttribute('n')}"/></svg>`});

/* 2. Cores: tom do tema claro e do escuro, para manter o contraste */
const CORES=[['turquesa','Turquesa','#0E8F9B','#2CC5D2'],['azul','Azul','#2D5FD3','#7FA0FF'],['roxo','Roxo','#6A4FF0','#A08FFF'],
             ['rosa','Rosa','#C2367A','#F07AB0'],['verde','Verde','#1C7F4F','#5FCF94'],['grafite','Grafite','#2B2D35','#D9D7D0']];
const estado={tema:'claro',cor:'turquesa',dormindo:false};
const tom=v=>{const c=CORES.find(x=>x[0]===v)||CORES[0];return estado.tema==='claro'?c[2]:c[3]};
$('#cores').innerHTML=CORES.map(c=>`<button data-v="${c[0]}" aria-label="${c[1]}" title="${c[1]}"></button>`).join('');
const pintar=()=>{document.body.dataset.tema=estado.tema;
  document.body.style.setProperty('--marca',tom(estado.cor));
  $$('#cores button').forEach(b=>{b.style.setProperty('--c',tom(b.dataset.v));b.classList.toggle('on',b.dataset.v===estado.cor)});
  $('#cor-nome').textContent=(CORES.find(x=>x[0]===estado.cor)||CORES[0])[1];
  $$('#seg-tema button').forEach(b=>b.classList.toggle('on',b.dataset.v===estado.tema))};

/* 3. Hash: lê e grava, mantendo tema, cor, cena e dormindo */
const FIXAS=['cena','tema','cor','dormindo','marca'];
const lerHash=()=>new URLSearchParams(location.hash.slice(1));
const gravar=fn=>{const h=lerHash();fn(h);const s=h.toString().replace(/=(?=&|$)/g,'');
  if(('#'+s)!==location.hash)location.hash=s;else aplicar()};
const limparSob=h=>[...h.keys()].filter(k=>!FIXAS.includes(k)).forEach(k=>h.delete(k));

/* Uma chave de sobreposição está ativa? "gaveta=arquivos" compara o valor; "ajustes" vale com qualquer valor */
const ativa=(h,chave)=>{const [k,v]=chave.split('=');
  if(k==='gaveta'&&h.has('leitor')&&v==='arquivos')return true;
  if(!h.has(k))return false; return v===undefined?true:h.get(k)===v};

const original=$$('.cena-time .faixa').map(f=>[f.className,f.querySelector('.est').innerHTML,f.querySelector('.det').textContent]);
const resumoOriginal=$('#resumo-est').innerHTML;

const aplicar=()=>{const h=lerHash();
  if(h.has('conector'))h.set('cena','plano');
  estado.tema=h.get('tema')==='escuro'?'escuro':'claro';
  estado.cor=CORES.some(c=>c[0]===h.get('cor'))?h.get('cor'):'turquesa';
  const cena=['time','plano','vazia'].includes(h.get('cena'))?h.get('cena'):'time';
  document.body.dataset.cena=cena;
  $$('#seg-cena button').forEach(b=>b.classList.toggle('on',b.dataset.v===cena));
  pintar();
  $$('[data-sob]').forEach(el=>el.classList.toggle('oculto',!ativa(h,el.dataset.sob)));
  $$('[data-sob-oculta]').forEach(el=>el.classList.toggle('oculto',el.dataset.sobOculta.split(' ').some(k=>ativa(h,k))));
  $$('[data-sob-classe]').forEach(el=>el.dataset.sobClasse.split(' ').forEach(par=>{const i=par.lastIndexOf(':');
    el.classList.toggle(par.slice(i+1),ativa(h,par.slice(0,i)))}));
  const aj=h.get('ajustes'); if(h.has('ajustes'))irCfg('cfg-'+(aj||'aparencia'),false);
  dormir(h.has('dormindo'));
  document.body.classList.toggle('ver-marca',h.has('marca'));
  $('#bt-marca').textContent=h.has('marca')?'Voltar à lousa':'Ver a luvinha de perto';
  const sob=[...h.entries()].filter(([k])=>!FIXAS.includes(k)).map(([k,v])=>v?k+'='+v:k).join('&');
  $('#sel-sob').value=[...$('#sel-sob').options].some(o=>o.value===sob)?sob:'';
};

/* 4. Todos dormindo: só as faixas da cena time e o resumo mudam; a luva fecha */
const dormir=d=>{if(d===estado.dormindo&&dormir.feito)return;dormir.feito=true;estado.dormindo=d;
  document.body.classList.toggle('dormindo',d);
  $$('#seg-estado button').forEach(b=>b.classList.toggle('on',b.dataset.v===(d?'dormindo':'ativos')));
  $$('.cena-time .faixa').forEach((f,i)=>{const [c,e,t]=original[i];
    f.className=d?'faixa s-dorme':c;
    f.querySelector('.est').innerHTML=d?'<svg class="i"><use href="#i-lua"/></svg>Dormindo':e;
    f.querySelector('.det').textContent=d?'acorda quando você escrever':t});
  $('#resumo-est').innerHTML=d?'<span class="r" style="color:var(--dorme)"><svg class="i"><use href="#i-lua"/></svg>4 dormindo</span>':resumoOriginal;
  luvas()};

/* 5. Luvas: aberta é o modelo 3D; fechada é o desenho em camadas; data-forma fixo é respeitado */
const montarLuva=el=>{const f=el.dataset.forma||(estado.dormindo&&!el.closest('.folha-marca')?'fechada':'aberta');
  if(f==='aberta'){el.classList.add('r3d');Luva3D.montar(el);return}
  Luva3D.soltar(el);el.classList.remove('r3d');
  el.innerHTML=`<span class="luva-3d">${[0,1,2,3].map(()=>`<svg viewBox="0 0 64 64"><use href="#luva-${f}"/></svg>`).join('')}</span>`};
const luvas=()=>$$('.luva').forEach(montarLuva);

/* 6. Configurações: navegação lateral */
const irCfg=(id,rolar=true)=>{const alvo=document.getElementById(id);if(!alvo)return;
  $$('.cfg-nav [data-ir]').forEach(b=>b.classList.toggle('on',b.dataset.ir===id));
  const corpo=$('.cfg-corpo');corpo.scrollTop=alvo.offsetTop-12;if(rolar)alvo.scrollIntoView({block:'start'})};
$$('.cfg-nav [data-ir]').forEach(b=>b.addEventListener('click',()=>irCfg(b.dataset.ir)));

/* 7. Cliques: abrir, fechar, véu, segmentados */
document.addEventListener('click',e=>{
  const ab=e.target.closest('[data-abre]');
  if(ab){e.preventDefault();const [k,v]=ab.dataset.abre.split('=');gravar(h=>{limparSob(h);h.set(k,v||'')});return}
  if(e.target.closest('[data-fecha]')||e.target.classList.contains('veu')){gravar(limparSob);return}
});
const seg=(id,fn)=>$(id)&&$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  $$(id+' button').forEach(x=>x.classList.toggle('on',x===b));fn(b.dataset.v)});
seg('#seg-tema',v=>gravar(h=>v==='escuro'?h.set('tema','escuro'):h.delete('tema')));
seg('#seg-cena',v=>gravar(h=>{h.delete('conector');v==='time'?h.delete('cena'):h.set('cena',v)}));
seg('#seg-estado',v=>gravar(h=>v==='dormindo'?h.set('dormindo',''):h.delete('dormindo')));
seg('#seg-mov',v=>{document.body.dataset.mov=v});
$$('.cfg-corpo .seg:not([id])').forEach(s=>s.addEventListener('click',e=>{const b=e.target.closest('button');
  if(b)[...s.children].forEach(x=>x.classList.toggle('on',x===b))}));
$$('.cfg-corpo .lin-chave').forEach(l=>l.addEventListener('click',()=>{const c=l.querySelector('.chave');
  const on=c.classList.toggle('on');const t=[...l.childNodes].find(n=>n.nodeType===3);
  if(t&&/^(Ligad[oa]|Desligad[oa])$/.test(t.textContent.trim()))t.textContent=on?t.textContent.replace('Desligad','Ligad'):t.textContent.replace('Ligad','Desligad')}));
$('#cores').addEventListener('click',e=>{const b=e.target.closest('button');
  if(b)gravar(h=>b.dataset.v==='turquesa'?h.delete('cor'):h.set('cor',b.dataset.v))});
$('#sel-sob').addEventListener('change',e=>gravar(h=>{limparSob(h);
  e.target.value.split('&').filter(Boolean).forEach(par=>{const [k,v]=par.split('=');h.set(k,v||'')})}));
$('#bt-marca').addEventListener('click',()=>gravar(h=>h.has('marca')?h.delete('marca'):h.set('marca','')));

/* 8. Ferramentas: uma ligada por vez; V alterna Selecionar e Mão */
const ferramenta=f=>$$('#ferramentas [data-f]').forEach(b=>b.classList.toggle('on',b.dataset.f===f));
$('#ferramentas').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(b)ferramenta(b.dataset.f)});

/* 9. Minimapa recolhe */
$('#bt-min')&&$('#bt-min').addEventListener('click',()=>$('#minimapa').classList.toggle('min'));

/* 10. Fechar segurando: 700 ms, depois a torrada com Desfazer */
let torrada;
const mostrarTorrada=txt=>{torrada&&torrada.remove();torrada=document.createElement('div');torrada.className='toast';
  torrada.innerHTML=`<svg class="i"><use href="#i-ok"/></svg>${txt}<button class="bt">Desfazer</button>`;
  document.body.appendChild(torrada);torrada.querySelector('button').onclick=()=>torrada.remove();
  setTimeout(()=>torrada&&torrada.remove(),5000)};
$$('.bt-ic.fechar').forEach(b=>{let t;
  const solta=()=>{clearTimeout(t);b.classList.remove('segurando')};
  b.addEventListener('mousedown',()=>{b.classList.add('segurando');
    t=setTimeout(()=>{b.classList.remove('segurando');mostrarTorrada('Quadro fechado')},700)});
  b.addEventListener('mouseup',solta);b.addEventListener('mouseleave',solta);
  b.addEventListener('click',e=>{if(!b.classList.contains('segurando'))gravar(h=>{limparSob(h);h.set('fechar','')})})});

/* 11. Teclado */
document.addEventListener('keydown',e=>{
  const escrevendo=/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  if(e.key==='Escape'){gravar(limparSob);return}
  if(e.ctrlKey&&e.key.toLowerCase()==='k'){e.preventDefault();gravar(h=>{limparSob(h);h.set('paleta','')});return}
  if(e.ctrlKey&&e.key.toLowerCase()==='f'){e.preventDefault();gravar(h=>{limparSob(h);h.set('buscaterm','')});return}
  if(e.ctrlKey&&e.key===','){e.preventDefault();gravar(h=>{limparSob(h);h.set('ajustes','')});return}
  if(!escrevendo&&!e.ctrlKey&&e.key.toLowerCase()==='v'){
    ferramenta($('#ferramentas [data-f=sel]').classList.contains('on')?'mao':'sel')}
});

window.addEventListener('hashchange',aplicar);
aplicar();
