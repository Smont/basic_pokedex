// --- TRADUTOR USANDO MyMemory (API aberta e estável) ---
async function traduzir(text) {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
    text
  )}&langpair=en|pt`;

  try {
    const res = await fetch(url);
    const data = await res.json();

    // MyMemory sempre retorna isso
    return data.responseData.translatedText || text;
  } catch (err) {
    console.error("Erro ao traduzir:", err);
    return text; // fallback
  }
}

// --- POKEAPI ---
async function buscarPokemon(name) {
  const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${name.toLowerCase()}`);
  if (!res.ok) throw new Error("Pokémon não encontrado!");
  return res.json();
}

async function buscarDescricao(id) {
  const res = await fetch(`https://pokeapi.co/api/v2/pokemon-species/${id}`);
  const data = await res.json();

  const entryEN = data.flavor_text_entries.find(f => f.language.name === "en");

  return entryEN
    ? entryEN.flavor_text.replace(/[\n\f]/g, " ")
    : "No description available.";
}

// --- ORQUESTRAÇÃO ---
async function buscar() {
  const nomeInput = document.getElementById("pokemonInput");
  if (!nomeInput) return;
  const nome = nomeInput.value.trim();
  const resultDiv = document.getElementById("result");

  if (!nome) {
    if (resultDiv) resultDiv.textContent = "Digite o nome ou ID do Pokémon!";
    return;
  }

  if (resultDiv) resultDiv.textContent = "Buscando Pokémon e traduzindo conteúdo...";

  try {
    const pokemon = await buscarPokemon(nome);
    const descricaoEN = await buscarDescricao(pokemon.id);

    const habilidadesEN = pokemon.abilities.map(a => a.ability.name);
    const statsEN = pokemon.stats.map(s => `${s.stat.name}: ${s.base_stat}`);

    // Traduz tudo paralelamente
    const [descricaoPT, habilidadesPT, statsPT] = await Promise.all([
      traduzir(descricaoEN),
      Promise.all(habilidadesEN.map(traduzir)),
      Promise.all(statsEN.map(traduzir))
    ]);

    // Gera as listas usando forEach
    let habilidadesHTML = '';
    habilidadesPT.forEach(hab => {
      habilidadesHTML += `<li>${hab}</li>`;
    });

    let statsHTML = '';
    statsPT.forEach(stat => {
      statsHTML += `<li>${stat}</li>`;
    });

    const resultadoHTML = `
      <h1>${pokemon.name} - #${pokemon.id}</h1><br>
      <div class="pokemon-card">
        <img src="${pokemon.sprites.front_default}" alt="sprite" class="sprite">
        <div class="info-box">
        <h3>Descrição: </h3>
        <p> ${descricaoPT} </p>
        <h3> Habilidades:</h3>
        <ul>
          ${habilidadesHTML}
        </ul>
        <h3>Stats:</h3>
        <ul>
          ${statsHTML}
        </ul>
        </div>
      </div>
    `;

    // Se estiver na index.html, salva no localStorage e redireciona para result.html
    if (window.location.pathname.endsWith("index.html") || window.location.pathname.endsWith("/")) {
      localStorage.setItem('resultadoPokemon', resultadoHTML);
      window.location.href = 'result.html';
    } else if (resultDiv) {
      // Se já está na result.html, só mostra o resultado
      resultDiv.innerHTML = resultadoHTML;
      localStorage.setItem('resultadoPokemon', resultadoHTML);
    }
  } catch (err) {
    if (resultDiv) resultDiv.textContent = "Erro: " + err.message;
  }
}
