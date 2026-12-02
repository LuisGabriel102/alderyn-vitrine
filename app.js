// A vitrine do laboratorio: monta a capa, a pagina do dia e a galeria a partir dos arquivos em dados/.
'use strict';
const $ = (s, el) => (el || document).querySelector(s);
const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ler = url => fetch(url, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(url); return r.json(); });

function midia(m) {
  if (!m) return '';
  const pixel = m.pixel ? ' pixel' : '';
  if (m.tipo === 'video') {
    return '<video class="midia" controls playsinline loop muted preload="none"' + (m.capa ? ' poster="' + esc(m.capa) + '"' : '') +
      ' src="' + esc(m.src) + '"></video>';
  }
  const img = '<img class="midia' + pixel + '" loading="lazy" src="' + esc(m.src) + '" alt="' + esc(m.alt || '') + '">';
  return m.quadro ? '<div class="quadro">' + img.replace('class="midia', 'class="') + '</div>' : img;
}
function lado(itens) {
  return '<div class="lado' + (itens.length > 2 ? ' muitos' : '') + '">' + itens.map(([rot, m]) => '<figure>' + (rot ? '<figcaption>' + esc(rot) + '</figcaption>' : '') + midia(m) + '</figure>').join('') + '</div>';
}
// As notas do Gabriel: embaixo de cada peca, a nota de 1 a 5, os botoes e uma caixa. O Enviar grava a nota como um issue no
// projeto privado alderyn-notas pela API do GitHub, com a chave que ele cola uma vez em cada aparelho (fica so no navegador
// dele e so serve pras notas). Toda nota entra antes na fila deste aparelho: sem internet ou sem chave, ela espera e vai depois.
const NOTAS_API = 'https://api.github.com/repos/LuisGabriel102/alderyn-notas';
const CHAVE_URL = 'https://github.com/settings/personal-access-tokens/new?name=Vitrine+notas' +
  '&description=So+grava+as+notas+da+vitrine+no+alderyn-notas&target_name=LuisGabriel102&expires_in=90&issues=write';
const REACOES = ['❤️ Amei', '👍 Bom', '😐 Mais ou menos', '👎 Não curti'];
const K_CHAVE = 'vitrine_notas_chave', K_FILA = 'vitrine_notas_fila';
let DIA = { n: '', tema: '', rotulo: '' };
const MEM = {};
const local = {
  ler(k, pad) { try { const v = localStorage.getItem(k); return v == null ? pad : JSON.parse(v); } catch (e) { return k in MEM ? MEM[k] : pad; } },
  por(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { if (v == null) delete MEM[k]; else MEM[k] = v; } }
};
// o nome do dia: 'Dia N', ou o rotulo dele (a pagina do estudo da fluidez, do T1 e do T5, nao tem numero)
const nomeDia = d => d.rotulo || 'Dia ' + d.n;
const hora = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

function voto(alvo, o) {
  o = o || {};
  const nota = o.nota === false ? '' : '<div class="notas" role="group" aria-label="A nota, de 1 a 5">' +
    [1, 2, 3, 4, 5].map(i => '<button type="button" class="est" data-nota="' + i + '" aria-pressed="false" aria-label="Nota ' + i + '">★</button>').join('') +
    '<span class="nota-txt"></span></div>';
  const bts = (o.botoes || REACOES).map(b => '<button type="button" class="reac" data-r="' + esc(b) + '" aria-pressed="false">' + esc(b) + '</button>').join('');
  return '<div class="voto' + (o.classe ? ' ' + o.classe : '') + '" data-alvo="' + esc(alvo) + '">' +
    (o.titulo ? '<p class="voto-tit">' + esc(o.titulo) + '</p>' : '') + nota + (bts ? '<div class="reacoes">' + bts + '</div>' : '') +
    '<textarea rows="2" aria-label="O que você quer dizer" placeholder="Escreva aqui, se quiser"></textarea>' +
    '<button type="button" class="enviar" aria-disabled="true">Enviar</button>' +
    '<p class="falta">Dê uma nota, aperte um botão ou escreva algo antes de enviar.</p>' +
    '<p class="estado" role="status" aria-live="polite"></p></div>';
}
function montarNota(v) {
  const n = +(v.dataset.nota || 0), r = v.dataset.r || '', txt = v.querySelector('textarea').value.trim();
  if (!n && !r && !txt) return null;
  const alvo = v.dataset.alvo;
  const titulo = ['Vitrine', nomeDia(DIA), alvo.split(' — ')[0], n ? 'nota ' + n : '', r].filter(Boolean).join(' · ');
  const corpo = [nomeDia(DIA) + ' — ' + DIA.tema, alvo];
  if (n) corpo.push('Nota: ' + n + ' de 5');
  if (r) corpo.push('Botão: ' + r);
  if (txt) corpo.push('', 'Comentário:', txt);
  corpo.push('', '(enviado pela vitrine em ' + new Date().toLocaleString('pt-BR') + ')');
  return { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), dia: String(DIA.n), alvo, titulo, corpo: corpo.join('\n') };
}
function atualizarVoto(v) {
  const n = +(v.dataset.nota || 0), r = v.dataset.r || '', txt = v.querySelector('textarea').value.trim();
  v.querySelectorAll('.est').forEach(e => { e.classList.toggle('on', +e.dataset.nota <= n); e.setAttribute('aria-pressed', String(+e.dataset.nota === n)); });
  const t = v.querySelector('.nota-txt'); if (t) t.textContent = n ? n + ' de 5' : '';
  v.querySelectorAll('.reac').forEach(e => { const on = e.dataset.r === r; e.classList.toggle('on', on); e.setAttribute('aria-pressed', String(on)); });
  const vazio = !n && !r && !txt;
  v.querySelector('.enviar').setAttribute('aria-disabled', String(vazio));
  if (!vazio) v.classList.remove('pede');
}
function votoDe(nota) {
  if (!nota || nota.dia !== String(DIA.n)) return null;
  return [...document.querySelectorAll('.voto')].find(x => x.dataset.alvo === nota.alvo) || null;
}
function marcar(nota, txt, tipo) {
  const v = votoDe(nota); if (!v) return;
  const e = v.querySelector('.estado'); e.textContent = txt; e.dataset.tipo = tipo || '';
}
function resumoFila() {
  const el = $('#fila-estado'); if (!el) return;
  const n = local.ler(K_FILA, []).length;
  el.textContent = n ? 'Neste aparelho, ' + (n === 1 ? '1 nota espera' : n + ' notas esperam') + ' para ir.' : '';
  const ok = $('#chave-ok'); if (ok) ok.hidden = !local.ler(K_CHAVE, '');
}
function painelChave() {
  let p = document.getElementById('chave'); if (p) return p;
  p = document.createElement('div'); p.id = 'chave'; p.className = 'chave';
  p.innerHTML = '<p class="chave-tit">Falta a chave deste aparelho (só uma vez)</p>' +
    '<p class="chave-aviso" role="alert"></p>' +
    '<p>A chave deixa esta página gravar as suas notas num projeto privado. Ela só serve para as notas, mais nada, e fica só neste aparelho.</p>' +
    '<ol>' +
    '<li>Aperte aqui: <a href="' + CHAVE_URL + '" target="_blank" rel="noopener">Abrir a página da chave</a>. Abre o GitHub, já preenchido.</li>' +
    '<li>Lá, em <b>Repository access</b>, toque em <b>Only select repositories</b>.</li>' +
    '<li>Toque em <b>Select repositories</b> e marque <b>alderyn-notas</b>.</li>' +
    '<li>Em <b>Permissions</b>, confira: <b>Issues</b> com <b>Read and write</b>. Já vem assim.</li>' +
    '<li>Desça até o fim e aperte o botão verde <b>Generate token</b>. Se aparecer uma janela, aperte o botão verde de novo.</li>' +
    '<li>Copie o código que aparece. Ele começa com <b>github_pat_</b>.</li>' +
    '<li>Volte aqui, cole na caixa e aperte <b>Guardar a chave</b>.</li></ol>' +
    '<input type="text" class="chave-campo" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="A chave" placeholder="Cole a chave aqui">' +
    '<button type="button" class="chave-guardar">Guardar a chave</button>' +
    '<p class="chave-msg" role="status" aria-live="polite"></p>';
  p.querySelector('.chave-guardar').addEventListener('click', () => guardarChave(p));
  return p;
}
function mostrarChave(v, aviso) {
  const p = painelChave();
  p.querySelector('.chave-aviso').textContent = aviso || '';
  if (v) v.appendChild(p); else { const c = $('.como'); if (c) c.after(p); }
}
async function guardarChave(p) {
  const campo = p.querySelector('.chave-campo'), msg = p.querySelector('.chave-msg');
  const k = campo.value.trim();
  if (!/^(github_pat_|ghp_)\w{20,}$/.test(k)) { msg.textContent = 'A chave parece errada: ela começa com github_pat_. Copie de novo.'; return; }
  msg.textContent = 'Conferindo a chave…';
  let r;
  try { r = await fetch(NOTAS_API, { headers: { Authorization: 'Bearer ' + k, Accept: 'application/vnd.github+json' } }); }
  catch (e) { msg.textContent = 'Sem internet agora. Tente de novo daqui a pouco.'; return; }
  if (r.status === 401) { msg.textContent = 'A chave parece errada ou venceu. Copie de novo ou faça uma nova pelo passo 1.'; return; }
  if (r.status === 403 || r.status === 404) { msg.textContent = 'A chave não abre o projeto das notas. Faça uma nova pelo passo 1 e marque alderyn-notas no passo 3.'; return; }
  if (!r.ok) { msg.textContent = 'Não deu agora (o GitHub respondeu ' + r.status + '). Tente de novo daqui a pouco.'; return; }
  local.por(K_CHAVE, k); campo.value = ''; msg.textContent = '';
  p.remove();
  resumoFila();
  enviarFila();
}
let enviando = false;
async function enviarFila() {
  if (enviando) return;
  enviando = true;
  try {
    const chave = local.ler(K_CHAVE, '');
    const fila = local.ler(K_FILA, []);
    if (!fila.length) return;
    if (!chave) {
      fila.forEach(nota => marcar(nota, 'A nota ficou neste aparelho. Falta a chave (só uma vez): os passos estão logo abaixo.', 'espera'));
      mostrarChave(votoDe(fila[fila.length - 1]), '');
      return;
    }
    for (const nota of fila) {
      marcar(nota, 'Enviando…', 'indo');
      let r;
      try {
        r = await fetch(NOTAS_API + '/issues', { method: 'POST',
          headers: { Authorization: 'Bearer ' + chave, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: nota.titulo, body: nota.corpo, labels: ['vitrine'] }) });
      } catch (e) { marcar(nota, 'Sem internet agora. A nota ficou neste aparelho e vai sozinha depois.', 'espera'); return; }
      if (r.status === 201) {
        local.por(K_FILA, local.ler(K_FILA, []).filter(x => x.id !== nota.id));
        marcar(nota, 'Salvo ✓ às ' + hora() + '. Eu vejo antes das 18h.', 'ok');
        continue;
      }
      if (r.status === 401) {
        marcar(nota, 'A nota ficou neste aparelho. A chave não serve mais: faça uma nova pelos passos logo abaixo.', 'erro');
        mostrarChave(votoDe(nota), 'A chave deste aparelho não serve mais (errada ou fora do prazo). Faça uma nova pelo passo 1.');
        return;
      }
      if (r.status === 403 || r.status === 404) {
        marcar(nota, 'A nota ficou neste aparelho. A chave não abre o projeto das notas: faça uma nova pelos passos logo abaixo.', 'erro');
        mostrarChave(votoDe(nota), 'A chave não abre o projeto das notas. Faça uma nova pelo passo 1, marque alderyn-notas no passo 3 e confira o passo 4.');
        return;
      }
      marcar(nota, 'Não deu agora (o GitHub respondeu ' + r.status + '). A nota ficou neste aparelho e vai sozinha depois.', 'espera');
      return;
    }
  } finally { enviando = false; resumoFila(); }
}
function ligarVotos(raiz) {
  raiz.addEventListener('click', ev => {
    if (ev.target.closest('#chave')) return;
    if (ev.target.closest('.esquecer')) { local.por(K_CHAVE, null); resumoFila(); return; }
    const v = ev.target.closest('.voto'); if (!v) return;
    if (ev.target.closest('.enviar')) {
      const nota = montarNota(v);
      if (!nota) { v.classList.add('pede'); return; }
      v.classList.remove('pede');
      local.por(K_FILA, local.ler(K_FILA, []).concat([nota]));
      enviarFila();
      return;
    }
    const b = ev.target.closest('button'); if (!b) return;
    if (b.classList.contains('est')) v.dataset.nota = v.dataset.nota === b.dataset.nota ? '' : b.dataset.nota;
    else if (b.classList.contains('reac')) v.dataset.r = v.dataset.r === b.dataset.r ? '' : b.dataset.r;
    else return;
    v.querySelector('.estado').textContent = '';
    atualizarVoto(v);
  });
  raiz.addEventListener('input', ev => {
    if (ev.target.closest('#chave')) return;
    const v = ev.target.closest('.voto'); if (v) { v.querySelector('.estado').textContent = ''; atualizarVoto(v); }
  });
  window.addEventListener('online', enviarFila);
  resumoFila();
  if (local.ler(K_CHAVE, '') && local.ler(K_FILA, []).length) enviarFila();
}

function peca(p, extraClasse, comVoto) {
  let h = '<section class="peca' + (extraClasse ? ' ' + extraClasse : '') + '" id="p' + esc(p.n) + '">';
  h += '<div class="cab">' + (p.n != null ? '<span class="num">' + esc(p.n) + '</span>' : '') + '<span class="tit">' + esc(p.titulo) + '</span></div>';
  if (p.antes || p.depois) h += lado([['Antes', p.antes], ['Depois', p.depois]].filter(x => x[1]));
  if (p.midias) h += lado(p.midias.map(m => [m.rotulo || '', m]));
  if (p.e) h += '<p class="frase"><strong>O que é:</strong> ' + esc(p.e) + '</p>';
  if (p.sentir) h += '<p class="frase"><strong>O que deve fazer sentir:</strong> ' + esc(p.sentir) + '</p>';
  h += '<p class="quem">Quem fez: ' + esc(p.quem || '—') + (p.custo ? ' · <span class="custo">custo: ' + esc(p.custo) + '</span>' : ' · custo: nenhum (código)') + '</p>';
  if (comVoto) h += voto(comVoto + ' — ' + (p.titulo || ''));
  return h + '</section>';
}
function duelo(d) {
  if (!d) return '';
  if (d.opcoes) {
    // a escolha entre varias (ex.: as quatro aparencias): cada opcao com o numero, a imagem, os olhos de perto e a frase
    const titulo = d.titulo || 'Qual fica?';
    const ops = d.opcoes.map(o => '<figure class="opcao"><figcaption>' + esc(o.rotulo) + '</figcaption>' + midia(o.midia) +
      (o.perto ? '<div class="perto">' + midia(o.perto) + '</div>' : '') + (o.nota ? '<p class="sub">' + esc(o.nota) + '</p>' : '') + '</figure>').join('');
    return '<h2>' + esc(titulo) + '</h2><section class="peca duelo escolha"><p>' + esc(d.pergunta) + '</p><div class="opcoes">' + ops + '</div>' +
      (d.nota ? '<p class="sub">' + esc(d.nota) + '</p>' : '') + '<p class="quem">Quem fez: ' + esc(d.quem || '—') +
      (d.custo ? ' · <span class="custo">custo: ' + esc(d.custo) + '</span>' : '') + '</p>' +
      voto(titulo + ' — ' + d.pergunta, { nota: false, botoes: d.opcoes.map(o => 'Fico com a ' + o.n) }) + '</section>';
  }
  // um video so (as letras ja estao no canto do video) ou dois, lado a lado
  const lados = d.b ? lado([['A', d.a], ['B', d.b]]) : lado([['', d.a]]);
  return '<h2>A contra B</h2><section class="peca duelo"><p>' + esc(d.pergunta) + '</p>' + lados +
    (d.nota ? '<p class="sub">' + esc(d.nota) + '</p>' : '') + '<p class="quem">Quem fez: ' + esc(d.quem || '—') + '</p>' +
    voto('A contra B — ' + d.pergunta, { nota: false, botoes: ['Fico com o A', 'Fico com o B'] }) + '</section>';
}
function pedidos(lista) {
  if (!lista || !lista.length) return '';
  return '<h2>Os pedidos (precisam de dinheiro)</h2><ul class="pedidos">' + lista.map((x, i) =>
    '<li><span class="num-ped">' + esc(x.n || '') + '</span> ' + esc(x.o_que) + ' — <span class="preco">' + esc(x.preco) + '</span>' +
    (x.onde ? ' <span class="sub">(' + esc(x.onde) + ')</span>' : '') + (x.nota ? '<br><span class="sub">' + esc(x.nota) + '</span>' : '') +
    voto((x.n || 'Pedido ' + (i + 1)) + ' — ' + x.o_que + ' (' + x.preco + ')', { nota: false, botoes: ['✅ Sim, pode gastar', '✋ Agora não'] }) + '</li>').join('') + '</ul>';
}

async function capa() {
  const dias = await ler('dados/dias.json');
  $('#dias').innerHTML = dias.map(d => {
    const txt = '<span class="n">' + esc(nomeDia(d)) + '</span> · ' + esc(d.tema) + (d.no_ar ? '<span class="selo">no ar</span>' : '') +
      '<br><span class="quando">' + esc(d.quando) + '</span>';
    return '<li>' + (d.no_ar ? '<a href="dia.html?d=' + esc(d.n) + '">' + txt + '</a>' : '<span class="fechado">' + txt + '</span>') + '</li>';
  }).join('');
}
async function dia() {
  const n = new URLSearchParams(location.search).get('d') || '0';
  let d;
  try { d = await ler('dados/dia-' + encodeURIComponent(n) + '.json'); } catch (e) { $('#corpo').innerHTML = '<p class="vazio">Este dia ainda não está no ar.</p>'; return; }
  document.title = nomeDia(d) + ' · ' + d.tema + ' · Vitrine do laboratório';
  DIA = { n: d.n, tema: d.tema || '', rotulo: d.rotulo || '' };
  let h = '<h1>' + esc(nomeDia(d)) + ': ' + esc(d.tema) + '</h1><p class="sub">' + esc(d.quando) + '</p>';
  if (d.abertura) h += '<p>' + esc(d.abertura) + '</p>';
  h += '<div class="como"><strong>Para responder, embaixo de cada peça:</strong> dê a nota de 1 a 5, aperte um botão ou escreva, e aperte <strong>Enviar</strong>. ' +
    'A nota fica salva num projeto privado: só você e a equipe leem. Na primeira vez em cada aparelho, a página pede uma chave, e os passos aparecem ali. ' +
    'O chat do design continua valendo.' +
    '<p id="chave-ok" class="chave-ok" hidden>Chave guardada neste aparelho. <button type="button" class="esquecer">Esquecer a chave deste aparelho</button></p>' +
    '<p id="fila-estado" class="fila-estado" role="status" aria-live="polite"></p></div>';
  h += (d.pecas || []).map(p => peca(p, '', 'Peça ' + (p.n != null ? p.n : ''))).join('');
  if (!(d.pecas || []).length) h += '<p class="vazio">As peças chegam às 18h.</p>';
  h += duelo(d.ab);
  if (d.ousada) h += '<h2>A ousada do dia</h2>' + peca(d.ousada, 'ousada', 'Ousada');
  h += pedidos(d.pedidos);
  if ((d.pecas || []).length) h += '<h2>Algo mais sobre o dia?</h2>' + voto('O dia todo', { nota: false, botoes: [], classe: 'voto-geral' });
  $('#corpo').innerHTML = h;
  ligarVotos($('#corpo'));
}
async function galeria() {
  const g = await ler('dados/galeria.json');
  $('#corpo').innerHTML = g.length ? g.map(p => peca(p)).join('') : '<p class="vazio">Ainda vazia. Aqui entra tudo o que você aprovar na semana.</p>';
}
const qual = document.body.dataset.pagina;
({ capa, dia, galeria })[qual]().catch(e => { const c = $('#corpo') || $('#dias'); if (c) c.innerHTML = '<p class="vazio">Não deu pra abrir agora. Tente de novo em um minuto.</p>'; });
