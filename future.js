/* CMIP6 Future Climate Projections (2015–2100) + Observed/Future Period Toggle
   Layered cleanly onto app.js / extras.js / timeline.js without modifying Observed behavior. */
(function () {
  "use strict";

  const FS = window.FUTURE_SUMMARY;
  const FSEAS = window.FUTURE_SEASONAL;
  if (!FS) return;

  const $ = id => document.getElementById(id);

  const FUTURE_INDEX_KB = {
    TMm: {
      code: "TMm", name: "Annual Mean Temperature", cat: "temp", unit: "°C", slopeUnit: "°C/dec", hasPct: false, warmUp: true,
      what: "Average daily temperature across the entire year, projected across 4 bias-corrected CMIP6 GCMs under SSP2-4.5 and SSP5-8.5.",
      high: "Stronger warming shifts agro-ecological zones upslope, accelerates Himalayan snow/glacier melt, and increases evaporative demand.",
      low: "Cooler baseline or smaller projected warming magnitude.",
      policy: "Guides long-term crop zoning, heat-health preparedness, glacier/snowpack water planning, and vector-borne disease surveillance."
    },
    TXm: {
      code: "TXm", name: "Mean Daytime Maximum Temperature", cat: "temp", unit: "°C", slopeUnit: "°C/dec", hasPct: false, warmUp: true,
      what: "Average daily maximum (daytime peak) temperature across the year.",
      high: "Higher daytime heat intensifies soil moisture drying and heat stress for outdoor agricultural and construction workers.",
      low: "Milder daytime peak temperatures.",
      policy: "Supports heat-action plans, agricultural calendar adjustments, and cooling infrastructure sizing."
    },
    TX90p: {
      code: "TX90p", name: "Warm Days (>90th Percentile)", cat: "temp", unit: "%", slopeUnit: "%/dec", hasPct: true, warmUp: true,
      what: "Percentage of days per year when daytime maximum temperature exceeds the historical (1985–2014) 90th percentile.",
      high: "Unusually hot days become frequent—reaching >45–75% of the year under high-emissions late-century projections.",
      low: "Daytime heat frequency remains closer to historical norms.",
      policy: "Indicates growing thermal stress on rain-fed crops, livestock productivity, and peak daytime electricity demand."
    },
    TN90p: {
      code: "TN90p", name: "Warm Nights (>90th Percentile)", cat: "temp", unit: "%", slopeUnit: "%/dec", hasPct: true, warmUp: true,
      what: "Percentage of nights per year when minimum temperature exceeds the historical (1985–2014) 90th percentile.",
      high: "Frequent tropical/warm nights reduce nighttime cooling recovery for humans, livestock, and rice/wheat respiration.",
      low: "Nights remain relatively cool compared to daytime extremes.",
      policy: "Warming nights disproportionately drive urban heat discomfort and staple crop yield losses in the Terai and valleys."
    },
    WSDI: {
      code: "WSDI", name: "Warm Spell Duration Index", cat: "temp", unit: "days", slopeUnit: "days/dec", hasPct: true, warmUp: true,
      what: "Annual count of days belonging to warm spells of at least 6 consecutive days above the 90th percentile daytime high.",
      high: "Prolonged multi-week heat spells that amplify drought stress, wildfire danger, and heat morbidity.",
      low: "Shorter or infrequent multi-day warm spells.",
      policy: "Critical for municipal heatwave alerts, forest fire management, and irrigation scheduling."
    },
    FD: {
      code: "FD", name: "Frost Days (Tmin < 0°C)", cat: "temp", unit: "days", slopeUnit: "days/dec", hasPct: true, warmUp: false,
      what: "Annual count of days when daily minimum temperature falls below 0°C.",
      high: "Cold high-mountain and winter frost regimes.",
      low: "Rapid decline in frost days signals winter warming, reduced snow accumulation, and shifting temperate fruit chill hours.",
      policy: "Essential for high-altitude horticulture (apple/walnut chill requirements), winter snowpack storage, and road frost risk."
    },
    TX3TN3: {
      code: "TX3TN3", name: "Compound Hot Day & Night Events (3+ Days)", cat: "temp", unit: "events/yr", slopeUnit: "events/dec", hasPct: true, warmUp: true,
      what: "Occurrences of 3+ consecutive days where BOTH daytime high and nighttime low exceed their 90th percentiles.",
      high: "Severe compound heatwaves with no nighttime relief, creating acute public health and energy-grid emergencies.",
      low: "Rare multi-day compound heat extremes.",
      policy: "Directly informs Terai and river-valley heatwave early-warning systems, hospital readiness, and drinking water stations."
    },
    TXb3TNb3: {
      code: "TXb3TNb3", name: "Compound Cold Spell Events (3+ Days)", cat: "temp", unit: "events/yr", slopeUnit: "events/dec", hasPct: true, warmUp: false,
      what: "Occurrences of 3+ consecutive days where BOTH daytime high and nighttime low fall below the 10th percentile.",
      high: "Persistent cold-wave spells (e.g., winter fog/Shitlahar conditions).",
      low: "Near-elimination of severe compound cold spells under future warming.",
      policy: "Helps distinguish declining cold-wave exposure from residual winter vulnerability."
    },
    PRCPTOT: {
      code: "PRCPTOT", name: "Total Annual Wet-Day Rainfall", cat: "precip", unit: "mm", slopeUnit: "mm/dec", hasPct: true, warmUp: false,
      what: "Total annual precipitation on wet days (>= 1 mm), projected across the CMIP6 ensemble.",
      high: "Wetter annual totals—predominantly driven by stronger monsoon (JJAS) rainfall—raising flood and landslide hazard.",
      low: "Drier annual water availability, especially in rain-shadow or winter-drying pockets.",
      policy: "Informs basin water allocation, hydropower design, drainage capacity, and landslide stabilization."
    },
    SDII: {
      code: "SDII", name: "Simple Daily Rainfall Intensity", cat: "precip", unit: "mm/day", slopeUnit: "mm/day/dec", hasPct: true, warmUp: false,
      what: "Average rainfall intensity per wet day (PRCPTOT divided by wet-day count).",
      high: "More intense downpours per rainy day, increasing flash floods, gully erosion, and slope failure.",
      low: "Gentler daily rainfall distribution.",
      policy: "Guides rural road culvert sizing, check-dams, and soil conservation."
    },
    R20mm: {
      code: "R20mm", name: "Heavy Precipitation Days (>= 20 mm)", cat: "precip", unit: "days", slopeUnit: "days/dec", hasPct: true, warmUp: false,
      what: "Number of days per year with daily rainfall >= 20 mm.",
      high: "More frequent heavy rainfall days triggering shallow landslides, road washouts, and urban waterlogging.",
      low: "Fewer heavy downpour days per year.",
      policy: "Key metric for disaster preparedness, hillside drainage engineering, and agricultural flood insurance."
    },
    RX5day: {
      code: "RX5day", name: "Max 5-Day Consecutive Rainfall", cat: "precip", unit: "mm", slopeUnit: "mm/dec", hasPct: true, warmUp: false,
      what: "Maximum 5-day cumulative rainfall recorded in a year—capturing severe multi-day monsoon flood events.",
      high: "Sharp intensification of multi-day deluge extremes, elevating deep-seated landslide and major river flood risk.",
      low: "Lower multi-day peak flood rainfall.",
      policy: "Critical for bridge freeboard, embankment design, hydropower spillways, and emergency evacuation planning."
    },
    CDD: {
      code: "CDD", name: "Maximum Consecutive Dry Days", cat: "precip", unit: "days", slopeUnit: "days/dec", hasPct: true, warmUp: true,
      what: "Longest uninterrupted run of dry days (< 1 mm rain) in each year.",
      high: "Longer seasonal dry spells heighten pre-monsoon fire danger, spring depletion, and winter crop moisture deficit.",
      low: "Shorter dry spells with more frequent moisture breaks.",
      policy: "Prioritizes rainwater harvesting, spring-shed restoration, and wildfire firebreak planning."
    },
    R95pTOT: {
      code: "R95pTOT", name: "Very Wet Days Rainfall Share (>95th %)", cat: "precip", unit: "%", slopeUnit: "%/dec", hasPct: true, warmUp: false,
      what: "Share of annual total rainfall delivered by the top 5% wettest days.",
      high: "A growing fraction of annual rain arrives in concentrated extreme storms rather than gentle rain.",
      low: "Rainfall remains more evenly distributed across moderate rain days.",
      policy: "Highlights need for stormwater retention, recharge ponds, and flood-buffer zoning."
    },
    SPEI12: {
      code: "SPEI12", name: "12-Month Drought Index (SPEI-12)", cat: "precip", unit: "index", slopeUnit: "units/dec", hasPct: false, warmUp: false,
      what: "Standardized Precipitation-Evapotranspiration Index over 12 months, balancing water supply (rain) against warming-driven atmospheric demand (PET).",
      high: "Positive values indicate wetter-than-baseline annual water balance; negative values indicate drought conditions.",
      low: "Negative shift signals intensifying meteorological/agricultural drought despite rainfall changes.",
      policy: "Integrates temperature-driven evaporation into drought planning for irrigation and drinking water."
    },
    SPEI12_drought_pct: {
      code: "SPEI12_drought_pct", name: "Drought Months Share (SPEI-12 <= -1.0)", cat: "precip", unit: "%", slopeUnit: "%/dec", hasPct: false, warmUp: true,
      what: "Percentage of months in a year/horizon experiencing moderate-to-severe drought (SPEI-12 <= -1.0).",
      high: "Larger fraction of time spent in drought conditions.",
      low: "Fewer drought months as monsoon wetting outweighs evaporative demand.",
      policy: "Tracks drought frequency exposure for municipal drought contingency and food-security planning."
    }
  };

  const REGIME_COLORS = {
    "Himalayan": "#1e40af",
    "Mid-Hill": "#0f766e",
    "Terai": "#d97706"
  };

  const SEAS_LABELS = {
    DJF: "Winter (DJF)",
    MAM: "Pre-monsoon (MAM)",
    JJAS: "Monsoon (JJAS)",
    ON: "Post-monsoon (ON)"
  };

  // Field indices in FS.palikas[pid][ssp][idx]
  const F = {
    HIST: 0, MID: 1, MID_MIN: 2, MID_MAX: 3, LATE: 4, LATE_MIN: 5, LATE_MAX: 6,
    D_MID: 7, D_MID_PCT: 8, D_LATE: 9, D_LATE_PCT: 10,
    SEN: 11, OLS: 12, MK_P: 13, MK_SIG: 14, AGREE: 15, DIR: 16
  };

  let activePeriod = "observed"; // "observed" | "future"
  let activeSsp = "ssp245";
  let activeModel = "ensemble"; // "ensemble" | modelName
  let futCat = "temp";
  let futIdx = "TMm";
  let futMode = "d_mid"; // d_mid | d_late | mid | late | sen | agree | regime | year
  let futPct = false;
  let futRegHorizon = "late"; // hist | mid | late | changed | novel

  // Future year-by-year animation state (1985–2100)
  let futYearPos = 0, futPlaying = false, futRaf = 0, futLastT = 0, futLastPaint = 0;
  const futYearStatsCache = {};

  // Lazy-loaded time series cache per index
  const tsCache = {};
  const tsLoading = {};
  const tsQueue = {};

  // Future Compare state
  let futCmpSsp = "ssp245";
  let futCmpIdx = "TMm";

  window.__FUTURE_TS_CB = function (idx, payload) {
    tsCache[idx] = payload;
    tsLoading[idx] = false;
    const q = tsQueue[idx] || [];
    tsQueue[idx] = [];
    q.forEach(fn => fn(payload));
  };

  function ensureIndexTS(idx, cb) {
    if (tsCache[idx]) {
      if (cb) cb(tsCache[idx]);
      return;
    }
    if (cb) (tsQueue[idx] = tsQueue[idx] || []).push(cb);
    if (tsLoading[idx]) return;
    tsLoading[idx] = true;
    const st = $("futChartStatus");
    if (st && activePeriod === "future") st.classList.remove("hidden");
    const sc = document.createElement("script");
    sc.src = "data/future_ts/" + encodeURIComponent(idx) + ".js";
    sc.onload = () => { if ($("futChartStatus")) $("futChartStatus").classList.add("hidden"); };
    sc.onerror = () => {
      tsLoading[idx] = false;
      if ($("futChartStatus")) {
        $("futChartStatus").textContent = "Could not load time series for " + idx + ".";
        $("futChartStatus").classList.remove("hidden");
      }
    };
    document.body.appendChild(sc);
  }

  function fmt(v, dec = 2) {
    if (v == null || isNaN(v)) return "—";
    if (Math.abs(v) >= 1000) return Number(v).toFixed(0);
    if (Math.abs(v) >= 100) return Number(v).toFixed(1);
    return Number(v).toFixed(dec);
  }
  function sgn(v, dec = 2) {
    if (v == null || isNaN(v)) return "—";
    return (v >= 0 ? "+" : "") + fmt(v, dec);
  }

  function getModelIndex() {
    if (activeModel === "ensemble") return -1;
    return FS.meta.scenarios[activeSsp].models.indexOf(activeModel);
  }

  // Returns { hist, mid, late, d_mid, d_late, d_mid_pct, d_late_pct, mid_min, mid_max, late_min, late_max, sen, mk_p, mk_sig, agree, dir }
  function getPalikaStats(pid, ssp = activeSsp, idx = futIdx) {
    const pData = FS.palikas[String(pid)];
    if (!pData) return null;
    const arr = pData[ssp][idx];
    if (!arr) return null;
    const base = {
      hist: arr[F.HIST], mid: arr[F.MID], mid_min: arr[F.MID_MIN], mid_max: arr[F.MID_MAX],
      late: arr[F.LATE], late_min: arr[F.LATE_MIN], late_max: arr[F.LATE_MAX],
      d_mid: arr[F.D_MID], d_mid_pct: arr[F.D_MID_PCT],
      d_late: arr[F.D_LATE], d_late_pct: arr[F.D_LATE_PCT],
      sen: arr[F.SEN], ols: arr[F.OLS], mk_p: arr[F.MK_P], mk_sig: arr[F.MK_SIG],
      agree: arr[F.AGREE], dir: arr[F.DIR], isSingleModel: false
    };
    const mIdx = getModelIndex();
    if (mIdx >= 0 && ssp === activeSsp && idx === futIdx && tsCache[idx]) {
      const mh = tsCache[idx].horizons[String(pid)]?.[ssp]?.[mIdx];
      if (mh) {
        const [h, m, l] = mh;
        const dm = m - h, dl = l - h;
        const dmp = Math.abs(h) > 1e-6 ? (dm / Math.abs(h)) * 100 : 0;
        const dlp = Math.abs(h) > 1e-6 ? (dl / Math.abs(h)) * 100 : 0;
        return {
          ...base,
          hist: h, mid: m, mid_min: m, mid_max: m,
          late: l, late_min: l, late_max: l,
          d_mid: dm, d_mid_pct: dmp, d_late: dl, d_late_pct: dlp,
          isSingleModel: true
        };
      }
    }
    return base;
  }

  function getMapMetricValue(pid) {
    const st = getPalikaStats(pid);
    if (!st) return null;
    const info = FUTURE_INDEX_KB[futIdx];
    const usePct = futPct && info.hasPct;
    if (futMode === "d_mid") return usePct ? st.d_mid_pct : st.d_mid;
    if (futMode === "d_late") return usePct ? st.d_late_pct : st.d_late;
    if (futMode === "mid") return st.mid;
    if (futMode === "late") return st.late;
    if (futMode === "sen") return st.sen;
    return st.d_mid;
  }

  function futValueAtYear(pid, pos) {
    const pack = tsCache[futIdx];
    if (!pack) return null;
    const seriesList = pack.ts[String(pid)]?.[activeSsp];
    if (!seriesList || !seriesList.length) return null;
    const N = pack.years.length;
    const i = Math.min(N - 1, Math.floor(pos));
    const i2 = Math.min(N - 1, i + 1);
    const f = pos - i;
    const mIdx = getModelIndex();
    const valAt = k => {
      if (mIdx >= 0) return seriesList[mIdx][k];
      let sum = 0, cnt = 0;
      for (let m = 0; m < seriesList.length; m++) {
        const v = seriesList[m][k];
        if (v != null) { sum += v; cnt++; }
      }
      return cnt ? sum / cnt : null;
    };
    const v1 = valAt(i), v2 = valAt(i2);
    if (v1 == null) return v2;
    if (v2 == null) return v1;
    return v1 + (v2 - v1) * f;
  }

  function getFutureYearStats(idx, ssp, mKey) {
    const cacheKey = `${idx}|${ssp}|${mKey}`;
    if (futYearStatsCache[cacheKey]) return futYearStatsCache[cacheKey];
    const pack = tsCache[idx];
    if (!pack) return null;
    const vals = [];
    const mIdx = mKey === "ensemble" ? -1 : FS.meta.scenarios[ssp].models.indexOf(mKey);
    const N = pack.years.length;
    geoData.features.forEach(f => {
      const seriesList = pack.ts[String(f.properties.id)]?.[ssp];
      if (!seriesList) return;
      for (let k = 0; k < N; k++) {
        if (mIdx >= 0) {
          if (seriesList[mIdx][k] != null) vals.push(seriesList[mIdx][k]);
        } else {
          let s = 0, c = 0;
          for (let m = 0; m < seriesList.length; m++) {
            if (seriesList[m][k] != null) { s += seriesList[m][k]; c++; }
          }
          if (c) vals.push(s / c);
        }
      }
    });
    const q = getQuantiles(vals, [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]);
    return (futYearStatsCache[cacheKey] = { stops: [q[0], q[2], q[4], q[6], q[8]], breaks: [q[1], q[3], q[5], q[7]] });
  }

  /* ---------- Color palettes & Future Map Color ---------- */
  const PAL_WARM = ["#fde68a", "#fbbf24", "#f97316", "#dc2626", "#7f1d1d"];
  const PAL_RAIN = ["#a3e0fe", "#58b5e5", "#008ac3", "#075987", "#002e50"];
  const PAL_COLD = ["#e0f2fe", "#7dd3fc", "#0284c7", "#1e40af", "#172554"];

  function getFutureColor(props) {
    const pid = props.id;
    const pData = FS.palikas[String(pid)];
    if (!pData) return "#cbd5e1";

    if (futMode === "regime") {
      const reg = pData.reg;
      const prefix = activeSsp === "ssp245" ? "s245" : "s585";
      if (futRegHorizon === "hist") return REGIME_COLORS[reg.h_km] || "#94a3b8";
      if (futRegHorizon === "mid") return REGIME_COLORS[reg[prefix + "_m"]] || "#94a3b8";
      if (futRegHorizon === "late") return REGIME_COLORS[reg[prefix + "_l"]] || "#94a3b8";
      if (futRegHorizon === "changed") {
        const tr = reg[prefix + "_l_tr"];
        if (!reg[prefix + "_l_chg"]) return "#cbd5e1";
        if (tr.includes("Mid-Hill -> Terai")) return "#dc2626";
        if (tr.includes("Himalayan -> Mid-Hill")) return "#0f766e";
        if (tr.includes("Himalayan -> Terai")) return "#7c3aed";
        return "#f59e0b";
      }
      if (futRegHorizon === "novel") {
        return reg[prefix + "_l_nov"] ? "#dc2626" : "#94a3b8";
      }
    }

    if (futMode === "agree") {
      const st = getPalikaStats(pid);
      if (!st) return "#cbd5e1";
      if (st.agree === "4/4") return "#0f766e";
      if (st.agree === "3/4") return "#38bdf8";
      return "#f59e0b";
    }

    if (futMode === "year") {
      const v = futValueAtYear(pid, futYearPos);
      if (v == null) return "#e2e8f0";
      const ys = getFutureYearStats(futIdx, activeSsp, activeModel);
      if (!ys) return "#e2e8f0";
      const info = FUTURE_INDEX_KB[futIdx];
      const pl = info.cat === "temp" || futIdx === "CDD" || futIdx === "SPEI12_drought_pct" ? PAL_WARM : PAL_RAIN;
      if (v <= ys.stops[0]) return pl[0];
      for (let k = 1; k < 5; k++) {
        if (v <= ys.stops[k]) return interpolateColor(pl[k - 1], pl[k], (v - ys.stops[k - 1]) / (ys.stops[k] - ys.stops[k - 1] || 1));
      }
      return pl[4];
    }

    const val = getMapMetricValue(pid);
    if (val == null || isNaN(val)) return "#cbd5e1";
    const allVals = geoData.features.map(f => getMapMetricValue(f.properties.id)).filter(v => v != null && !isNaN(v));
    const minV = Math.min(...allVals);
    const maxV = Math.max(...allVals);
    const info = FUTURE_INDEX_KB[futIdx];

    // Diverging scale when values cross zero in delta or trend modes
    if ((futMode === "d_mid" || futMode === "d_late" || futMode === "sen") && minV < -1e-6 && maxV > 1e-6) {
      const posColor = (futIdx === "CDD" || futIdx === "SPEI12_drought_pct" || info.cat === "temp") ? "#b91c1c" : "#0f766e";
      const posLight = (futIdx === "CDD" || futIdx === "SPEI12_drought_pct" || info.cat === "temp") ? "#fecaca" : "#99f6e4";
      const negColor = (futIdx === "CDD" || futIdx === "SPEI12_drought_pct") ? "#0369a1" : "#b45309";
      const negLight = (futIdx === "CDD" || futIdx === "SPEI12_drought_pct") ? "#bae6fd" : "#fde68a";
      if (val >= 0) {
        const ratio = Math.min(val / (Math.max(maxV, 1e-6) * 0.85), 1);
        return interpolateColor(posLight, posColor, ratio);
      } else {
        const ratio = Math.min(Math.abs(val) / (Math.abs(Math.min(minV, -1e-6)) * 0.85), 1);
        return interpolateColor(negLight, negColor, ratio);
      }
    }

    const [q20, q40, q60, q80] = getQuantiles(allVals, [0.2, 0.4, 0.6, 0.8]);
    let palette = PAL_RAIN;
    if (info.cat === "temp") {
      palette = (futIdx === "FD" || futIdx === "TXb3TNb3") && (futMode === "mid" || futMode === "late") ? PAL_COLD : PAL_WARM;
      if ((futIdx === "FD" || futIdx === "TXb3TNb3") && (futMode === "d_mid" || futMode === "d_late" || futMode === "sen")) {
        palette = ["#1e3a8a", "#2563eb", "#60a5fa", "#bae6fd", "#f1f5f9"];
      }
    } else if (futIdx === "CDD" || futIdx === "SPEI12_drought_pct") {
      palette = PAL_WARM;
    }
    if (val <= q20) return palette[0];
    if (val <= q40) return palette[1];
    if (val <= q60) return palette[2];
    if (val <= q80) return palette[3];
    return palette[4];
  }

  function updateFutureLegend() {
    const leg = $("mapLegend");
    const info = FUTURE_INDEX_KB[futIdx];
    const sspLabel = activeSsp === "ssp245" ? "SSP2-4.5" : "SSP5-8.5";

    if (futMode === "regime") {
      if (futRegHorizon === "changed") {
        leg.innerHTML = `<div class="legend-title">Climate Regime Shifts (${sspLabel}, Late)</div>
          <div class="legend-row"><span class="legend-swatch" style="background:#0f766e"></span><span>Himalayan → Mid-Hill</span></div>
          <div class="legend-row"><span class="legend-swatch" style="background:#7c3aed"></span><span>Himalayan → Terai</span></div>
          <div class="legend-row"><span class="legend-swatch" style="background:#dc2626"></span><span>Mid-Hill → Terai / Other</span></div>
          <div class="legend-row"><span class="legend-swatch" style="background:#f59e0b"></span><span>Terai → Mid-Hill</span></div>
          <div class="legend-row"><span class="legend-swatch" style="background:#cbd5e1"></span><span>No Regime Transition</span></div>`;
        return;
      }
      if (futRegHorizon === "novel") {
        leg.innerHTML = `<div class="legend-title">Novel Non-Analog Climates (${sspLabel}, Late)</div>
          <div class="legend-row"><span class="legend-swatch" style="background:#dc2626"></span><span>Novel Non-Analog Climate</span></div>
          <div class="legend-row"><span class="legend-swatch" style="background:#94a3b8"></span><span>Within Historical Analog Envelope</span></div>`;
        return;
      }
      const hTitle = futRegHorizon === "hist" ? "Baseline (1985–2014)" : futRegHorizon === "mid" ? "Mid-Century (2041–2070)" : "Late-Century (2071–2100)";
      leg.innerHTML = `<div class="legend-title">Climate Regimes · ${hTitle}</div>
        <div class="legend-row"><span class="legend-swatch" style="background:#1e40af"></span><span>Himalayan Cold &amp; Frost-Prone</span></div>
        <div class="legend-row"><span class="legend-swatch" style="background:#0f766e"></span><span>Mid-Hill Wet Orographic</span></div>
        <div class="legend-row"><span class="legend-swatch" style="background:#d97706"></span><span>Terai Warm &amp; Dry-Spell Prone</span></div>`;
      return;
    }

    if (futMode === "agree") {
      leg.innerHTML = `<div class="legend-title">${info.code} Model Sign Agreement (${sspLabel})</div>
        <div class="legend-row"><span class="legend-swatch" style="background:#0f766e"></span><span>All 4 / 4 GCMs Agree</span></div>
        <div class="legend-row"><span class="legend-swatch" style="background:#38bdf8"></span><span>3 / 4 GCMs Agree (Robust)</span></div>
        <div class="legend-row"><span class="legend-swatch" style="background:#f59e0b"></span><span>&lt; 3 / 4 Agree (Uncertain)</span></div>`;
      return;
    }

    if (futMode === "year") {
      const ys = getFutureYearStats(futIdx, activeSsp, activeModel);
      if (!ys) {
        leg.innerHTML = `<div class="legend-title">Loading ${info.code} yearly data…</div>`;
        return;
      }
      const pl = info.cat === "temp" || futIdx === "CDD" || futIdx === "SPEI12_drought_pct" ? PAL_WARM : PAL_RAIN;
      const b = ys.breaks;
      leg.innerHTML = `<div class="legend-title">${info.code} (${info.unit}) · ${sspLabel}</div>
        <div class="legend-row"><span class="legend-swatch" style="background:${pl[0]}"></span><span>&le; ${b[0].toFixed(1)} (Lowest 20%)</span></div>
        <div class="legend-row"><span class="legend-swatch" style="background:${pl[1]}"></span><span>${b[0].toFixed(1)} – ${b[1].toFixed(1)}</span></div>
        <div class="legend-row"><span class="legend-swatch" style="background:${pl[2]}"></span><span>${b[1].toFixed(1)} – ${b[2].toFixed(1)}</span></div>
        <div class="legend-row"><span class="legend-swatch" style="background:${pl[3]}"></span><span>${b[2].toFixed(1)} – ${b[3].toFixed(1)}</span></div>
        <div class="legend-row"><span class="legend-swatch" style="background:${pl[4]}"></span><span>&gt; ${b[3].toFixed(1)} (Highest 20%)</span></div>`;
      return;
    }

    const usePct = futPct && info.hasPct && (futMode === "d_mid" || futMode === "d_late");
    const unitLabel = futMode === "sen" ? info.slopeUnit : (usePct ? "%" : info.unit);
    const modeName = {
      d_mid: "Mid-Century Δ (2041–2070)",
      d_late: "Late-Century Δ (2071–2100)",
      mid: "Mid-Century Mean (2041–2070)",
      late: "Late-Century Mean (2071–2100)",
      sen: "2015–2100 Sen's Slope"
    }[futMode];

    const allVals = geoData.features.map(f => getMapMetricValue(f.properties.id)).filter(v => v != null && !isNaN(v));
    const minV = Math.min(...allVals), maxV = Math.max(...allVals);
    if ((futMode === "d_mid" || futMode === "d_late" || futMode === "sen") && minV < -1e-6 && maxV > 1e-6) {
      const posColor = (futIdx === "CDD" || futIdx === "SPEI12_drought_pct" || info.cat === "temp") ? "#b91c1c" : "#0f766e";
      const posLight = (futIdx === "CDD" || futIdx === "SPEI12_drought_pct" || info.cat === "temp") ? "#fecaca" : "#99f6e4";
      const negColor = (futIdx === "CDD" || futIdx === "SPEI12_drought_pct") ? "#0369a1" : "#b45309";
      const negLight = (futIdx === "CDD" || futIdx === "SPEI12_drought_pct") ? "#bae6fd" : "#fde68a";
      leg.innerHTML = `<div class="legend-title">${info.code} ${modeName} (${unitLabel})</div>
        <div class="legend-row"><span class="legend-swatch" style="background:${posColor}"></span><span>Strong Increase (up to ${sgn(maxV, 1)})</span></div>
        <div class="legend-row"><span class="legend-swatch" style="background:${posLight}"></span><span>Slight Increase (&gt; 0)</span></div>
        <div class="legend-row"><span class="legend-swatch" style="background:${negLight}"></span><span>Slight Decrease (&lt; 0)</span></div>
        <div class="legend-row"><span class="legend-swatch" style="background:${negColor}"></span><span>Strong Decrease (down to ${fmt(minV, 1)})</span></div>`;
      return;
    }

    const [q20, q40, q60, q80] = getQuantiles(allVals, [0.2, 0.4, 0.6, 0.8]);
    let palette = PAL_RAIN;
    if (info.cat === "temp") {
      palette = (futIdx === "FD" || futIdx === "TXb3TNb3") && (futMode === "mid" || futMode === "late") ? PAL_COLD : PAL_WARM;
      if ((futIdx === "FD" || futIdx === "TXb3TNb3") && (futMode === "d_mid" || futMode === "d_late" || futMode === "sen")) {
        palette = ["#1e3a8a", "#2563eb", "#60a5fa", "#bae6fd", "#f1f5f9"];
      }
    } else if (futIdx === "CDD" || futIdx === "SPEI12_drought_pct") {
      palette = PAL_WARM;
    }
    const fmtQ = v => (futMode === "d_mid" || futMode === "d_late" || futMode === "sen" ? sgn(v, 1) : fmt(v, 1));
    leg.innerHTML = `<div class="legend-title">${info.code} ${modeName} (${unitLabel})</div>
      <div class="legend-row"><span class="legend-swatch" style="background:${palette[0]}"></span><span>&le; ${fmtQ(q20)} (Lowest 20%)</span></div>
      <div class="legend-row"><span class="legend-swatch" style="background:${palette[1]}"></span><span>${fmtQ(q20)} – ${fmtQ(q40)}</span></div>
      <div class="legend-row"><span class="legend-swatch" style="background:${palette[2]}"></span><span>${fmtQ(q40)} – ${fmtQ(q60)}</span></div>
      <div class="legend-row"><span class="legend-swatch" style="background:${palette[3]}"></span><span>${fmtQ(q60)} – ${fmtQ(q80)}</span></div>
      <div class="legend-row"><span class="legend-swatch" style="background:${palette[4]}"></span><span>&gt; ${fmtQ(q80)} (Highest 20%)</span></div>`;
  }

  /* ---------- Left Panel Rendering ---------- */
  function renderModelSelect() {
    const sel = $("futModelSel");
    sel.innerHTML = "";
    sel.appendChild(new Option("Multi-Model Ensemble (4 GCMs)", "ensemble"));
    FS.meta.scenarios[activeSsp].models.forEach(m => sel.appendChild(new Option(m, m)));
    if (activeModel !== "ensemble" && !FS.meta.scenarios[activeSsp].models.includes(activeModel)) {
      activeModel = "ensemble";
    }
    sel.value = activeModel;
  }

  function renderFutureIndexPills() {
    const container = $("futIndexPills");
    container.innerHTML = "";
    Object.values(FUTURE_INDEX_KB)
      .filter(item => item.cat === futCat)
      .forEach(item => {
        const btn = document.createElement("button");
        btn.className = "index-pill" + (item.code === futIdx ? " active" : "");
        btn.innerHTML = `<b>${item.name}</b><small>${item.code}</small>`;
        btn.onclick = () => {
          futIdx = item.code;
          renderFutureIndexPills();
          updateFutureExplainer();
          if (activeModel !== "ensemble" || futMode === "year") {
            ensureIndexTS(futIdx, () => {
              updateMapStyles();
              renderFutureInspector(selectedPalikaId);
            });
          } else {
            updateMapStyles();
            renderFutureInspector(selectedPalikaId);
          }
        };
        container.appendChild(btn);
      });
  }

  function updateFutureExplainer() {
    const info = FUTURE_INDEX_KB[futIdx];
    $("futExpCode").textContent = info.code;
    $("futExpUnit").textContent = info.unit;
    $("futExpTitle").textContent = info.name;
    $("futExpWhat").textContent = info.what;
    $("futExpHigh").textContent = info.high;
    $("futExpLow").textContent = info.low;
    $("futExpPolicy").textContent = info.policy;

    const unitRow = $("futUnitToggleRow");
    unitRow.classList.toggle("hidden", !(info.hasPct && (futMode === "d_mid" || futMode === "d_late")));
    $("futRegimePeriodRow").classList.toggle("hidden", futMode !== "regime");

    // National snapshot from FS.tables
    const sspKey = activeSsp === "ssp245" ? "SSP2-4.5" : "SSP5-8.5";
    const annRow = FS.tables.annual_changes.find(r => r.Index.startsWith(info.code + " "));
    const agrRow = FS.tables.model_agreement.find(r => r.Scenario === sspKey && r.Index === info.code);
    const trRow = FS.tables.trend_robustness.find(r => r.Source === sspKey && r.Index === info.code);

    if (annRow) {
      const midD = annRow[sspKey + "_Mid_Delta"];
      const lateD = annRow[sspKey + "_Late_Delta"];
      const agrTxt = agrRow ? `${agrRow.Agree_Robust_ge3of4_pct}% of local levels have ≥3/4 GCM agreement` : "";
      const trTxt = trRow ? `Sen's slope: <strong>${trRow.Mean_Sen_Slope} ${trRow.Unit}</strong> (${trRow.MK_sig_pct}% MK sig.)` : "";
      $("futNatStatStrip").innerHTML =
        `<strong>National ${sspKey} Snapshot (753 LLAUs):</strong><br/>` +
        `Baseline (1985–2014): <strong>${annRow["Observed_1985–2014"]} ${info.unit}</strong><br/>` +
        `Mid-Century Δ: <strong>${midD}</strong><br/>` +
        `Late-Century Δ: <strong>${lateD}</strong><br/>` +
        `${trTxt}${agrTxt ? " · " + agrTxt : ""}`;
    } else {
      // Fallback for SPEI12_drought_pct: compute national mean directly from palikas
      let hSum = 0, mSum = 0, lSum = 0, n = 0;
      geoData.features.forEach(f => {
        const s = getPalikaStats(f.properties.id, activeSsp, futIdx);
        if (s) { hSum += s.hist; mSum += s.d_mid; lSum += s.d_late; n++; }
      });
      $("futNatStatStrip").innerHTML =
        `<strong>National ${sspKey} Snapshot (${n} LLAUs):</strong><br/>` +
        `Baseline (1985–2014): <strong>${(hSum / n).toFixed(1)}%</strong><br/>` +
        `Mid-Century Δ: <strong>${sgn(mSum / n, 1)}%</strong> · Late-Century Δ: <strong>${sgn(lSum / n, 1)}%</strong>`;
    }
  }

  /* ---------- Right Inspector Rendering ---------- */
  function renderFutureInspector(pid) {
    if (activePeriod !== "future") return;
    const feat = geoData.features.find(f => f.properties.id === Number(pid));
    if (!feat) return;
    const p = feat.properties;
    const pData = FS.palikas[String(pid)];
    if (!pData) return;

    const info = FUTURE_INDEX_KB[futIdx];
    const st = getPalikaStats(pid);
    const sspLabel = activeSsp === "ssp245" ? "SSP2-4.5" : "SSP5-8.5";
    const prefix = activeSsp === "ssp245" ? "s245" : "s585";
    const reg = pData.reg;

    // Header badge update
    const clEl = $("inspCluster");
    const lateReg = reg[prefix + "_l"];
    clEl.textContent = `${lateReg} (Late ${sspLabel})`;
    const rc = REGIME_COLORS[lateReg] || "#0f766e";
    clEl.style.background = rc + "22";
    clEl.style.color = rc;

    $("futTablePalikaName").textContent = p.name;

    // Regime & transition card
    const midReg = reg[prefix + "_m"];
    const chgBadge = reg[prefix + "_l_chg"] ? `<span class="reg-shift-badge">Regime Shift: ${reg[prefix + "_l_tr"]}</span>` : "";
    const novBadge = reg[prefix + "_l_nov"] ? `<span class="reg-novel-badge">Novel Non-Analog Climate</span>` : "";
    $("futRegimeBanner").innerHTML =
      `<strong>Climate Regime Trajectory (${sspLabel}):</strong> ` +
      `Baseline <strong>${reg.h_km}</strong> → Mid <strong>${midReg}</strong> → Late <strong>${lateReg}</strong> ` +
      `(model agreement: ${reg[prefix + "_l_agr"]})${chgBadge}${novBadge}`;

    // Plain summary
    const modelNote = st.isSingleModel ? `model <strong>${activeModel}</strong>` : `the 4-GCM ensemble`;
    const pctMidTxt = info.hasPct ? ` (${sgn(st.d_mid_pct, 1)}%)` : "";
    const pctLateTxt = info.hasPct ? ` (${sgn(st.d_late_pct, 1)}%)` : "";
    $("futInspPlainSummary").innerHTML =
      `<strong>${p.name} under ${sspLabel} (${modelNote}):</strong> ` +
      `From a historical baseline of <strong>${fmt(st.hist)} ${info.unit}</strong> (1985–2014), ` +
      `<strong>${info.code}</strong> is projected to shift by <strong>${sgn(st.d_mid)} ${info.unit}${pctMidTxt}</strong> in mid-century (2041–2070) ` +
      `and <strong>${sgn(st.d_late)} ${info.unit}${pctLateTxt}</strong> by late century (2071–2100). ` +
      `Multi-model sign agreement is <strong>${st.agree}</strong>.`;

    // KPI Cards
    $("futKpiBase").textContent = `${fmt(st.hist)} ${info.unit}`;
    $("futKpiBaseSub").textContent = `1985–2014 (${st.isSingleModel ? activeModel : "4-GCM mean"})`;

    $("futKpiMid").textContent = `${fmt(st.mid)} ${info.unit}`;
    $("futKpiMidSub").textContent = st.isSingleModel
      ? `Δ ${sgn(st.d_mid)} ${info.unit}${pctMidTxt}`
      : `Δ ${sgn(st.d_mid)} (${fmt(st.mid_min)}–${fmt(st.mid_max)})`;

    $("futKpiLate").textContent = `${fmt(st.late)} ${info.unit}`;
    $("futKpiLateSub").textContent = st.isSingleModel
      ? `Δ ${sgn(st.d_late)} ${info.unit}${pctLateTxt}`
      : `Δ ${sgn(st.d_late)} (${fmt(st.late_min)}–${fmt(st.late_max)})`;

    $("futKpiTrend").textContent = `${sgn(st.sen, 2)} ${info.slopeUnit}`;
    $("futKpiTrendSub").textContent = `MK p=${st.mk_p} (${st.mk_sig ? "sig." : "ns"}) · ${st.agree} agree`;

    $("futChartTitle").textContent = `${info.code} (${info.unit}) in ${p.name} (1985–2100)`;

    ensureIndexTS(futIdx, payload => {
      drawFutureTSChart(pid, futIdx, payload);
      renderGcmTable(pid, futIdx, payload);
    });
    renderSeasonalCard(pid, futIdx);
    renderFutureIndicesTable(pid);
    syncFutCmpUI();
  }

  function syncFutCmpUI() {
    if (activePeriod !== "future") return;
    queueMicrotask(() => {
      if (activePeriod !== "future") return;
      $("cmpCount").textContent = futCmpIds.length;
      const b = $("addCmpBtn");
      if (b) {
        const has = futCmpIds.includes(selectedPalikaId);
        b.textContent = has ? "✓ In Future comparison (remove)" : futCmpIds.length >= 5 ? "Comparison is full (5 of 5)" : "+ Add to Future comparison";
        b.disabled = !has && futCmpIds.length >= 5;
      }
    });
  }

  function drawFutureTSChart(pid, idx, payload) {
    const canvas = $("futTsCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const w = rect.width, h = rect.height;
    ctx.clearRect(0, 0, w, h);

    const years = payload.years;
    const palTs = payload.ts[String(pid)];
    if (!palTs) return;

    const showBoth = $("futShowBothSsp").checked;
    const showSpread = $("futShowSpread").checked;
    const showModels = $("futShowModels").checked;
    const sspsToDraw = showBoth ? ["ssp245", "ssp585"] : [activeSsp];

    const statsBySsp = {};
    const allVals = [];
    sspsToDraw.forEach(ssp => {
      const modelsArr = palTs[ssp];
      const mean = [], mn = [], mx = [];
      for (let i = 0; i < years.length; i++) {
        const vs = [];
        for (let m = 0; m < modelsArr.length; m++) {
          if (modelsArr[m][i] != null) vs.push(modelsArr[m][i]);
        }
        if (vs.length) {
          mean.push(vs.reduce((a, b) => a + b, 0) / vs.length);
          mn.push(Math.min(...vs));
          mx.push(Math.max(...vs));
          if (showSpread || showModels) {
            allVals.push(Math.min(...vs), Math.max(...vs));
          } else {
            allVals.push(mean[mean.length - 1]);
          }
        } else {
          mean.push(null); mn.push(null); mx.push(null);
        }
      }
      statsBySsp[ssp] = { mean, mn, mx, modelsArr };
    });

    if (!allVals.length) return;
    let minY = Math.min(...allVals), maxY = Math.max(...allVals);
    if (maxY === minY) { maxY += 1; minY -= 1; }
    const padY = (maxY - minY) * 0.1;
    minY -= padY; maxY += padY;

    const pad = { top: 14, right: 14, bottom: 26, left: 46 };
    const pw = w - pad.left - pad.right, ph = h - pad.top - pad.bottom;
    const xPos = i => pad.left + (i / (years.length - 1)) * pw;
    const yPos = v => pad.top + ph - ((v - minY) / (maxY - minY)) * ph;

    // Historical shading (1985–2014)
    const idx2014 = years.indexOf(2014);
    if (idx2014 > 0) {
      ctx.fillStyle = "rgba(148, 163, 184, 0.12)";
      ctx.fillRect(pad.left, pad.top, xPos(idx2014) - pad.left, ph);
      ctx.strokeStyle = "#cbd5e1";
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(xPos(idx2014), pad.top);
      ctx.lineTo(xPos(idx2014), pad.top + ph);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Y Gridlines
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    ctx.fillStyle = "#64748b";
    ctx.font = "10px Public Sans, sans-serif";
    ctx.textAlign = "right";
    for (let g = 0; g <= 4; g++) {
      const val = minY + (g / 4) * (maxY - minY);
      const y = yPos(val);
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(w - pad.right, y);
      ctx.stroke();
      ctx.fillText(fmt(val, 1), pad.left - 6, y + 3);
    }

    // X labels
    ctx.textAlign = "center";
    [1985, 2000, 2015, 2030, 2050, 2070, 2090, 2100].forEach(yr => {
      const i = years.indexOf(yr);
      if (i !== -1) ctx.fillText(String(yr), xPos(i), h - 8);
    });

    const sspColors = {
      ssp245: { line: "#0284c7", fill: "rgba(2, 132, 199, 0.16)" },
      ssp585: { line: "#dc2626", fill: "rgba(220, 38, 38, 0.15)" }
    };

    // Draw ribbons first, then lines
    sspsToDraw.forEach(ssp => {
      const { mean, mn, mx, modelsArr } = statsBySsp[ssp];
      const col = sspColors[ssp];
      if (showSpread) {
        ctx.fillStyle = col.fill;
        ctx.beginPath();
        let started = false;
        for (let i = 0; i < years.length; i++) {
          if (mx[i] == null) continue;
          if (!started) { ctx.moveTo(xPos(i), yPos(mx[i])); started = true; }
          else ctx.lineTo(xPos(i), yPos(mx[i]));
        }
        for (let i = years.length - 1; i >= 0; i--) {
          if (mn[i] == null) continue;
          ctx.lineTo(xPos(i), yPos(mn[i]));
        }
        ctx.closePath();
        ctx.fill();
      }
      if (showModels) {
        ctx.strokeStyle = col.line;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1;
        modelsArr.forEach(arr => {
          ctx.beginPath();
          let started = false;
          arr.forEach((v, i) => {
            if (v == null) return;
            if (!started) { ctx.moveTo(xPos(i), yPos(v)); started = true; }
            else ctx.lineTo(xPos(i), yPos(v));
          });
          ctx.stroke();
        });
        ctx.globalAlpha = 1;
      }
      // Ensemble mean
      ctx.strokeStyle = col.line;
      ctx.lineWidth = ssp === activeSsp ? 2.4 : 1.7;
      ctx.beginPath();
      let started = false;
      mean.forEach((v, i) => {
        if (v == null) return;
        if (!started) { ctx.moveTo(xPos(i), yPos(v)); started = true; }
        else ctx.lineTo(xPos(i), yPos(v));
      });
      ctx.stroke();
    });

    // Legend below chart
    const legEl = $("futChartLegend");
    legEl.innerHTML = sspsToDraw.map(ssp => {
      const lbl = ssp === "ssp245" ? "SSP2-4.5" : "SSP5-8.5";
      const c = sspColors[ssp];
      return `<span class="fut-leg-item"><span class="fut-leg-swatch" style="background:${c.line}"></span>${lbl} Mean</span>` +
        (showSpread ? `<span class="fut-leg-item"><span class="fut-leg-band" style="background:${c.fill}"></span>${lbl} 4-GCM Range</span>` : "");
    }).join("") + `<span class="fut-leg-item" style="margin-left:auto">Shaded left: 1985–2014 Hist</span>`;
  }

  function renderGcmTable(pid, idx, payload) {
    $("futGcmSspLabel").textContent = activeSsp === "ssp245" ? "SSP2-4.5" : "SSP5-8.5";
    const tbody = $("futGcmTbody");
    tbody.innerHTML = "";
    const models = FS.meta.scenarios[activeSsp].models;
    const hArr = payload.horizons[String(pid)]?.[activeSsp] || [];
    models.forEach((mName, mi) => {
      const row = hArr[mi];
      if (!row) return;
      const [h, m, l] = row;
      const tr = document.createElement("tr");
      if (activeModel === mName) tr.className = "active-row";
      tr.innerHTML = `<td><strong>${mName}</strong></td>
        <td>${fmt(h)}</td>
        <td>${fmt(m)} <small style="color:var(--muted)">(${sgn(m - h)})</small></td>
        <td>${fmt(l)} <small style="color:var(--muted)">(${sgn(l - h)})</small></td>`;
      tr.onclick = () => {
        activeModel = activeModel === mName ? "ensemble" : mName;
        $("futModelSel").value = activeModel;
        updateMapStyles();
        renderFutureInspector(selectedPalikaId);
      };
      tbody.appendChild(tr);
    });
  }

  function renderSeasonalCard(pid, idx) {
    const card = $("futSeasCard");
    if (!FSEAS || !FSEAS.indices.includes(idx)) {
      card.classList.add("hidden");
      return;
    }
    card.classList.remove("hidden");
    $("futSeasIdxLabel").textContent = idx;
    const sData = FSEAS.palikas[String(pid)]?.[activeSsp]?.[idx];
    if (!sData) return;

    const tbody = $("futSeasTbody");
    tbody.innerHTML = "";
    FSEAS.seasons.forEach(sn => {
      const [h, m, l] = sData[sn];
      const tr = document.createElement("tr");
      tr.innerHTML = `<td><strong>${SEAS_LABELS[sn]}</strong></td>
        <td>${fmt(h)}</td>
        <td>${fmt(m)} <small style="color:var(--muted)">(${sgn(m - h)})</small></td>
        <td>${fmt(l)} <small style="color:var(--muted)">(${sgn(l - h)})</small></td>`;
      tbody.appendChild(tr);
    });

    // Draw grouped bar chart on #futSeasCanvas
    const canvas = $("futSeasCanvas");
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    const w = rect.width, h = rect.height;
    ctx.clearRect(0, 0, w, h);

    const vals = FSEAS.seasons.flatMap(sn => sData[sn]).filter(v => v != null);
    let minY = Math.min(0, ...vals), maxY = Math.max(0, ...vals);
    if (maxY === minY) { maxY += 1; }
    const pad = { top: 18, right: 12, bottom: 26, left: 42 };
    const pw = w - pad.left - pad.right, ph = h - pad.top - pad.bottom;
    const yPos = v => pad.top + ph - ((v - minY) / (maxY - minY)) * ph;

    ctx.strokeStyle = "#e2e8f0"; ctx.fillStyle = "#64748b"; ctx.font = "10px Public Sans, sans-serif"; ctx.textAlign = "right";
    for (let g = 0; g <= 3; g++) {
      const v = minY + (g / 3) * (maxY - minY);
      const y = yPos(v);
      ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(w - pad.right, y); ctx.stroke();
      ctx.fillText(fmt(v, 1), pad.left - 5, y + 3);
    }

    const gw = pw / FSEAS.seasons.length;
    const bw = Math.min(18, (gw - 16) / 3);
    const cols = ["#94a3b8", "#0284c7", "#dc2626"];
    const y0 = yPos(0);

    FSEAS.seasons.forEach((sn, si) => {
      const gx = pad.left + si * gw + (gw - bw * 3 - 4) / 2;
      sData[sn].forEach((v, bi) => {
        if (v == null) return;
        const bx = gx + bi * (bw + 2);
        const yv = yPos(v);
        ctx.fillStyle = cols[bi];
        ctx.fillRect(bx, Math.min(y0, yv), bw, Math.max(1, Math.abs(yv - y0)));
      });
      ctx.fillStyle = "#334155"; ctx.textAlign = "center";
      ctx.fillText(sn, pad.left + si * gw + gw / 2, h - 8);
    });

    // Legend top
    ctx.textAlign = "left"; ctx.font = "10px Public Sans, sans-serif";
    [["Hist", cols[0]], ["Mid", cols[1]], ["Late", cols[2]]].forEach(([lbl, c], i) => {
      const lx = pad.left + i * 62;
      ctx.fillStyle = c; ctx.fillRect(lx, 4, 10, 8);
      ctx.fillStyle = "#334155"; ctx.fillText(lbl, lx + 14, 11);
    });
  }

  function renderFutureIndicesTable(pid) {
    const tbody = $("futPalikaIndicesTbody");
    tbody.innerHTML = "";
    FS.meta.indices.forEach(code => {
      const info = FUTURE_INDEX_KB[code];
      const st = getPalikaStats(pid, activeSsp, code);
      if (!info || !st) return;
      const row = document.createElement("tr");
      if (code === futIdx) row.className = "active-row";
      const agrCls = st.agree === "4/4" ? "sig-up" : st.agree === "3/4" ? "sig-up" : "sig-none";
      row.innerHTML = `<td><strong>${code}</strong></td>
        <td>${fmt(st.hist, 1)} <span style="color:#64748b;font-size:.68rem">${info.unit}</span></td>
        <td>${sgn(st.d_mid, 1)}</td>
        <td>${sgn(st.d_late, 1)}</td>
        <td><span class="badge-sig ${agrCls}">${st.agree}</span></td>`;
      row.onclick = () => {
        futCat = info.cat;
        document.querySelectorAll(".fut-cat-tab").forEach(t => t.classList.toggle("active", t.dataset.cat === futCat));
        futIdx = code;
        renderFutureIndexPills();
        updateFutureExplainer();
        ensureIndexTS(futIdx, () => {
          updateMapStyles();
          renderFutureInspector(selectedPalikaId);
        });
      };
      tbody.appendChild(row);
    });
  }

  /* ---------- Future Year-by-year Animation (1985–2100) ---------- */
  function syncFutureYearBar() {
    const on = activePeriod === "future" && futMode === "year";
    $("futureYearBar").classList.toggle("hidden", !on);
    document.body.classList.toggle("year-mode", activePeriod === "future" ? on : activeMode === "year");
    if (!on && futPlaying) stopFutureYear();
    $("futureYearToggleBtn").classList.toggle("active", on);
    $("futureYearToggleBtn").textContent = on ? "■ Exit year view" : "▶ Year by year (1985–2100)";
    setTimeout(() => { map.invalidateSize(); if (window.__refitIfNation) window.__refitIfNation(); }, 0);
  }
  function futYearLabelUpdate() {
    $("futureYearLabel").textContent = 1985 + Math.round(futYearPos);
    $("futureYearSlider").value = futYearPos;
  }
  function paintFutureYear() {
    geojsonLayer.eachLayer(l => {
      const p = l.feature.properties;
      if (window.__hidden && window.__hidden(p)) return;
      l.setStyle({ fillColor: getFutureColor(p) });
    });
  }
  function setFutureYearPos(p) {
    futYearPos = Math.max(0, Math.min(115, p));
    futYearLabelUpdate();
    paintFutureYear();
  }
  function stopFutureYear() {
    futPlaying = false;
    cancelAnimationFrame(futRaf);
    $("futureYearPlay").textContent = "▶ Play";
  }
  function playFutureYear() {
    if (futYearPos >= 114.9) futYearPos = 0;
    futPlaying = true;
    futLastT = performance.now();
    $("futureYearPlay").textContent = "❚❚ Pause";
    futRaf = requestAnimationFrame(tickFutureYear);
  }
  function tickFutureYear(t) {
    if (!futPlaying) return;
    futYearPos += ((t - futLastT) / 1000) * Number($("futureYearSpeed").value);
    futLastT = t;
    if (futYearPos >= 115) { futYearPos = 115; futYearLabelUpdate(); paintFutureYear(); stopFutureYear(); return; }
    if (t - futLastPaint > 35) { futLastPaint = t; futYearLabelUpdate(); paintFutureYear(); }
    futRaf = requestAnimationFrame(tickFutureYear);
  }

  /* ---------- National & Regime Summary Modal ---------- */
  let activeSumTab = "annual";
  function renderTableHTML(headers, rows) {
    return `<div class="table-scroll"><table class="summary-table"><thead><tr>` +
      headers.map(h => `<th>${h}</th>`).join("") +
      `</tr></thead><tbody>` +
      rows.map(r => `<tr>${r.map(c => `<td>${c ?? "—"}</td>`).join("")}</tr>`).join("") +
      `</tbody></table></div>`;
  }

  function renderFutureSummaryModal() {
    const body = $("futureSummaryBody");
    if (activeSumTab === "annual") {
      const rows = FS.tables.annual_changes.map(r => [
        `<strong>${r.Index}</strong>`, r["Observed_1985–2014"],
        r["SSP2-4.5_Mid_Delta"], r["SSP2-4.5_Late_Delta"], r["SSP2-4.5_Sen_perDecade"],
        r["SSP5-8.5_Mid_Delta"], r["SSP5-8.5_Late_Delta"], r["SSP5-8.5_Sen_perDecade"]
      ]);
      body.innerHTML = `<p class="fsum-note">Multi-model ensemble medians and full 4-GCM min–max ranges across all 753 Local Levels of Nepal relative to the 1985–2014 historical baseline.</p>` +
        renderTableHTML(["Index", "1985–2014", "SSP2-4.5 Mid Δ", "SSP2-4.5 Late Δ", "SSP2-4.5 Sen/dec", "SSP5-8.5 Mid Δ", "SSP5-8.5 Late Δ", "SSP5-8.5 Sen/dec"], rows);
    } else if (activeSumTab === "seasonal") {
      const mapSeas = list => list.map(r => [
        `<strong>${r.Index}</strong>`, r["Observed_1985–2014"],
        r["SSP2-4.5_Δ Monsoon (JJAS)"], r["SSP2-4.5_Δ Winter (DJF)"],
        r["SSP5-8.5_Δ Monsoon (JJAS)"], r["SSP5-8.5_Δ Winter (DJF)"],
        r["SSP5-8.5_Δ Pre-monsoon (MAM)"], r["SSP5-8.5_Δ Post-monsoon (ON)"]
      ]);
      body.innerHTML = `<p class="fsum-note">Seasonal ensemble shifts across Monsoon (JJAS), Winter (DJF), Pre-monsoon (MAM), and Post-monsoon (ON).</p>` +
        `<h3>Late-Century (2071–2100) Seasonal Δ</h3>` +
        renderTableHTML(["Index", "Baseline", "SSP2-4.5 JJAS", "SSP2-4.5 DJF", "SSP5-8.5 JJAS", "SSP5-8.5 DJF", "SSP5-8.5 MAM", "SSP5-8.5 ON"], mapSeas(FS.tables.seasonal_late)) +
        `<h3>Mid-Century (2041–2070) Seasonal Δ</h3>` +
        renderTableHTML(["Index", "Baseline", "SSP2-4.5 JJAS", "SSP2-4.5 DJF", "SSP5-8.5 JJAS", "SSP5-8.5 DJF", "SSP5-8.5 MAM", "SSP5-8.5 ON"], mapSeas(FS.tables.seasonal_mid));
    } else if (activeSumTab === "regimes") {
      const scenFmt = { ssp245: "SSP2-4.5", ssp585: "SSP5-8.5" };
      const horFmt = { mid: "Mid (2041–2070)", late: "Late (2071–2100)" };
      const sumRows = FS.regimes.transition_summary.map(r => [
        scenFmt[r.scenario] || r.scenario.toUpperCase(), horFmt[r.horizon] || r.horizon, r.n_himalayan, r.n_midhill, r.n_terai,
        `${r.n_llaus_transitioned} (${r.pct_transitioned}%)`, r.n_novel_nonanalog
      ]);
      const matBlock = (title, mat) => {
        const hdr = mat[0];
        return `<div class="fsum-panel"><h3>${title}</h3>` + renderTableHTML(hdr, mat.slice(1)) + `</div>`;
      };
      const profRows = FS.regimes.profiles.filter(r => r.Method === "K-means").map(r => [
        `<strong>${r.Regime}</strong>`, r.n_llaus, r.TMm, r.TXm, r.FD, r.PRCPTOT, r.R20mm, r.CDD, r.WSDI
      ]);
      body.innerHTML = `<p class="fsum-note">K-means climate regime classification (Himalayan, Mid-Hill, Terai) across 753 local levels and projected upslope regime migration.</p>` +
        renderTableHTML(["Scenario", "Horizon", "Himalayan", "Mid-Hill", "Terai", "Transitioned LLAUs", "Novel Non-Analog"], sumRows) +
        `<div class="fsum-grid-2">` +
        matBlock("SSP2-4.5 Late-Century Transitions", FS.regimes.matrices.ssp245_late) +
        matBlock("SSP5-8.5 Late-Century Transitions", FS.regimes.matrices.ssp585_late) +
        `</div><h3>Baseline K-Means Regime Profiles (1985–2014)</h3>` +
        renderTableHTML(["Regime", "n", "TMm (°C)", "TXm (°C)", "FD (d)", "PRCPTOT (mm)", "R20mm (d)", "CDD (d)", "WSDI (d)"], profRows);
    } else if (activeSumTab === "agreement") {
      const agrRows = FS.tables.model_agreement.map(r => [
        r.Scenario, `<strong>${r.Index}</strong>`, `${r.Agree_All_4of4_pct}%`, `${r.Agree_Robust_ge3of4_pct}%`, `${r.Uncertain_lt3of4_pct}%`, r.N_LLAUs_Robust_ge3
      ]);
      const trRows = FS.tables.trend_robustness.map(r => [
        r.Source, `<strong>${r.Index}</strong>`, r.Unit, r.Mean_OLS_Slope, r.Mean_Sen_Slope, `${r.MK_sig_pct}%`, `${r.OLS_MK_concordance_pct}%`, r.N_inc_MK, r.N_dec_MK
      ]);
      body.innerHTML = `<p class="fsum-note">Inter-model sign agreement across 4 GCMs and trend robustness comparing OLS regression vs. Mann-Kendall / Sen's slope (2015–2100).</p>` +
        `<h3>Multi-Model Sign Agreement</h3>` +
        renderTableHTML(["Scenario", "Index", "4/4 Agree", "≥3/4 Robust", "<3/4 Uncertain", "Robust LLAUs"], agrRows) +
        `<h3>OLS vs. Mann-Kendall / Sen's Slope Robustness (2015–2100)</h3>` +
        renderTableHTML(["Scenario", "Index", "Unit", "Mean OLS", "Mean Sen", "MK Sig %", "OLS-MK Concord.", "MK ↑", "MK ↓"], trRows);
    }
  }

  /* ---------- Period Switcher & Wrapping Globals ---------- */
  function setPeriod(period) {
    if (activePeriod === period) return;
    activePeriod = period;
    $("tabObserved").classList.toggle("active", period === "observed");
    $("tabObserved").setAttribute("aria-selected", period === "observed");
    $("tabFuture").classList.toggle("active", period === "future");
    $("tabFuture").setAttribute("aria-selected", period === "future");
    document.body.classList.toggle("future-mode", period === "future");

    $("observedControls").classList.toggle("hidden", period === "future");
    $("futureControls").classList.toggle("hidden", period !== "future");
    $("observedInspector").classList.toggle("hidden", period === "future");
    $("futureInspector").classList.toggle("hidden", period !== "future");

    const obsYearBtn = document.querySelector('.mode-btn.year-toggle');
    if (obsYearBtn) obsYearBtn.classList.toggle("hidden", period === "future");
    $("futureYearToggleBtn").classList.toggle("hidden", period !== "future");
    $("futureSummaryBtn").classList.toggle("hidden", period !== "future");

    if (period === "future") {
      $("brandSubtitle").textContent = "CMIP6 multi-model climate projections for all 753 local levels, 2015–2100 (SSP2-4.5 & SSP5-8.5)";
      if (activeMode === "year") {
        activeMode = "mean";
        document.querySelectorAll(".mode-btn").forEach(b => b.classList.toggle("active", b.dataset.mode === "mean"));
        if (obsYearBtn) obsYearBtn.textContent = "▶ Year by year";
        $("yearBar").classList.add("hidden");
      }
      renderModelSelect();
      renderFutureIndexPills();
      updateFutureExplainer();
      syncFutureYearBar();
      ensureIndexTS(futIdx, () => {
        updateMapStyles();
        renderFutureInspector(selectedPalikaId);
      });
      updateMapStyles();
      renderFutureInspector(selectedPalikaId);
      syncFutCmpUI();
    } else {
      $("brandSubtitle").textContent = "How rain and temperature extremes changed in all 753 local levels, 1995–2024";
      if (futPlaying) stopFutureYear();
      $("futureYearBar").classList.add("hidden");
      document.body.classList.remove("year-mode");
      updateExplainerCard();
      selectPalika(selectedPalikaId, false);
      $("cmpCount").textContent = document.querySelectorAll("#cmpChips .chip").length || "0";
    }
    setTimeout(() => { map.invalidateSize(); if (window.__refitIfNation) window.__refitIfNation(); }, 30);
  }

  // Wrap globals cleanly after app.js / extras.js / timeline.js
  const _origGetFeatureColor = getFeatureColor;
  getFeatureColor = function (props) {
    return activePeriod === "future" ? getFutureColor(props) : _origGetFeatureColor(props);
  };

  const _origUpdateLegend = updateLegend;
  updateLegend = function () {
    return activePeriod === "future" ? updateFutureLegend() : _origUpdateLegend();
  };

  const _origUpdateMapStyles = updateMapStyles;
  updateMapStyles = function () {
    _origUpdateMapStyles();
    if (activePeriod === "future") syncFutureYearBar();
  };

  const _origDrawTS = drawTimeSeriesChart;
  drawTimeSeriesChart = function (pid, idxCode) {
    if (activePeriod === "future") {
      renderFutureInspector(pid);
    } else {
      _origDrawTS(pid, idxCode);
    }
  };

  /* ---------- Future Compare Modal Support ---------- */
  let obsOpenCmp = null;
  let futCmpIds = [];

  function drawFutureCmpChart(cv, idx, ssp) {
    const payload = tsCache[idx];
    if (!payload) return;
    const dpr = window.devicePixelRatio || 1, W = cv.clientWidth || 800, H = 290;
    cv.width = W * dpr; cv.height = H * dpr;
    const c = cv.getContext("2d"); c.scale(dpr, dpr); c.clearRect(0, 0, W, H);
    const COLORS = ["#0072B2", "#D55E00", "#009E73", "#CC79A7", "#56B4E9"];
    const yrs = payload.years;
    const series = futCmpIds.map(id => {
      const runs = payload.ts[String(id)]?.[ssp] || [];
      return yrs.map((_, i) => {
        const vs = runs.map(r => r[i]).filter(v => v != null);
        return vs.length ? vs.reduce((a, b) => a + b, 0) / vs.length : null;
      });
    });
    const all = series.flat().filter(v => v != null);
    if (!all.length) return;
    const lo = Math.min(...all), hi = Math.max(...all), pad = (hi - lo) * 0.08 || 1;
    const L0 = 52, R0 = W - 24, T0 = 14, B0 = H - 28, mn = lo - pad, mx = hi + pad;
    const X = i => L0 + (i / (yrs.length - 1)) * (R0 - L0), Y = v => B0 - ((v - mn) / (mx - mn)) * (B0 - T0);
    c.font = "11px sans-serif"; c.fillStyle = "#475569"; c.strokeStyle = "#e2e8f0"; c.lineWidth = 1;
    for (let g = 0; g <= 4; g++) {
      const v = mn + ((mx - mn) * g) / 4, y = Y(v);
      c.beginPath(); c.moveTo(L0, y); c.lineTo(R0, y); c.stroke(); c.textAlign = "right"; c.fillText(fmt(v, 1), L0 - 6, y + 4);
    }
    c.textAlign = "center";
    [1985, 2000, 2015, 2030, 2050, 2070, 2090, 2100].forEach(y => {
      const i = yrs.indexOf(y);
      if (i !== -1) c.fillText(y, X(i), H - 8);
    });
    series.forEach((s, k) => {
      c.strokeStyle = COLORS[k]; c.lineWidth = 2.2; c.beginPath();
      let started = false;
      s.forEach((v, i) => {
        if (v == null) return;
        if (!started) { c.moveTo(X(i), Y(v)); started = true; } else c.lineTo(X(i), Y(v));
      });
      c.stroke();
      c.fillStyle = COLORS[k]; c.textAlign = "left"; c.font = "bold 12px sans-serif";
      const last = s[s.length - 1];
      if (last != null) c.fillText(String(k + 1), Math.min(R0 + 2, W - 10), Y(last) + 4);
    });
  }

  function renderFutureCmp() {
    const chips = $("futCmpChips"), body = $("futCmpBody");
    chips.textContent = ""; body.textContent = "";
    const COLORS = ["#0072B2", "#D55E00", "#009E73", "#CC79A7", "#56B4E9"];
    futCmpIds.forEach((id, i) => {
      const f = geoData.features.find(x => x.properties.id === id);
      if (!f) return;
      const p = f.properties;
      const c = document.createElement("span"); c.className = "chip";
      const dot = document.createElement("i"); dot.style.background = COLORS[i]; dot.textContent = i + 1;
      const x = document.createElement("button"); x.textContent = "✕";
      x.onclick = () => { futCmpIds = futCmpIds.filter(z => z !== id); syncFutCmpUI(); renderFutureCmp(); };
      c.append(dot, document.createTextNode(`${p.name} (${p.district})`), x);
      chips.appendChild(c);
    });
    $("futCmpSspSel").value = futCmpSsp;
    $("futCmpIdxSel").value = futCmpIdx;

    if (futCmpIds.length < 2) {
      const em = document.createElement("div"); em.className = "cmp-empty";
      em.textContent = futCmpIds.length ? "Add at least one more local level above to compare CMIP6 projections." : "Search above to add up to 5 local levels to compare CMIP6 projections.";
      body.appendChild(em);
      return;
    }

    const info = FUTURE_INDEX_KB[futCmpIdx];
    const cv = document.createElement("canvas"); cv.id = "cmpCanvas"; body.appendChild(cv);
    const tbl = document.createElement("table"); tbl.className = "cmp-table";
    tbl.innerHTML = `<thead><tr><th></th><th>Local level</th><th>Baseline (${info.unit})</th><th>Mid Δ (2041–2070)</th><th>Late Δ (2071–2100)</th><th>Sen's Slope</th><th>Agree</th></tr></thead><tbody></tbody>`;
    const tb = tbl.querySelector("tbody");
    futCmpIds.forEach((id, i) => {
      const f = geoData.features.find(x => x.properties.id === id);
      const st = getPalikaStats(id, futCmpSsp, futCmpIdx);
      if (!f || !st) return;
      const tr = document.createElement("tr");
      tr.innerHTML = `<td><i style="display:inline-block;width:.8rem;height:.8rem;border-radius:50%;background:${COLORS[i]}"></i></td>
        <td><strong>${f.properties.name}</strong> <small style="color:var(--muted)">(${f.properties.district})</small></td>
        <td>${fmt(st.hist)}</td><td>${sgn(st.d_mid)}</td><td>${sgn(st.d_late)}</td><td>${sgn(st.sen, 2)} ${info.slopeUnit}</td><td>${st.agree}</td>`;
      tb.appendChild(tr);
    });
    body.appendChild(tbl);
    ensureIndexTS(futCmpIdx, () => drawFutureCmpChart(cv, futCmpIdx, futCmpSsp));
  }

  /* ---------- Event Wiring on DOMContentLoaded ---------- */
  window.addEventListener("DOMContentLoaded", () => {
    $("tabObserved").onclick = () => setPeriod("observed");
    $("tabFuture").onclick = () => setPeriod("future");

    document.querySelectorAll(".scen-tab").forEach(btn => {
      btn.onclick = () => {
        activeSsp = btn.dataset.ssp;
        document.querySelectorAll(".scen-tab").forEach(b => b.classList.toggle("active", b.dataset.ssp === activeSsp));
        renderModelSelect();
        updateFutureExplainer();
        updateMapStyles();
        renderFutureInspector(selectedPalikaId);
      };
    });

    $("futModelSel").onchange = e => {
      activeModel = e.target.value;
      if (activeModel !== "ensemble") {
        ensureIndexTS(futIdx, () => { updateMapStyles(); renderFutureInspector(selectedPalikaId); });
      } else {
        updateMapStyles();
        renderFutureInspector(selectedPalikaId);
      }
    };

    document.querySelectorAll(".fut-cat-tab").forEach(btn => {
      btn.onclick = () => {
        futCat = btn.dataset.cat;
        document.querySelectorAll(".fut-cat-tab").forEach(b => b.classList.toggle("active", b.dataset.cat === futCat));
        const first = Object.values(FUTURE_INDEX_KB).find(i => i.cat === futCat);
        if (first) futIdx = first.code;
        renderFutureIndexPills();
        updateFutureExplainer();
        ensureIndexTS(futIdx, () => { updateMapStyles(); renderFutureInspector(selectedPalikaId); });
      };
    });

    document.querySelectorAll(".fut-mode-btn").forEach(btn => {
      btn.onclick = () => {
        futMode = btn.dataset.fmode;
        document.querySelectorAll(".fut-mode-btn").forEach(b => b.classList.toggle("active", b.dataset.fmode === futMode));
        updateFutureExplainer();
        updateMapStyles();
      };
    });

    $("futPctToggle").onchange = e => {
      futPct = e.target.checked;
      updateMapStyles();
    };

    $("futRegimeHorizon").onchange = e => {
      futRegHorizon = e.target.value;
      updateMapStyles();
    };

    $("futShowBothSsp").onchange = () => renderFutureInspector(selectedPalikaId);
    $("futShowSpread").onchange = () => renderFutureInspector(selectedPalikaId);
    $("futShowModels").onchange = () => renderFutureInspector(selectedPalikaId);

    // Future Year-by-year toggle & slider
    $("futureYearToggleBtn").onclick = () => {
      if (futMode === "year") {
        futMode = "d_mid";
        document.querySelectorAll(".fut-mode-btn").forEach(b => b.classList.toggle("active", b.dataset.fmode === futMode));
        updateFutureExplainer();
        updateMapStyles();
      } else {
        futMode = "year";
        document.querySelectorAll(".fut-mode-btn").forEach(b => b.classList.remove("active"));
        ensureIndexTS(futIdx, () => {
          updateFutureExplainer();
          updateMapStyles();
          futYearLabelUpdate();
        });
      }
    };
    $("futureYearPlay").onclick = () => (futPlaying ? stopFutureYear() : playFutureYear());
    $("futureYearSlider").addEventListener("input", e => { if (futPlaying) stopFutureYear(); setFutureYearPos(Number(e.target.value)); });
    $("futureYearSlider").addEventListener("change", e => setFutureYearPos(Math.round(Number(e.target.value))));

    // Summary Modal
    const sumModal = $("futureSummaryModal");
    $("futureSummaryBtn").onclick = () => {
      sumModal.classList.remove("hidden");
      renderFutureSummaryModal();
    };
    $("futureSummaryClose").onclick = () => sumModal.classList.add("hidden");
    sumModal.addEventListener("click", e => { if (e.target === sumModal) sumModal.classList.add("hidden"); });
    document.querySelectorAll(".fsum-tab").forEach(t => {
      t.onclick = () => {
        activeSumTab = t.dataset.ftab;
        document.querySelectorAll(".fsum-tab").forEach(b => b.classList.toggle("active", b.dataset.ftab === activeSumTab));
        renderFutureSummaryModal();
      };
    });

    // Future tooltips on GeoJSON layers
    geojsonLayer.eachLayer(l => {
      l.on("mouseover", () => {
        if (activePeriod !== "future") return;
        const p = l.feature.properties;
        if (window.__hidden && window.__hidden(p)) return;
        const info = FUTURE_INDEX_KB[futIdx];
        const sspLbl = activeSsp === "ssp245" ? "SSP2-4.5" : "SSP5-8.5";
        if (futMode === "year") {
          const yr = 1985 + Math.round(futYearPos);
          const v = futValueAtYear(p.id, Math.round(futYearPos));
          l.setTooltipContent(`<strong>${p.name}</strong> (${p.district})<br/>${info.code} in ${yr} (${sspLbl}): <strong>${v == null ? "n/a" : fmt(v) + " " + info.unit}</strong>`);
          return;
        }
        if (futMode === "regime") {
          const reg = FS.palikas[String(p.id)]?.reg;
          if (!reg) return;
          const prefix = activeSsp === "ssp245" ? "s245" : "s585";
          l.setTooltipContent(`<strong>${p.name}</strong> (${p.district})<br/>Baseline: <strong>${reg.h_km}</strong> → Late ${sspLbl}: <strong>${reg[prefix + "_l"]}</strong><br/>Transition: ${reg[prefix + "_l_tr"]} (${reg[prefix + "_l_agr"]})`);
          return;
        }
        const st = getPalikaStats(p.id);
        if (!st) return;
        l.setTooltipContent(
          `<strong>${p.name}</strong> (${p.district})<br/>` +
          `${info.code} (${sspLbl}) Base: <strong>${fmt(st.hist)} ${info.unit}</strong><br/>` +
          `Mid Δ: <strong>${sgn(st.d_mid)}</strong> · Late Δ: <strong>${sgn(st.d_late)} ${info.unit}</strong><br/>` +
          `Sen: <strong>${sgn(st.sen, 2)} ${info.slopeUnit}</strong> · Agree: <strong>${st.agree}</strong>`
        );
      });
    });

    // Future Compare modal wiring
    const futCmpIdxSel = $("futCmpIdxSel");
    FS.meta.indices.forEach(c => futCmpIdxSel.appendChild(new Option(`${FUTURE_INDEX_KB[c].name} (${c})`, c)));
    $("futCmpSspSel").onchange = e => { futCmpSsp = e.target.value; renderFutureCmp(); };
    futCmpIdxSel.onchange = e => { futCmpIdx = e.target.value; renderFutureCmp(); };
    $("futCmpClose").onclick = () => $("futCmpModal").classList.add("hidden");
    $("futCmpModal").addEventListener("click", e => { if (e.target === $("futCmpModal")) $("futCmpModal").classList.add("hidden"); });

    // Search inside Future Compare modal
    const fSearch = $("futCmpSearch"), fBox = $("futCmpResults");
    fSearch.addEventListener("input", () => {
      const q = fSearch.value.trim().toLowerCase();
      if (!q) { fBox.classList.add("hidden"); return; }
      const matches = geoData.features.filter(f => f.properties.name.toLowerCase().includes(q) || f.properties.district.toLowerCase().includes(q)).slice(0, 12);
      fBox.innerHTML = matches.length
        ? matches.map(f => `<div class="search-item" data-id="${f.properties.id}"><strong>${f.properties.name}</strong><span style="color:var(--muted);font-size:.8rem">${f.properties.district}, ${f.properties.prov_name}</span></div>`).join("")
        : `<div class="search-empty">No matching local level</div>`;
      fBox.querySelectorAll(".search-item").forEach(it => {
        it.onmousedown = ev => {
          ev.preventDefault();
          const pid = Number(it.dataset.id);
          if (!futCmpIds.includes(pid) && futCmpIds.length < 5) futCmpIds.push(pid);
          fSearch.value = ""; fBox.classList.add("hidden");
          syncFutCmpUI(); renderFutureCmp();
        };
      });
      fBox.classList.remove("hidden");
    });
    fSearch.addEventListener("blur", () => setTimeout(() => fBox.classList.add("hidden"), 150));

    // Compare button hook
    obsOpenCmp = $("openCmp").onclick;
    $("openCmp").onclick = () => {
      if (activePeriod !== "future") return obsOpenCmp();
      futCmpSsp = activeSsp;
      futCmpIdx = futIdx;
      if (!futCmpIds.length && selectedPalikaId) futCmpIds.push(selectedPalikaId);
      $("futCmpModal").classList.remove("hidden");
      syncFutCmpUI();
      renderFutureCmp();
    };

    const obsAddCmp = $("addCmpBtn").onclick;
    $("addCmpBtn").onclick = () => {
      if (activePeriod !== "future") return obsAddCmp();
      if (futCmpIds.includes(selectedPalikaId)) futCmpIds = futCmpIds.filter(x => x !== selectedPalikaId);
      else if (futCmpIds.length < 5) futCmpIds.push(selectedPalikaId);
      syncFutCmpUI();
    };

    window.addEventListener("resize", () => {
      if (activePeriod === "future" && document.body.classList.contains("inspector-open")) {
        renderFutureInspector(selectedPalikaId);
      }
    });
  });
})();
