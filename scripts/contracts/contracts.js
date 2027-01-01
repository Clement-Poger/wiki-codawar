// Page Contrats : réputation, clients et règles.
import { loadGameData } from "../shared/game-data.js";
import { $, assetUrl, el, fillRows, fillRules, fillStats, format, loadItems, readNumber, showApp } from "../shared/guide.js";
import { loadPlayerData } from "../shared/player-data.js";

const [data, items] = await Promise.all([
  loadGameData("data/contracts.json"),
  loadItems(),
]);

// --- Réputation ---

const getPoints = (level) => (data.reputation.points_step * (level - 1) * level) / 2;

function renderReputation() {
  const level = readNumber($("reputation-level"), 1, data.reputation.max_level);
  const next = data.slots.find((slot) => slot.level > level);
  const isMax = level === data.reputation.max_level;
  fillStats("reputation-stats", [
    ["Points pour l’atteindre", format(getPoints(level)), "Depuis le début de la saison"],
    ["Niveau suivant", isMax ? "—" : `+${format(getPoints(level + 1) - getPoints(level))}`, isMax ? "Niveau maximal" : `Points du niveau ${level} au ${level + 1}`],
    ["Emplacements ouverts", format(data.slots.filter((slot) => slot.level <= level).length),
      next ? `Le ${next.slot}e s’ouvre au niveau ${next.level}` : "Tous sont ouverts"],
  ]);
}
$("reputation-level").max = data.reputation.max_level;
// La page s'ouvre sur le niveau enregistré dans « Mon profil ».
$("reputation-level").value = loadPlayerData().progress.reputationLevel;
$("reputation-level").addEventListener("input", renderReputation);
$("reputation-level").addEventListener("change", (event) => {
  event.target.value = readNumber(event.target, 1, data.reputation.max_level);
});

// --- Clients, récompenses et règles ---

const clientName = (id) => data.clients.find((client) => client.id === id).name;

function createClient({ name, line, frame }) {
  const portrait = el("span", { class: "contract-portrait", "aria-hidden": "true" });
  Object.assign(portrait.style, {
    width: `${frame.width}px`,
    height: `${frame.height}px`,
    backgroundImage: `url("${assetUrl(data.portraits.sheet)}")`,
    backgroundPosition: `-${frame.x}px -${frame.y}px`,
  });
  return el("li", { class: "guide-card contract-client" }, portrait,
    el("div", {}, el("h3", {}, name), el("p", {}, `« ${line} »`)));
}

renderReputation();
$("clients").replaceChildren(...data.clients.map(createClient));
$("sizes").textContent = data.sizes.map(({ id, name }) => `${id} (${name.toLowerCase()})`).join(", ");
$("rewards").textContent = data.rewards.map((reward) => reward.toLowerCase()).join(", ");
fillRows("samples", data.samples.map(({ client, size, item, amount, reward }) =>
  [clientName(client), size, `${format(amount)} × ${items.name(item)}`, reward]));
fillRules("rules", data.rules);
showApp();
