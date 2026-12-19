// =====================================================================
// CONFIGURAÇÃO (edite só esta seção)
// =====================================================================

const TAMANHOS = [
  "31x54", "33x57", "35x70", "38x75", "45x45", "53x53",
  "55x55", "56x113", "57x57", "60x120", "61x61", "61x116",
  "74x74", "75x75", "82x82", "84x84", "90x90"
];

// Juntas mais comuns (mm)
const JUNTAS_MM = [1, 2, 3, 4, 5, 6, 8, 10];

// ---------- ESPAÇADORES (sempre nivelador) ----------
const REGRAS = {
  nivelador: {
    nome: "Espaçador Nivelador",
    fonte: "Cortag (calculadora de materiais), 4 tamanhos conferidos",
    confirmado: "parcial",
    margemPerda: 0,
    pacotes: [100, 50],
    porPeca: {
      base: 4,
      extraAcimaDeCm: 80,
      extraPorLado: 1,
      porTamanho: {}
    }
  }
};

// ---------- ARGAMASSA (padrão Quartzolit AC1) ----------
const ARGAMASSA = {
  kgPorSaco: 20,
  fonte: "Quartzolit AC1 (Cimentcola Interno)",
  duplaCamadaAcimaDeCm2: 900,
  faixas: [
    { ateCm2: 400,      kgM2: 4.0 },
    { ateCm2: 900,      kgM2: 4.5 },
    { ateCm2: Infinity, kgM2: 7.5 }
  ]
};

// ---------- REJUNTE ----------
// Fórmula: ((C+L)/(C×L)) × espessura × junta × fator
// C e L em mm, espessura e junta em mm
const REJUNTE = {
  espessuraMm: 8,
  margemPerda: 0.10,
  tipos: {
    comum: {
      nome: "Quartzolit comum",
      fator: 1.75,          // cimentício (padrão ABNT/Quartzolit)
      fonte: "Quartzolit / ABNT"
    },
    acrilico: {
      nome: "Quartzolit acrílico",
      fator: 1.70,
      fonte: "Quartzolit"
    },
    epoxi: {
      nome: "PortoKoll Epóxi",
      fator: 1.60,
      fonte: "PortoKoll (tabelas de consumo)"
    }
  }
};

// ---------- TESTES ----------
const TESTES = [
  { tipo: "nivelador", tamanho: "61x61",  area: 1, esperado: 11 },
  { tipo: "nivelador", tamanho: "75x75",  area: 1, esperado: 8 },
  { tipo: "nivelador", tamanho: "90x90",  area: 1, esperado: 8 },
  { tipo: "nivelador", tamanho: "60x120", area: 1, esperado: 7 }
];

const TESTES_REJUNTE = [
  { c: 7.5, l: 7.5, junta: 1, fator: 1.75, esperado: 0.373 },
  { c: 7.5, l: 7.5, junta: 2, fator: 1.75, esperado: 0.747 },
  { c: 10,  l: 10,  junta: 1, fator: 1.75, esperado: 0.280 },
  { c: 10,  l: 10,  junta: 3, fator: 1.75, esperado: 0.840 }
];

const TESTES_ARGAMASSA = [
  { tamanho: "60x120", area: 10, sacos: 4 },
  { tamanho: "45x45",  area: 10, sacos: 4 },
  { tamanho: "31x54",  area: 10, sacos: 4 }
];

// =====================================================================
// FUNÇÕES
// =====================================================================

const GRUPOS = {
  argamassa: "arg",
  rejunte: "rej",
  espacador: "esp"
};

const $ = id => document.getElementById(id);

// Monta os selects de tamanho do piso
(function montarTamanhos() {
  ["arg", "esp", "rej"].forEach(prefixo => {
    const select = \( (` \){prefixo}-tamanho`);
    if (!select) return;
    TAMANHOS.forEach(t => {
      const opt = document.createElement("option");
      opt.value = t;
      opt.textContent = t + " cm";
      select.appendChild(opt);
    });
  });
})();

// Monta o select de junta
(function montarJuntas() {
  const select = $("rej-junta");
  if (!select) return;
  JUNTAS_MM.forEach(j => {
    const opt = document.createElement("option");
    opt.value = j;
    opt.textContent = j + " mm";
    select.appendChild(opt);
  });
})();

// Fecha o menu após selecionar
document.querySelectorAll("select").forEach(sel => {
  sel.addEventListener("change", function () {
    this.blur();
  });
});

function lerNumero(texto) {
  const n = parseFloat(String(texto).trim().replace(",", "."));
  return Number.isFinite(n) ? n : NaN;
}

function arredondarParaCima(valor) {
  return Math.ceil(Number(valor.toFixed(6)));
}

function formatar(n) {
  return n.toLocaleString("pt-BR");
}

function lerDimensoes(tamanho) {
  const dimensoes = String(tamanho).split("x").map(Number);
  if (
    dimensoes.length !== 2 ||
    dimensoes.some(n => !Number.isFinite(n) || n <= 0)
  ) {
    throw new Error("Dimensões do piso inválidas.");
  }
  return dimensoes;
}

// ---------- Espaçadores (sempre nivelador) ----------
function espacadoresPorPeca(regra, tamanho) {
  const exc = regra.porPeca.porTamanho[tamanho];
  if (exc !== undefined) return exc;

  const [c, l] = lerDimensoes(tamanho);
  const { base, extraAcimaDeCm, extraPorLado } = regra.porPeca;
  const ladosGrandes = [c, l].filter(lado => lado > extraAcimaDeCm).length;
  return base + ladosGrandes * extraPorLado;
}

function calcularEspacadores(tamanho, area) {
  const regra = REGRAS.nivelador;
  const [largura, altura] = lerDimensoes(tamanho);
  const areaPeca = (largura / 100) * (altura / 100);
  const pecas = area / areaPeca;
  const porPeca = espacadoresPorPeca(regra, tamanho);
  return arredondarParaCima(pecas * porPeca * (1 + regra.margemPerda));
}

function sugerirPacotes(qtd, tamanhosPacote) {
  const maior = Math.max(...tamanhosPacote);
  const limite = qtd + maior;
  const minPacotes = new Array(limite + 1).fill(Infinity);
  const ultimo = new Array(limite + 1).fill(0);
  minPacotes[0] = 0;

  for (let n = 1; n <= limite; n++) {
    for (const p of tamanhosPacote) {
      if (n >= p && minPacotes[n - p] + 1 < minPacotes[n]) {
        minPacotes[n] = minPacotes[n - p] + 1;
        ultimo[n] = p;
      }
    }
  }

  let total = qtd;
  while (total <= limite && minPacotes[total] === Infinity) total++;

  const contagem = {};
  let resto = total;
  while (resto > 0) {
    const p = ultimo[resto];
    contagem[p] = (contagem[p] || 0) + 1;
    resto -= p;
  }
  return { contagem, total };
}

function textoPacotes(contagem) {
  return Object.keys(contagem)
    .map(Number)
    .sort((a, b) => b - a)
    .map(p => `${contagem[p]} × ${p}`)
    .join(" + ");
}

// ---------- Argamassa ----------
function calcularArgamassa(tamanho, area) {
  const [c, l] = lerDimensoes(tamanho);
  const areaPecaCm2 = c * l;

  const faixa = ARGAMASSA.faixas.find(f => areaPecaCm2 <= f.ateCm2);
  const kgM2 = faixa.kgM2;
  const dupla = areaPecaCm2 > ARGAMASSA.duplaCamadaAcimaDeCm2;

  return {
    sacos: arredondarParaCima((area * kgM2) / ARGAMASSA.kgPorSaco),
    kgM2,
    dupla
  };
}

// ---------- Rejunte ----------
function consumoRejunte(c, l, junta, fator, espessura = REJUNTE.espessuraMm) {
  const cMm = c * 10;
  const lMm = l * 10;
  return ((cMm + lMm) / (cMm * lMm)) * espessura * junta * fator;
}

function calcularRejunte(tamanho, area, juntaMm, tipo) {
  const tipoCfg = REJUNTE.tipos[tipo];
  if (!tipoCfg) throw new Error("Tipo de rejunte desconhecido.");

  const [c, l] = lerDimensoes(tamanho);
  const kg =
    area *
    consumoRejunte(c, l, juntaMm, tipoCfg.fator) *
    (1 + REJUNTE.margemPerda);

  return {
    kg: Math.max(1, arredondarParaCima(kg)),
    nome: tipoCfg.nome,
    fator: tipoCfg.fator
  };
}

// ---------- Testes automáticos ----------
(function rodarTestes() {
  Object.entries(REGRAS).forEach(([chave, r]) => {
    if (r.confirmado !== true) {
      console.warn(
        `[Calculadora] Regra de espaçador "${chave}" com confirmação ` +
        `\( {r.confirmado === "parcial" ? "PARCIAL" : "PENDENTE"} ( \){r.fonte}).`
      );
    }
  });

  TESTES.forEach(t => {
    const obtido = calcularEspacadores(t.tamanho, t.area);
    if (obtido !== t.esperado) {
      console.error(
        `[Calculadora] TESTE FALHOU: nivelador ${t.tamanho} ${t.area}m² → ` +
        `esperado ${t.esperado}, obtido ${obtido}`
      );
    }
  });

  TESTES_REJUNTE.forEach(t => {
    const obtido = consumoRejunte(t.c, t.l, t.junta, t.fator);
    if (Math.abs(obtido - t.esperado) > 0.02) {
      console.error(
        `[Calculadora] TESTE REJUNTE FALHOU: \( {t.c}x \){t.l} junta ${t.junta}mm fator ${t.fator} → ` +
        `esperado ${t.esperado}, obtido ${obtido.toFixed(3)}`
      );
    }
  });

  TESTES_ARGAMASSA.forEach(t => {
    const obtido = calcularArgamassa(t.tamanho, t.area).sacos;
    if (obtido !== t.sacos) {
      console.error(
        `[Calculadora] TESTE ARGAMASSA FALHOU: ${t.tamanho} ${t.area}m² → ` +
        `esperado ${t.sacos} sacos, obtido ${obtido}`
      );
    }
  });
})();

// =====================================================================
// LEITURA DO FORMULÁRIO E RESULTADO
// =====================================================================

function lerCamposBasicos(prefixo) {
  const area = lerNumero(\( (` \){prefixo}-metragem`).value);
  const tamanho = \( (` \){prefixo}-tamanho`).value;

  if (!Number.isFinite(area) || area <= 0 || area > 10000) {
    alert("Informe uma metragem válida.");
    return null;
  }
  if (!tamanho) {
    alert("Selecione o tamanho do piso.");
    return null;
  }

  return { area, tamanho };
}

function mostrarResultado(grupo, html) {
  const div = \( (`resultado- \){grupo}`);
  div.innerHTML = html;
  div.classList.remove("hidden");
  div.scrollIntoView({ behavior: "smooth", block: "start" });
}

// ---------- Argamassa ----------
function calcularGrupoArgamassa() {
  const dados = lerCamposBasicos("arg");
  if (!dados) return;

  let r;
  try {
    r = calcularArgamassa(dados.tamanho, dados.area);
  } catch (e) {
    alert(e.message);
    return;
  }

  let obs = `* Valores arredondados para cima. Padrão: ${ARGAMASSA.fonte}.`;
  if (r.dupla) {
    obs += " Para este tamanho de peça é recomendada a dupla colagem.";
  }

  const html = `<h2>Argamassa</h2><ul>
    <li>Quantidade:
    <span class="destaque">${r.sacos} saco(s) de ${ARGAMASSA.kgPorSaco} kg</span></li>
  </ul><p class="obs">${obs}</p>`;

  mostrarResultado("argamassa", html);
}

// ---------- Rejunte ----------
function calcularGrupoRejunte() {
  const dados = lerCamposBasicos("rej");
  if (!dados) return;

  const juntaSelect = $("rej-junta");
  const juntaMm = juntaSelect ? lerNumero(juntaSelect.value) : NaN;
  const tipo = $("rej-tipo") ? $("rej-tipo").value : "comum";

  if (!Number.isFinite(juntaMm) || juntaMm <= 0) {
    alert("Selecione o tamanho da junta.");
    return;
  }

  let r;
  try {
    r = calcularRejunte(dados.tamanho, dados.area, juntaMm, tipo);
  } catch (e) {
    alert(e.message);
    return;
  }

  const html = `<h2>Rejunte</h2><ul>
    <li>Tipo: <span class="destaque">${r.nome}</span></li>
    <li>Quantidade:
    <span class="destaque">${r.kg} kg</span></li>
  </ul>
  <p class="obs">* Valores arredondados para cima (inclui margem de perda de ${Math.round(REJUNTE.margemPerda * 100)}%).</p>`;

  mostrarResultado("rejunte", html);
}

// ---------- Espaçadores (sempre nivelador) ----------
function calcularGrupoEspacadores() {
  const dados = lerCamposBasicos("esp");
  if (!dados) return;

  const regra = REGRAS.nivelador;

  let quantidade;
  try {
    quantidade = calcularEspacadores(dados.tamanho, dados.area);
  } catch (e) {
    alert(e.message);
    return;
  }

  const pacotes = sugerirPacotes(quantidade, regra.pacotes);

  const html = `<h2>Espaçadores</h2><ul>
    <li>${regra.nome}:
    <span class="destaque">${quantidade} unidades</span></li>
    <li>→ Sugestão de pacotes:
    <span class="destaque">${textoPacotes(pacotes.contagem)}</span></li>
  </ul>
  <p class="obs">* Valores arredondados para cima.</p>`;

  mostrarResultado("espacador", html);
}

// Chamada pelos botões do HTML
function calcular(grupo) {
  switch (grupo) {
    case "argamassa": return calcularGrupoArgamassa();
    case "rejunte":   return calcularGrupoRejunte();
    case "espacador": return calcularGrupoEspacadores();
    default:
      console.error(`[Calculadora] Grupo desconhecido: "${grupo}".`);
  }
}