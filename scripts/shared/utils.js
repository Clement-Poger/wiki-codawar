const durationFormatters = new Map();

export function normalizeKey(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function formatSlugName(slug) {
  return String(slug ?? "")
    .replace(/[-_]+/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function getInitials(name, { stripParentheses = true } = {}) {
  let value = String(name ?? "").trim();
  if (stripParentheses) value = value.replace(/[()]/g, " ");
  const words = value.split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function formatDuration(seconds, maximumFractionDigits = 2) {
  const value = Number(seconds);
  if (!Number.isFinite(value) || value <= 0) return "";
  let formatter = durationFormatters.get(maximumFractionDigits);
  if (!formatter) {
    formatter = new Intl.NumberFormat("fr-FR", { maximumFractionDigits });
    durationFormatters.set(maximumFractionDigits, formatter);
  }
  return `${formatter.format(value)} s`;
}

export async function fetchJsonSafe(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

export function buildBugDetailUrl(bugId) {
  if (!bugId) return resolveSiteAsset("wiki/tower-defense/bugs/index.html");
  return `${resolveSiteAsset("wiki/tower-defense/bug-detail/index.html")}?id=${encodeURIComponent(bugId)}`;
}

export function buildBigItemImageUrl(fileName) {
  if (!fileName) return "";
  return resolveSiteAsset(`assets/img/Machine/Asset_items/Asset_big_item/${encodeURIComponent(fileName)}`);
}
import { resolveSiteAsset } from "./site.js";

