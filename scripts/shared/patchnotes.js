// Affiche les mises à jour de data/patchnotes.json, sur l'accueil et sur la page Patch notes.
import { resolveSiteAsset } from "./site.js";

const dateFormatter = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" });
const formatDate = (date) => dateFormatter.format(new Date(date));

const create = (tag, className, text) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
};

function createEntry(entry, types) {
  const item = create("li", "patch-entry");
  const body = create("div", "patch-entry-body");
  const title = create("h4");
  if (entry.link) {
    const link = create("a", "", entry.title);
    link.href = resolveSiteAsset(entry.link);
    const arrow = create("span", "icon icon-arrow-right");
    arrow.setAttribute("aria-hidden", "true");
    link.append(arrow);
    title.append(link);
  } else {
    title.textContent = entry.title;
  }
  body.append(title, create("p", "", entry.text));
  const tag = create("span", "patch-tag", types[entry.type]);
  tag.dataset.type = entry.type;
  item.append(tag, body);
  return item;
}

/** type : n'affiche que ce genre de changement. Renvoie null s'il n'y en a aucun. */
export function createRelease(release, types, type = "all") {
  const entries = release.entries.filter((entry) => type === "all" || entry.type === type);
  if (!entries.length) return null;
  const article = create("article", "patch-release");
  const header = create("header", "patch-release-head");
  const time = create("time", "", formatDate(release.date));
  time.dateTime = release.date;
  header.append(create("h3", "", release.title), time);
  const list = create("ul", "patch-entries");
  list.append(...entries.map((entry) => createEntry(entry, types)));
  article.append(header, list);
  return article;
}
