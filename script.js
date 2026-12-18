// =====================================================================
// CONFIGURAÇÃO (edite só esta seção)
// =====================================================================

const TAMANHOS = [
  "31x54", "33x57", "35x70", "38x75", "45x45", "53x53",
  "55x55", "56x113", "57x57", "60x120", "61x61", "61x116",
  "74x74", "75x75", "82x82", "84x84", "90x90"
];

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

// ---------- ARGAMASSA ----------
// Fonte: ficha técnica Portobello, Argamassa Colante Máxima Branca (mar/2021).
// Consumo em kg/m² por área da peça. Dupla camada obrigatória acima de 900 cm².
// ATENÇÃO: a ficha NÃO diz quando trocar o dente 8x8x8 pelo 10x10x10.
// O limite abaixo (4000 cm²) é uma suposição editável.
const ARGAMASSA = {
  kgPorSaco: 20,                    // CONFIRMAR a embalagem do seu fornecedor
  duplaCamadaAcimaDeCm2: 900,
  faixas: [
    { ateCm2: 400,      dente: "6x6x6",    unica: [4, 5], dupla: [5, 6] },
    { ateCm2: 4000,     dente: "8x8x8",    unica: [5, 6], dupla: [6, 8] },
    { ateCm2: Infinity, dente: "10x10x10", unica: [6, 8], dupla: [8, 10] }
  ]
};

// ---------- REJUNTE ----------
// kg/m² = (C+L)/(C×L) × espessura × junta × fator   (C, L, espessura, junta em mm)
// Fator 1,8 (Portobello) reproduz a tabela deles; Mapei usa 1,6.
// A fórmula dos fabricantes não inclui perda, por isso há margem à parte.
const REJUNTE = {
  fator: 1.8,
  margemPerda: 0.10,
  juntaMm: 2,                       // usada internamente, não aparece na tela
  espessuraMm: 8
};

// ---------- TESTES (rodam ao carregar; veja o console com F12) ----------
// Espaçadores: valores da calculadora da Cortag.
const TESTES = [
  { tipo: "nivelador", tamanho: "61x61",  area: 1, esperado: 11 },
  { tipo: "nivelador", tamanho: "75x75",  area: 1, esperado: 8 },
  { tipo: "nivelador", tamanho: "90x90",  area: 1, esperado: 8 },
  { tipo: "nivelador", tamanho: "60x120", area: 1, esperado: 7 }
  // Adicione aqui outros tamanhos conferidos na Cortag (ex.: 82x82, 56x113).
];

// Rejunte: valores da tabela de consumo da Portobello (peça de 8 mm)
const TESTES_REJUNTE = [
  { c: 7.5, l: 7.5, junta: 1, esperado: 0.38 },
  { c: 7.5, l: 7.5, junta: 2, esperado: 0.77 },
  { c: 7.5, l: 7.5, junta: 3, esperado: 1.15 },
  { c: 10,  l: 10,  junta: 1, esperado: 0.29 },
  { c: 10,  l: 10,  junta: 3, esperado: 0.86 }
];

// Argamassa: confere a lógica de faixas (60x120, 10 m² → 10 kg/m² máx → 100 kg)
const TESTES_ARGAMASSA = [
  { tamanho: "60x120", area: 10, sacos: 5 },
  { tamanho: "45x45",  area: 10, sacos: 4 }
];

// =====================================================================
// FUNÇÕES
// =====================================================================

// Monta o select de tamanhos a partir da lista
(function montarTamanhos() {
  const select = document.getElementById("tamanho");
  TAMANHOS.forEach(t => {
    const opt = document.createElement("option");
    opt.value = t;
    opt.textContent = t + " cm";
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
// Quantidade por peça: exceção por tamanho, ou base + extra por lado grande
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

// Cerâmica boleada usa cruzeta; os demais usam nivelador
function escolherEspacador(tipo, acabamento) {
  return tipo === "ceramica" && acabamento === "boleado"
    ? "cruzeta"
    : "nivelador";
}

// ---------- Argamassa ----------
// Retorna o número de sacos (pelo limite superior da faixa, para não faltar)
function calcularArgamassa(tamanho, area) {
  const [c, l] = lerDimensoes(tamanho);
  const areaPecaCm2 = c * l;

  const faixa = ARGAMASSA.faixas.find(f => areaPecaCm2 < f.ateCm2);
  const dupla = areaPecaCm2 > ARGAMASSA.duplaCamadaAcimaDeCm2;
  const maxKgM2 = (dupla ? faixa.dupla : faixa.unica)[1];

  return {
    sacos: arredondarParaCima((area * maxKgM2) / ARGAMASSA.kgPorSaco)
  };
}

// ---------- Rejunte ----------
// c, l em cm; espessura e junta em mm. Retorna kg/m² sem perda.
function consumoRejunte(c, l, junta = REJUNTE.juntaMm, espessura = REJUNTE.espessuraMm) {
  const cMm = c * 10;
  const lMm = l * 10;
  return ((cMm + lMm) / (cMm * lMm)) * espessura * junta * REJUNTE.fator;
}

// Rejunte em kg inteiros, arredondado para cima
function calcularRejunte(tamanho, area) {
  const [c, l] = lerDimensoes(tamanho);
  const kg = area * consumoRejunte(c, l) * (1 + REJUNTE.margemPerda);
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

// Mostra ou esconde o acabamento conforme o tipo de piso
document.getElementById("tipo").addEventListener("change", function () {
  const campo = document.getElementById("campo-acabamento");
  const acabamento = document.getElementById("acabamento");

  if (this.value === "ceramica") {
    campo.classList.remove("hidden");
  } else {
    campo.classList.add("hidden");
    acabamento.value = "";
  }
});

function calcular() {
  const area = lerNumero(document.getElementById("metragem").value);
  const tamanho = document.getElementById("tamanho").value;
  const tipo = document.getElementById("tipo").value;
  const acabamento = document.getElementById("acabamento").value;

  // Validações
  if (!Number.isFinite(area) || area <= 0 || area > 10000) {
    alert("Informe uma metragem válida.");
    return;
  }
  if (!tamanho) {
    alert("Selecione o tamanho do piso.");
    return;
  }
  if (!tipo) {
    alert("Selecione o tipo de piso.");
    return;
  }
  if (tipo === "ceramica" && !acabamento) {
    alert("Selecione o acabamento da cerâmica.");
    return;
  }

  const tipoEspacador = escolherEspacador(tipo, acabamento);
  const regra = REGRAS[tipoEspacador];

  let espacadores, argamassa, rejunteKg;
  try {
    espacadores = calcularEspacadores(tipoEspacador, tamanho, area);
    argamassa = calcularArgamassa(tamanho, area).sacos;
    rejunteKg = calcularRejunte(tamanho, area);
  } catch (e) {
    alert(e.message);
    return;
  }

  const pacotes = sugerirPacotes(espacadores, regra.pacotes);

  let html = "<h2>Resultado</h2><ul>";

  html += `
    <li>Argamassa:
    <span class="destaque">${argamassa} saco(s)</span></li>

    <li>Rejunte:
    <span class="destaque">${rejunteKg} kg</span></li>

    <li>${regra.nome}:
    <span class="destaque">${espacadores} unidades</span></li>

    <li>→ Sugestão de pacotes:
    <span class="destaque">${textoPacotes(pacotes.contagem)}</span></li>
  </ul>

  <p class="obs">* Valores arredondados para cima.</p>
  `;

  const resultadoDiv = document.getElementById("resultado");
  resultadoDiv.innerHTML = html;
  resultadoDiv.classList.remove("hidden");

  // Rola a tela suavemente até o resultado
  resultadoDiv.scrollIntoView({ behavior: "smooth", block: "start" });
}