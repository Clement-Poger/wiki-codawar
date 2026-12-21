// Apparition en cascade des boîtes lorsqu'elles entrent à l'écran.
const BOXES = ".hub-card,.tower-card,.item-card,.chest-stat-card,.recipe-card,.rune-card,.rune-tile,.color-card,.download-box,.converter-panel,.mold-panel,.wiki-page-intro,.tower-stats>div,.home-roadmap-item,.recipe-machine-section,.items-category-header,.wave-creature-result,.site-footer";

if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const seen = new WeakSet();
  const observer = new IntersectionObserver((entries) => {
    entries.filter((entry) => entry.isIntersecting).forEach((entry, index) => {
      observer.unobserve(entry.target);
      // "translate" et "scale" n'écrasent pas les "transform" déjà présents.
      entry.target.animate(
        [{ opacity: 0, translate: "0 28px", scale: 0.94 }, { opacity: 1, translate: "0 0", scale: 1 }],
        { duration: 480, delay: Math.min(index, 10) * 55, easing: "cubic-bezier(.2,.8,.2,1.2)", fill: "backwards" }
      );
    });
  });
  const watch = () => document.querySelectorAll(BOXES).forEach((box) => {
    if (seen.has(box)) return;
    seen.add(box);
    observer.observe(box);
  });
  new MutationObserver(watch).observe(document.body, { childList: true, subtree: true });
  watch();
}
