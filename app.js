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
  return '<div class="lado' + (itens.length > 2 ? ' muitos' : '') + '">' + itens.map(([rot, m]) => '<figure' + (m && m.largo ? ' class="largo"' : '') + '>' + (rot ? '<figcaption>' + esc(rot) + '</figcaption>' : '') + midia(m) + '</figure>').join('') + '</div>';
}
// As notas do Gabriel: embaixo de cada peca, a nota de 1 a 5, os botoes e uma caixa. Tudo se grava SOZINHO (2/12, o pedido dele):
// cada clique ou texto vira o estado da peca, e a peca tem UM issue no projeto privado alderyn-notas (feito na primeira vez e
// atualizado depois, e aberto de novo se o T2 ja tinha fechado), pela API do GitHub, com a chave que ele cola uma vez em cada aparelho
// (fica so no navegador dele e so serve pras notas). O que ele marcou volta marcado quando ele abre a pagina de novo.
// Sem internet ou sem chave, a ultima versao de cada peca espera neste aparelho e vai depois.
const NOTAS_API = 'https://api.github.com/repos/LuisGabriel102/alderyn-notas';
const CHAVE_URL = 'https://github.com/settings/personal-access-tokens/new?name=Vitrine+notas' +
  '&description=So+grava+as+notas+da+vitrine+no+alderyn-notas&target_name=LuisGabriel102&expires_in=90&issues=write';
const REACOES = ['❤️ Amei', '👍 Bom', '😐 Mais ou menos', '👎 Não curti'];
const K_CHAVE = 'vitrine_notas_chave', K_FILA = 'vitrine_notas_fila', K_ISSUES = 'vitrine_notas_issues', K_ESTADO = 'vitrine_notas_estado';
let DIA = { n: '', tema: '', rotulo: '' };
const MEM = {};
const local = {
  ler(k, pad) { try { const v = localStorage.getItem(k); return v == null ? pad : JSON.parse(v); } catch (e) { return k in MEM ? MEM[k] : pad; } },
  por(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { if (v == null) delete MEM[k]; else MEM[k] = v; } }
};
// o nome do dia: 'Dia N', ou o rotulo dele (a pagina do estudo da fluidez, do T1 e do T5, nao tem numero)
const nomeDia = d => d.rotulo || 'Dia ' + d.n;
const hora = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const chaveDe = v => String(DIA.n) + '|' + v.dataset.alvo;
function fila() {
  const f = local.ler(K_FILA, {});
  if (!Array.isArray(f)) return f;
  const m = {};                                                         // a fila antiga (lista de notas do Enviar): por peca
  for (const x of f) m[(x.dia || '') + '|' + x.alvo] = Object.assign({ chave: (x.dia || '') + '|' + x.alvo }, x);
  local.por(K_FILA, m);
  return m;
}

function voto(alvo, o) {
  o = o || {};
  const nota = o.nota === false ? '' : '<div class="notas" role="group" aria-label="A nota, de 1 a 5">' +
    [1, 2, 3, 4, 5].map(i => '<button type="button" class="est" data-nota="' + i + '" aria-pressed="false" aria-label="Nota ' + i + '">★</button>').join('') +
    '<span class="nota-txt"></span></div>';
  const bts = (o.botoes || REACOES).map(b => '<button type="button" class="reac" data-r="' + esc(b) + '" aria-pressed="false">' + esc(b) + '</button>').join('');
  return '<div class="voto' + (o.classe ? ' ' + o.classe : '') + '" data-alvo="' + esc(alvo) + '">' +
    (o.titulo ? '<p class="voto-tit">' + esc(o.titulo) + '</p>' : '') + nota + (bts ? '<div class="reacoes">' + bts + '</div>' : '') +
    '<textarea rows="2" aria-label="O que você quer dizer" placeholder="Escreva aqui, se quiser (fica salvo sozinho)"></textarea>' +
    '<p class="estado" role="status" aria-live="polite"></p></div>';
}
function lerVoto(v) {
  return { nota: +(v.dataset.nota || 0), r: v.dataset.r || '', txt: v.querySelector('textarea').value.trim() };
}
function montarNota(v) {
  const { nota: n, r, txt } = lerVoto(v);
  const alvo = v.dataset.alvo;
  const vazio = !n && !r && !txt;
  const titulo = ['Vitrine', nomeDia(DIA), alvo.split(' — ')[0], n ? 'nota ' + n : '', r, vazio ? '(sem nota)' : ''].filter(Boolean).join(' · ');
  const corpo = [nomeDia(DIA) + ' — ' + DIA.tema, alvo];
  if (n) corpo.push('Nota: ' + n + ' de 5');
  if (r) corpo.push('Botão: ' + r);
  if (txt) corpo.push('', 'Comentário:', txt);
  if (vazio) corpo.push('Ele desmarcou tudo: a peça ficou sem nota.');
  corpo.push('', '(gravado pela vitrine em ' + new Date().toLocaleString('pt-BR') + ')');
  return { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), chave: chaveDe(v), dia: String(DIA.n), alvo, titulo, corpo: corpo.join('\n'), vazio };
}
function atualizarVoto(v) {
  const { nota: n, r } = lerVoto(v);
  v.querySelectorAll('.est').forEach(e => { e.classList.toggle('on', +e.dataset.nota <= n); e.setAttribute('aria-pressed', String(+e.dataset.nota === n)); });
  const t = v.querySelector('.nota-txt'); if (t) t.textContent = n ? n + ' de 5' : '';
  v.querySelectorAll('.reac').forEach(e => { const on = e.dataset.r === r; e.classList.toggle('on', on); e.setAttribute('aria-pressed', String(on)); });
}
function votoDe(chave) {
  return [...document.querySelectorAll('.voto')].find(x => chaveDe(x) === chave) || null;
}
function marcar(chave, txt, tipo) {
  const v = votoDe(chave); if (!v) return;
  const e = v.querySelector('.estado'); e.textContent = txt; e.dataset.tipo = tipo || '';
}
function resumoFila() {
  const el = $('#fila-estado'); if (!el) return;
  const n = Object.keys(fila()).length;
  el.textContent = n ? 'Neste aparelho, ' + (n === 1 ? '1 peça espera' : n + ' peças esperam') + ' para ir.' : '';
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
function gravarDepois(v, ms) {
  // guarda na hora o que ele marcou (volta marcado se a pagina abrir de novo) e grava no GitHub um pouco depois (junta cliques)
  const est = local.ler(K_ESTADO, {}); est[chaveDe(v)] = lerVoto(v); local.por(K_ESTADO, est);
  clearTimeout(v._t);
  marcar(chaveDe(v), '', '');
  v._t = setTimeout(() => gravar(v), ms);
}
function gravar(v) {
  clearTimeout(v._t); v._t = 0;
  const nota = montarNota(v);
  const f = fila();
  if (nota.vazio && !local.ler(K_ISSUES, {})[nota.chave]) { delete f[nota.chave]; local.por(K_FILA, f); resumoFila(); return; }
  f[nota.chave] = nota; local.por(K_FILA, f);
  enviarFila();
}
let enviando = false, deNovo = false;
async function enviarFila() {
  if (enviando) { deNovo = true; return; }
  enviando = true; deNovo = false;
  let parou = false;
  try {
    const chave = local.ler(K_CHAVE, '');
    const pend = Object.values(fila());
    if (!pend.length) return;
    if (!chave) {
      pend.forEach(nota => marcar(nota.chave, 'Ficou neste aparelho. Falta a chave (só uma vez): os passos estão logo abaixo.', 'espera'));
      mostrarChave(votoDe(pend[pend.length - 1].chave), '');
      parou = true; return;
    }
    const cab = { Authorization: 'Bearer ' + chave, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' };
    for (const nota of pend) {
      marcar(nota.chave, 'Enviando…', 'indo');
      const issues = local.ler(K_ISSUES, {});
      let r, num = issues[nota.chave];
      try {
        if (num) {
          r = await fetch(NOTAS_API + '/issues/' + num, { method: 'PATCH', headers: cab, body: JSON.stringify({ title: nota.titulo, body: nota.corpo, state: 'open' }) });
          if (r.status === 404 || r.status === 410) { delete issues[nota.chave]; local.por(K_ISSUES, issues); num = 0; }
        }
        if (!num) r = await fetch(NOTAS_API + '/issues', { method: 'POST', headers: cab, body: JSON.stringify({ title: nota.titulo, body: nota.corpo, labels: ['vitrine'] }) });
      } catch (e) { marcar(nota.chave, 'Sem internet agora. Ficou neste aparelho e vai sozinho depois.', 'espera'); parou = true; return; }
      if (r.status === 200 || r.status === 201) {
        if (r.status === 201) { const j = await r.json().catch(() => ({})); if (j.number) { const is = local.ler(K_ISSUES, {}); is[nota.chave] = j.number; local.por(K_ISSUES, is); } }
        const f = fila(); if (f[nota.chave] && f[nota.chave].id === nota.id) { delete f[nota.chave]; local.por(K_FILA, f); }
        marcar(nota.chave, nota.vazio ? 'Sem nota (salvo ✓ às ' + hora() + ').' : 'Salvo ✓ às ' + hora() + '. Eu vejo antes das 18h.', 'ok');
        continue;
      }
      if (r.status === 401) {
        marcar(nota.chave, 'Ficou neste aparelho. A chave não serve mais: faça uma nova pelos passos logo abaixo.', 'erro');
        mostrarChave(votoDe(nota.chave), 'A chave deste aparelho não serve mais (errada ou fora do prazo). Faça uma nova pelo passo 1.');
        parou = true; return;
      }
      if (r.status === 403 || r.status === 404) {
        marcar(nota.chave, 'Ficou neste aparelho. A chave não abre o projeto das notas: faça uma nova pelos passos logo abaixo.', 'erro');
        mostrarChave(votoDe(nota.chave), 'A chave não abre o projeto das notas. Faça uma nova pelo passo 1, marque alderyn-notas no passo 3 e confira o passo 4.');
        parou = true; return;
      }
      marcar(nota.chave, 'Não deu agora (o GitHub respondeu ' + r.status + '). Ficou neste aparelho e vai sozinho depois.', 'espera');
      parou = true; return;
    }
  } finally {
    enviando = false; resumoFila();
    if (!parou && (deNovo || Object.keys(fila()).length)) setTimeout(enviarFila, 0);
  }
}
function ligarVotos(raiz) {
  // o que ele ja tinha marcado neste aparelho volta marcado
  const est = local.ler(K_ESTADO, {}), issues = local.ler(K_ISSUES, {}), f = fila();
  raiz.querySelectorAll('.voto').forEach(v => {
    const e = est[chaveDe(v)]; if (!e) return;
    if (e.nota) v.dataset.nota = String(e.nota);
    if (e.r) v.dataset.r = e.r;
    if (e.txt) v.querySelector('textarea').value = e.txt;
    atualizarVoto(v);
    if (f[chaveDe(v)]) marcar(chaveDe(v), 'Ficou neste aparelho e vai sozinho.', 'espera');
    else if (issues[chaveDe(v)]) marcar(chaveDe(v), 'Salvo ✓', 'ok');
  });
  raiz.addEventListener('click', ev => {
    if (ev.target.closest('#chave')) return;
    if (ev.target.closest('.esquecer')) { local.por(K_CHAVE, null); resumoFila(); return; }
    const v = ev.target.closest('.voto'); if (!v) return;
    const b = ev.target.closest('button'); if (!b) return;
    if (b.classList.contains('est')) v.dataset.nota = v.dataset.nota === b.dataset.nota ? '' : b.dataset.nota;
    else if (b.classList.contains('reac')) v.dataset.r = v.dataset.r === b.dataset.r ? '' : b.dataset.r;
    else return;
    atualizarVoto(v);
    gravarDepois(v, 900);
  });
  raiz.addEventListener('input', ev => {
    if (ev.target.closest('#chave')) return;
    const v = ev.target.closest('.voto'); if (v) gravarDepois(v, 1800);
  });
  raiz.addEventListener('focusout', ev => {                             // saiu da caixa de texto: grava na hora
    if (ev.target.matches && ev.target.matches('.voto textarea')) { const v = ev.target.closest('.voto'); if (v && v._t) gravar(v); }
  });
  window.addEventListener('online', enviarFila);
  window.addEventListener('pagehide', () => raiz.querySelectorAll('.voto').forEach(v => { if (v._t) gravar(v); }));
  resumoFila();
  if (local.ler(K_CHAVE, '') && Object.keys(fila()).length) enviarFila();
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
  await areaT1();
  await chegou(dias);
}
// O quadro "Chegou agora" (o design, 03/12, seção 13: o Gabriel não achou a E12 e a E13, que estavam só na página do
// estudo): na capa, as peças mais novas de todas as vitrines, com o link direto de cada uma (a página do terminal, já
// na peça). As do estudo vêm na ordem do dado (a mais nova em cima); o dia mais novo no ar entra também.
const CHEGOU_N = 8;
async function chegou(dias) {
  const box = $('#chegou'); if (!box) return;
  if (new URLSearchParams(location.search).get('t')) { box.hidden = true; return; }
  const itens = [];
  try {
    const d = await ler('dados/dia-estudo.json');
    for (const p of (d.pecas || []).slice(0, CHEGOU_N)) {
      const a = AREAS.find(x => String(p.quem || '').startsWith(x[1]));
      if (!a) continue;
      itens.push({ href: 'index.html?t=' + a[1] + '#p' + p.n, n: p.n, titulo: p.titulo, onde: a[2].replace(/^A vitrine do /, 'vitrine do '), cls: a[0] });
    }
  } catch (e) { /* sem o estudo: só o dia */ }
  const ultimo = (dias || []).filter(x => x.no_ar && x.n !== 'estudo').pop();
  if (ultimo) itens.push({ href: 'dia.html?d=' + ultimo.n, n: nomeDia(ultimo), titulo: ultimo.tema, onde: 'a página do dia, ' + ultimo.quando, cls: 'dia' });
  if (!itens.length) { box.hidden = true; return; }
  box.innerHTML = '<h2>Chegou agora</h2><p class="sub">As peças mais novas de todas as vitrines. Toque numa pra ir direto nela.</p><ul>' +
    itens.map(i => '<li class="' + esc(i.cls) + '"><a href="' + esc(i.href) + '"><span class="num">' + esc(i.n) + '</span> <span class="tit">' + esc(i.titulo) + '</span>' +
      '<span class="onde">' + esc(i.onde) + '</span></a></li>').join('') + '</ul>';
  box.hidden = false;
}
// o link direto (#pE16): a página monta as peças depois de abrir, então o navegador não acha a peça sozinho; vai até ela
function irParaPeca() {
  if (!location.hash) return;
  const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (el) { el.scrollIntoView({ block: 'start' }); el.classList.add('chegou-aqui'); }
}
// As areas dos terminais na capa (o Gabriel, 02/12: "crie uma area na mesma pagina so pra voce"; e o T5 trabalhando junto):
// as animacoes do estudo da fluidez (dados/dia-estudo.json), cada terminal na sua area (pelo comeco do "quem": T1 ou T5),
// a mais nova em cima, com a nota embaixo de cada uma. A nota e a mesma da pagina do estudo (o DIA do estudo).
// (T2, 02/12: o Gabriel pediu uma vitrine por terminal de animacao, "assim nao me perco": tres areas fixas, sempre a mostra)
const AREAS = [['area-t1', 'T1', 'A vitrine do T1: o corpo', 'Os golpes, a defesa, os inimigos e o andar: o corpo no tempo.'],
  ['area-t5', 'T5', 'A vitrine do T5: os efeitos', 'A capa, o cabelo, o rastro da arma, a cinza e o fogo: o que segue o corpo.'],
  ['area-t2', 'T2', 'A vitrine do T2: o desenho e os mapas', 'O desenho na hora do giro e da curva, e os mapas do círculo 1: a luz que puxa, a saída que se lê e o chão do caminho.']];
// (T1, 02/12: o Gabriel, "tem muitos videos la; separe cada secao pra cada terminal apresentar") a capa mostra so um
// botao por terminal (quantas animacoes esperam a nota dele); cada botao abre index.html?t=T1 (ou T5, T2), a pagina so
// daquele terminal, com as animacoes e a nota, e o caminho de volta.
async function areaT1() {
  const box = $('#areas'); if (!box) return;
  let d;
  try { d = await ler('dados/dia-estudo.json'); } catch (e) { return; }
  DIA = { n: d.n, tema: d.tema || '', rotulo: d.rotulo || '' };
  const qual = String(new URLSearchParams(location.search).get('t') || '').toUpperCase();
  const sel = AREAS.find(a => a[1] === qual);
  const nav = $('.ir-para', box);
  const deles = quem => (d.pecas || []).filter(p => String(p.quem || '').startsWith(quem));
  if (!sel) {
    // a capa: so os botoes, um por terminal
    for (const [id] of AREAS) { const el = document.getElementById(id); if (el) { el.hidden = true; el.innerHTML = ''; } }
    if (nav) nav.innerHTML = '<h2>As vitrines dos terminais</h2><p class="sub">Escolha uma. Cada uma abre numa página só dela.</p>' +
      AREAS.map(([id, quem, titulo, sobre]) => {
        const n = deles(quem).length;
        return '<a class="cartao-t ' + id + '" href="index.html?t=' + quem + '"><strong>' + esc(titulo.replace(/^A vitrine do /, '')) + '</strong>' +
          '<span class="sobre">' + esc(sobre) + '</span><span class="conta">' + (n ? n + (n > 1 ? ' animações esperando' : ' animação esperando') + ' a sua nota' : 'Nada esperando a sua nota agora') + '</span></a>';
      }).join('');
    return;
  }
  // a pagina de um terminal so: a vitrine dele, a volta, e sem os dias
  const [id, quem, titulo, sobre] = sel;
  document.title = titulo + ' · Vitrine do laboratório';
  if (nav) nav.innerHTML = '<a class="voltar" href="index.html">← Voltar pras vitrines</a>';
  for (const [outro] of AREAS) { const el = document.getElementById(outro); if (el && outro !== id) { el.hidden = true; el.innerHTML = ''; } }
  const dias = $('#dias');
  if (dias) { dias.hidden = true; const h = dias.previousElementSibling; if (h && h.tagName === 'H2') h.hidden = true; }
  const el = document.getElementById(id); if (!el) return;
  const minhas = deles(quem);
  el.innerHTML = '<h2>' + esc(titulo) + '</h2><p class="sub">' + esc(sobre) + '</p>' +
    (minhas.length ? '<p class="sub">A mais nova em cima. A nota embaixo de cada uma fica salva sozinha.</p>' + minhas.map(p => peca(p, '', 'Peça ' + p.n)).join('')
                   : '<p class="vazio">Nada esperando a sua nota agora.</p>');
  el.hidden = false;
  if (minhas.length) ligarVotos(box);
  irParaPeca();
}
async function dia() {
  const n = new URLSearchParams(location.search).get('d') || '0';
  let d;
  try { d = await ler('dados/dia-' + encodeURIComponent(n) + '.json'); } catch (e) { $('#corpo').innerHTML = '<p class="vazio">Este dia ainda não está no ar.</p>'; return; }
  document.title = nomeDia(d) + ' · ' + d.tema + ' · Vitrine do laboratório';
  DIA = { n: d.n, tema: d.tema || '', rotulo: d.rotulo || '' };
  let h = '<h1>' + esc(nomeDia(d)) + ': ' + esc(d.tema) + '</h1><p class="sub">' + esc(d.quando) + '</p>';
  if (d.abertura) h += '<p>' + esc(d.abertura) + '</p>';
  h += '<div class="como"><strong>Para responder, embaixo de cada peça:</strong> dê a nota de 1 a 5, aperte um botão ou escreva. ' +
    'Fica salvo sozinho, na hora: aparece <strong>Salvo ✓</strong>. Se mudar de ideia, é só mudar: vale a última. ' +
    'A nota fica num projeto privado: só você e a equipe leem. Na primeira vez em cada aparelho, a página pede uma chave, e os passos aparecem ali. ' +
    'O chat do design continua valendo.' +
    '<p id="chave-ok" class="chave-ok" hidden>Chave guardada neste aparelho. <button type="button" class="esquecer">Esquecer a chave deste aparelho</button></p>' +
    '<p id="fila-estado" class="fila-estado" role="status" aria-live="polite"></p></div>';
  h += (d.pecas || []).map(p => peca(p, '', 'Peça ' + (p.n != null ? p.n : ''))).join('');
  if (!(d.pecas || []).length) h += '<p class="vazio">' + esc(d.sem_pecas || 'As peças chegam às 18h.') + '</p>';
  h += duelo(d.ab);
  if (d.ousada) h += '<h2>A ousada do dia</h2>' + peca(d.ousada, 'ousada', 'Ousada');
  h += pedidos(d.pedidos);
  if ((d.pecas || []).length) h += '<h2>Algo mais sobre o dia?</h2>' + voto('O dia todo', { nota: false, botoes: [], classe: 'voto-geral' });
  $('#corpo').innerHTML = h;
  ligarVotos($('#corpo'));
  irParaPeca();
}
async function galeria() {
  const g = await ler('dados/galeria.json');
  $('#corpo').innerHTML = g.length ? g.map(p => peca(p)).join('') : '<p class="vazio">Ainda vazia. Aqui entra tudo o que você aprovar na semana.</p>';
  irParaPeca();   // (T2, 08/12) o link direto (galeria.html#p36) acha a peça depois de montar
}
const qual = document.body.dataset.pagina;
({ capa, dia, galeria })[qual]().catch(e => { const c = $('#corpo') || $('#dias'); if (c) c.innerHTML = '<p class="vazio">Não deu pra abrir agora. Tente de novo em um minuto.</p>'; });
