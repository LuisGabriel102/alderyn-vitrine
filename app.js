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
  return '<div class="lado">' + itens.map(([rot, m]) => '<figure>' + (rot ? '<figcaption>' + esc(rot) + '</figcaption>' : '') + midia(m) + '</figure>').join('') + '</div>';
}
// As notas do Gabriel: embaixo de cada peca, a nota de 1 a 5, os botoes e uma caixa. O Enviar abre um pedido ja preenchido no
// projeto privado do jogo (so ele e a equipe leem); esta pagina nao guarda nada.
const NOTAS_URL = 'https://github.com/LuisGabriel102/alderyn-eco/issues/new';
const REACOES = ['❤️ Amei', '👍 Bom', '😐 Mais ou menos', '👎 Não curti'];
let DIA = { n: '', tema: '' };
function voto(alvo, o) {
  o = o || {};
  const nota = o.nota === false ? '' : '<div class="notas" role="group" aria-label="A nota, de 1 a 5">' +
    [1, 2, 3, 4, 5].map(i => '<button type="button" class="est" data-nota="' + i + '" aria-pressed="false" aria-label="Nota ' + i + '">★</button>').join('') +
    '<span class="nota-txt"></span></div>';
  const bts = (o.botoes || REACOES).map(b => '<button type="button" class="reac" data-r="' + esc(b) + '" aria-pressed="false">' + esc(b) + '</button>').join('');
  return '<div class="voto' + (o.classe ? ' ' + o.classe : '') + '" data-alvo="' + esc(alvo) + '">' +
    (o.titulo ? '<p class="voto-tit">' + esc(o.titulo) + '</p>' : '') + nota + (bts ? '<div class="reacoes">' + bts + '</div>' : '') +
    '<textarea rows="2" aria-label="O que você quer dizer" placeholder="Escreva aqui, se quiser"></textarea>' +
    '<a class="enviar" target="_blank" rel="noopener" role="button" aria-disabled="true">Enviar</a>' +
    '<p class="falta">Dê uma nota, aperte um botão ou escreva algo antes de enviar.</p>' +
    '<p class="dica">Abre o GitHub já preenchido. Lá, clique no botão verde.</p>' +
    '<p class="ok">Abriu o GitHub. Se você clicou no botão verde lá, chegou.</p></div>';
}
function atualizarVoto(v) {
  const n = +(v.dataset.nota || 0), r = v.dataset.r || '', txt = v.querySelector('textarea').value.trim();
  v.querySelectorAll('.est').forEach(e => { e.classList.toggle('on', +e.dataset.nota <= n); e.setAttribute('aria-pressed', String(+e.dataset.nota === n)); });
  const t = v.querySelector('.nota-txt'); if (t) t.textContent = n ? n + ' de 5' : '';
  v.querySelectorAll('.reac').forEach(e => { const on = e.dataset.r === r; e.classList.toggle('on', on); e.setAttribute('aria-pressed', String(on)); });
  const a = v.querySelector('.enviar');
  if (!n && !r && !txt) { a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); return; }
  v.classList.remove('pede');
  const alvo = v.dataset.alvo;
  const titulo = ['Vitrine', 'Dia ' + DIA.n, alvo.split(' — ')[0], n ? 'nota ' + n : '', r].filter(Boolean).join(' · ');
  const corpo = ['Dia ' + DIA.n + ' — ' + DIA.tema, alvo];
  if (n) corpo.push('Nota: ' + n + ' de 5');
  if (r) corpo.push('Botão: ' + r);
  if (txt) corpo.push('', 'Comentário:', txt);
  corpo.push('', '(enviado pela vitrine)');
  a.href = NOTAS_URL + '?labels=vitrine&title=' + encodeURIComponent(titulo) + '&body=' + encodeURIComponent(corpo.join('\n'));
  a.setAttribute('aria-disabled', 'false');
}
function ligarVotos(raiz) {
  raiz.addEventListener('click', ev => {
    const v = ev.target.closest('.voto'); if (!v) return;
    const b = ev.target.closest('button');
    if (ev.target.closest('.enviar')) {
      if (!v.querySelector('.enviar').getAttribute('href')) { ev.preventDefault(); v.classList.add('pede'); return; }
      v.classList.add('foi'); return;
    }
    if (!b) return;
    if (b.classList.contains('est')) v.dataset.nota = v.dataset.nota === b.dataset.nota ? '' : b.dataset.nota;
    else if (b.classList.contains('reac')) v.dataset.r = v.dataset.r === b.dataset.r ? '' : b.dataset.r;
    v.classList.remove('foi');
    atualizarVoto(v);
  });
  raiz.addEventListener('input', ev => { const v = ev.target.closest('.voto'); if (v) { v.classList.remove('foi'); atualizarVoto(v); } });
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
    const txt = '<span class="n">Dia ' + esc(d.n) + '</span> · ' + esc(d.tema) + (d.no_ar ? '<span class="selo">no ar</span>' : '') +
      '<br><span class="quando">' + esc(d.quando) + '</span>';
    return '<li>' + (d.no_ar ? '<a href="dia.html?d=' + esc(d.n) + '">' + txt + '</a>' : '<span class="fechado">' + txt + '</span>') + '</li>';
  }).join('');
}
async function dia() {
  const n = new URLSearchParams(location.search).get('d') || '0';
  let d;
  try { d = await ler('dados/dia-' + encodeURIComponent(n) + '.json'); } catch (e) { $('#corpo').innerHTML = '<p class="vazio">Este dia ainda não está no ar.</p>'; return; }
  document.title = 'Dia ' + d.n + ' · ' + d.tema + ' · Vitrine do laboratório';
  DIA = { n: d.n, tema: d.tema || '' };
  let h = '<h1>Dia ' + esc(d.n) + ': ' + esc(d.tema) + '</h1><p class="sub">' + esc(d.quando) + '</p>';
  if (d.abertura) h += '<p>' + esc(d.abertura) + '</p>';
  h += '<div class="como"><strong>Para responder, embaixo de cada peça:</strong> dê a nota de 1 a 5, aperte um botão ou escreva, e aperte <strong>Enviar</strong>. ' +
    'Abre o GitHub já preenchido, no projeto do jogo, que é privado: lá, clique no botão verde. Só você e a equipe leem. O chat do design continua valendo.</div>';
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
