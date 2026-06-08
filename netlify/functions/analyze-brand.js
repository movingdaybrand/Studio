exports.handler = async function handler(event) {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json"
  };

  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ ok: true })
    };
  }

  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({
        error: "Method not allowed. Use POST from the Moving Day Auto-Builder."
      })
    };
  }

  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: "Missing OPENAI_API_KEY environment variable."
      })
    };
  }

  let payload;

  try {
    payload = JSON.parse(event.body || "{}");
  } catch (error) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: "Invalid JSON body." })
    };
  }

  const assets = Array.isArray(payload.assets) ? payload.assets : [];
  const project = payload.project || {};
  const colors = Array.isArray(payload.colors) ? payload.colors : [];

  const textAssetSummary = assets.map((asset, index) => ({
    index,
    slot: asset.slot || "library",
    label: asset.label || "",
    name: asset.name || "Untitled file",
    type: asset.type || "unknown",
    ext: asset.ext || "",
    size: asset.size || 0,
    width: asset.width || null,
    height: asset.height || null,
    aspectRatio:
      asset.width && asset.height
        ? Number((asset.width / asset.height).toFixed(3))
        : null,
    qualityScore: asset.qualityScore || null,
    transparency: asset.transparency || null,
    detectedBackground: asset.detectedBackground || null,
    dominantColors: asset.dominantColors || null,
    notes: asset.notes || ""
  }));

  const imageInputs = assets
    .filter(
      asset =>
        String(asset.type || "").startsWith("image/") &&
        asset.data &&
        String(asset.data).startsWith("data:image")
    )
    .slice(0, 10)
    .map(asset => ({
      type: "input_image",
      image_url: asset.data
    }));

  const instruction = `You are the Moving Day Brand Guide Auto-Builder.

You are acting as a senior brand identity designer, production designer, and client handoff specialist.

Your job is to transform messy, inconsistent, or incomplete uploaded brand files into a polished, customer-facing brand identity guide.

The uploaded files are raw materials, not final layout decisions.

Do not simply place files into available slots. Analyze the assets first, choose the strongest files, reject weak or redundant files, create clean design recommendations, and organize everything into a premium brand guide that a business owner would be proud to share.

The final guide should feel like:
- a high-end SaaS product
- a professional brand identity presentation
- a clean client deliverable
- an organized file handoff system

The Invisible Challenge guide is the quality benchmark:
- premium editorial spacing
- strong hero section
- clean logo staging
- polished color system
- refined typography
- four square real-world application cards
- clear usage rules
- organized download cards
- customer-facing language
- no messy upload placeholders

Return ONLY valid JSON with this exact top-level shape:

{
  "suggestions": {
    "clientName": "string",
    "category": "string",
    "tagline": "string",
    "brandSummary": "short customer-facing paragraph explaining the brand system",

    "primaryLogo": "exact filename or empty string",
    "secondaryLogo": "exact filename or empty string",
    "iconMark": "exact filename or empty string",
    "iconVariant": "exact filename or empty string",
    "profileImage": "exact filename or empty string",
    "websiteHeader": "exact filename or empty string",
    "businessCard": "exact filename or empty string",
    "socialPost": "exact filename or empty string",

    "colors": ["#HEX", "#HEX", "#HEX", "#HEX", "#HEX"],
    "colorRoles": {
      "primary": "#HEX",
      "secondary": "#HEX",
      "accent": "#HEX",
      "background": "#HEX",
      "text": "#HEX"
    },

    "displayFont": "string",
    "bodyFont": "string",
    "typeDirection": "short explanation of typography style and usage",

    "guideSections": [
      {
        "id": "overview",
        "eyebrow": "01 — Brand Overview",
        "title": "string",
        "description": "customer-facing section copy",
        "layoutDirection": "how this section should visually feel"
      },
      {
        "id": "logos",
        "eyebrow": "02 — Logo System",
        "title": "string",
        "description": "customer-facing section copy",
        "layoutDirection": "how logos should be staged"
      },
      {
        "id": "colors",
        "eyebrow": "03 — Color System",
        "title": "string",
        "description": "customer-facing section copy",
        "layoutDirection": "how colors should be presented"
      },
      {
        "id": "inUse",
        "eyebrow": "04 — In Use",
        "title": "string",
        "description": "customer-facing section copy",
        "layoutDirection": "describe four square 1080x1080-style mockup cards"
      },
      {
        "id": "downloads",
        "eyebrow": "05 — Final Files",
        "title": "string",
        "description": "customer-facing section copy",
        "layoutDirection": "how download cards should be organized"
      }
    ],

    "mockupCards": [
      {
        "title": "string",
        "type": "social | website | profile | print | signage | apparel | packaging | digital-card",
        "sourceFile": "exact filename or empty string",
        "backgroundHex": "#HEX",
        "description": "short direction for creating this square application card"
      }
    ],

    "editableBlocks": [
      {
        "id": "hero-logo",
        "type": "logo-stage",
        "label": "Hero Logo",
        "sourceFile": "exact filename or empty string",
        "backgroundHex": "#HEX",
        "recommendedBackground": "white | light | dark | brand-primary | brand-secondary | original",
        "fit": "contain",
        "alignment": "center",
        "scale": 1,
        "x": 0,
        "y": 0,
        "padding": 64,
        "rotation": 0,
        "locked": false,
        "manuallyEdited": false,
        "designerNote": "short reason"
      }
    ],

    "assetDisplay": {
      "exact filename": {
        "recommendedBackground": "white | light | dark | brand-primary | brand-secondary | transparent-checker | original",
        "backgroundHex": "#HEX or empty string",
        "logoTreatment": "centered | padded | cropped | full-bleed | avoid-cropping | needs-rebuild",
        "contrastMode": "dark-logo-on-light | light-logo-on-dark | mixed | unknown",
        "hasWhiteBackground": true,
        "hasTransparentBackground": false,
        "visibilityWarning": "string or empty string",
        "designerNote": "short professional reason"
      }
    },

    "usageDo": ["string"],
    "usageDont": ["string"],

    "assetReport": [
      {
        "name": "exact filename",
        "placement": "section name or rejected",
        "quality": "excellent | good | usable | weak | needs-rebuild",
        "backgroundAssessment": "transparent | white background | dark background | colored background | unknown",
        "recommendedBackground": "white | light | dark | brand-primary | brand-secondary | original",
        "reason": "short reason"
      }
    ],

    "missingAssets": [
      {
        "needed": "string",
        "replacementStrategy": "create branded application card | use existing logo | leave empty | recommend client provide file",
        "reason": "string"
      }
    ],

    "downloadCards": [
      {
        "title": "string",
        "description": "short customer-facing copy",
        "files": ["exact filename"]
      }
    ],

    "warnings": ["string"],

    "confidence": {
      "clientName": 0,
      "category": 0,
      "tagline": 0,
      "colors": 0,
      "assetMapping": 0,
      "usage": 0,
      "downloads": 0,
      "displayTreatment": 0,
      "overallGuideQuality": 0
    }
  }
}

Designer behavior:
- Use exact filenames from the uploaded asset list.
- Never invent filenames.
- Never return markdown.
- Never explain your answer outside JSON.
- If a file is not suitable for a premium guide, mark it as weak, rejected, or needs-rebuild.
- If no good file exists for a section, recommend a designed branded card instead of leaving a blank placeholder.
- Every major section should feel intentional, spacious, and client-ready.
- Prioritize SVG, PDF, and transparent PNG files for logo sections.
- Avoid screenshots, blurry JPEGs, Canva exports, and low-resolution images as primary logos unless no better option exists.
- If a logo has a white baked-in background, stage it on white or recommend rebuild.
- If a logo is light, place it on a dark or primary brand background.
- If a logo is dark, place it on white, cream, or a light brand background.
- Do not crop logos unless the asset is clearly a mockup or full-bleed application.
- Keep logo presentation centered, padded, and premium.
- Match the quality level of the Invisible Challenge guide.
- The final result should not feel like a file dump. It should feel like a finished brand system.

Editable-block rules:
- Every logo stage, square mockup, download preview, profile image, website header, business card area, and in-use card must be returned as an editableBlock.
- The AI should only provide the first recommended placement.
- Do not assume the placement is final.
- Every editableBlock must include sourceFile, backgroundHex, fit, alignment, scale, x, y, padding, and rotation.
- Set locked to false by default.
- Set manuallyEdited to false by default.
- The frontend user must be able to replace the sourceFile and adjust the visual settings later.
- Do not overwrite manual edits in future runs.

Language rules:
- Write polished, concise, customer-facing copy.
- Do not sound technical.
- Do not mention AI.
- Do not mention uploaded files unless discussing final assets.
- Speak like a professional designer handing off a completed brand identity system.`;

  const userText = JSON.stringify(
    {
      currentProject: project,
      currentColors: colors,
      uploadedAssets: textAssetSummary,
      requestedOutput: payload.requestedOutput || null
    },
    null,
    2
  );

  const inputContent = [
    { type: "input_text", text: instruction },
    { type: "input_text", text: userText },
    ...imageInputs
  ];

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        input: [{ role: "user", content: inputContent }],
        temperature: 0.15,
        max_output_tokens: 4500,
        text: {
          format: {
            type: "json_object"
          }
        }
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        statusCode: response.status,
        headers,
        body: JSON.stringify({
          error: "OpenAI request failed",
          details: data
        })
      };
    }

    const text = extractResponseText(data);
    const parsed = parseJsonFromText(text);

    if (!parsed) {
      return {
        statusCode: 502,
        headers,
        body: JSON.stringify({
          error: "AI returned non-JSON output",
          raw: text
        })
      };
    }

    const normalized = normalizeDesignerResponse(parsed, assets, colors);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(normalized)
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: "Server error during brand analysis",
        message: error.message
      })
    };
  }
};

function extractResponseText(data) {
  if (typeof data.output_text === "string") return data.output_text;

  const parts = [];

  for (const item of data.output || []) {
    for (const content of item.content || []) {
      if (content.type === "output_text" && content.text) {
        parts.push(content.text);
      }

      if (content.type === "text" && content.text) {
        parts.push(content.text);
      }
    }
  }

  return parts.join("\n").trim();
}

function parseJsonFromText(text) {
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch (_) {}

  const match = text.match(/\{[\s\S]*\}/);

  if (!match) return null;

  try {
    return JSON.parse(match[0]);
  } catch (_) {
    return null;
  }
}

function normalizeDesignerResponse(parsed, assets, colors) {
  const suggestions = parsed.suggestions || parsed || {};

  const assetNames = new Set(
    assets.map(asset => String(asset.name || "").trim()).filter(Boolean)
  );

  const cleanFilename = value => {
    if (!value) return "";

    const exact = String(value).trim();

    if (assetNames.has(exact)) return exact;

    const lower = exact.toLowerCase();

    const match = [...assetNames].find(name => name.toLowerCase() === lower);

    return match || "";
  };

  const logoFields = [
    "primaryLogo",
    "secondaryLogo",
    "iconMark",
    "iconVariant",
    "profileImage",
    "websiteHeader",
    "businessCard",
    "socialPost"
  ];

  logoFields.forEach(field => {
    suggestions[field] = cleanFilename(suggestions[field]);
  });

  if (!Array.isArray(suggestions.colors)) {
    suggestions.colors = [];
  }

  suggestions.colors = suggestions.colors
    .filter(color => typeof color === "string")
    .map(color => normalizeHex(color))
    .filter(Boolean)
    .slice(0, 5);

  const fallbackColors = Array.isArray(colors)
    ? colors.map(color => {
        if (typeof color === "string") return normalizeHex(color);
        if (color && color.hex) return normalizeHex(color.hex);
        return null;
      })
    : [];

  while (suggestions.colors.length < 5) {
    suggestions.colors.push(
      fallbackColors[suggestions.colors.length] ||
        ["#1F3D2E", "#2D5642", "#C4D9CB", "#F1ECDF", "#15140F"][
          suggestions.colors.length
        ]
    );
  }

  if (!suggestions.colorRoles || typeof suggestions.colorRoles !== "object") {
    suggestions.colorRoles = {
      primary: suggestions.colors[0],
      secondary: suggestions.colors[1],
      accent: suggestions.colors[2],
      background: suggestions.colors[3],
      text: suggestions.colors[4]
    };
  } else {
    suggestions.colorRoles = {
      primary: normalizeHex(suggestions.colorRoles.primary) || suggestions.colors[0],
      secondary: normalizeHex(suggestions.colorRoles.secondary) || suggestions.colors[1],
      accent: normalizeHex(suggestions.colorRoles.accent) || suggestions.colors[2],
      background: normalizeHex(suggestions.colorRoles.background) || suggestions.colors[3],
      text: normalizeHex(suggestions.colorRoles.text) || suggestions.colors[4]
    };
  }

  if (!Array.isArray(suggestions.guideSections)) {
    suggestions.guideSections = [];
  }

  if (!Array.isArray(suggestions.mockupCards)) {
    suggestions.mockupCards = [];
  }

  if (!Array.isArray(suggestions.missingAssets)) {
    suggestions.missingAssets = [];
  }

  if (!Array.isArray(suggestions.editableBlocks)) {
    suggestions.editableBlocks = [];
  }

  if (!suggestions.brandSummary) {
    suggestions.brandSummary =
      "A polished brand identity system organized for clear, consistent use across digital, print, and customer-facing materials.";
  }

  if (!suggestions.typeDirection) {
    suggestions.typeDirection =
      "Use a clean, consistent type hierarchy with strong headings, readable body copy, and generous spacing.";
  }

  const defaultEditableBlocks = [
    {
      id: "hero-logo",
      type: "logo-stage",
      label: "Hero Logo",
      sourceFile: suggestions.primaryLogo || "",
      backgroundHex: suggestions.colors[3] || "#F1ECDF",
      recommendedBackground: "light",
      fit: "contain",
      alignment: "center",
      scale: 1,
      x: 0,
      y: 0,
      padding: 64,
      rotation: 0,
      locked: false,
      manuallyEdited: false,
      designerNote: "Primary logo stage for the guide hero."
    },
    {
      id: "logo-primary",
      type: "logo-stage",
      label: "Primary Logo",
      sourceFile: suggestions.primaryLogo || "",
      backgroundHex: "#FFFFFF",
      recommendedBackground: "white",
      fit: "contain",
      alignment: "center",
      scale: 1,
      x: 0,
      y: 0,
      padding: 48,
      rotation: 0,
      locked: false,
      manuallyEdited: false,
      designerNote: "Main logo presentation card."
    },
    {
      id: "logo-secondary",
      type: "logo-stage",
      label: "Secondary Logo",
      sourceFile: suggestions.secondaryLogo || suggestions.iconVariant || "",
      backgroundHex: suggestions.colors[3] || "#F1ECDF",
      recommendedBackground: "light",
      fit: "contain",
      alignment: "center",
      scale: 1,
      x: 0,
      y: 0,
      padding: 48,
      rotation: 0,
      locked: false,
      manuallyEdited: false,
      designerNote: "Secondary logo or alternate lockup presentation."
    },
    {
      id: "logo-mark",
      type: "logo-stage",
      label: "Icon Mark",
      sourceFile: suggestions.iconMark || "",
      backgroundHex: suggestions.colors[0] || "#1F3D2E",
      recommendedBackground: "brand-primary",
      fit: "contain",
      alignment: "center",
      scale: 1,
      x: 0,
      y: 0,
      padding: 56,
      rotation: 0,
      locked: false,
      manuallyEdited: false,
      designerNote: "Compact mark or favicon-style logo card."
    },
    {
      id: "mockup-01",
      type: "mockup",
      label: "Square Mockup 01",
      sourceFile: suggestions.socialPost || suggestions.primaryLogo || "",
      backgroundHex: suggestions.colors[0] || "#1F3D2E",
      recommendedBackground: "brand-primary",
      fit: "contain",
      alignment: "center",
      scale: 1,
      x: 0,
      y: 0,
      padding: 64,
      rotation: 0,
      locked: false,
      manuallyEdited: false,
      designerNote: "Editable square brand application card."
    },
    {
      id: "mockup-02",
      type: "mockup",
      label: "Square Mockup 02",
      sourceFile: suggestions.iconMark || suggestions.primaryLogo || "",
      backgroundHex: suggestions.colors[3] || "#F1ECDF",
      recommendedBackground: "light",
      fit: "contain",
      alignment: "center",
      scale: 1,
      x: 0,
      y: 0,
      padding: 64,
      rotation: 0,
      locked: false,
      manuallyEdited: false,
      designerNote: "Editable square brand application card."
    },
    {
      id: "mockup-03",
      type: "mockup",
      label: "Square Mockup 03",
      sourceFile: suggestions.websiteHeader || suggestions.primaryLogo || "",
      backgroundHex: suggestions.colors[1] || "#2D5642",
      recommendedBackground: "brand-secondary",
      fit: "contain",
      alignment: "center",
      scale: 1,
      x: 0,
      y: 0,
      padding: 64,
      rotation: 0,
      locked: false,
      manuallyEdited: false,
      designerNote: "Editable square brand application card."
    },
    {
      id: "mockup-04",
      type: "mockup",
      label: "Square Mockup 04",
      sourceFile:
        suggestions.profileImage ||
        suggestions.iconVariant ||
        suggestions.primaryLogo ||
        "",
      backgroundHex: "#FFFFFF",
      recommendedBackground: "white",
      fit: "contain",
      alignment: "center",
      scale: 1,
      x: 0,
      y: 0,
      padding: 64,
      rotation: 0,
      locked: false,
      manuallyEdited: false,
      designerNote: "Editable square brand application card."
    },
    {
      id: "download-primary-logo",
      type: "download-preview",
      label: "Primary Logo Download Preview",
      sourceFile: suggestions.primaryLogo || "",
      backgroundHex: "#FFFFFF",
      recommendedBackground: "white",
      fit: "contain",
      alignment: "center",
      scale: 1,
      x: 0,
      y: 0,
      padding: 40,
      rotation: 0,
      locked: false,
      manuallyEdited: false,
      designerNote: "Editable preview for the primary logo download card."
    },
    {
      id: "download-icon-mark",
      type: "download-preview",
      label: "Icon Mark Download Preview",
      sourceFile: suggestions.iconMark || "",
      backgroundHex: suggestions.colors[3] || "#F1ECDF",
      recommendedBackground: "light",
      fit: "contain",
      alignment: "center",
      scale: 1,
      x: 0,
      y: 0,
      padding: 40,
      rotation: 0,
      locked: false,
      manuallyEdited: false,
      designerNote: "Editable preview for the icon mark download card."
    }
  ];

  const existingBlockIds = new Set(
    suggestions.editableBlocks.map(block => block && block.id).filter(Boolean)
  );

  for (const block of defaultEditableBlocks) {
    if (!existingBlockIds.has(block.id)) {
      suggestions.editableBlocks.push(block);
    }
  }

  suggestions.editableBlocks = suggestions.editableBlocks.map(block => ({
    id: String(block.id || `block-${Math.random().toString(36).slice(2, 8)}`),
    type: block.type || "mockup",
    label: block.label || "Editable Brand Block",
    sourceFile: cleanFilename(block.sourceFile),
    backgroundHex:
      normalizeHex(block.backgroundHex) || suggestions.colors[3] || "#F1ECDF",
    recommendedBackground: block.recommendedBackground || "light",
    fit: ["contain", "cover", "fill", "none"].includes(block.fit)
      ? block.fit
      : "contain",
    alignment: block.alignment || "center",
    scale: Number(block.scale || 1),
    x: Number(block.x || 0),
    y: Number(block.y || 0),
    padding: Number(block.padding || 48),
    rotation: Number(block.rotation || 0),
    locked: Boolean(block.locked),
    manuallyEdited: Boolean(block.manuallyEdited),
    designerNote: block.designerNote || ""
  }));

  if (!suggestions.assetDisplay || typeof suggestions.assetDisplay !== "object") {
    suggestions.assetDisplay = {};
  }

  for (const asset of assets) {
    const name = asset.name || "";
    if (!name) continue;

    if (!suggestions.assetDisplay[name]) {
      suggestions.assetDisplay[name] = inferFallbackDisplayTreatment(
        asset,
        suggestions.colors
      );
    }
  }

  if (!Array.isArray(suggestions.assetReport)) {
    suggestions.assetReport = [];
  }

  if (!Array.isArray(suggestions.usageDo)) {
    suggestions.usageDo = [];
  }

  if (!Array.isArray(suggestions.usageDont)) {
    suggestions.usageDont = [];
  }

  if (!Array.isArray(suggestions.downloadCards)) {
    suggestions.downloadCards = [];
  }

  if (!Array.isArray(suggestions.warnings)) {
    suggestions.warnings = [];
  }

  suggestions.confidence = {
    clientName: Number(suggestions.confidence?.clientName || 0),
    category: Number(suggestions.confidence?.category || 0),
    tagline: Number(suggestions.confidence?.tagline || 0),
    colors: Number(suggestions.confidence?.colors || 0),
    assetMapping: Number(suggestions.confidence?.assetMapping || 0),
    usage: Number(suggestions.confidence?.usage || 0),
    downloads: Number(suggestions.confidence?.downloads || 0),
    displayTreatment: Number(suggestions.confidence?.displayTreatment || 0),
    overallGuideQuality: Number(suggestions.confidence?.overallGuideQuality || 0)
  };

  return { suggestions };
}

function normalizeHex(value) {
  let hex = String(value || "").trim();

  if (!hex) return null;

  if (!hex.startsWith("#")) hex = `#${hex}`;

  if (/^#[0-9a-fA-F]{3}$/.test(hex)) {
    hex =
      "#" +
      hex
        .slice(1)
        .split("")
        .map(char => char + char)
        .join("");
  }

  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return null;

  return hex.toUpperCase();
}

function inferFallbackDisplayTreatment(asset, colors) {
  const name = String(asset.name || "").toLowerCase();
  const type = String(asset.type || "").toLowerCase();
  const ext = String(asset.ext || "").toLowerCase();
  const transparency = String(asset.transparency || "").toLowerCase();

  const brandPrimary = colors?.[0] || "#1F3D2E";
  const brandLight = colors?.[3] || "#F1ECDF";

  const looksTransparent =
    transparency.includes("true") ||
    transparency.includes("transparent") ||
    ext === "svg" ||
    type.includes("svg") ||
    name.includes("transparent");

  const looksWhiteLogo =
    name.includes("white") ||
    name.includes("light") ||
    name.includes("reverse") ||
    name.includes("reversed");

  const looksDarkLogo =
    name.includes("black") ||
    name.includes("dark") ||
    name.includes("navy");

  const looksWhiteBackground =
    name.includes("white-bg") ||
    name.includes("white background") ||
    name.includes("screenshot") ||
    ext === "jpg" ||
    ext === "jpeg";

  if (looksWhiteBackground) {
    return {
      recommendedBackground: "white",
      backgroundHex: "#FFFFFF",
      logoTreatment: "centered",
      contrastMode: "mixed",
      hasWhiteBackground: true,
      hasTransparentBackground: false,
      visibilityWarning:
        "This asset may have a baked-in white background. Present it on white or rebuild it with transparency.",
      designerNote:
        "Use a clean white stage so the existing background does not look accidental."
    };
  }

  if (looksWhiteLogo) {
    return {
      recommendedBackground: "brand-primary",
      backgroundHex: brandPrimary,
      logoTreatment: "padded",
      contrastMode: "light-logo-on-dark",
      hasWhiteBackground: false,
      hasTransparentBackground: looksTransparent,
      visibilityWarning: "",
      designerNote:
        "Light or reversed logo should sit on a dark brand color for clear contrast."
    };
  }

  if (looksDarkLogo) {
    return {
      recommendedBackground: "light",
      backgroundHex: brandLight,
      logoTreatment: "padded",
      contrastMode: "dark-logo-on-light",
      hasWhiteBackground: false,
      hasTransparentBackground: looksTransparent,
      visibilityWarning: "",
      designerNote:
        "Dark logo should sit on a light neutral or white background for maximum clarity."
    };
  }

  if (looksTransparent) {
    return {
      recommendedBackground: "light",
      backgroundHex: brandLight,
      logoTreatment: "padded",
      contrastMode: "unknown",
      hasWhiteBackground: false,
      hasTransparentBackground: true,
      visibilityWarning:
        "Transparent asset detected. Confirm contrast before final export.",
      designerNote:
        "Transparent logos need a deliberate stage color so the mark is visible."
    };
  }

  return {
    recommendedBackground: "original",
    backgroundHex: "",
    logoTreatment: "centered",
    contrastMode: "unknown",
    hasWhiteBackground: false,
    hasTransparentBackground: false,
    visibilityWarning: "",
    designerNote:
      "Use the asset as provided unless the visual preview shows contrast or cropping issues."
  };
}
