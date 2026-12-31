// Mise en forme des augments de la Forge ; les textes sont dans data/RunesCodawars.json.
const numberFormatter = new Intl.NumberFormat("fr-FR", {
  maximumFractionDigits: 2,
});

/** Remplace {champ} par sa valeur dans `values`. */
export function fillText(text, values) {
  return String(text ?? "").replace(/\{(\w+)\}/g, (token, key) => {
    const value = values[key];
    if (typeof value === "number") return numberFormatter.format(value);
    if (typeof value === "boolean") return value ? "Oui" : "Non (immunisés)";
    return value ?? token;
  });
}

export function describeRune(rune) {
  const { effect } = rune;
  const step = effect.increase_per_second ?? effect.increase_per_hit_percent;
  const values = {
    ...effect,
    max_level: rune.max_level,
    steps_to_max: step ? Math.max(...effect.value_by_level) / step : "—",
  };
  return {
    summary: fillText(rune.summary_fr || effect.summary, values),
    explanation: fillText(rune.description_fr || effect.explanation, values),
    mechanics: (
      rune.mechanics_fr || [{ label: "Niveau max", value: "Niv. {max_level}" }]
    ).map(({ label, value }) => ({
      label: fillText(label, values),
      value: fillText(value, values),
    })),
  };
}

export function formatStatValue(val, unit = "") {
  if (val === undefined || val === null) return "—";
  const formatted = numberFormatter.format(val);
  if (unit.includes("multiplier")) return `×${formatted}`;
  if (unit === "number_of_bounces") {
    return `${formatted} rebond${val > 1 ? "s" : ""}`;
  }
  if (unit === "points") {
    return `+${formatted} pt${val > 1 ? "s" : ""}`;
  }
  if (unit === "splash_damage_percent" || unit.startsWith("chance_percent")) {
    return `${formatted} %`;
  }
  return `+${formatted} %`;
}
