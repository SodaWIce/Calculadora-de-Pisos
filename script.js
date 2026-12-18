// =====================================================================
// CONFIGURAÇÃO (edite só esta seção)
// =====================================================================

const TAMANHOS = [
  "31x54", "33x57", "35x70", "38x75", "45x45", "53x53",
  "55x55", "56x113", "57x57", "60x120", "61x61", "61x116",
  "74x74", "75x75", "82x82", "84x84", "90x90"
];

// Juntas disponíveis (mm) — usadas no select de rejunte
const JUNTAS_MM = [1, 2, 3, 4, 5, 6, 8, 10];

// ---------- ESPAÇADORES ----------
// Quantidade por peça = base + (extraPorLado para cada lado acima de extraAcimaDeCm).
// porTamanho: exceções por tamanho, ex.: { "60x120": 5 } (substitui o cálculo).
//
// Nivelador: calibrado com a calculadora da Cortag (1 m²):
//   61x61 = 11 | 75x75 = 8 | 90x90 = 8 | 60x120 = 7  (sem margem de perda)
// O limite de 80 cm é uma escolha segura: o dado da Cortag só prova que 75 não
// ganha espaçador extra e que 90 ganha. Confirme 82x82 e 84x84 com a Cortag.
//
// Cruzeta: sem dado de fabricante ainda (4 por peça + 10%).
const REGRAS = {
  nivelador: {
    nome: "Espaçador Nivelador",
    fonte: "Cortag (calculadora de materiais), 4 tamanhos conferidos",
    confirmado: "parcial",            // mude para true após conferir os demais tamanhos
    margemPerda: 0,                   // a Cortag não aplica margem; ex.: 0.05 para 5%
    pacotes: [100, 50],               // embalagens que a SUA loja vende
    porPeca: {
      base: 4,
      extraAcimaDeCm: 80,
      extraPorLado: 1,
      porTamanho: {}
    }
  },
  cruzeta: {
    nome: "Espaçador Cruzeta",
    fonte: "Regra de mercado (4 por peça). Conferir com fabricante.",
    confirmado: false,
    margemPerda: 0.10,
    pacotes: [100],
    porPeca: {
      base: 4,
      extraAcimaDeCm: Infinity,
      extraPorLado: 0,
      porTamanho: {}
    }
  }
};

// ---------- ARGAMASSA (padrão Quartzolit AC1) ----------
// Fonte: ficha técnica / especificações Quartzolit Cimentcola Interno AC1
// Consumo oficial:
//   até 400 cm²   → ± 4,0 kg/m²
//   400 a 900 cm² → ± 4,5 kg/m²
//   > 900 cm²     → ± 7,5 kg/m²  (dupla colagem)
// Embalagem padrão: saco de 20 kg
const ARGAMASSA = {
  kgPorSaco: 20,
  fonte: "Quartzolit AC1 (Cimentcola Interno)",
  // Dupla colagem obrigatória acima de 900 cm² (norma / ficha)
  duplaCamadaAcimaDeCm2: 900,
  faixas: [
    { ateCm2: 400,      kgM2: 4.0 },
    { ateCm2: 900,      kgM2: 4.5 },
    { ateCm2: Infinity, kgM2: 7.5 }
  ]
};

// ---------- REJUNTE ----------
// kg/m² = (C+L)/(C×L) × espessura × junta × fator   (C, L, espessura, junta em mm)
// Fator 1,8 (Portobello) reproduz a tabela deles; Mapei usa 1,6.
// A fórmula dos fabricantes não inclui perda, por isso há margem à parte.
// Espessura padrão da peça: 8 mm (ajustável)
const REJUNTE = {
  fator: 1.8,
  margemPerda: 0.10,
  espessuraMm: 8
};

// ---------- TESTES (rodam ao carregar; veja o console com F12) ----------
const TESTES = [
  { tipo: "nivelador", tamanho: "61x61",  area: 1, esperado: 11 },
  { tipo: "nivelador", tamanho: "75x75",  area: 1, esperado: 8 },
  { tipo: "nivelador", tamanho: "90x90",  area: 1, esperado: 8 },
  { tipo: "nivelador", tamanho: "60x120", area: 1, esperado: 7 }
];

// Rejunte: valores da tabela de consumo da Portobello (peça de 8 mm)
const TESTES_REJUNTE = [
  { c: 7.5, l: 7.5, junta: 1, esperado: 0.38 },
  { c: 7.5, l: 7.5, junta: 2, esperado: 0.77 },
  { c: 7.5, l: 7.5, junta: 3, esperado: 1.15 },
  { c: 10,  l: 10,  junta: 1, esperado: 0.29 },
  { c: 10,  l: 10,  junta: 3, esperado: 0.86 }
];

// Argamassa Quartzolit AC1
// 60x120 = 7200 cm² → 7,5 kg/m² → 10 m² = 75 kg → 4 sacos (20 kg)
// 45x45  = 2025 cm² → 7,5 kg/m² → 10 m² = 75 kg → 4 sacos
// 31x54  = 1674 cm² → 7,5 kg/m² → 10 m² = 75 kg → 4 sacos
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

// Monta os selects de tamanho do piso (argamassa, rejunte e espaçador)
(function montarTamanhos() {
  ["arg", "esp", "rej"].forEach(prefixo => {
    const select = $(`${prefixo}-tamanho`);
    if (!select) return;
    TAMANHOS.forEach(t => {
      const opt = document.createElement("option");
      opt.value = t;
      opt.textContent = t + " cm";
      select.appendChild(opt);
    });
  });
})();

// Monta o select de tamanho da junta (só rejunte)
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

// Fecha o menu (tira o foco) assim que uma opção é selecionada
document.querySelectorAll("select").forEach(sel => {
  sel.addEventListener("change", function () {
    this.blur();
  });
});

// Aceita "12,5" e "12.5"
function lerNumero(texto) {
  const n = parseFloat(String(texto).trim().replace(",", "."));
  return Number.isFinite(n) ? n : NaN;
}

// Evita que ruído de ponto flutuante gere +1 unidade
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

// ---------- Espaçadores ----------
function espacadoresPorPeca(regra, tamanho) {
  const exc = regra.porPeca.porTamanho[tamanho];
  if (exc !== undefined) return exc;

  const [c, l] = lerDimensoes(tamanho);
  const { base, extraAcimaDeCm, extraPorLado } = regra.porPeca;
  const ladosGrandes = [c, l].filter(lado => lado > extraAcimaDeCm).length;
  return base + ladosGrandes * extraPorLado;
}

function calcularEspacadores(tipoEspacador, tamanho, area) {
  const regra = REGRAS[tipoEspacador];
  if (!regra) throw new Error("Tipo de espaçador desconhecido.");

  const [largura, altura] = lerDimensoes(tamanho);
  const areaPeca = (largura / 100) * (altura / 100);
  const pecas = area / areaPeca;

  const porPeca = espacadoresPorPeca(regra, tamanho);
  return arredondarParaCima(pecas * porPeca * (1 + regra.margemPerda));
}

// Menor combinação de pacotes que cobre a quantidade
// (mínimo de sobra, depois mínimo de pacotes).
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

// ---------- Argamassa (Quartzolit AC1) ----------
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
// c, l em cm; espessura e junta em mm. Retorna kg/m² sem perda.
function consumoRejunte(
  c, l,
  junta,
  espessura = REJUNTE.espessuraMm,
  fator = REJUNTE.fator
) {
  const cMm = c * 10;
  const lMm = l * 10;
  return ((cMm + lMm) / (cMm * lMm)) * espessura * junta * fator;
}

// Rejunte em kg inteiros, arredondado para cima
function calcularRejunte(tamanho, area, juntaMm) {
  const [c, l] = lerDimensoes(tamanho);
  const kg =
    area *
    consumoRejunte(c, l, juntaMm) *
    (1 + REJUNTE.margemPerda);
  return Math.max(1, arredondarParaCima(kg));
}

// ---------- Testes automáticos (console) ----------
(function rodarTestes() {
  Object.entries(REGRAS).forEach(([chave, r]) => {
    if (r.confirmado !== true) {
      console.warn(
        `[Calculadora] Regra de espaçador "${chave}" com confirmação ` +
        `${r.confirmado === "parcial" ? "PARCIAL" : "PENDENTE"} (${r.fonte}).`
      );
    }
  });

  TESTES.forEach(t => {
    const obtido = calcularEspacadores(t.tipo, t.tamanho, t.area);
    if (obtido !== t.esperado) {
      console.error(
        `[Calculadora] TESTE FALHOU: ${t.tipo} ${t.tamanho} ${t.area}m² → ` +
        `esperado ${t.esperado}, obtido ${obtido}`
      );
    }
  });

  TESTES_REJUNTE.forEach(t => {
    const obtido = consumoRejunte(t.c, t.l, t.junta, 8);
    if (Math.abs(obtido - t.esperado) > 0.01) {
      console.error(
        `[Calculadora] TESTE REJUNTE FALHOU: ${t.c}x${t.l} junta ${t.junta}mm → ` +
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

// Lê e valida metragem e tamanho. Retorna null se algo estiver errado.
function lerCamposBasicos(prefixo) {
  const area = lerNumero($(`${prefixo}-metragem`).value);
  const tamanho = $(`${prefixo}-tamanho`).value;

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
  const div = $(`resultado-${grupo}`);
  div.innerHTML = html;
  div.classList.remove("hidden");
  div.scrollIntoView({ behavior: "smooth", block: "start" });
}

// ---------- Argamassas (Quartzolit AC1) ----------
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

  let html = `<h2>Argamassa</h2><ul>
    <li>Quantidade:
    <span class="destaque">${r.sacos} saco(s) de ${ARGAMASSA.kgPorSaco} kg</span></li>
  </ul><p class="obs">${obs}</p>`;

  mostrarResultado("argamassa", html);
}

// ---------- Rejuntes ----------
function calcularGrupoRejunte() {
  const dados = lerCamposBasicos("rej");
  if (!dados) return;

  const juntaSelect = $("rej-junta");
  const juntaMm = juntaSelect ? lerNumero(juntaSelect.value) : NaN;

  if (!Number.isFinite(juntaMm) || juntaMm <= 0) {
    alert("Selecione o tamanho da junta.");
    return;
  }

  let kg;
  try {
    kg = calcularRejunte(dados.tamanho, dados.area, juntaMm);
  } catch (e) {
    alert(e.message);
    return;
  }

  const html = `<h2>Rejunte</h2><ul>
    <li>Quantidade:
    <span class="destaque">${kg} kg</span></li>
  </ul><p class="obs">* Valores arredondados para cima (inclui margem de perda de ${Math.round(REJUNTE.margemPerda * 100)}%).</p>`;

  mostrarResultado("rejunte", html);
}

// ---------- Espaçadores ----------
function calcularGrupoEspacadores() {
  const dados = lerCamposBasicos("esp");
  if (!dados) return;

  const tipoEspacador = $("esp-tipo").value;
  const regra = REGRAS[tipoEspacador];
  if (!regra) {
    alert("Selecione o tipo de espaçador.");
    return;
  }

  let quantidade;
  try {
    quantidade = calcularEspacadores(tipoEspacador, dados.tamanho, dados.area);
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

// Chamada pelos botões do HTML: calcular('argamassa' | 'rejunte' | 'espacador')
function calcular(grupo) {
  switch (grupo) {
    case "argamassa": return calcularGrupoArgamassa();
    case "rejunte":   return calcularGrupoRejunte();
    case "espacador": return calcularGrupoEspacadores();
    default:
      console.error(`[Calculadora] Grupo desconhecido: "${grupo}".`);
  }
}
