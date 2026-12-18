import { loadPaletteData } from "../shared/site.js";

const storageKey = "codawar-converter-image";
const maxCanvasDimension = 1600;
const opaqueAlphaThreshold = 128;
const fileInput = document.querySelector("[data-image-input]");
const sourcePreview = document.querySelector("[data-source-preview]");
const sourceEmpty = document.querySelector("[data-source-empty]");
const resultCanvas = document.querySelector("[data-result-canvas]");
const resultEmpty = document.querySelector("[data-result-empty]");
const downloadLink = document.querySelector("[data-download-result]");
const statusMessage = document.querySelector("[data-converter-status]");
const resizeControls = document.querySelector("[data-resize-controls]");
const widthInput = document.querySelector("[data-image-width]");
const heightInput = document.querySelector("[data-image-height]");
const maintainAspectInput = document.querySelector("[data-maintain-aspect]");
const imageFrames = document.querySelectorAll(".converter-image-frame");
const importButtons = document.querySelectorAll("[data-import-button]");
const changeButton = document.querySelector(".converter-change-button");

if (!fileInput || !sourcePreview || !sourceEmpty || !resultCanvas || !resultEmpty
  || !downloadLink || !statusMessage || !resizeControls || !widthInput || !heightInput
  || !maintainAspectInput || imageFrames.length !== 2 || importButtons.length === 0 || !changeButton) {
  throw new Error("La page du convertisseur est incomplète.");
}

const context = resultCanvas.getContext("2d", { willReadFrequently: true });

if (!context) {
  throw new Error("Impossible de créer le canevas de conversion.");
}

let palette;
let currentImage;
let aspectRatio;
let resizeTimeout;

function showStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.dataset.state = isError ? "error" : "success";
}

function readImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Le fichier sélectionné ne peut pas être ouvert comme image."));
    image.src = dataUrl;
  });
}

function hexToRgb(hex) {
  const value = hex.slice(1);
  return [
    Number.parseInt(value.slice(0, 2), 16),
    Number.parseInt(value.slice(2, 4), 16),
    Number.parseInt(value.slice(4, 6), 16)
  ];
}

function findNearestColor(red, green, blue) {
  let nearest = palette[0];
  let nearestDistance = Number.POSITIVE_INFINITY;

  for (const color of palette) {
    const [paletteRed, paletteGreen, paletteBlue] = color.rgb;
    const distance = (red - paletteRed) ** 2
      + (green - paletteGreen) ** 2
      + (blue - paletteBlue) ** 2;

    if (distance < nearestDistance) {
      nearest = color;
      nearestDistance = distance;
    }
  }

  return nearest.rgb;
}

function convertImage(image, width, height) {
  resultCanvas.width = width;
  resultCanvas.height = height;
  context.clearRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);

  const imageData = context.getImageData(0, 0, width, height);
  const pixels = imageData.data;

  for (let index = 0; index < pixels.length; index += 4) {
    const alphaByte = pixels[index + 3];
    if (alphaByte < opaqueAlphaThreshold) {
      pixels[index + 3] = 0;
      continue;
    }

    [pixels[index], pixels[index + 1], pixels[index + 2]] = findNearestColor(
      pixels[index],
      pixels[index + 1],
      pixels[index + 2]
    );
    pixels[index + 3] = 255;
  }

  context.putImageData(imageData, 0, 0);
  resultCanvas.hidden = false;
  resultEmpty.hidden = true;
  downloadLink.href = resultCanvas.toDataURL("image/png");
  downloadLink.hidden = false;
}

function initializeDimensions(image) {
  const scale = Math.min(1, maxCanvasDimension / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const frameAspectRatio = Math.min(4 / 3, image.naturalWidth / image.naturalHeight);

  currentImage = image;
  aspectRatio = image.naturalWidth / image.naturalHeight;
  imageFrames.forEach(frame => {
    frame.style.setProperty("--converter-frame-ratio", String(frameAspectRatio));
  });
  widthInput.value = String(width);
  heightInput.value = String(height);
  resizeControls.hidden = false;
  convertImage(image, width, height);
}

function resizeImage(changedDimension) {
  if (!currentImage) {
    return;
  }

  let width = Number(widthInput.value);
  let height = Number(heightInput.value);

  if (!Number.isInteger(width) || !Number.isInteger(height)
    || width < 1 || height < 1
    || width > maxCanvasDimension || height > maxCanvasDimension) {
    showStatus("Saisissez une largeur et une hauteur entières entre 1 et 1600 pixels.", true);
    return;
  }

  if (maintainAspectInput.checked) {
    if (changedDimension === "width") {
      height = Math.max(1, Math.round(width / aspectRatio));
      heightInput.value = String(height);
    } else {
      width = Math.max(1, Math.round(height * aspectRatio));
      widthInput.value = String(width);
    }

    if (width > maxCanvasDimension || height > maxCanvasDimension) {
      showStatus("Les dimensions calculées dépassent la limite de 1600 pixels.", true);
      return;
    }
  }

  convertImage(currentImage, width, height);
  showStatus(`Image convertie en ${width} × ${height} pixels.`);
}

async function displayImage(dataUrl, persist = false) {
  const image = await readImage(dataUrl);
  initializeDimensions(image);
  sourcePreview.src = dataUrl;
  sourcePreview.hidden = false;
  sourceEmpty.hidden = true;
  changeButton.hidden = false;

  if (persist) {
    try {
      localStorage.setItem(storageKey, dataUrl);
      showStatus("Image convertie et enregistrée dans le stockage local de ce navigateur.");
    } catch (error) {
      console.error("Impossible d’enregistrer l’image dans le stockage local.", error);
      showStatus(
        "Image convertie, mais impossible de l’enregistrer localement. Choisissez une image plus légère ou libérez de l’espace.",
        true
      );
    }
  }
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("Impossible de lire le fichier sélectionné."));
        return;
      }

      resolve(reader.result);
    };
    reader.onerror = () => reject(reader.error || new Error("Impossible de lire le fichier sélectionné."));
    reader.readAsDataURL(file);
  });
}

importButtons.forEach(button => {
  button.addEventListener("click", () => fileInput.click());
});

widthInput.addEventListener("input", () => {
  clearTimeout(resizeTimeout);
  resizeTimeout = setTimeout(() => resizeImage("width"), 180);
});

heightInput.addEventListener("input", () => {
  clearTimeout(resizeTimeout);
  resizeTimeout = setTimeout(() => resizeImage("height"), 180);
});

widthInput.addEventListener("change", () => {
  clearTimeout(resizeTimeout);
  resizeImage("width");
});

heightInput.addEventListener("change", () => {
  clearTimeout(resizeTimeout);
  resizeImage("height");
});

maintainAspectInput.addEventListener("change", () => resizeImage("width"));

fileInput.addEventListener("change", async () => {
  const [file] = fileInput.files || [];
  if (!file) {
    return;
  }

  if (!["image/png", "image/jpeg", "image/webp", "image/gif", "image/bmp"].includes(file.type)) {
    showStatus("Format non pris en charge. Choisissez un fichier PNG, JPEG, WebP, GIF ou BMP.", true);
    fileInput.value = "";
    return;
  }

  try {
    await displayImage(await readFileAsDataUrl(file), true);
  } catch (error) {
    console.error("Impossible de convertir l’image sélectionnée.", error);
    showStatus(error.message || "Impossible de convertir cette image.", true);
  } finally {
    fileInput.value = "";
  }
});

async function initialize() {
  try {
    const colors = await loadPaletteData();
    if (colors.length === 0 || colors.some(color => !/^#[\da-f]{6}$/i.test(color.hex))) {
      throw new Error("La palette CodaWar ne contient pas de couleurs valides.");
    }
    palette = colors.map(color => ({ ...color, rgb: hexToRgb(color.hex) }));
  } catch (error) {
    console.error("Impossible de charger la palette CodaWar.", error);
    showStatus("Impossible de charger la palette de couleurs. Réessayez plus tard.", true);
    importButtons.forEach(button => {
      button.disabled = true;
    });
    return;
  }

  try {
    const storedImage = localStorage.getItem(storageKey);
    if (storedImage) {
      await displayImage(storedImage);
      showStatus("Image restaurée depuis le stockage local de ce navigateur.");
    }
  } catch (error) {
    console.error("Impossible de restaurer l’image enregistrée.", error);
    showStatus("Impossible de restaurer l’image enregistrée dans le stockage local.", true);
  }
}

initialize();
