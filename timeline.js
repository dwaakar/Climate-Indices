/* Year-by-year map mode with smooth, Zoom Earth-style colour transitions.
   Layered on app.js / extras.js: it only adds a new map mode ("year") and does not change the other modes. */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const feats = geoData.features, N = tsData.years.length, Y0 = tsData.years[0];
  const PAL_RAIN = ["#a3e0fe", "#58b5e5", "#008ac3", "#075987", "#002e50"];   // same palettes as the other modes
  const PAL_TEMP = ["#ffd24f", "#ec990f", "#cd630b", "#b01d00", "#710014"];
  const hexToRgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const PAL_RAIN_RGB = PAL_RAIN.map(hexToRgb), PAL_TEMP_RGB = PAL_TEMP.map(hexToRgb);
  const lerpRgb = (a, b, t) => `rgb(${(a[0] + (b[0] - a[0]) * t) | 0},${(a[1] + (b[1] - a[1]) * t) | 0},${(a[2] + (b[2] - a[2]) * t) | 0})`;
  let pos = 0, playing = false, raf = 0, lastT = 0, hoveredLayer = null;
  const cache = {};

  const pal = idx => (INDEX_KB[idx].cat === "temp" || idx === "CDD" ? PAL_TEMP : PAL_RAIN);
  const palRgb = idx => (INDEX_KB[idx].cat === "temp" || idx === "CDD" ? PAL_TEMP_RGB : PAL_RAIN_RGB);
  // Colour breaks come from every palika-year value, so one colour means the same amount in every year.
  function stats(idx) {
    if (cache[idx]) return cache[idx];
    const vals = [];
    feats.forEach(f => { const s = tsData.palika_timeseries[f.properties.id]; if (s && s[idx]) s[idx].forEach(v => { if (v != null && !isNaN(v)) vals.push(v); }); });
    const zeroCount = vals.filter(v => v === 0).length;
    if (zeroCount / (vals.length || 1) >= 0.25) {
      const posVals = vals.filter(v => v > 0);
      if (posVals.length) {
        let pq = getQuantiles(posVals, [0.25, 0.5, 0.75, 0.95]);
        if (pq.some((v, i) => i > 0 && Math.abs(v - pq[i - 1]) < 1e-6)) {
          const uniq = [...new Set(posVals.map(v => Math.round(v * 1e4) / 1e4))].sort((a, b) => a - b);
          pq = uniq.length >= 5 ? getQuantiles(uniq, [0.25, 0.5, 0.75, 0.95]) : [0.25, 0.5, 0.75, 0.95].map(p => uniq[0] + (uniq[uniq.length - 1] - uniq[0]) * p);
        }
        return (cache[idx] = { zeroInflated: true, stops: [0, pq[0], pq[1], pq[2], pq[3]], breaks: [0, pq[0], pq[1], pq[2]] });
      }
    }
    const q = getQuantiles(vals, [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]);
    return (cache[idx] = { zeroInflated: false, stops: [q[0], q[2], q[4], q[6], q[8]], breaks: [q[1], q[3], q[5], q[7]] });
  }
  function valueAt(id, idx, p) {
    const s = tsData.palika_timeseries[id], arr = s && s[idx];
    if (!arr) return null;
    const i = Math.min(N - 1, Math.floor(p)), f = p - i;
    return arr[i] + (arr[Math.min(N - 1, i + 1)] - arr[i]) * f;   // blend between two years = smooth motion
  }
  function colorFor(props) {
    const v = valueAt(props.id, activeIndex, pos);
    if (v == null) return "#e2e8f0";
    const infoSt = stats(activeIndex), st = infoSt.stops, pl = pal(activeIndex), rgb = palRgb(activeIndex);
    if (infoSt.zeroInflated && v <= 0) return pl[0];
    if (v <= st[0]) return pl[0];
    for (let k = 1; k < 5; k++) {
      if (v <= st[k]) {
        const span = st[k] - st[k - 1];
        return span > 1e-9 ? lerpRgb(rgb[k - 1], rgb[k], (v - st[k - 1]) / span) : pl[k];
      }
    }
    return pl[4];
  }

  /* ---- plug the new mode into the existing map ---- */
  const origColor = getFeatureColor;
  getFeatureColor = function (props) { return activeMode === "year" ? colorFor(props) : origColor(props); };

  const origLegend = updateLegend;
  updateLegend = function () {
    if (activeMode !== "year") return origLegend();
    const leg = $("mapLegend"), info = INDEX_KB[activeIndex], stObj = stats(activeIndex), b = stObj.breaks, pl = pal(activeIndex);
    const minGap = Math.min(...[b[1] - b[0], b[2] - b[1], b[3] - b[2]].filter(d => d > 1e-9), 1);
    const dec = minGap < 0.15 ? 2 : 1;
    const f = v => (Math.abs(v) < 1e-6 ? 0 : v).toFixed(dec);
    const rows = stObj.zeroInflated
      ? [
          ["0 (None)", pl[0]],
          ["0 – " + f(b[1]), pl[1]],
          [f(b[1]) + " – " + f(b[2]), pl[2]],
          [f(b[2]) + " – " + f(b[3]), pl[3]],
          ["> " + f(b[3]) + " (Highest)", pl[4]]
        ]
      : [
          ["≤ " + f(b[0]) + " (Lowest 20%)", pl[0]], [f(b[0]) + " – " + f(b[1]), pl[1]], [f(b[1]) + " – " + f(b[2]), pl[2]],
          [f(b[2]) + " – " + f(b[3]), pl[3]], ["> " + f(b[3]) + " (Highest 20%)", pl[4]]
        ];
    leg.textContent = "";
    const t = document.createElement("div"); t.className = "legend-title"; t.textContent = activeIndex + " each year (" + info.unit + ")"; leg.appendChild(t);
    rows.forEach(([label, col]) => {
      const r = document.createElement("div"); r.className = "legend-row";
      const sw = document.createElement("span"); sw.className = "legend-swatch"; sw.style.background = col;
      const tx = document.createElement("span"); tx.textContent = label; r.append(sw, tx); leg.appendChild(r);
    });
  };

  const origUpdate = updateMapStyles;
  updateMapStyles = function () { origUpdate(); syncBar(); };

  /* ---- slider, labels and animation ---- */
  function syncBar() {
    const on = activeMode === "year";
    $("yearBar").classList.toggle("hidden", !on);
    document.body.classList.toggle("year-mode", on);
    if (!on && playing) stop();
    if (window.map || typeof map !== "undefined") { setTimeout(() => { map.invalidateSize(); if (window.__refitIfNation) window.__refitIfNation(); }, 0); }
  }
  function label() { $("yearLabel").textContent = Y0 + Math.round(pos); $("yearSlider").value = pos; }
  function refreshHoveredTooltip() {
    if (!hoveredLayer || activeMode !== "year") return;
    const p = hoveredLayer.feature.properties;
    if (window.__hidden && window.__hidden(p)) return;
    const v = valueAt(p.id, activeIndex, Math.round(pos)), info = INDEX_KB[activeIndex];
    hoveredLayer.setTooltipContent("<strong>" + p.name + "</strong> (" + p.district + ")<br/>" + activeIndex + " in " + (Y0 + Math.round(pos)) + ": <strong>" + (v == null ? "n/a" : v.toFixed(2)) + " " + info.unit + "</strong>");
  }
  function paint(fastFillOnly = false) {
    if (window.__fastBatchPaint) {
      window.__fastBatchPaint(colorFor, fastFillOnly);
    } else {
      geojsonLayer.eachLayer(l => {
        const p = l.feature.properties;
        if (window.__hidden && window.__hidden(p)) return;
        l.setStyle({ fillColor: colorFor(p) });
      });
    }
    refreshHoveredTooltip();
    if (window.__drawChartYearMarker) window.__drawChartYearMarker("observed", pos);
  }
  function setPos(p, fast = false) { pos = Math.max(0, Math.min(N - 1, p)); label(); paint(fast); }
  function stop() {
    playing = false;
    cancelAnimationFrame(raf);
    $("yearPlay").textContent = "▶ Play";
    $("yearPlay").classList.remove("is-playing");
    paint(false);
  }
  function play() {
    if (pos >= N - 1 - 1e-6) pos = 0;
    playing = true; lastT = performance.now();
    $("yearPlay").textContent = "❚❚ Pause";
    $("yearPlay").classList.add("is-playing");
    raf = requestAnimationFrame(tick);
  }
  function tick(t) {
    if (!playing) return;
    const dt = Math.min(0.06, (t - lastT) / 1000);
    pos += dt * Number($("yearSpeed").value); lastT = t;
    if (pos >= N - 1) { pos = N - 1; label(); stop(); return; }
    label(); paint(true);
    raf = requestAnimationFrame(tick);
  }

  window.addEventListener("DOMContentLoaded", () => {
    $("yearPlay").onclick = () => (playing ? stop() : play());
    // the Year-by-year button in the top bar toggles the mode on and off
    const yb = document.querySelector(".year-toggle");
    yb.onclick = () => {
      const turnOff = activeMode === "year";
      activeMode = turnOff ? "mean" : "year";
      document.querySelectorAll(".mode-btn").forEach(b => b.classList.toggle("active", b.dataset.mode === activeMode));
      yb.textContent = turnOff ? "▶ Year by year" : "■ Exit year view";
      updateMapStyles();
    };
    document.querySelectorAll(".mode-btn:not(.year-toggle)").forEach(b => b.addEventListener("click", () => { yb.textContent = "▶ Year by year"; }));
    $("yearSlider").addEventListener("input", e => { if (playing) stop(); setPos(Number(e.target.value), true); });
    $("yearSlider").addEventListener("change", e => setPos(Math.round(Number(e.target.value)), false));   // snap to a whole year on release
    $("yearSlider").addEventListener("keydown", e => {
      const step = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : e.key === "PageUp" ? 5 : e.key === "PageDown" ? -5 : 0;
      if (step) { e.preventDefault(); if (playing) stop(); setPos(Math.round(pos) + step); }
      else if (e.key === "Home") { e.preventDefault(); if (playing) stop(); setPos(0); }
      else if (e.key === "End") { e.preventDefault(); if (playing) stop(); setPos(N - 1); }
    });
    document.addEventListener("keydown", e => {
      if (activeMode !== "year" || e.target.matches("input[type=text],select,textarea")) return;
      if (e.key === " " && e.target.tagName !== "BUTTON") { e.preventDefault(); playing ? stop() : play(); }
    });
    // while in this mode, the hover tooltip shows the value for the year on screen
    geojsonLayer.eachLayer(l => {
      l.on("mouseover", () => {
        hoveredLayer = l;
        if (activeMode !== "year") return;
        refreshHoveredTooltip();
      });
      l.on("mouseout", () => { if (hoveredLayer === l) hoveredLayer = null; });
    });
    syncBar(); label();
  });
})();
