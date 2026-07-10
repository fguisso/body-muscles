const { BodyChart, ViewSide, MUSCLE_GROUPS, INTENSITY_COLORS, THEMES } = window.BodyMuscles;

// ── Theme ──────────────────────────────────────────────
const THEME_KEY = "body-muscles-theme";

function getStoredTheme() {
  try {
    return localStorage.getItem(THEME_KEY);
  } catch {
    return null;
  }
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {}
  // Toggle icon visibility
  const sun = document.querySelector(".icon-sun");
  const moon = document.querySelector(".icon-moon");
  if (sun && moon) {
    sun.style.display = theme === "dark" ? "none" : "block";
    moon.style.display = theme === "dark" ? "block" : "none";
  }
  // Toggle hljs theme
  const dark = document.getElementById("hljs-theme-dark");
  const light = document.getElementById("hljs-theme-light");
  if (dark && light) {
    dark.disabled = theme !== "dark";
    light.disabled = theme === "dark";
  }
}

const initial = getStoredTheme() || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
applyTheme(initial);

document.getElementById("themeToggle").addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme");
  applyTheme(current === "dark" ? "light" : "dark");
});

// ── State ──────────────────────────────────────────────
let currentView = ViewSide.FRONT;
let bodyState = {};
let selectedMuscleId = null;

// ── Chart ──────────────────────────────────────────────
const chartContainer = document.getElementById("chartContainer");

let chart = new BodyChart(chartContainer, {
  view: currentView,
  bodyState,
  onMuscleClick: handleMuscleClick,
  onMuscleHover: () => {},
});

function handleMuscleClick(id, name) {
  selectedMuscleId = id;
  const cur = bodyState[id] || { intensity: 0, selected: false };
  bodyState = { ...bodyState, [id]: { ...cur, selected: !cur.selected } };
  chart.update({ bodyState });
  renderSelectedCard();
  renderStats();
  renderGroupChips();
  renderGroupMuscles();
}

// ── Art Theme (Muscle Style) ───────────────────────────
// classic + react-highlighter ("Detailed") ship in the core bundle. wger is an
// opt-in CC BY-SA 3.0 theme, so we lazy-load its separate bundle on demand and
// show the required attribution.
let currentArtTheme = THEMES.classic;
let borderMult = 1; // outline width multiplier over the active theme's default

// Which canonical muscle ids the active theme actually draws. Coarse themes
// (wger, RMH) cover fewer regions than the classic fine-grained vocabulary, so
// a selected muscle can have no shape to light up. We use this set to flag such
// muscles in the sidebar markers.
function themeCoveredIds(theme) {
  const set = new Set();
  for (const view of [theme.front, theme.back]) {
    for (const shape of view.shapes) {
      for (const id of shape.covers) set.add(id);
    }
  }
  return set;
}
let coveredIds = themeCoveredIds(currentArtTheme);

// Border width is theme-relative: 0 hides the outline, otherwise scale the
// theme's own stroke widths so it stays proportional across coordinate spaces.
function computeBorder() {
  if (borderMult === 0) return false;
  const t = currentArtTheme.tuning;
  return { width: t.strokeWidth * borderMult, selectedWidth: t.selectedStrokeWidth * borderMult };
}

// Opt-in themes (CC BY-SA art) live in separate showcase bundles, loaded lazily
// only when the user picks them (the core bundle stays permissively licensed).
const OPT_IN = {
  wger: { bundle: "lib/body-muscles-wger.umd.js", global: "WGER_THEME" },
  openstax: { bundle: "lib/body-muscles-openstax.umd.js", global: "OPENSTAX_THEME" },
};
const ART_CREDIT = {
  classic: "",
  "react-highlighter": "Art: soroojshehryar, react-muscle-highlighter (MIT).",
  wger: "Art: Termininja / Wikimedia Commons (CC BY-SA 3.0), via wger (AGPL-3.0).",
  openstax: "Art: OpenStax & Tomáš Kebert & umimeto.org / Wikimedia Commons (CC BY-SA 4.0).",
};

function setArtCredit(id) {
  const el = document.getElementById("artThemeCredit");
  if (!el) return;
  el.textContent = ART_CREDIT[id] || "";
  el.style.display = ART_CREDIT[id] ? "block" : "none";
}

const ART_NOTE = {
  classic: "Fine-grained regions, split left/right and upper/lower.",
  "react-highlighter": "Coarse per-muscle regions with detailed body art (MIT).",
  wger: "wger models 15 muscle groups (all included), over a shaded anatomical base. Opt-in (CC BY-SA 3.0).",
  openstax: "Coarse muscle groups over a detailed anatomical base (front + back figures). Opt-in (CC BY-SA 4.0).",
};

const ART_SOURCE = {
  classic: { label: "Ivan Vulović (vulovix/body-muscles)", url: "https://github.com/vulovix/body-muscles" },
  "react-highlighter": {
    label: "soroojshehryar/react-muscle-highlighter",
    url: "https://github.com/soroojshehryar/react-muscle-highlighter",
  },
  wger: { label: "Termininja / Wikimedia, via wger", url: "https://github.com/wger-project/wger" },
  openstax: {
    label: "OpenStax & Tomáš Kebert & umimeto.org / Wikimedia",
    url: "https://commons.wikimedia.org/wiki/File:Muscles_front_and_back.svg",
  },
};

const TIPS = {
  base: "SVG paths that draw the underlying body silhouette. The classic theme generates it from the muscle shapes, so it ships none of its own.",
  coords: "The SVG viewBox (min-x, min-y, width, height) the theme's art is authored in. Themes can use different coordinate spaces.",
};

function detailRow(label, valueHtml, tip) {
  const info = tip
    ? ` <span class="info-icon" data-tip="${tip.replace(/"/g, "&quot;")}" role="button" tabindex="0" aria-label="More info">&#9432;</span>`
    : "";
  return `<div style="display:flex;justify-content:space-between;gap:.75rem;padding:.18rem 0;line-height:1.35">
      <span style="color:var(--fg-muted);flex:0 0 auto">${label}${info}</span>
      <span style="text-align:right;min-width:0;overflow-wrap:anywhere">${valueHtml}</span>
    </div>`;
}

// Click an ⓘ icon to open a small info box (instead of the native title tooltip).
let infoBox = null;
function closeInfoBox() {
  if (infoBox) {
    infoBox.remove();
    infoBox = null;
  }
}
function openInfoBox(icon) {
  const already = infoBox && infoBox.__owner === icon;
  closeInfoBox();
  if (already) return;
  const box = document.createElement("div");
  box.__owner = icon;
  box.textContent = icon.dataset.tip;
  Object.assign(box.style, {
    position: "absolute",
    maxWidth: "230px",
    background: "#0f172a",
    color: "#e2e8f0",
    border: "1px solid #334155",
    borderRadius: "8px",
    padding: "0.5rem 0.6rem",
    fontSize: "0.72rem",
    lineHeight: "1.4",
    zIndex: "1000",
    boxShadow: "0 8px 24px rgba(0,0,0,0.45)",
  });
  document.body.appendChild(box);
  const r = icon.getBoundingClientRect();
  box.style.top = `${window.scrollY + r.bottom + 6}px`;
  box.style.left = `${window.scrollX + Math.min(r.left, window.innerWidth - 246)}px`;
  infoBox = box;
}
document.addEventListener("click", (e) => {
  const icon = e.target.closest && e.target.closest(".info-icon");
  if (icon) {
    e.stopPropagation();
    openInfoBox(icon);
  } else if (!(infoBox && infoBox.contains(e.target))) {
    closeInfoBox();
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeInfoBox();
  if ((e.key === "Enter" || e.key === " ") && document.activeElement?.classList?.contains("info-icon")) {
    e.preventDefault();
    openInfoBox(document.activeElement);
  }
});

function renderThemeDetails(id, theme) {
  const body = document.getElementById("artThemeDetailsBody");
  if (!body || !theme) return;
  const fB = (theme.front.background || []).length;
  const bB = (theme.back.background || []).length;
  const basePaths = fB + bB === 0 ? "auto (from muscle shapes)" : `${fB} front / ${bB} back`;
  const src = ART_SOURCE[id] || { label: theme.attribution, url: null };
  const srcHtml = src.url
    ? `<a href="${src.url}" target="_blank" rel="noopener" style="color:var(--accent)">${src.label}</a>`
    : src.label;
  body.innerHTML =
    `<p style="margin:0 0 .5rem;font-size:.75rem;color:var(--fg-muted)">${ART_NOTE[id] || ""}</p>` +
    detailRow("Source", srcHtml) +
    detailRow("License", theme.license) +
    detailRow("Front muscles", theme.front.shapes.length) +
    detailRow("Back muscles", theme.back.shapes.length) +
    detailRow("Base body paths", basePaths, TIPS.base) +
    detailRow("Coordinate space", `<code>${theme.front.viewBox}</code>`, TIPS.coords);
}

function loadOptInTheme(id) {
  const cfg = OPT_IN[id];
  if (window.BodyMuscles[cfg.global]) return Promise.resolve(window.BodyMuscles[cfg.global]);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = cfg.bundle;
    s.onload = () => resolve(window.BodyMuscles[cfg.global]);
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

async function selectArtTheme(id, btn) {
  document.querySelectorAll("#artThemeToggle button").forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
  currentArtTheme = OPT_IN[id] ? await loadOptInTheme(id) : THEMES[id];
  coveredIds = themeCoveredIds(currentArtTheme);
  setArtCredit(id);
  renderThemeDetails(id, currentArtTheme);
  chart.update({ theme: currentArtTheme, border: computeBorder() });
  // Refresh the markers so unavailable muscles get flagged for the new theme.
  renderGroupChips();
  renderGroupMuscles();
}

// Populate details for the initial (classic) theme.
renderThemeDetails("classic", currentArtTheme);

document.querySelectorAll("#artThemeToggle button").forEach((btn) => {
  btn.addEventListener("click", () => {
    const id = btn.dataset.artTheme;
    if (currentArtTheme && currentArtTheme.id === id) return;
    selectArtTheme(id, btn).catch(() => {});
  });
});

// Outline width slider
const borderSlider = document.getElementById("borderWidthSlider");
if (borderSlider) {
  borderSlider.addEventListener("input", (e) => {
    borderMult = parseFloat(e.target.value);
    document.getElementById("borderWidthVal").textContent = borderMult === 0 ? "off" : `${borderMult.toFixed(2)}×`;
    chart.update({ border: computeBorder() });
  });
}

// ── View Toggle ────────────────────────────────────────
// Scope to buttons with [data-view] so the art-theme switcher (which reuses the
// .view-toggle styling) doesn't get wired to view changes.
document.querySelectorAll(".view-toggle button[data-view]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const view = btn.dataset.view;
    if (view === currentView) return;
    currentView = view;
    document.querySelectorAll(".view-toggle button[data-view]").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    chart.update({ view: ViewSide[view] });
  });
});

// ── Selected Card ──────────────────────────────────────
function renderSelectedCard() {
  const el = document.getElementById("selectedInfo");
  if (!selectedMuscleId) {
    el.innerHTML = '<span style="font-style:italic">Click a body part to see details</span>';
    return;
  }
  const state = bodyState[selectedMuscleId] || { intensity: 0, selected: false };
  const name = selectedMuscleId.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.35rem">
      <strong style="color:var(--accent);font-size:1rem">${name}</strong>
      <span class="badge ${state.selected ? "badge-blue" : "badge-gray"}">${state.selected ? "Active" : "Inactive"}</span>
    </div>
    <div style="font-size:.78rem;color:var(--fg-muted);font-family:var(--font-mono);margin-bottom:.5rem">${selectedMuscleId}</div>
    <div class="info-row">
      <span class="info-label">Intensity</span>
      <span class="info-value">${state.intensity} / 10</span>
    </div>
    <div style="margin-top:.5rem">
      <input type="range" min="0" max="10" step="1" value="${state.intensity}"
        style="width:100%;accent-color:var(--accent)"
        id="intensitySlider" />
    </div>
  `;
  document.getElementById("intensitySlider")?.addEventListener("input", (e) => {
    const val = parseInt(e.target.value, 10);
    bodyState[selectedMuscleId] = { intensity: val, selected: true };
    chart.update({ bodyState });
    renderSelectedCard();
    renderStats();
  });
}

// ── Stats ──────────────────────────────────────────────
function renderStats() {
  const entries = Object.values(bodyState).filter((s) => s && s.selected);
  const count = entries.length;
  const avg = count > 0 ? (entries.reduce((s, e) => s + e.intensity, 0) / count).toFixed(1) : "0";
  document.getElementById("statSelected").textContent = count;
  document.getElementById("statAvg").textContent = avg;
}

// ── Intensity Bar ──────────────────────────────────────
(function renderIntensityBar() {
  const bar = document.getElementById("intensityBar");
  for (let i = 0; i <= 10; i++) {
    const s = document.createElement("div");
    s.className = "intensity-swatch";
    s.style.background = INTENSITY_COLORS[i];
    s.style.color = i >= 8 ? "#fff" : "#1e293b";
    s.textContent = i;
    s.title = `Level ${i}`;
    bar.appendChild(s);
  }
})();

// ── Group Chips ────────────────────────────────────────
let activeGroup = null;

function renderGroupChips() {
  const container = document.getElementById("groupChips");
  container.innerHTML = "";
  for (const [group, muscles] of Object.entries(MUSCLE_GROUPS)) {
    const isAllSelected = muscles.every((id) => bodyState[id]?.selected);
    const noneInTheme = muscles.every((id) => !coveredIds.has(id));
    const chip = document.createElement("button");
    chip.className = `group-chip${isAllSelected ? " active" : ""}${noneInTheme ? " unavailable" : ""}`;
    chip.textContent = group;
    if (noneInTheme) chip.title = `Not drawn in the ${currentArtTheme.name} theme`;
    chip.addEventListener("click", () => {
      const allSel = muscles.every((id) => bodyState[id]?.selected);
      muscles.forEach((id) => {
        bodyState[id] = { intensity: bodyState[id]?.intensity ?? 0, selected: !allSel };
      });
      chart.update({ bodyState });
      activeGroup = !allSel ? group : activeGroup === group ? null : activeGroup;
      renderGroupChips();
      renderGroupMuscles();
      renderStats();
    });
    container.appendChild(chip);
  }
}
renderGroupChips();

// ── Group Muscle List ──────────────────────────────────
function renderGroupMuscles() {
  const card = document.getElementById("groupMusclesCard");
  const list = document.getElementById("groupMusclesList");
  const title = document.getElementById("groupMusclesTitle");

  // Find first active group if none explicitly set
  if (!activeGroup) {
    for (const [group, muscles] of Object.entries(MUSCLE_GROUPS)) {
      if (muscles.some((id) => bodyState[id]?.selected)) {
        activeGroup = group;
        break;
      }
    }
  }

  // Collect all selected muscles (across all groups)
  const selectedIds = Object.entries(bodyState)
    .filter(([, s]) => s?.selected)
    .map(([id]) => id);

  if (selectedIds.length === 0) {
    card.style.display = "none";
    activeGroup = null;
    return;
  }

  card.style.display = "";
  title.textContent = activeGroup ? `${activeGroup} — ${selectedIds.length} muscles` : `${selectedIds.length} muscles selected`;

  // Show muscles from active group first, then any other selected
  const groupMuscles = activeGroup ? MUSCLE_GROUPS[activeGroup] || [] : [];
  const groupSelected = groupMuscles.filter((id) => bodyState[id]?.selected);
  const otherSelected = selectedIds.filter((id) => !groupSelected.includes(id));
  const ordered = [...groupSelected, ...otherSelected];

  list.innerHTML = "";
  list.className = "muscle-list";

  for (const id of ordered) {
    const state = bodyState[id] || { intensity: 0, selected: false };
    const name = id.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

    const available = coveredIds.has(id);

    const row = document.createElement("div");
    row.className = `muscle-item${available ? "" : " unavailable"}`;

    // Toggle checkbox
    const toggle = document.createElement("div");
    toggle.className = `muscle-item-toggle${state.selected ? " active" : ""}`;
    toggle.addEventListener("click", () => {
      bodyState[id] = { ...bodyState[id], selected: !bodyState[id]?.selected };
      chart.update({ bodyState });
      renderGroupMuscles();
      renderGroupChips();
      renderStats();
    });

    // Name
    const nameEl = document.createElement("span");
    nameEl.className = "muscle-item-name";
    nameEl.textContent = name;
    nameEl.title = id;

    // "n/a" marker for muscles the current theme does not draw. Kept as its own
    // flex sibling (not inside the ellipsis-truncated name) so it stays visible.
    let tag = null;
    if (!available) {
      tag = document.createElement("span");
      tag.className = "muscle-unavailable-tag";
      tag.textContent = "n/a";
      tag.title = `Not drawn in the ${currentArtTheme.name} theme`;
    }

    // Slider
    const slider = document.createElement("input");
    slider.type = "range";
    slider.min = "0";
    slider.max = "10";
    slider.step = "1";
    slider.value = state.intensity;
    slider.className = "muscle-item-slider";
    slider.addEventListener("input", (e) => {
      const val = parseInt(e.target.value, 10);
      bodyState[id] = { intensity: val, selected: true };
      chart.update({ bodyState });
      valEl.textContent = val;
      renderStats();
      // Update selected card if this muscle is shown there
      if (selectedMuscleId === id) renderSelectedCard();
    });

    // Value label
    const valEl = document.createElement("span");
    valEl.className = "muscle-item-value";
    valEl.textContent = state.intensity;

    // Wrap name + tag so the ellipsized name shrinks but the "n/a" tag stays.
    const nameWrap = document.createElement("div");
    nameWrap.className = "muscle-item-namewrap";
    nameWrap.appendChild(nameEl);
    if (tag) nameWrap.appendChild(tag);

    row.appendChild(toggle);
    row.appendChild(nameWrap);
    row.appendChild(slider);
    row.appendChild(valEl);
    list.appendChild(row);
  }
}

document.getElementById("btnCloseGroup").addEventListener("click", () => {
  activeGroup = null;
  document.getElementById("groupMusclesCard").style.display = "none";
});

// ── Actions ────────────────────────────────────────────
document.getElementById("btnReset").addEventListener("click", () => {
  bodyState = {};
  selectedMuscleId = null;
  activeGroup = null;
  chart.update({ bodyState });
  renderSelectedCard();
  renderStats();
  renderGroupChips();
  renderGroupMuscles();
});

document.getElementById("btnExport").addEventListener("click", () => {
  const json = JSON.stringify(bodyState, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "bodymap-state.json";
  a.click();
  URL.revokeObjectURL(url);
});

// ── Install Copy Button ────────────────────────────────
const installCopyBtn = document.getElementById("installCopyBtn");
if (installCopyBtn) {
  installCopyBtn.addEventListener("click", () => {
    navigator.clipboard.writeText("npm install body-muscles").then(() => {
      installCopyBtn.classList.add("copied");
      installCopyBtn.querySelector(".icon-copy").style.display = "none";
      installCopyBtn.querySelector(".icon-check").style.display = "block";
      setTimeout(() => {
        installCopyBtn.classList.remove("copied");
        installCopyBtn.querySelector(".icon-copy").style.display = "block";
        installCopyBtn.querySelector(".icon-check").style.display = "none";
      }, 2000);
    });
  });
}
