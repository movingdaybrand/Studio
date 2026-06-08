/* =========================================================
   MOVING DAY GOLD STANDARD RULES
   Purpose:
   - Apply Invisible Challenge style rules
   - Detect white/transparent logo backgrounds
   - Stage assets like a professional designer
   - Keep internal UI Moving Day branded
========================================================= */

window.MOVING_DAY_STUDIO_SYSTEM = {
  name: "Moving Day Studio Visual System",
  version: "1.0.0",

  layoutRules: {
    logoSystem: "Clean, centered, premium logo cards with deliberate backgrounds.",
    applications: "Always use four square 1080x1080 mockup spaces.",
    typography: "Use uploaded/reference fonts whenever available.",
    downloads: "Only show filled, useful download cards.",
    spacing: "Premium editorial spacing. No cramped cards. No random placeholder clutter."
  },

  assetRules: {
    whiteBackgroundLogo: "Place on white or very light neutral.",
    transparentLogo: "Place on the most legible brand color.",
    whiteLogo: "Place on dark or brand-primary background.",
    darkLogo: "Place on white, cream, or light background.",
    screenshots: "Avoid using screenshots as primary logos unless no better asset exists.",
    svg: "Prioritize SVG for logos.",
    png: "Use transparent PNGs for logo cards and mockups."
  }
};

(function initGoldStandardRules() {
  document.documentElement.classList.add("moving-day-gold-standard");

  window.addEventListener("DOMContentLoaded", () => {
    applyGoldStandardLabels();
    patchExistingAssetImages();
    observeFutureAssetPlacements();
  });
})();

function applyGoldStandardLabels() {
  const replacements = [
    ["Primary Lockup", "Primary Logo"],
    ["Primary Mockup", "Primary Logo"],
    ["Icon — Dark", "Icon Mark"],
    ["Icon — Brand", "Brand Variant"],
    ["Website Header", "Digital Preview"],
    ["Profile Photo", "Profile Image"]
  ];

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);

  const nodes = [];

  while (walker.nextNode()) {
    nodes.push(walker.currentNode);
  }

  nodes.forEach(node => {
    let value = node.nodeValue;

    replacements.forEach(([from, to]) => {
      value = value.replaceAll(from, to);
    });

    node.nodeValue = value;
  });
}

async function detectImageBackground(fileOrDataUrl) {
  return new Promise(resolve => {
    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = function () {
      try {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d", { willReadFrequently: true });

        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;

        ctx.drawImage(img, 0, 0);

        const samplePoints = [
          [0, 0],
          [canvas.width - 1, 0],
          [0, canvas.height - 1],
          [canvas.width - 1, canvas.height - 1],
          [Math.floor(canvas.width / 2), 0],
          [Math.floor(canvas.width / 2), canvas.height - 1],
          [0, Math.floor(canvas.height / 2)],
          [canvas.width - 1, Math.floor(canvas.height / 2)]
        ];

        let whitePixels = 0;
        let transparentPixels = 0;
        let darkPixels = 0;

        for (const [x, y] of samplePoints) {
          const [r, g, b, a] = ctx.getImageData(x, y, 1, 1).data;

          if (a < 20) transparentPixels++;

          if (r > 238 && g > 238 && b > 238 && a > 230) {
            whitePixels++;
          }

          if (r < 35 && g < 35 && b < 35 && a > 230) {
            darkPixels++;
          }
        }

        const hasTransparentBackground = transparentPixels >= 4;
        const hasWhiteBackground = whitePixels >= 5 && !hasTransparentBackground;
        const hasDarkBackground = darkPixels >= 5 && !hasTransparentBackground;

        resolve({
          hasTransparentBackground,
          hasWhiteBackground,
          hasDarkBackground
        });
      } catch (error) {
        resolve({
          hasTransparentBackground: false,
          hasWhiteBackground: false,
          hasDarkBackground: false
        });
      }
    };

    img.onerror = function () {
      resolve({
        hasTransparentBackground: false,
        hasWhiteBackground: false,
        hasDarkBackground: false
      });
    };

    img.src = fileOrDataUrl;
  });
}

function applySmartAssetBackground(slotEl, asset = {}, backgroundInfo = {}) {
  if (!slotEl) return;

  const card =
    slotEl.closest(".mockup") ||
    slotEl.closest(".logo-cell") ||
    slotEl.closest(".logo-card") ||
    slotEl.closest(".image-download-wrap") ||
    slotEl;

  card.classList.remove(
    "asset-on-white",
    "asset-on-light",
    "asset-on-dark",
    "asset-on-brand",
    "asset-transparent"
  );

  const fileName = String(asset.name || asset.alt || slotEl.getAttribute("alt") || "").toLowerCase();

  if (backgroundInfo.hasWhiteBackground) {
    card.classList.add("asset-on-white");
    card.style.setProperty("--asset-stage-bg", "#FFFFFF");
    return;
  }

  if (backgroundInfo.hasTransparentBackground) {
    if (
      fileName.includes("white") ||
      fileName.includes("light") ||
      fileName.includes("reverse") ||
      fileName.includes("reversed")
    ) {
      card.classList.add("asset-on-dark");
      card.style.setProperty("--asset-stage-bg", "var(--client-primary, #1F3D2E)");
      return;
    }

    card.classList.add("asset-transparent");
    card.style.setProperty("--asset-stage-bg", "var(--client-light, #F1ECDF)");
    return;
  }

  if (
    fileName.includes("white") ||
    fileName.includes("light") ||
    fileName.includes("reverse") ||
    fileName.includes("reversed")
  ) {
    card.classList.add("asset-on-dark");
    card.style.setProperty("--asset-stage-bg", "var(--client-primary, #1F3D2E)");
    return;
  }

  if (
    fileName.includes("black") ||
    fileName.includes("dark") ||
    fileName.includes("navy")
  ) {
    card.classList.add("asset-on-light");
    card.style.setProperty("--asset-stage-bg", "var(--client-light, #F1ECDF)");
    return;
  }

  if (backgroundInfo.hasDarkBackground) {
    card.classList.add("asset-on-dark");
    card.style.setProperty("--asset-stage-bg", "var(--client-primary, #1F3D2E)");
    return;
  }

  card.classList.add("asset-on-light");
  card.style.setProperty("--asset-stage-bg", "var(--client-light, #F1ECDF)");
}

function patchExistingAssetImages() {
  const images = document.querySelectorAll(".asset-img, .mockup img, .logo-cell img");

  images.forEach(img => {
    const wrap =
      img.closest(".image-download-wrap") ||
      img.closest(".mockup") ||
      img.closest(".logo-cell");

    if (!wrap || !img.src) return;

    detectImageBackground(img.src).then(info => {
      applySmartAssetBackground(wrap, {
        name: img.alt || img.getAttribute("data-name") || ""
      }, info);
    });
  });
}

function observeFutureAssetPlacements() {
  const observer = new MutationObserver(mutations => {
    mutations.forEach(mutation => {
      mutation.addedNodes.forEach(node => {
        if (!(node instanceof HTMLElement)) return;

        const images = node.matches?.("img")
          ? [node]
          : Array.from(node.querySelectorAll?.("img") || []);

        images.forEach(img => {
          const wrap =
            img.closest(".image-download-wrap") ||
            img.closest(".mockup") ||
            img.closest(".logo-cell");

          if (!wrap || !img.src) return;

          detectImageBackground(img.src).then(info => {
            applySmartAssetBackground(wrap, {
              name: img.alt || img.getAttribute("data-name") || ""
            }, info);
          });
        });
      });
    });
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
}

/* Optional helper your existing app can call after placing an asset */
window.MovingDayApplySmartAssetBackground = function (wrap, asset) {
  if (!wrap || !asset?.data) return;

  detectImageBackground(asset.data).then(info => {
    applySmartAssetBackground(wrap, asset, info);
  });
};
/* =========================================================
   CLIENT FONT ACTIVATION RULE
   Only allow client fonts to affect the guide after upload/set.
========================================================= */

(function manageClientFontActivation() {
  window.addEventListener("DOMContentLoaded", () => {
    updateClientFontState();

    const fontInputs = document.querySelectorAll(
      'input[type="file"][accept*="font"], input[type="file"][name*="font"], input[type="file"][id*="font"]'
    );

    fontInputs.forEach(input => {
      input.addEventListener("change", updateClientFontState);
    });

    const fontNameInputs = document.querySelectorAll(
      '#displayFont, [name="displayFont"], [data-field="displayFont"]'
    );

    fontNameInputs.forEach(input => {
      input.addEventListener("input", updateClientFontState);
      input.addEventListener("change", updateClientFontState);
    });
  });
})();

function updateClientFontState() {
  const uploadedFont = Array.from(document.querySelectorAll('input[type="file"]')).some(input => {
    const id = String(input.id || "").toLowerCase();
    const name = String(input.name || "").toLowerCase();
    const accept = String(input.accept || "").toLowerCase();

    const isFontInput =
      id.includes("font") ||
      name.includes("font") ||
      accept.includes("font") ||
      accept.includes(".otf") ||
      accept.includes(".ttf") ||
      accept.includes(".woff");

    return isFontInput && input.files && input.files.length > 0;
  });

  const displayFontValue = Array.from(
    document.querySelectorAll('#displayFont, [name="displayFont"], [data-field="displayFont"]')
  ).some(input => {
    const value = String(input.value || "").trim();

    return (
      value &&
      !["Instrument Serif", "Geist", "Moving Day", "Default"].includes(value)
    );
  });

  if (uploadedFont || displayFontValue) {
    document.body.classList.add("client-fonts-active");
  } else {
    document.body.classList.remove("client-fonts-active");
  }
}
