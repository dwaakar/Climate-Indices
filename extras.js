/* Drill-down (Nepal > Province > District > Local level), safe search, compare, light/dark theme.
   Layered on top of app.js; relies on its globals (geoData, tsData, geojsonLayer, map, INDEX_KB ...). */
(function () {
  "use strict";
  const isCompact = () => matchMedia("(max-width:760px), (max-height:520px)").matches;
  const $ = id => document.getElementById(id);
  const feats = geoData.features;
  const AB = window.ADMIN_BOUNDS || { districts: { features: [] }, provinces: { features: [] } };
  const byId = {}, layerById = {};
  feats.forEach(f => (byId[f.properties.id] = f));
  const provs = [...new Map(feats.map(f => [f.properties.prov_id, f.properties.prov_name])).entries()].sort((a, b) => a[0] - b[0]);
  const dists = {};
  feats.forEach(f => {
    const p = f.properties;
    (dists[p.district] = dists[p.district] || { name: p.district, prov: p.prov_id, ids: [] }).ids.push(p.id);
  });
  const S = { lvl: "nation", prov: null, dist: null, pal: null };
  const COLORS = ["#0072B2", "#D55E00", "#009E73", "#CC79A7", "#56B4E9"];   // colour-blind safe
  const DASHES = [[], [9, 4], [2, 3], [11, 3, 2, 3], [15, 4]];            // line styles help when colours look alike
  let cmp = [], cmpIdx = null, distOutline, provOutline, nepalUnderlay, palikaBorderMesh, borderPaneEl;
  const fastLayers = [];

  /* ---------- helpers ---------- */
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  const norm = s => String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const title = s => String(s).toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
  const num = v => (v == null || isNaN(v) ? "—" : Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(2));
  const sgn = v => (v >= 0 ? "+" : "") + num(v);
  const provName = id => (provs.find(p => p[0] === id) || [0, ""])[1];
  const dname = n => title(n);
  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 9;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[b.length];
  }

  /* ---------- visibility rules for each level ---------- */
  function vis(p) {
    if (S.lvl === "nation") return "full";
    if (S.lvl === "province") return p.prov_id === S.prov ? "full" : "hide";
    if (S.lvl === "district") return p.district === S.dist ? "full" : p.prov_id === S.prov ? "ghost" : "hide";
    return p.id === S.pal ? "full" : p.district === S.dist ? "ghost" : "hide";
  }
  window.__hidden = p => vis(p) === "hide";
  const baseStyle = styleFeature;
  styleFeature = function (f) {
    const p = f.properties, v = vis(p);
    const s = baseStyle(f);
    if (v === "full") {
      const isSel = document.body.classList.contains("inspector-open") && (S.lvl === "palika" ? p.id === S.pal : p.id === selectedPalikaId);
      const legFilter = window.__activeLegendFilter;
      const matchesLeg = !legFilter || legFilter(s.fillColor, p);
      return {
        fill: true,
        stroke: true,
        fillColor: s.fillColor,
        fillOpacity: matchesLeg ? 0.96 : 0.14,
        color: isSel ? "#0f172a" : (matchesLeg ? "rgba(15,23,42,0.44)" : "rgba(100,116,139,0.25)"),
        weight: isSel ? 3.0 : (matchesLeg ? 0.75 : 0.4),
        opacity: 1,
        lineJoin: "round",
        lineCap: "round"
      };
    }
    if (v === "ghost") {
      return {
        fill: true,
        stroke: true,
        fillColor: s.fillColor,
        fillOpacity: 0.45,
        color: "rgba(51,65,85,0.55)",
        weight: 0.55,
        opacity: 0.85,
        lineJoin: "round",
        lineCap: "round"
      };
    }
    return {
      fill: true,
      stroke: true,
      fillColor: "#cbd5e1",
      fillOpacity: 0.2,
      color: "#94a3b8",
      weight: 0.35,
      opacity: 0.45,
      lineJoin: "round",
      lineCap: "round"
    };
  };

  /* ---------- aggregation for district / province / Nepal ---------- */
  function agg(ids, idx) {
    let w = 0, m = 0, s = 0;
    ids.forEach(id => {
      const p = byId[id].properties, a = 1;
      w += a; m += p.means[idx] * a; s += ((p.trends[idx] || {}).slope || 0) * a;
    });
    return { mean: m / w, slope: s / w };
  }

  /* ---------- navigation ---------- */
  function boundsOf(pred) {
    let b = null;
    geojsonLayer.eachLayer(l => {
      if (!pred(l.feature.properties)) return;
      const lb = l.getBounds();
      b = b ? b.extend(lb) : L.latLngBounds(lb.getSouthWest(), lb.getNorthEast());
    });
    return b;
  }
  const prefersReducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  function fit(pred, maxZoom, drawer) {
    const b = boundsOf(pred);
    if (!b) return;
    const opts = {
      paddingTopLeft: [30, 30],
      paddingBottomRight: [drawer && !isCompact() ? 450 : 30, 30],
      maxZoom: maxZoom || 12
    };
    if (!prefersReducedMotion() && map.flyToBounds) {
      map.flyToBounds(b, Object.assign({}, opts, { duration: 0.5, easeLinearity: 0.28 }));
    } else {
      map.fitBounds(b, opts);
    }
  }
  const origSelect = selectPalika;
  const hint = { nation: "Click any area to zoom into its province.", province: "Click an area to zoom into its district.", district: "Click a local level to see its 30-year climate story.", palika: "" };
  const underlayStyle = f => {
    const active = S.lvl === "nation" || f.properties.id === S.prov;
    const isStudio = $("map") && $("map").classList.contains("studio-bg");
    return {
      fill: true,
      fillColor: isStudio ? "#e2e8f0" : "#cbd5e1",
      fillOpacity: active ? 0.88 : (isStudio ? 0.32 : 0.15),
      stroke: isStudio,
      color: "#64748b",
      weight: isStudio ? 1.1 : 0,
      opacity: isStudio ? 0.55 : 0,
      interactive: false
    };
  };
  const borderMeshStyle = f => {
    const p = f.properties, v = vis(p);
    if (v === "full") {
      const legFilter = window.__activeLegendFilter;
      const matchesLeg = !legFilter || legFilter(baseStyle(f).fillColor, p);
      return { fill: false, stroke: true, color: matchesLeg ? "rgba(15,23,42,0.44)" : "rgba(100,116,139,0.25)", weight: matchesLeg ? 0.72 : 0.4, opacity: 1, interactive: false };
    }
    if (v === "ghost") return { fill: false, stroke: true, color: "rgba(51,65,85,0.55)", weight: 0.55, opacity: 0.85, interactive: false };
    return { fill: false, stroke: true, color: "#94a3b8", weight: 0.35, opacity: 0.45, interactive: false };
  };
  function refresh() {
    const bn = $("mapBanner"); if (bn) { bn.textContent = hint[S.lvl]; bn.style.display = S.lvl === "palika" ? "none" : ""; }
    if (borderPaneEl) borderPaneEl.style.display = "none";
    updateMapStyles();
    if (nepalUnderlay) nepalUnderlay.setStyle(underlayStyle);
    if (palikaBorderMesh) palikaBorderMesh.setStyle(borderMeshStyle);
    if (provOutline) provOutline.setStyle(provStyle);
    if (distOutline) distOutline.setStyle(distStyle);
    syncControls();
    renderLevels();
    updateCount();
  }
  window.__hideFastBorderMesh = () => { if (borderPaneEl) borderPaneEl.style.display = "none"; };
  window.__fastBatchPaint = function (colorFn, fillOnly) {
    if (!fastLayers.length) return;
    if (borderPaneEl) borderPaneEl.style.display = fillOnly ? "" : "none";
    const inspOpen = document.body.classList.contains("inspector-open");
    const selId = S.lvl === "palika" ? S.pal : selectedPalikaId;
    for (let i = 0; i < fastLayers.length; i++) {
      const item = fastLayers[i], p = item.p, l = item.l;
      if (vis(p) !== "hide") {
        l.options.fillColor = colorFn(p);
      }
      if (fillOnly) {
        l.options.stroke = inspOpen && p.id === selId;
      } else {
        l.options.stroke = true;
      }
    }
    const r = window.__palikaRenderer;
    if (r && r._map) {
      r._redrawBounds = null;
      r._redraw();
    }
  };
  // Keep zoom-out and panning gently constrained around Nepal on every viewport size
  function applyMapBounds() {
    map.options.zoomSnap = 0.1;
    const nb = geojsonLayer.getBounds();
    if (!nb || !nb.isValid()) return;
    const size = map.getSize();
    if (!size.x || !size.y) return;
    const fitZ = map.getBoundsZoom(nb, false, L.point(20, 20));
    const minZ = Math.max(5, +(fitZ - 0.45).toFixed(2));
    map.setMinZoom(minZ);
    map.setMaxZoom(14);
    const cPt = map.project(nb.getCenter(), minZ);
    const halfW = size.x / 2, halfH = size.y / 2;
    const padW = Math.max(size.x * 0.14, 110);
    const padE = Math.max(size.x * 0.14, !isCompact() ? 340 : 110);
    const padY = Math.max(size.y * 0.16, 95);
    const sw = map.unproject(L.point(cPt.x - halfW - padW, cPt.y + halfH + padY), minZ);
    const ne = map.unproject(L.point(cPt.x + halfW + padE, cPt.y - halfH - padY), minZ);
    const maxB = L.latLngBounds(sw, ne).extend(nb.pad(0.18));
    map.setMaxBounds(maxB);
    if (map.getZoom() < minZ) map.setZoom(minZ, { animate: false });
    map.panInsideBounds(maxB, { animate: false });
  }
  // Fit all of Nepal into whatever space the map has, at any browser zoom or window size
  function fitNepal(animate = false) {
    map.options.zoomSnap = 0.1;
    map.invalidateSize();
    applyMapBounds();
    const drawerOpen = document.body.classList.contains("inspector-open") && !isCompact();
    const opts = {
      paddingTopLeft: [18, 18],
      paddingBottomRight: [drawerOpen ? 436 : 18, 18]
    };
    if (animate && !prefersReducedMotion() && map.flyToBounds) {
      map.flyToBounds(geojsonLayer.getBounds(), Object.assign({}, opts, { duration: 0.5, easeLinearity: 0.28 }));
    } else {
      map.fitBounds(geojsonLayer.getBounds(), Object.assign({}, opts, { animate: !!animate }));
    }
  }
  window.__applyMapBounds = applyMapBounds;
  window.__refreshUnderlay = () => { if (nepalUnderlay) nepalUnderlay.setStyle(underlayStyle); };
  window.__focusNepalOrSelection = (animate = true) => {
    if (S.lvl === "nation") fitNepal(animate);
    else if (S.lvl === "province") fit(p => p.prov_id === S.prov, 9);
    else if (S.lvl === "district") fit(p => p.district === S.dist, 10);
    else if (S.lvl === "palika") fit(q => q.id === S.pal, 11, true);
  };
  window.__refitIfNation = () => { applyMapBounds(); if (S.lvl === "nation") fitNepal(false); };
  function goNation(ev) {
    S.lvl = "nation"; S.prov = S.dist = S.pal = null;
    document.body.classList.remove("inspector-open");
    fitNepal(!!ev);
    refresh();
  }
  function goProv(pid) {
    S.lvl = "province"; S.prov = pid; S.dist = S.pal = null;
    document.body.classList.remove("inspector-open");
    refresh(); fit(p => p.prov_id === pid, 9);
  }
  function goDist(name) {
    S.lvl = "district"; S.dist = name; S.prov = dists[name].prov; S.pal = null;
    document.body.classList.remove("inspector-open");
    refresh(); fit(p => p.district === name, 10);
  }
  function goPal(id) {
    const p = byId[id].properties;
    S.lvl = "palika"; S.pal = id; S.dist = p.district; S.prov = p.prov_id;
    origSelect(id, false);
    document.body.classList.add("inspector-open");
    const inspEl = $("palikaInspector"), barEl = $("inspStickyBar");
    if (inspEl) inspEl.scrollTop = 0;
    if (barEl) barEl.classList.remove("scrolled");
    refresh(); fit(q => q.id === id, 11, true);
    updateCmpBtn();
  }
  function closeInspectorDrawer() {
    if (!document.body.classList.contains("inspector-open")) return;
    document.body.classList.remove("inspector-open");
    if (geojsonLayer) geojsonLayer.setStyle(styleFeature);
    setTimeout(() => { map.invalidateSize(); applyMapBounds(); }, 280);
  }
  window.__closeInspector = closeInspectorDrawer;
  window.__jumpToPalika = goPal;
  selectPalika = function (id, zoomTo) {
    if (!zoomTo) { origSelect(id, false); renderLevels(); updateCmpBtn(); return; }
    const p = byId[id].properties;
    if (S.lvl === "nation") goProv(p.prov_id);
    else if (S.lvl === "province") goDist(p.district);
    else goPal(id);
  };

  /* ---------- outlines (province / district borders) ---------- */
  const ink = () => "#0f172a";
  const provStyle = f => {
    const on = S.lvl === "nation" || f.properties.id === S.prov;
    return { stroke: on, fill: false, color: ink(), weight: on ? 2.2 : 0, opacity: on ? 0.85 : 0, interactive: false };
  };
  const distStyle = f => {
    const p = f.properties;
    const on = (S.lvl === "province" && p.prov_id === S.prov) || ((S.lvl === "district" || S.lvl === "palika") && p.name === S.dist);
    return { stroke: on, fill: false, color: ink(), weight: on ? (S.lvl === "province" ? 1.4 : 2.4) : 0, opacity: on ? 0.8 : 0, interactive: false };
  };

  /* ---------- dropdowns + breadcrumb ---------- */
  function fill(sel, first, items, val) {
    sel.textContent = "";
    sel.appendChild(new Option(first, ""));
    items.forEach(([v, t]) => sel.appendChild(new Option(t, v)));
    sel.value = val == null ? "" : String(val);
  }
  function syncControls() {
    fill($("provSel"), "All of Nepal", provs.map(([id, n]) => [id, n]), S.prov);
    const dsel = $("distSel"), psel = $("palSel");
    dsel.disabled = !S.prov; psel.disabled = !S.dist;
    const dl = Object.values(dists).filter(d => d.prov === S.prov).sort((a, b) => a.name.localeCompare(b.name));
    fill(dsel, S.prov ? "All districts" : "Pick a province first", dl.map(d => [d.name, dname(d.name)]), S.dist);
    const pl = S.dist ? dists[S.dist].ids.map(id => byId[id].properties).sort((a, b) => a.name.localeCompare(b.name)) : [];
    fill(psel, S.dist ? "All local levels" : "Pick a district first", pl.map(p => [p.id, p.name + " (" + p.type + ")"]), S.pal);
    const cr = $("crumbs"); cr.textContent = "";
    const parts = [["Nepal", goNation]];
    if (S.prov) parts.push([provName(S.prov), () => goProv(S.prov)]);
    if (S.dist) parts.push([dname(S.dist), () => goDist(S.dist)]);
    if (S.pal) parts.push([byId[S.pal].properties.name, null]);
    parts.forEach(([t, fn], i) => {
      if (i) cr.appendChild(el("span", "", "›"));
      if (i === parts.length - 1) cr.appendChild(el("span", "here", t));
      else { const b = el("button", "", t); b.onclick = fn; cr.appendChild(b); }
    });
  }

  /* ---------- levels panel: local level vs district vs province vs Nepal ---------- */
  function renderLevels() {
    const card = $("levelsCard");
    if (!card) return;
    card.textContent = "";
    const p = byId[selectedPalikaId] && byId[selectedPalikaId].properties;
    if (!p) return;
    const idx = activeIndex, info = INDEX_KB[idx];
    const rows = [
      [p.name + " (local level)", { mean: p.means[idx], slope: (p.trends[idx] || {}).slope || 0 }, true],
      [dname(p.district) + " district", agg(dists[p.district].ids, idx)],
      [p.prov_name, agg(feats.filter(f => f.properties.prov_id === p.prov_id).map(f => f.properties.id), idx)],
      ["All of Nepal", agg(feats.map(f => f.properties.id), idx)]
    ];
    const t = el("table"), hd = el("tr");
    ["Area", "Average", "Change / yr"].forEach(h => hd.appendChild(el("th", "", h)));
    t.appendChild(hd);
    rows.forEach(([n, v, me]) => {
      const r = el("tr", me ? "me" : ""); r.appendChild(el("td", "", n));
      r.appendChild(el("td", "", num(v.mean) + " " + info.unit)); r.appendChild(el("td", "", sgn(v.slope)));
      t.appendChild(r);
    });
    card.appendChild(t);
    const sorted = feats.map(f => f.properties.means[idx]).sort((a, b) => b - a);
    const rank = sorted.findIndex(v => v <= p.means[idx]) + 1;
    card.appendChild(el("div", "rank", "Ranks #" + rank + " of " + feats.length + " local levels for this measure (1 = highest). District and province figures are simple averages of their local levels."));
  }

  /* ---------- search (province, district, local level) ---------- */
  const entries = [];
  provs.forEach(([id, n]) => entries.push({ t: "Province", n, k: norm(n), go: () => goProv(id) }));
  Object.values(dists).forEach(d => entries.push({ t: "District", n: dname(d.name), k: norm(d.name), sub: provName(d.prov), go: () => goDist(d.name) }));
  const dupCount = {};
  feats.forEach(f => { const k = norm(f.properties.name); dupCount[k] = (dupCount[k] || 0) + 1; });
  feats.forEach(f => {
    const p = f.properties;
    entries.push({ t: "Local level", n: p.name, k: norm(p.name), sub: dname(p.district) + " district, " + p.prov_name, id: p.id, type: p.type, dup: dupCount[norm(p.name)] > 1, go: () => goPal(p.id) });
  });
  const order = { Province: 0, District: 1, "Local level": 2 };

  function runSearch(raw, palOnly) {
    const q = norm(String(raw || "").slice(0, 60));
    if (!q) return { empty: true, list: [] };
    const out = [];
    entries.forEach(e => {
      if (palOnly && e.t !== "Local level") return;
      let s = 9;
      if (e.k === q) s = 0; else if (e.k.startsWith(q)) s = 1; else if (e.k.includes(q)) s = 2;
      else if (q.length >= 4) {
        const tol = q.length > 6 ? 2 : 1;
        if (lev(e.k, q) <= tol || e.k.split(" ").some(w => lev(w, q) <= tol)) s = 3;
      }
      if (s < 9) out.push({ e, s });
    });
    out.sort((a, b) => a.s - b.s || order[a.e.t] - order[b.e.t] || a.e.n.localeCompare(b.e.n));
    return { empty: false, list: out.slice(0, 12).map(o => o.e) };
  }

  let hl = [];
  function clearHl() { hl.forEach(id => layerById[id] && geojsonLayer.resetStyle(layerById[id])); hl = []; }
  function setHl(ids) {
    clearHl();
    ids.forEach(id => { const l = layerById[id]; if (l) { l.setStyle({ color: "#f59e0b", weight: 3.5, opacity: 1 }); l.bringToFront(); hl.push(id); } });
  }

  function wireSearch(input, box, palOnly, onPick) {
    let active = -1, items = [], t;
    const close = () => { box.classList.add("hidden"); input.setAttribute("aria-expanded", "false"); active = -1; clearHl(); };
    function render() {
      try {
        const r = runSearch(input.value, palOnly);
        box.textContent = ""; items = []; active = -1; clearHl();
        if (r.empty) {
          if (!input.value.trim()) return close();
          box.appendChild(el("div", "search-empty", "Please type the name using English letters, for example “Pokhara”."));
          box.classList.remove("hidden"); return;
        }
        if (!r.list.length) {
          const raw = input.value.trim();
          const msg = /[^\x00-\x7F]/.test(raw) && !norm(raw) ? "Please type the name using English letters, for example “Pokhara”." : "No match found. Check the spelling, or use the Province › District › Local level menus above.";
          box.appendChild(el("div", "search-empty", msg));
        } else {
          const dupNames = [...new Set(r.list.filter(e => e.dup).map(e => e.n))];
          const kinds = {};
          r.list.forEach(e => { (kinds[e.k] = kinds[e.k] || new Set()).add(e.t); });
          const mixed = r.list.filter(e => kinds[e.k].size > 1);
          const mixedNames = [...new Set(mixed.map(e => e.n))];
          if (mixedNames.length) box.appendChild(el("div", "search-note", "Did you mean the district or the local level? " + mixedNames.map(n => "“" + n + "”").join(", ") + " is both. Pick the one you want from this list."));
          if (dupNames.length) {
            box.appendChild(el("div", "search-note", "⚠ More than one local level is named " + dupNames.map(n => "“" + n + "”").join(", ") + ". Please choose the right one from this list using the district shown below each name. Spelling can differ, so if yours is missing, try another spelling or search by district."));
            setHl(r.list.filter(e => e.dup).map(e => e.id));
          }
          r.list.forEach(e => {
            const it = el("div", "search-item" + (e.dup || kinds[e.k].size > 1 ? " dup" : ""));
            it.setAttribute("role", "option"); it.tabIndex = -1;
            const b = el("strong", "", e.n + " (" + (e.t === "Local level" ? e.type : e.t) + ")");
            it.appendChild(b);
            if (e.sub) it.appendChild(el("span", "", e.sub)).style.cssText = "color:var(--muted);font-size:.8rem";
            it.onmousedown = ev => { ev.preventDefault(); pick(e); };
            box.appendChild(it); items.push({ it, e });
          });
        }
        box.classList.remove("hidden"); input.setAttribute("aria-expanded", "true");
      } catch (err) { box.textContent = ""; box.appendChild(el("div", "search-empty", "Search hit a problem. Please try a different word.")); box.classList.remove("hidden"); }
    }
    function pick(e) { close(); input.value = ""; onPick(e); input.blur(); }
    input.addEventListener("input", () => { clearTimeout(t); t = setTimeout(render, 120); });
    input.addEventListener("blur", () => setTimeout(close, 150));
    input.addEventListener("keydown", ev => {
      if (ev.key === "Escape") { close(); input.value = ""; return; }
      if (!items.length) return;
      if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
        ev.preventDefault();
        active = (active + (ev.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
        items.forEach((x, i) => x.it.classList.toggle("active", i === active));
        items[active].it.scrollIntoView({ block: "nearest" });
      } else if (ev.key === "Enter") {
        ev.preventDefault();
        if (active >= 0) pick(items[active].e);
        else if (items.length === 1) pick(items[0].e);   // several matches: make the user choose
      }
    });
  }

  /* ---------- compare ---------- */
  function updateCount() { $("cmpCount").textContent = cmp.length; }
  function updateCmpBtn() {
    const b = $("addCmpBtn"); if (!b) return;
    const has = cmp.includes(selectedPalikaId);
    b.textContent = has ? "✓ In comparison (remove)" : cmp.length >= 5 ? "Comparison is full (5 of 5)" : "+ Add to comparison";
    b.disabled = !has && cmp.length >= 5;
  }
  function toggleCmp(id) {
    if (cmp.includes(id)) cmp = cmp.filter(x => x !== id);
    else if (cmp.length < 5) cmp.push(id);
    updateCount(); updateCmpBtn(); renderCmp();
  }
  function renderCmp() {
    const chips = $("cmpChips"), body = $("cmpBody");
    chips.textContent = ""; body.textContent = "";
    cmp.forEach((id, i) => {
      const p = byId[id].properties, c = el("span", "chip");
      const dot = el("i"); dot.style.background = COLORS[i]; dot.textContent = i + 1;
      const x = el("button", "", "✕"); x.setAttribute("aria-label", "Remove " + p.name); x.onclick = () => toggleCmp(id);
      c.append(dot, document.createTextNode(p.name + " (" + dname(p.district) + ")"), x); chips.appendChild(c);
    });
    if (cmp.length < 2) {
      body.appendChild(el("div", "cmp-empty", cmp.length ? "Add at least one more local level to compare." : "Search above to add local levels, or open one on the map and choose “Add to comparison”."));
      return;
    }
    const idx = cmpIdx, info = INDEX_KB[idx];
    const cv = el("canvas"); cv.id = "cmpCanvas"; body.appendChild(cv);
    const maxMean = Math.max(...cmp.map(id => byId[id].properties.means[idx]));
    const t = el("table", "cmp-table"), hd = el("tr");
    ["", "Local level", "District", "30-year average (" + info.unit + ")", "Change per year", "Is the change real?"].forEach(h => hd.appendChild(el("th", "", h)));
    t.appendChild(hd);
    cmp.forEach((id, i) => {
      const p = byId[id].properties, tr = p.trends[idx] || {}, r = el("tr");
      const d = el("td"); const dot = el("i"); dot.style.cssText = "display:inline-block;width:.8rem;height:.8rem;border-radius:50%;background:" + COLORS[i]; d.appendChild(dot);
      const m = el("td", "", num(p.means[idx])); const bar = el("div", "bar"); bar.style.cssText = "background:" + COLORS[i] + ";width:" + Math.max(3, (p.means[idx] / maxMean) * 100) + "%"; m.appendChild(bar);
      const sig = el("td", "", tr.sig ? (tr.slope >= 0 ? "↑ Rising" : "↓ Falling") : "No clear change");
      r.append(d, el("td", "", p.name), el("td", "", dname(p.district)), m, el("td", "", sgn(tr.slope || 0) + " " + info.slopeUnit), sig);
      t.appendChild(r);
    });
    body.appendChild(t);
    drawCmp(cv, idx);
  }
  function drawCmp(cv, idx) {
    const dpr = window.devicePixelRatio || 1, W = cv.clientWidth || 800, H = 290;
    cv.width = W * dpr; cv.height = H * dpr;
    const c = cv.getContext("2d"); c.scale(dpr, dpr); c.clearRect(0, 0, W, H);
    const yrs = tsData.years, series = cmp.map(id => tsData.palika_timeseries[id][idx]);
    const all = series.flat(), lo = Math.min(...all), hi = Math.max(...all), pad = (hi - lo) * 0.08 || 1;
    const L0 = 52, R0 = W - 24, T0 = 14, B0 = H - 28, mn = lo - pad, mx = hi + pad;
    const X = i => L0 + (i / (yrs.length - 1)) * (R0 - L0), Y = v => B0 - ((v - mn) / (mx - mn)) * (B0 - T0);
    c.font = "11px sans-serif"; c.fillStyle = "#475569"; c.strokeStyle = "#e2e8f0"; c.lineWidth = 1;
    for (let g = 0; g <= 4; g++) {
      const v = mn + ((mx - mn) * g) / 4, y = Y(v);
      c.beginPath(); c.moveTo(L0, y); c.lineTo(R0, y); c.stroke(); c.textAlign = "right"; c.fillText(num(v), L0 - 6, y + 4);
    }
    c.textAlign = "center";
    yrs.forEach((y, i) => { if (i % 5 === 0 || i === yrs.length - 1) c.fillText(y, X(i), H - 8); });
    series.forEach((s, k) => {
      c.strokeStyle = COLORS[k]; c.lineWidth = 2.4; c.setLineDash(DASHES[k]); c.beginPath();
      s.forEach((v, i) => (i ? c.lineTo(X(i), Y(v)) : c.moveTo(X(i), Y(v)))); c.stroke(); c.setLineDash([]);
      c.fillStyle = COLORS[k]; c.textAlign = "left"; c.font = "bold 12px sans-serif"; c.fillText(String(k + 1), Math.min(R0 + 2, W - 10), Y(s[s.length - 1]) + 4);
    });
  }
  function openCmp() {
    if (!cmp.length && S.pal) cmp.push(S.pal);
    $("cmpModal").classList.remove("hidden"); renderCmp(); updateCount(); updateCmpBtn();
    $("cmpClose").focus();
  }

  /* ---------- init ---------- */
  window.addEventListener("DOMContentLoaded", () => {
    geojsonLayer.eachLayer(l => {
      layerById[l.feature.properties.id] = l;
      fastLayers.push({ l, p: l.feature.properties });
    });
    // Dedicated static Canvas panes so animating 753 municipalities never redraws static underlay or province/district borders
    const underlayPane = map.createPane("nepalUnderlayPane");
    underlayPane.style.zIndex = 350;
    underlayPane.style.pointerEvents = "none";
    borderPaneEl = map.createPane("nepalPalikaBorderPane");
    borderPaneEl.style.zIndex = 420;
    borderPaneEl.style.pointerEvents = "none";
    borderPaneEl.style.display = "none";
    const outlinePane = map.createPane("nepalOutlinePane");
    outlinePane.style.zIndex = 450;
    outlinePane.style.pointerEvents = "none";
    const underlayRenderer = L.canvas({ pane: "nepalUnderlayPane", padding: 0.25 });
    const borderMeshRenderer = L.canvas({ pane: "nepalPalikaBorderPane", padding: 0.25 });
    const outlineRenderer = L.canvas({ pane: "nepalOutlinePane", padding: 0.25 });

    nepalUnderlay = L.geoJSON(AB.provinces, {
      pane: "nepalUnderlayPane",
      renderer: underlayRenderer,
      style: underlayStyle,
      interactive: false
    }).addTo(map);
    palikaBorderMesh = L.geoJSON(geoData, {
      pane: "nepalPalikaBorderPane",
      renderer: borderMeshRenderer,
      style: borderMeshStyle,
      interactive: false
    }).addTo(map);
    provOutline = L.geoJSON(AB.provinces, { pane: "nepalOutlinePane", renderer: outlineRenderer, style: provStyle, interactive: false }).addTo(map);
    distOutline = L.geoJSON(AB.districts, { pane: "nepalOutlinePane", renderer: outlineRenderer, style: distStyle, interactive: false }).addTo(map);
    $("provSel").onchange = e => (e.target.value ? goProv(Number(e.target.value)) : goNation());
    $("distSel").onchange = e => (e.target.value ? goDist(e.target.value) : goProv(S.prov));
    $("palSel").onchange = e => (e.target.value ? goPal(Number(e.target.value)) : goDist(S.dist));
    $("resetMapBtn").addEventListener("click", goNation);
    $("openCmp").onclick = openCmp;
    $("cmpClose").onclick = () => $("cmpModal").classList.add("hidden");
    $("cmpModal").addEventListener("keydown", e => { if (e.key === "Escape") $("cmpModal").classList.add("hidden"); });
    $("addCmpBtn").onclick = () => toggleCmp(selectedPalikaId);
    const cite = $("citeModal");
    $("openCite").onclick = () => { cite.classList.remove("hidden"); $("citeClose").focus(); };
    $("citeClose").onclick = () => { cite.classList.add("hidden"); $("openCite").focus(); };
    cite.addEventListener("keydown", e => { if (e.key === "Escape") cite.classList.add("hidden"); });
    cite.addEventListener("click", e => { if (e.target === cite) cite.classList.add("hidden"); });
    $("copyCite").onclick = () => {
      const txt = $("citeText").textContent.trim() + " If you use this atlas in research, reports, or planning documents, please cite the associated publication.";
      const done = ok => { $("copyMsg").textContent = ok ? "Copied" : "Press Ctrl+C to copy the highlighted text"; setTimeout(() => ($("copyMsg").textContent = ""), 2500); };
      try { navigator.clipboard.writeText(txt).then(() => done(true), () => { window.getSelection().selectAllChildren($("citeText")); done(false); }); }
      catch (err) { window.getSelection().selectAllChildren($("citeText")); done(false); }
    };
    fill($("cmpIndex"), "", Object.values(INDEX_KB).map(i => [i.code, i.name + " (" + i.code + ")"]), activeIndex);
    $("cmpIndex").remove(0); cmpIdx = activeIndex; $("cmpIndex").value = cmpIdx;
    $("cmpIndex").onchange = e => { cmpIdx = e.target.value; renderCmp(); };
    // replace the original search box with the safer one
    const old = $("palikaSearch"), fresh = old.cloneNode(true);
    old.replaceWith(fresh);
    wireSearch(fresh, $("searchResults"), false, e => e.go());
    wireSearch($("cmpSearch"), $("cmpResults"), true, e => { if (!cmp.includes(e.id) && cmp.length < 5) toggleCmp(e.id); });
    refresh(); updateCmpBtn();
    const lg = $("mapLegend");
    // legend: tap its title to collapse/expand; starts collapsed on small screens so it never hides the map
    const leg = $("mapLegend");
    if (isCompact()) leg.classList.add("collapsed");
    leg.addEventListener("click", e => { if (e.target.closest(".legend-title")) leg.classList.toggle("collapsed"); });
    // Sticky right-panel close bar + close from anywhere (Escape key & empty map background click)
    const inspEl = $("palikaInspector"), stickyBar = $("inspStickyBar"), closeBtn = $("closeInspector");
    if (closeBtn) closeBtn.onclick = closeInspectorDrawer;
    if (inspEl && stickyBar) {
      inspEl.addEventListener("scroll", () => {
        stickyBar.classList.toggle("scrolled", inspEl.scrollTop > 40);
      }, { passive: true });
    }
    geojsonLayer.on("click", e => {
      if (e.originalEvent) e.originalEvent.__onFeature = true;
    });
    map.on("click", e => {
      if (e.originalEvent && e.originalEvent.__onFeature) return;
      if (document.body.classList.contains("inspector-open")) closeInspectorDrawer();
    });
    document.addEventListener("keydown", e => {
      if (e.key !== "Escape") return;
      const anyModalOpen = [...document.querySelectorAll(".modal")].some(m => !m.classList.contains("hidden"));
      if (!anyModalOpen && document.body.classList.contains("inspector-open")) {
        closeInspectorDrawer();
      }
    });

    // Left panel collapse / expand toggle for full-page map view
    function setLeftCollapsed(collapsed) {
      document.body.classList.toggle("left-collapsed", collapsed);
      const hideBtn = $("collapseLeftBtn"), edgeBtn = $("expandLeftBtn");
      if (hideBtn) hideBtn.setAttribute("aria-expanded", String(!collapsed));
      if (edgeBtn) {
        edgeBtn.setAttribute("aria-expanded", String(!collapsed));
        edgeBtn.title = collapsed ? "Open controls panel" : "Collapse left panel for full-page map";
        const arr = edgeBtn.querySelector(".let-arrow");
        if (arr) arr.textContent = collapsed ? "▶" : "◀";
      }
      const syncMap = () => { map.invalidateSize(); window.__refitIfNation(); };
      syncMap();
      setTimeout(syncMap, 260);
    }
    if ($("collapseLeftBtn")) $("collapseLeftBtn").onclick = () => setLeftCollapsed(true);
    if ($("expandLeftBtn")) $("expandLeftBtn").onclick = () => setLeftCollapsed(!document.body.classList.contains("left-collapsed"));

    fitNepal();
    if (window.ResizeObserver) { let ro; new ResizeObserver(() => { clearTimeout(ro); ro = setTimeout(() => { map.invalidateSize(); window.__refitIfNation(); }, 120); }).observe($("map")); }
    let rt; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { map.invalidateSize(); window.__refitIfNation(); }, 150); });
  });
})();
