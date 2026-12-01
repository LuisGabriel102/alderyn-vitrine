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
function peca(p, extraClasse) {
  let h = '<section class="peca' + (extraClasse ? ' ' + extraClasse : '') + '" id="p' + esc(p.n) + '">';
  h += '<div class="cab">' + (p.n != null ? '<span class="num">' + esc(p.n) + '</span>' : '') + '<span class="tit">' + esc(p.titulo) + '</span></div>';
  if (p.antes || p.depois) h += lado([['Antes', p.antes], ['Depois', p.depois]].filter(x => x[1]));
  if (p.midias) h += lado(p.midias.map(m => [m.rotulo || '', m]));
  if (p.e) h += '<p class="frase"><strong>O que é:</strong> ' + esc(p.e) + '</p>';
  if (p.sentir) h += '<p class="frase"><strong>O que deve fazer sentir:</strong> ' + esc(p.sentir) + '</p>';
  h += '<p class="quem">Quem fez: ' + esc(p.quem || '—') + (p.custo ? ' · <span class="custo">custo: ' + esc(p.custo) + '</span>' : ' · custo: nenhum (código)') + '</p>';
  return h + '</section>';
}
function duelo(d) {
  if (!d) return '';
  // um video so (as letras ja estao no canto do video) ou dois, lado a lado
  const lados = d.b ? lado([['A', d.a], ['B', d.b]]) : lado([['', d.a]]);
  return '<h2>A contra B</h2><section class="peca duelo"><p>' + esc(d.pergunta) + '</p>' + lados +
    (d.nota ? '<p class="sub">' + esc(d.nota) + '</p>' : '') + '<p class="quem">Quem fez: ' + esc(d.quem || '—') + '</p></section>';
}
function pedidos(lista) {
  if (!lista || !lista.length) return '';
  return '<h2>Os pedidos (precisam de dinheiro)</h2><ul class="pedidos">' + lista.map(x =>
    '<li><span class="num-ped">' + esc(x.n || '') + '</span> ' + esc(x.o_que) + ' — <span class="preco">' + esc(x.preco) + '</span>' +
    (x.onde ? ' <span class="sub">(' + esc(x.onde) + ')</span>' : '') + (x.nota ? '<br><span class="sub">' + esc(x.nota) + '</span>' : '') + '</li>').join('') + '</ul>';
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
  let h = '<h1>Dia ' + esc(d.n) + ': ' + esc(d.tema) + '</h1><p class="sub">' + esc(d.quando) + '</p>';
  if (d.abertura) h += '<p>' + esc(d.abertura) + '</p>';
  h += '<div class="como">Responda pelo número, por áudio, no chat do design. Exemplo: “a 1 fica, a 2 ajusta”.</div>';
  h += (d.pecas || []).map(p => peca(p)).join('');
  if (!(d.pecas || []).length) h += '<p class="vazio">As peças chegam às 18h.</p>';
  h += duelo(d.ab);
  if (d.ousada) h += '<h2>A ousada do dia</h2>' + peca(d.ousada, 'ousada');
  h += pedidos(d.pedidos);
  $('#corpo').innerHTML = h;
}
async function galeria() {
  const g = await ler('dados/galeria.json');
  $('#corpo').innerHTML = g.length ? g.map(p => peca(p)).join('') : '<p class="vazio">Ainda vazia. Aqui entra tudo o que você aprovar na semana.</p>';
}
const qual = document.body.dataset.pagina;
({ capa, dia, galeria })[qual]().catch(e => { const c = $('#corpo') || $('#dias'); if (c) c.innerHTML = '<p class="vazio">Não deu pra abrir agora. Tente de novo em um minuto.</p>'; });
