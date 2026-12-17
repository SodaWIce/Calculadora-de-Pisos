// ===== LISTA DE TAMANHOS (edite só aqui) =====
const TAMANHOS = [
  "31x54", "33x57", "35x70", "38x75", "45x45", "53x53",
  "55x55", "56x113", "57x57", "60x120", "61x61", "61x116",
  "74x74", "75x75", "82x82", "84x84", "90x90"
];

// Monta o select de tamanhos a partir da lista
(function montarTamanhos() {
  const select = document.getElementById("tamanho");
  TAMANHOS.forEach(t => {
    const opt = document.createElement("option");
    opt.value = t;
    opt.textContent = t.replace("x", "x") + " cm";
    select.appendChild(opt);
  });
})();

// Calcula automaticamente os espaçadores conforme o tamanho do piso
function getFator(tamanho) {
  const dimensoes = tamanho.split("x").map(Number);

  if (
    dimensoes.length !== 2 ||
    dimensoes.some(n => !Number.isFinite(n) || n <= 0)
  ) {
    throw new Error("Dimensões do piso inválidas.");
  }

  const areaPeca = (dimensoes[0] / 100) * (dimensoes[1] / 100);

  // 4 espaçadores por peça + 10% de margem
  return (1 / areaPeca) * 4 * 1.10;
}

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
  const area = parseFloat(document.getElementById("metragem").value);
  const tamanho = document.getElementById("tamanho").value;
  const tipo = document.getElementById("tipo").value;
  const acabamento = document.getElementById("acabamento").value;

  // Validações
  if (!Number.isFinite(area) || area <= 0) {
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

  // ===== ESPAÇADORES =====
  let fator;
  try {
    fator = getFator(tamanho);
  } catch (e) {
    alert(e.message);
    return;
  }
  const espacadores = Math.ceil(area * fator);

  // ===== REJUNTE =====
  const rejunteKg = Math.ceil(area / 4);

  let html = "<h2>Resultado</h2><ul>";

  // ===== ARGAMASSA =====
  if (tipo === "porcelanato") {
    const argamassa = Math.ceil(area / 3);

    html += `
      <li>Argamassa necessária:
      <span class="destaque">${argamassa} saco(s)</span>
      (1 a cada 3 m²)</li>
    `;
  } else {
    const gratis = Math.ceil(area / 4);
    const totalNecessario = Math.ceil(area / 3);
    const adicionais = Math.max(0, totalNecessario - gratis);

    html += `
      <li>Argamassa AC1 grátis:
      <span class="destaque">${gratis} saco(s)</span>
      (1 a cada 4 m²)</li>

      <li>Argamassa adicional necessária:
      <span class="destaque">${adicionais} saco(s)</span></li>
    `;
  }

  // ===== REJUNTE =====
  html += `
    <li>Rejunte:
    <span class="destaque">${rejunteKg} kg</span>
    (1 kg a cada 4 m²)</li>
  `;

  // ===== ESPAÇADORES =====
  if (tipo === "ceramica" && acabamento === "boleado") {
    const pacotes100 = Math.ceil(espacadores / 100);

    html += `
      <li>Espaçador Cruzeta:
      <span class="destaque">${espacadores} unidades</span></li>

      <li>→ Pacotes de 100:
      <span class="destaque">${pacotes100} pacote(s)</span></li>
    `;
  } else {
    let pacotes100 = Math.floor(espacadores / 100);
    let resto = espacadores % 100;
    let pacotes50 = resto > 0 ? Math.ceil(resto / 50) : 0;

    if (pacotes50 === 2) {
      pacotes100++;
      pacotes50 = 0;
    }

    html += `
      <li>Espaçador Nivelador:
      <span class="destaque">${espacadores} unidades</span></li>

      <li>→ Sugestão de pacotes:
    `;

    if (pacotes100 > 0) html += `${pacotes100} × 100`;
    if (pacotes100 > 0 && pacotes50 > 0) html += " + ";
    if (pacotes50 > 0) html += `${pacotes50} × 50`;

    html += "</li>";
  }

  html += "</ul>";

  html += `
    <p class="obs">
      * Os espaçadores incluem 10% de margem de perda,
      considerando 4 espaçadores por peça.<br>
      * Valores arredondados para cima.
    </p>
  `;

  const resultadoDiv = document.getElementById("resultado");
  resultadoDiv.innerHTML = html;
  resultadoDiv.classList.remove("hidden");
}