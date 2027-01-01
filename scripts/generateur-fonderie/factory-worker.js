// Calcule l'usine hors de la page, pour qu'elle ne se fige pas.
import { findFactory } from "./factory-search.js";

self.addEventListener("message", ({ data }) => self.postMessage(findFactory(data)));
