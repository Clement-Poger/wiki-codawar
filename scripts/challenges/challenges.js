// Page Défis : ce qu'il faut faire, ce que ça rapporte, et les autres façons d'avoir des tokens.
import { loadGameData } from "../shared/game-data.js";
import { $, coin, createFold, el, fillRows, fillRules, format, media, showApp } from "../shared/guide.js";

const data = await loadGameData("data/challenges.json");
const TROPHY = "assets/img/Alliances/coupe.svg";

/** Prix en bits des « count » premiers tokens de la semaine. */
function getExchangePrice(count) {
  const { first_price: first, growth_percent: growth } = data.exchange;
  let total = 0;
  for (let index = 0; index < count; index += 1) total += first * (1 + growth / 100) ** index;
  return Math.round(total);
}

const describe = ({ label, single_label: single }, goal) =>
  goal === 1 && single ? single : label.replace("{goal}", format(goal));

const createQuest = (image, title, tokens, notes, isSeries = false) =>
  el("li", { class: `guide-card guide-tile${isSeries ? " is-series" : ""}` }, media(image),
    el("div", {}, el("h3", {}, title), coin("token", `${format(tokens)} tokens`),
      ...notes.filter(Boolean).map((note) => el("p", {}, note))));

function createRhythm({ id, title, drawn, tokens, series_bonus: bonus, reset, challenges }) {
  return el("section", { class: "guide-quests", "aria-labelledby": `${id}-title` },
    el("h3", { id: `${id}-title`, class: "guide-quests-title" }, title),
    el("p", {}, `${drawn} défis tirés parmi ${challenges.length}. ${reset}`),
    el("p", { class: "guide-value" }, `Jusqu’à ${drawn * tokens + bonus} tokens`),
    el("ul", {},
      createQuest(TROPHY, "Série complète", bonus, [`En plus, si vous réclamez les ${drawn} défis.`], true),
      ...challenges.map((challenge) =>
        createQuest(challenge.image, describe(challenge, challenge.goal), tokens, [
          challenge.first_season_goal && `Première saison : ${format(challenge.first_season_goal)}`,
          challenge.note && `${challenge.note}.`,
        ]))));
}

$("rhythms").replaceChildren(...data.rhythms.map(createRhythm));
$("ranking").replaceChildren(...data.ranking.map(({ label, tokens }) => createQuest(TROPHY, label, tokens, [])));

const { weekly_limit: limit } = data.exchange;
$("exchange").append(createFold({
  image: "assets/img/Alliances/bits.png",
  title: "Acheter des tokens avec des bits",
  text: `${limit} par semaine au maximum. Chacun coûte ${data.exchange.growth_percent} % de plus que le précédent.`,
  value: el("span", { class: "guide-fold-value" }, el("b", {}, `≈ ${format(getExchangePrice(limit))} bits les ${limit}`)),
}, el("div", { class: "guide-table-wrap" },
  el("table", { class: "guide-table" },
    el("thead", {}, el("tr", {}, ...["Token de la semaine", "Prix", "Total"].map((name) => el("th", { scope: "col" }, name)))),
    el("tbody", { id: "exchange-rows" })))));
fillRows("exchange-rows", Array.from({ length: limit }, (_, index) =>
  [`${index + 1}`, coin("bit", `≈ ${format(getExchangePrice(index + 1) - getExchangePrice(index))}`), coin("bit", `≈ ${format(getExchangePrice(index + 1))}`)]));
fillRules("rules", data.rules);
showApp();
