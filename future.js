/* CMIP6 Future Climate Projections (2015–2100) + Observed/Future Period Toggle
   Features:
   - Non-blocking background/lazy loading so Observed startup stays instantaneous
   - Precomputed distribution quantile cache per repaint (no per-polygon O(N log N) work)
   - 4 Climate Storylines (Warm-Wet, Warm-Dry, Cold-Wet, Cold-Dry) vs. Ensemble Mean
   - Full Seasonal integration (Annual, DJF, MAM, JJAS, ON) across map, KPIs, and comparative charts */
(function () {
  "use strict";

  const $ = id => document.getElementById(id);

  const CORNER_INFO = {
    warm_wet: { key: "warm_wet", label: "Warm-Wet", color: "#0284c7", idx: 0, ssp245: "GFDL-CM4-gr1", ssp585: "EC-Earth3" },
    warm_dry: { key: "warm_dry", label: "Warm-Dry", color: "#dc2626", idx: 1, ssp245: "NESM3", ssp585: "NESM3" },
    cold_wet: { key: "cold_wet", label: "Cold-Wet", color: "#0f766e", idx: 2, ssp245: "INM-CM5-0", ssp585: "INM-CM5-0" },
    cold_dry: { key: "cold_dry", label: "Cold-Dry", color: "#7c3aed", idx: 3, ssp245: "MPI-ESM1-2-HR", ssp585: "MPI-ESM1-2-LR" }
  };
  const CORNER_KEYS = ["warm_wet", "warm_dry", "cold_wet", "cold_dry"];

  const SEAS_INDICES = ["TMm", "TXm", "TX90p", "TN90p", "FD", "PRCPTOT", "R20mm", "RX5day", "SPEI12"];
  const SEASONS = ["DJF", "MAM", "JJAS", "ON"];
  const SEAS_LABELS = {
    ANNUAL: "Annual",
    DJF: "Winter (DJF)",
    MAM: "Pre-monsoon (MAM)",
    JJAS: "Monsoon (JJAS)",
    ON: "Post-monsoon (ON)"
  };

  const FUTURE_INDEX_KB = {
    TMm: {
      code: "TMm", name: "Annual Mean Temperature", cat: "temp", unit: "°C", slopeUnit: "°C/dec", hasPct: false,
      what: "Average daily temperature across the selected period, projected across 4 bias-corrected CMIP6 GCMs under SSP2-4.5 and SSP5-8.5.",
      high: "Stronger warming shifts agro-ecological zones upslope, accelerates Himalayan snow/glacier melt, and increases evaporative demand.",
      low: "Cooler baseline or smaller projected warming magnitude.",
      policy: "Guides long-term crop zoning, heat-health preparedness, glacier/snowpack water planning, and vector-borne disease surveillance."
    },
    TXm: {
      code: "TXm", name: "Mean Daytime Maximum Temperature", cat: "temp", unit: "°C", slopeUnit: "°C/dec", hasPct: false,
      what: "Average daily maximum (daytime peak) temperature across the selected period.",
      high: "Higher daytime heat intensifies soil moisture drying and heat stress for outdoor agricultural and construction workers.",
      low: "Milder daytime peak temperatures.",
      policy: "Supports heat-action plans, agricultural calendar adjustments, and cooling infrastructure sizing."
    },
    TX90p: {
      code: "TX90p", name: "Warm Days (>90th Percentile)", cat: "temp", unit: "%", slopeUnit: "%/dec", hasPct: true,
      what: "Percentage of days when daytime maximum temperature exceeds the historical baseline 90th percentile.",
      high: "Unusually hot days become frequent—reaching >45–75% of days under high-emissions late-century projections.",
      low: "Daytime heat frequency remains closer to historical norms.",
      policy: "Indicates growing thermal stress on rain-fed crops, livestock productivity, and peak daytime electricity demand."
    },
    TN90p: {
      code: "TN90p", name: "Warm Nights (>90th Percentile)", cat: "temp", unit: "%", slopeUnit: "%/dec", hasPct: true,
      what: "Percentage of nights when minimum temperature exceeds the historical baseline 90th percentile.",
      high: "Frequent warm nights reduce nighttime cooling recovery for humans, livestock, and rice/wheat respiration.",
      low: "Nights remain relatively cool compared to daytime extremes.",
      policy: "Warming nights disproportionately drive urban heat discomfort and staple crop yield losses in the Terai and valleys."
    },
    WSDI: {
      code: "WSDI", name: "Warm Spell Duration Index", cat: "temp", unit: "days", slopeUnit: "days/dec", hasPct: true,
      what: "Annual count of days belonging to warm spells of at least 6 consecutive days above the 90th percentile daytime high.",
      high: "Prolonged multi-week heat spells that amplify drought stress, wildfire danger, and heat morbidity.",
      low: "Shorter or infrequent multi-day warm spells.",
      policy: "Critical for municipal heatwave alerts, forest fire management, and irrigation scheduling."
    },
    FD: {
      code: "FD", name: "Frost Days (Tmin < 0°C)", cat: "temp", unit: "days", slopeUnit: "days/dec", hasPct: true,
      what: "Count of days when daily minimum temperature falls below 0°C.",
      high: "Cold high-mountain and winter frost regimes.",
      low: "Rapid decline in frost days signals winter warming, reduced snow accumulation, and shifting temperate fruit chill hours.",
      policy: "Essential for high-altitude horticulture (apple/walnut chill requirements), winter snowpack storage, and road frost risk."
    },
    TX3TN3: {
      code: "TX3TN3", name: "Compound Hot Day & Night Events (3+ Days)", cat: "temp", unit: "events/yr", slopeUnit: "events/dec", hasPct: true,
      what: "Occurrences of 3+ consecutive days where BOTH daytime high and nighttime low exceed their 90th percentiles.",
      high: "Severe compound heatwaves with no nighttime relief, creating acute public health and energy-grid emergencies.",
      low: "Rare multi-day compound heat extremes.",
      policy: "Directly informs Terai and river-valley heatwave early-warning systems, hospital readiness, and drinking water stations."
    },
    TXb3TNb3: {
      code: "TXb3TNb3", name: "Compound Cold Spell Events (3+ Days)", cat: "temp", unit: "events/yr", slopeUnit: "events/dec", hasPct: true,
      what: "Occurrences of 3+ consecutive days where BOTH daytime high and nighttime low fall below the 10th percentile.",
      high: "Persistent cold-wave spells (e.g., winter fog/Shitlahar conditions).",
      low: "Near-elimination of severe compound cold spells under future warming.",
      policy: "Helps distinguish declining cold-wave exposure from residual winter vulnerability."
    },
    PRCPTOT: {
      code: "PRCPTOT", name: "Total Wet-Day Rainfall", cat: "precip", unit: "mm", slopeUnit: "mm/dec", hasPct: true,
      what: "Total precipitation on wet days (>= 1 mm), projected across the CMIP6 ensemble.",
      high: "Wetter totals—predominantly driven by stronger monsoon (JJAS) rainfall—raising flood and landslide hazard.",
      low: "Drier water availability, especially in rain-shadow or winter-drying pockets.",
      policy: "Informs basin water allocation, hydropower design, drainage capacity, and landslide stabilization."
    },
    SDII: {
      code: "SDII", name: "Simple Daily Rainfall Intensity", cat: "precip", unit: "mm/day", slopeUnit: "mm/day/dec", hasPct: true,
      what: "Average rainfall intensity per wet day (PRCPTOT divided by wet-day count).",
      high: "More intense downpours per rainy day, increasing flash floods, gully erosion, and slope failure.",
      low: "Gentler daily rainfall distribution.",
      policy: "Guides rural road culvert sizing, check-dams, and soil conservation."
    },
    R20mm: {
      code: "R20mm", name: "Heavy Precipitation Days (>= 20 mm)", cat: "precip", unit: "days", slopeUnit: "days/dec", hasPct: true,
      what: "Number of days with daily rainfall >= 20 mm.",
      high: "More frequent heavy rainfall days triggering shallow landslides, road washouts, and urban waterlogging.",
      low: "Fewer heavy downpour days.",
      policy: "Key metric for disaster preparedness, hillside drainage engineering, and agricultural flood insurance."
    },
    RX5day: {
      code: "RX5day", name: "Max 5-Day Consecutive Rainfall", cat: "precip", unit: "mm", slopeUnit: "mm/dec", hasPct: true,
      what: "Maximum 5-day cumulative rainfall—capturing severe multi-day monsoon flood events.",
      high: "Sharp intensification of multi-day deluge extremes, elevating deep-seated landslide and major river flood risk.",
      low: "Lower multi-day peak flood rainfall.",
      policy: "Critical for bridge freeboard, embankment design, hydropower spillways, and emergency evacuation planning."
    },
    CDD: {
      code: "CDD", name: "Maximum Consecutive Dry Days", cat: "precip", unit: "days", slopeUnit: "days/dec", hasPct: true,
      what: "Longest uninterrupted run of dry days (< 1 mm rain) in each year.",
      high: "Longer seasonal dry spells heighten pre-monsoon fire danger, spring depletion, and winter crop moisture deficit.",
      low: "Shorter dry spells with more frequent moisture breaks.",
      policy: "Prioritizes rainwater harvesting, spring-shed restoration, and wildfire firebreak planning."
    },
    R95pTOT: {
      code: "R95pTOT", name: "Very Wet Days Rainfall Share (>95th %)", cat: "precip", unit: "%", slopeUnit: "%/dec", hasPct: true,
      what: "Share of annual total rainfall delivered by the top 5% wettest days.",
      high: "A growing fraction of annual rain arrives in concentrated extreme storms rather than gentle rain.",
      low: "Rainfall remains more evenly distributed across moderate rain days.",
      policy: "Highlights need for stormwater retention, recharge ponds, and flood-buffer zoning."
    },
    SPEI12: {
      code: "SPEI12", name: "12-Month Drought Index (SPEI-12)", cat: "precip", unit: "index", slopeUnit: "units/dec", hasPct: false,
      what: "Standardized Precipitation-Evapotranspiration Index over 12 months, balancing water supply (rain) against warming-driven atmospheric demand (PET).",
      high: "Positive values indicate wetter-than-baseline water balance; negative values indicate drought conditions.",
      low: "Negative shift signals intensifying meteorological/agricultural drought despite rainfall changes.",
      policy: "Integrates temperature-driven evaporation into drought planning for irrigation and drinking water."
    },
    SPEI12_drought_pct: {
      code: "SPEI12_drought_pct", name: "Drought Months Share (SPEI-12 <= -1.0)", cat: "precip", unit: "%", slopeUnit: "%/dec", hasPct: false,
      what: "Percentage of months experiencing moderate-to-severe drought (SPEI-12 <= -1.0).",
      high: "Larger fraction of time spent in drought conditions.",
      low: "Fewer drought months as monsoon wetting outweighs evaporative demand.",
      policy: "Tracks drought frequency exposure for municipal drought contingency and food-security planning."
    }
  };

  const REGIME_COLORS = { "Himalayan": "#1e40af", "Mid-Hill": "#0f766e", "Terai": "#d97706" };
  const OBS_CLUSTER_TO_REGIME = { 1: "Himalayan", 2: "Mid-Hill", 3: "Terai" };
  const obsRegimeByPid = {};
  if (typeof geoData !== "undefined" && geoData?.features) {
    geoData.features.forEach(f => {
      obsRegimeByPid[String(f.properties.id)] = OBS_CLUSTER_TO_REGIME[f.properties.km_cluster] || "Mid-Hill";
    });
  }
  function getObsRegime(pid) {
    return obsRegimeByPid[String(pid)] || "Mid-Hill";
  }
  const F = {
    HIST: 0, MID: 1, MID_MIN: 2, MID_MAX: 3, LATE: 4, LATE_MIN: 5, LATE_MAX: 6,
    D_MID: 7, D_MID_PCT: 8, D_LATE: 9, D_LATE_PCT: 10,
    SEN: 11, OLS: 12, MK_P: 13, MK_SIG: 14, AGREE: 15, DIR: 16
  };

  let FS = window.FUTURE_SUMMARY || null;
  let summaryLoading = false;
  const summaryQueue = [];

  const seasCache = {};
  const seasLoading = {};
  const seasQueue = {};

  const tsCache = {};
  const tsLoading = {};
  const tsQueue = {};

  let activePeriod = "observed"; // "observed" | "future"
  let activeSsp = "ssp245";
  let activeCorner = "ensemble"; // "ensemble" | "warm_wet" | "warm_dry" | "cold_wet" | "cold_dry"
  let futCat = "temp";
  let futIdx = "TMm";
  let futSeason = "ANNUAL"; // "ANNUAL" | "DJF" | "MAM" | "JJAS" | "ON"
  let futMode = "d_mid"; // d_mid | d_late | mid | late | sig | regime | year
  let futPct = false;
  let futRegHorizon = "late";

  const FUT_Y0 = 2015;
  const FUT_MAX_POS = 85; // 2015..2100 (86 years)

  // Animation state
  let futYearPos = 0, futPlaying = false, futRaf = 0, futLastT = 0, futLastPaint = 0, futHoveredLayer = null;
  const futYearStatsCache = {};
  const distStatsCache = {};
  const cornerPvalCache = {};

  // Compare modal state
  let obsOpenCmp = null;
  let futCmpIds = [];
  let futCmpSsp = "ssp245";
  let futCmpIdx = "TMm";

  /* ---------- Non-blocking Data Loaders ---------- */
  function ensureFutureSummary(cb) {
    if (FS) { if (cb) cb(FS); return; }
    if (cb) summaryQueue.push(cb);
    if (summaryLoading) return;
    summaryLoading = true;
    const sc = document.createElement("script");
    sc.src = "data/future_summary_data.js";
    sc.onload = () => {
      FS = window.FUTURE_SUMMARY;
      summaryLoading = false;
      while (summaryQueue.length) summaryQueue.shift()(FS);
    };
    sc.onerror = () => { summaryLoading = false; };
    document.body.appendChild(sc);
  }

  window.__FUTURE_SEAS_CB = function (idx, payload) {
    seasCache[idx] = payload;
    seasLoading[idx] = false;
    const q = seasQueue[idx] || [];
    seasQueue[idx] = [];
    q.forEach(fn => fn(payload));
  };

  function ensureIndexSeasonal(idx, cb) {
    if (!SEAS_INDICES.includes(idx)) { if (cb) cb(null); return; }
    if (seasCache[idx]) { if (cb) cb(seasCache[idx]); return; }
    if (cb) (seasQueue[idx] = seasQueue[idx] || []).push(cb);
    if (seasLoading[idx]) return;
    seasLoading[idx] = true;
    const sc = document.createElement("script");
    sc.src = "data/future_seasonal/" + encodeURIComponent(idx) + ".js";
    sc.onerror = () => { seasLoading[idx] = false; };
    document.body.appendChild(sc);
  }

  window.__FUTURE_TS_CB = function (idx, season, payload) {
    const key = idx + "|" + season;
    tsCache[key] = payload;
    tsLoading[key] = false;
    const q = tsQueue[key] || [];
    tsQueue[key] = [];
    q.forEach(fn => fn(payload));
  };

  function ensureIndexTS(idx, season, cb) {
    const key = idx + "|" + season;
    if (tsCache[key]) { if (cb) cb(tsCache[key]); return; }
    if (cb) (tsQueue[key] = tsQueue[key] || []).push(cb);
    if (tsLoading[key]) return;
    tsLoading[key] = true;
    const st = $("futChartStatus");
    if (st && activePeriod === "future") {
      st.textContent = `Loading ${idx} (${SEAS_LABELS[season]}) time series…`;
      st.classList.remove("hidden");
    }
    const sc = document.createElement("script");
    sc.src = season === "ANNUAL"
      ? `data/future_ts/${encodeURIComponent(idx)}.js`
      : `data/future_ts/${encodeURIComponent(idx)}_${encodeURIComponent(season)}.js`;
    sc.onload = () => { if ($("futChartStatus")) $("futChartStatus").classList.add("hidden"); };
    sc.onerror = () => {
      tsLoading[key] = false;
      if ($("futChartStatus")) {
        $("futChartStatus").textContent = `Could not load ${idx} (${season}) time series.`;
        $("futChartStatus").classList.remove("hidden");
      }
    };
    document.body.appendChild(sc);
  }

  function fmt(v, dec = 2) {
    if (v == null || isNaN(v)) return "—";
    let n = Number(v);
    const effDec = Math.abs(n) >= 1000 ? 0 : Math.abs(n) >= 100 ? 1 : dec;
    if (Math.abs(n) < 0.5 * Math.pow(10, -effDec)) n = 0;
    return n.toFixed(effDec);
  }
  function sgn(v, dec = 2) {
    if (v == null || isNaN(v)) return "—";
    let n = Number(v);
    const effDec = Math.abs(n) >= 1000 ? 0 : Math.abs(n) >= 100 ? 1 : dec;
    if (Math.abs(n) < 0.5 * Math.pow(10, -effDec)) n = 0;
    return (n >= 0 ? "+" : "") + n.toFixed(effDec);
  }
  function autoDec(breaks) {
    const diffs = [];
    for (let i = 1; i < breaks.length; i++) {
      const d = Math.abs(breaks[i] - breaks[i - 1]);
      if (d > 1e-9) diffs.push(d);
    }
    if (!diffs.length) return 2;
    const minD = Math.min(...diffs);
    if (minD < 0.02) return 3;
    if (minD < 0.15) return 2;
    if (Math.max(...breaks.map(Math.abs)) >= 100) return 0;
    return 1;
  }
  function distinctBreaks(vals, probs) {
    let b = getQuantiles(vals, probs);
    const hasDup = b.some((v, i) => i > 0 && Math.abs(v - b[i - 1]) < 1e-6);
    if (hasDup) {
      const uniq = [...new Set(vals.map(v => Math.round(v * 1e4) / 1e4))].sort((a, c) => a - c);
      if (uniq.length >= probs.length + 1) {
        b = getQuantiles(uniq, probs);
      } else {
        const lo = uniq[0], hi = uniq[uniq.length - 1];
        if (hi > lo) b = probs.map(p => lo + (hi - lo) * p);
      }
    }
    return b;
  }
  function buildScale(vals) {
    if (!vals.length) return null;
    const minV = Math.min(...vals), maxV = Math.max(...vals);
    const zeroCount = vals.filter(v => Math.abs(v) < 1e-6).length;
    if (zeroCount / vals.length >= 0.25 && maxV > 1e-6 && minV >= -1e-6) {
      const posVals = vals.filter(v => v > 1e-6);
      if (posVals.length) {
        const pq = distinctBreaks(posVals, [0.25, 0.5, 0.75, 0.95]);
        return { minV, maxV, zeroInflated: true, stops: [0, pq[0], pq[1], pq[2], pq[3]], breaks: [0, pq[0], pq[1], pq[2]] };
      }
    }
    if (zeroCount / vals.length >= 0.25 && minV < -1e-6 && maxV <= 1e-6) {
      const negVals = vals.filter(v => v < -1e-6);
      if (negVals.length) {
        const nq = distinctBreaks(negVals, [0.05, 0.25, 0.5, 0.75]);
        return { minV, maxV, negZeroInflated: true, stops: [nq[0], nq[1], nq[2], nq[3], 0], breaks: [nq[1], nq[2], nq[3], 0] };
      }
    }
    const br = distinctBreaks(vals, [0.2, 0.4, 0.6, 0.8]);
    const st = distinctBreaks(vals, [0.1, 0.3, 0.5, 0.7, 0.9]);
    return { minV, maxV, zeroInflated: false, stops: st, breaks: br };
  }
  function erfcApprox(x) {
    const z = Math.abs(x);
    const t = 1 / (1 + 0.5 * z);
    const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 +
      t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
    return x >= 0 ? r : 2 - r;
  }
  function mkPvalArray(vals) {
    const x = vals.filter(v => v != null && !isNaN(v));
    const n = x.length;
    if (n < 8) return 1;
    let s = 0;
    for (let i = 0; i < n - 1; i++) {
      for (let j = i + 1; j < n; j++) {
        const d = x[j] - x[i];
        if (d > 0) s++; else if (d < 0) s--;
      }
    }
    if (s === 0) return 1;
    const counts = {};
    for (let i = 0; i < n; i++) counts[x[i]] = (counts[x[i]] || 0) + 1;
    let tieTerm = 0;
    Object.values(counts).forEach(t => { if (t > 1) tieTerm += t * (t - 1) * (2 * t + 5); });
    const varS = (n * (n - 1) * (2 * n + 5) - tieTerm) / 18;
    if (varS <= 0) return 1;
    const z = s > 0 ? (s - 1) / Math.sqrt(varS) : (s + 1) / Math.sqrt(varS);
    return Math.max(0, Math.min(1, erfcApprox(Math.abs(z) / Math.SQRT2)));
  }
  function getCornerPval(pidS, ssp, idx, cIdx) {
    const key = `${idx}|${ssp}|${cIdx}|${pidS}`;
    if (cornerPvalCache[key] !== undefined) return cornerPvalCache[key];
    const pack = tsCache[idx + "|ANNUAL"];
    const arr = pack?.ts?.[pidS]?.[ssp]?.[cIdx];
    if (!arr || !pack.years) return null;
    const i0 = Math.max(0, pack.years.indexOf(FUT_Y0));
    return (cornerPvalCache[key] = mkPvalArray(arr.slice(i0)));
  }
  function fmtP(p) {
    if (p == null || isNaN(p)) return "p = —";
    if (p < 0.001) return "p < 0.001";
    if (p < 0.01) return "p = " + Number(p).toFixed(3);
    return "p = " + Number(p).toFixed(2);
  }
  function laymanSigDetail(p, isUp) {
    if (p == null || isNaN(p)) return { label: "—", sub: "—", sentence: "" };
    if (p < 0.001) {
      return {
        label: isUp ? "↑ Clear Rise" : "↓ Clear Drop",
        sub: "p < 0.001 (<0.1% chance of random noise)",
        sentence: `Statistical testing shows this ${isUp ? "increase" : "decrease"} is a clear long-term climate shift rather than random year-to-year weather swings (<em>p &lt; 0.001</em>, over 99.9% confidence).`
      };
    }
    if (p < 0.05) {
      const pctNoise = Math.max(0.1, p * 100).toFixed(1);
      return {
        label: isUp ? "↑ Clear Rise" : "↓ Clear Drop",
        sub: `${fmtP(p)} (${pctNoise}% chance of random noise)`,
        sentence: `Statistical testing shows this ${isUp ? "increase" : "decrease"} is likely a real shift above normal year-to-year variability (<em>${fmtP(p)}</em>, ${(100 - p * 100).toFixed(0)}% confidence).`
      };
    }
    return {
      label: "No Clear Shift",
      sub: `${fmtP(p)} (within normal yearly swings)`,
      sentence: `Year-to-year natural swings remain large compared to the long-term shift, so a clear trend cannot yet be separated from normal variability (<em>${fmtP(p)}</em>).`
    };
  }
  function activeModelName(corner = activeCorner, ssp = activeSsp) {
    if (corner === "ensemble") return "Ensemble Mean";
    return CORNER_INFO[corner][ssp];
  }
  function effectiveSeason() {
    return SEAS_INDICES.includes(futIdx) ? futSeason : "ANNUAL";
  }

  /* ---------- Unified Stats Lookup (Annual & Seasonal, Ensemble & Corner) ---------- */
  function getPalikaStats(pid, ssp = activeSsp, idx = futIdx, season = effectiveSeason(), corner = activeCorner) {
    if (!FS) return null;
    const pidS = String(pid);
    const pData = FS.palikas[pidS];
    if (!pData) return null;

    if (season !== "ANNUAL" && SEAS_INDICES.includes(idx)) {
      const sPack = seasCache[idx];
      if (!sPack) return null;
      const rows = sPack.palikas[pidS]?.[ssp]?.[season];
      if (!rows) return null;
      const ensRow = rows[0]; // [h, m, l, mk_p]
      const cRows = rows.slice(1);
      const midVals = cRows.map(r => r[1]).filter(v => v != null);
      const lateVals = cRows.map(r => r[2]).filter(v => v != null);
      const ens_dm = ensRow[1] - ensRow[0], ens_dl = ensRow[2] - ensRow[0];
      const ens_dmp = Math.abs(ensRow[0]) > 1e-6 ? (ens_dm / Math.abs(ensRow[0])) * 100 : 0;
      const ens_dlp = Math.abs(ensRow[0]) > 1e-6 ? (ens_dl / Math.abs(ensRow[0])) * 100 : 0;
      const ens_p = ensRow[3] != null ? ensRow[3] : 1;

      if (corner !== "ensemble") {
        const cRow = rows[1 + CORNER_INFO[corner].idx];
        const dm = cRow[1] - cRow[0], dl = cRow[2] - cRow[0];
        const dmp = Math.abs(cRow[0]) > 1e-6 ? (dm / Math.abs(cRow[0])) * 100 : 0;
        const dlp = Math.abs(cRow[0]) > 1e-6 ? (dl / Math.abs(cRow[0])) * 100 : 0;
        const cp = cRow[3] != null ? cRow[3] : ens_p;
        return {
          hist: cRow[0], mid: cRow[1], mid_min: cRow[1], mid_max: cRow[1],
          late: cRow[2], late_min: cRow[2], late_max: cRow[2],
          d_mid: dm, d_mid_pct: dmp, d_late: dl, d_late_pct: dlp,
          mk_p: cp, mk_sig: cp < 0.05 ? 1 : 0,
          ens_hist: ensRow[0], ens_mid: ensRow[1], ens_late: ensRow[2],
          ens_d_mid: ens_dm, ens_d_late: ens_dl, ens_p,
          isCorner: true, isSeasonal: true
        };
      }
      return {
        hist: ensRow[0], mid: ensRow[1], mid_min: Math.min(...midVals), mid_max: Math.max(...midVals),
        late: ensRow[2], late_min: Math.min(...lateVals), late_max: Math.max(...lateVals),
        d_mid: ens_dm, d_mid_pct: ens_dmp, d_late: ens_dl, d_late_pct: ens_dlp,
        mk_p: ens_p, mk_sig: ens_p < 0.05 ? 1 : 0,
        ens_hist: ensRow[0], ens_mid: ensRow[1], ens_late: ensRow[2],
        ens_d_mid: ens_dm, ens_d_late: ens_dl, ens_p,
        isCorner: false, isSeasonal: true
      };
    }

    // Annual
    const arr = pData[ssp][idx];
    if (!arr) return null;
    const base = {
      hist: arr[F.HIST], mid: arr[F.MID], mid_min: arr[F.MID_MIN], mid_max: arr[F.MID_MAX],
      late: arr[F.LATE], late_min: arr[F.LATE_MIN], late_max: arr[F.LATE_MAX],
      d_mid: arr[F.D_MID], d_mid_pct: arr[F.D_MID_PCT],
      d_late: arr[F.D_LATE], d_late_pct: arr[F.D_LATE_PCT],
      mk_p: arr[F.MK_P], mk_sig: arr[F.MK_SIG], dir: arr[F.DIR],
      ens_hist: arr[F.HIST], ens_mid: arr[F.MID], ens_late: arr[F.LATE],
      ens_d_mid: arr[F.D_MID], ens_d_late: arr[F.D_LATE], ens_p: arr[F.MK_P],
      isCorner: false, isSeasonal: false
    };

    if (corner !== "ensemble") {
      const pack = tsCache[idx + "|ANNUAL"];
      if (pack) {
        const cIdx = CORNER_INFO[corner].idx;
        const mh = pack.horizons[pidS]?.[ssp]?.[cIdx];
        if (mh) {
          const [h, m, l] = mh;
          const dm = m - h, dl = l - h;
          const dmp = Math.abs(h) > 1e-6 ? (dm / Math.abs(h)) * 100 : 0;
          const dlp = Math.abs(h) > 1e-6 ? (dl / Math.abs(h)) * 100 : 0;
          const cp = getCornerPval(pidS, ssp, idx, cIdx);
          const effP = cp != null ? cp : base.mk_p;
          return {
            ...base,
            hist: h, mid: m, mid_min: m, mid_max: m,
            late: l, late_min: l, late_max: l,
            d_mid: dm, d_mid_pct: dmp, d_late: dl, d_late_pct: dlp,
            mk_p: effP, mk_sig: effP < 0.05 ? 1 : 0,
            isCorner: true
          };
        }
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
    return st.d_mid;
  }

  /* ---------- Precomputed Distribution Stats Cache (O(1) per polygon!) ---------- */
  function getActiveDistStats() {
    const sn = effectiveSeason();
    const usePct = futPct && FUTURE_INDEX_KB[futIdx].hasPct && (futMode === "d_mid" || futMode === "d_late");
    const cKey = activeCorner !== "ensemble" && sn === "ANNUAL" && !tsCache[futIdx + "|ANNUAL"] ? "ensemble" : activeCorner;
    const key = `${activeSsp}|${cKey}|${futIdx}|${sn}|${futMode}|${usePct ? 1 : 0}`;
    if (distStatsCache[key]) return distStatsCache[key];
    const vals = [];
    for (let i = 0; i < geoData.features.length; i++) {
      const v = getMapMetricValue(geoData.features[i].properties.id);
      if (v != null && !isNaN(v)) vals.push(v);
    }
    if (!vals.length) return null;
    const sc = buildScale(vals);
    if (!sc) return null;
    return (distStatsCache[key] = { ...sc, q20: sc.breaks[0], q40: sc.breaks[1], q60: sc.breaks[2], q80: sc.breaks[3] });
  }

  /* ---------- Year-by-Year Value & Stats (2015–2100) ---------- */
  const futFastSeriesCache = {};
  function getFastYearSeriesMap() {
    const sn = effectiveSeason();
    const key = `${futIdx}|${sn}|${activeSsp}|${activeCorner}`;
    if (futFastSeriesCache[key]) return futFastSeriesCache[key];
    const pack = tsCache[futIdx + "|" + sn];
    if (!pack) return null;
    const i0 = Math.max(0, pack.years.indexOf(FUT_Y0));
    const len = pack.years.length - i0;
    const cIdx = activeCorner === "ensemble" ? -1 : CORNER_INFO[activeCorner].idx;
    const byPid = new Map();
    for (let f = 0; f < geoData.features.length; f++) {
      const pid = geoData.features[f].properties.id;
      const seriesList = pack.ts[String(pid)]?.[activeSsp];
      if (!seriesList || !seriesList.length) continue;
      const arr = new Float64Array(len);
      for (let k = 0; k < len; k++) {
        const srcK = i0 + k;
        if (cIdx >= 0) {
          const v = seriesList[cIdx][srcK];
          arr[k] = v == null ? NaN : v;
        } else {
          let sum = 0, cnt = 0;
          for (let m = 0; m < seriesList.length; m++) {
            const v = seriesList[m][srcK];
            if (v != null) { sum += v; cnt++; }
          }
          arr[k] = cnt ? sum / cnt : NaN;
        }
      }
      byPid.set(pid, arr);
    }
    return (futFastSeriesCache[key] = { byPid, len });
  }

  function futValueAtYear(pid, pos) {
    const fast = getFastYearSeriesMap();
    if (!fast) return null;
    const arr = fast.byPid.get(pid);
    if (!arr) return null;
    const maxI = fast.len - 1;
    const i = Math.max(0, Math.min(maxI, Math.floor(pos)));
    const f = pos - i;
    if (f < 1e-4) {
      const v = arr[i];
      return Number.isNaN(v) ? null : v;
    }
    const v1 = arr[i], v2 = arr[Math.min(maxI, i + 1)];
    const n1 = Number.isNaN(v1), n2 = Number.isNaN(v2);
    if (n1 && n2) return null;
    if (n1) return f > 0.5 ? v2 : null;
    if (n2) return f < 0.5 ? v1 : null;
    return v1 + (v2 - v1) * f;
  }

  function getFutureYearStats() {
    const sn = effectiveSeason();
    const cacheKey = `${futIdx}|${sn}|${activeSsp}|${activeCorner}`;
    if (futYearStatsCache[cacheKey]) return futYearStatsCache[cacheKey];
    const pack = tsCache[futIdx + "|" + sn];
    if (!pack) return null;
    const vals = [];
    const cIdx = activeCorner === "ensemble" ? -1 : CORNER_INFO[activeCorner].idx;
    const i0 = Math.max(0, pack.years.indexOf(FUT_Y0));
    const N = pack.years.length;
    geoData.features.forEach(f => {
      const seriesList = pack.ts[String(f.properties.id)]?.[activeSsp];
      if (!seriesList) return;
      for (let k = i0; k < N; k++) {
        if (cIdx >= 0) {
          if (seriesList[cIdx][k] != null) vals.push(seriesList[cIdx][k]);
        } else {
          let s = 0, c = 0;
          for (let m = 0; m < seriesList.length; m++) {
            if (seriesList[m][k] != null) { s += seriesList[m][k]; c++; }
          }
          if (c) vals.push(s / c);
        }
      }
    });
    return (futYearStatsCache[cacheKey] = buildScale(vals));
  }

  /* ---------- Color Palettes & Map Coloring ---------- */
  const PAL_WARM = ["#fde047", "#f59e0b", "#ea580c", "#dc2626", "#7f1d1d"];
  const PAL_RAIN = ["#93c5fd", "#38bdf8", "#0284c7", "#0369a1", "#082f49"];
  const PAL_COLD = ["#bae6fd", "#60a5fa", "#2563eb", "#1e40af", "#172554"];
  const PAL_COLD_DROP = ["#172554", "#1d4ed8", "#3b82f6", "#93c5fd", "#dbeafe"];
  const parseHexRgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const PAL_WARM_RGB = PAL_WARM.map(parseHexRgb), PAL_RAIN_RGB = PAL_RAIN.map(parseHexRgb);
  const fastLerpRgb = (a, b, t) => `rgb(${(a[0] + (b[0] - a[0]) * t) | 0},${(a[1] + (b[1] - a[1]) * t) | 0},${(a[2] + (b[2] - a[2]) * t) | 0})`;

  function getFutureColor(props) {
    if (!FS) return "#cbd5e1";
    const pid = props.id;
    const pData = FS.palikas[String(pid)];
    if (!pData) return "#cbd5e1";

    if (futMode === "regime") {
      const reg = pData.reg;
      const obsReg = getObsRegime(pid);
      const prefix = activeSsp === "ssp245" ? "s245" : "s585";
      const lateReg = reg[prefix + "_l"];
      if (futRegHorizon === "hist") return REGIME_COLORS[obsReg] || "#94a3b8";
      if (futRegHorizon === "mid") return REGIME_COLORS[reg[prefix + "_m"]] || "#94a3b8";
      if (futRegHorizon === "late") return REGIME_COLORS[lateReg] || "#94a3b8";
      if (futRegHorizon === "changed") {
        if (obsReg === lateReg) return "#cbd5e1";
        const tr = `${obsReg} -> ${lateReg}`;
        if (tr === "Mid-Hill -> Terai") return "#dc2626";
        if (tr === "Himalayan -> Mid-Hill") return "#0f766e";
        if (tr === "Himalayan -> Terai") return "#7c3aed";
        return "#f59e0b";
      }
      if (futRegHorizon === "novel") return reg[prefix + "_l_nov"] ? "#dc2626" : "#94a3b8";
    }

    if (futMode === "sig") {
      const st = getPalikaStats(pid);
      if (!st || !st.mk_sig) return "#aab4c1";
      return st.d_late >= 0 ? "#1b3a9e" : "#cc6200";
    }

    if (futMode === "year") {
      const v = futValueAtYear(pid, futYearPos);
      if (v == null) return "#e2e8f0";
      const ys = getFutureYearStats();
      if (!ys) return "#e2e8f0";
      const info = FUTURE_INDEX_KB[futIdx];
      const useWarm = info.cat === "temp" || futIdx === "CDD" || futIdx === "SPEI12_drought_pct";
      const pl = useWarm ? PAL_WARM : PAL_RAIN;
      const rgb = useWarm ? PAL_WARM_RGB : PAL_RAIN_RGB;
      if (ys.zeroInflated && v <= 1e-6) return pl[0];
      if (v <= ys.stops[0]) return pl[0];
      for (let k = 1; k < 5; k++) {
        if (v <= ys.stops[k]) {
          const span = ys.stops[k] - ys.stops[k - 1];
          return span > 1e-9 ? fastLerpRgb(rgb[k - 1], rgb[k], (v - ys.stops[k - 1]) / span) : pl[k];
        }
      }
      return pl[4];
    }

    const val = getMapMetricValue(pid);
    const ds = getActiveDistStats();
    if (val == null || isNaN(val) || !ds) return "#cbd5e1";
    const info = FUTURE_INDEX_KB[futIdx];

    if ((futMode === "d_mid" || futMode === "d_late") && ds.minV < -1e-6 && ds.maxV > 1e-6) {
      const posColor = (futIdx === "CDD" || futIdx === "SPEI12_drought_pct" || info.cat === "temp") ? "#991b1b" : "#065f46";
      const posLight = (futIdx === "CDD" || futIdx === "SPEI12_drought_pct" || info.cat === "temp") ? "#fca5a5" : "#6ee7b7";
      const negColor = (futIdx === "CDD" || futIdx === "SPEI12_drought_pct") ? "#075985" : "#9a3412";
      const negLight = (futIdx === "CDD" || futIdx === "SPEI12_drought_pct") ? "#7dd3fc" : "#fdba74";
      if (val >= 0) {
        return interpolateColor(posLight, posColor, Math.min(val / (Math.max(ds.maxV, 1e-6) * 0.85), 1));
      }
      return interpolateColor(negLight, negColor, Math.min(Math.abs(val) / (Math.abs(Math.min(ds.minV, -1e-6)) * 0.85), 1));
    }

    let palette = PAL_RAIN;
    if (info.cat === "temp") {
      palette = (futIdx === "FD" || futIdx === "TXb3TNb3") && (futMode === "mid" || futMode === "late") ? PAL_COLD : PAL_WARM;
      if ((futIdx === "FD" || futIdx === "TXb3TNb3") && (futMode === "d_mid" || futMode === "d_late")) {
        palette = PAL_COLD_DROP;
      }
    } else if (futIdx === "CDD" || futIdx === "SPEI12_drought_pct") {
      palette = PAL_WARM;
    }
    if (val <= ds.q20) return palette[0];
    if (val <= ds.q40) return palette[1];
    if (val <= ds.q60) return palette[2];
    if (val <= ds.q80) return palette[3];
    return palette[4];
  }

  function updateFutureLegend() {
    const leg = $("mapLegend");
    if (!FS) {
      leg.innerHTML = `<div class="legend-title">Loading CMIP6 projections…</div>`;
      return;
    }
    const info = FUTURE_INDEX_KB[futIdx];
    const sn = effectiveSeason();
    const snTag = sn === "ANNUAL" ? "" : ` · ${sn}`;
    const sspLabel = activeSsp === "ssp245" ? "SSP2-4.5" : "SSP5-8.5";
    const storyTag = activeCorner === "ensemble" ? "Ensemble" : CORNER_INFO[activeCorner].label;

    if (futMode === "regime") {
      if (futRegHorizon === "changed") {
        leg.innerHTML = `<div class="legend-title">Regime Shifts (${sspLabel} Late vs 1995–2024)</div>
          <div class="legend-row"><span class="legend-swatch" style="background:#0f766e"></span><span>Himalayan → Mid-Hill</span></div>
          <div class="legend-row"><span class="legend-swatch" style="background:#7c3aed"></span><span>Himalayan → Terai</span></div>
          <div class="legend-row"><span class="legend-swatch" style="background:#dc2626"></span><span>Mid-Hill → Terai</span></div>
          <div class="legend-row"><span class="legend-swatch" style="background:#f59e0b"></span><span>Terai → Mid-Hill</span></div>
          <div class="legend-row"><span class="legend-swatch" style="background:#cbd5e1"></span><span>No Regime Shift</span></div>`;
        return;
      }
      if (futRegHorizon === "novel") {
        leg.innerHTML = `<div class="legend-title">Novel Non-Analog Climates (${sspLabel}, Late)</div>
          <div class="legend-row"><span class="legend-swatch" style="background:#dc2626"></span><span>Novel Non-Analog Climate</span></div>
          <div class="legend-row"><span class="legend-swatch" style="background:#94a3b8"></span><span>Within Historical Analog Envelope</span></div>`;
        return;
      }
      const hTitle = futRegHorizon === "hist" ? "Observed (1995–2024, ERA5-Land)" : futRegHorizon === "mid" ? "Mid-Century (2041–2070)" : "Late-Century (2071–2100)";
      leg.innerHTML = `<div class="legend-title">Climate Regimes · ${hTitle}</div>
        <div class="legend-row"><span class="legend-swatch" style="background:#1e40af"></span><span>Himalayan Cold &amp; Frost-Prone</span></div>
        <div class="legend-row"><span class="legend-swatch" style="background:#0f766e"></span><span>Mid-Hill Wet Orographic</span></div>
        <div class="legend-row"><span class="legend-swatch" style="background:#d97706"></span><span>Terai Warm &amp; Dry-Spell Prone</span></div>`;
      return;
    }

    if (futMode === "sig") {
      leg.innerHTML = `<div class="legend-title">${info.code}${snTag} Clear Changes (${sspLabel} · ${storyTag})</div>
        <div class="legend-row"><span class="legend-swatch" style="background:#1b3a9e"></span><span>Clear Increase (p &lt; 0.05 — real rise)</span></div>
        <div class="legend-row"><span class="legend-swatch" style="background:#cc6200"></span><span>Clear Decrease (p &lt; 0.05 — real drop)</span></div>
        <div class="legend-row"><span class="legend-swatch" style="background:#aab4c1"></span><span>Uncertain (p &ge; 0.05 — normal swings)</span></div>`;
      return;
    }

    if (futMode === "year") {
      const ys = getFutureYearStats();
      if (!ys) {
        leg.innerHTML = `<div class="legend-title">Loading ${info.code}${snTag} yearly data…</div>`;
        return;
      }
      const pl = info.cat === "temp" || futIdx === "CDD" || futIdx === "SPEI12_drought_pct" ? PAL_WARM : PAL_RAIN;
      const b = ys.breaks;
      const dec = autoDec(b);
      const fb = v => fmt(v, dec);
      if (ys.zeroInflated) {
        leg.innerHTML = `<div class="legend-title">${info.code}${snTag} (${info.unit}) · ${storyTag}</div>
          <div class="legend-row"><span class="legend-swatch" style="background:${pl[0]}"></span><span>0 (None)</span></div>
          <div class="legend-row"><span class="legend-swatch" style="background:${pl[1]}"></span><span>&gt; 0 – ${fb(b[1])}</span></div>
          <div class="legend-row"><span class="legend-swatch" style="background:${pl[2]}"></span><span>${fb(b[1])} – ${fb(b[2])}</span></div>
          <div class="legend-row"><span class="legend-swatch" style="background:${pl[3]}"></span><span>${fb(b[2])} – ${fb(b[3])}</span></div>
          <div class="legend-row"><span class="legend-swatch" style="background:${pl[4]}"></span><span>&gt; ${fb(b[3])} (Highest)</span></div>`;
        return;
      }
      leg.innerHTML = `<div class="legend-title">${info.code}${snTag} (${info.unit}) · ${storyTag}</div>
        <div class="legend-row"><span class="legend-swatch" style="background:${pl[0]}"></span><span>&le; ${fb(b[0])} (Lowest 20%)</span></div>
        <div class="legend-row"><span class="legend-swatch" style="background:${pl[1]}"></span><span>${fb(b[0])} – ${fb(b[1])}</span></div>
        <div class="legend-row"><span class="legend-swatch" style="background:${pl[2]}"></span><span>${fb(b[1])} – ${fb(b[2])}</span></div>
        <div class="legend-row"><span class="legend-swatch" style="background:${pl[3]}"></span><span>${fb(b[2])} – ${fb(b[3])}</span></div>
        <div class="legend-row"><span class="legend-swatch" style="background:${pl[4]}"></span><span>&gt; ${fb(b[3])} (Highest 20%)</span></div>`;
      return;
    }

    const ds = getActiveDistStats();
    if (!ds) {
      leg.innerHTML = `<div class="legend-title">Loading ${info.code}${snTag}…</div>`;
      return;
    }
    const usePct = futPct && info.hasPct && (futMode === "d_mid" || futMode === "d_late");
    const unitLabel = usePct ? "%" : info.unit;
    const modeName = {
      d_mid: "Mid Δ", d_late: "Late Δ", mid: "Mid Mean", late: "Late Mean"
    }[futMode];

    if ((futMode === "d_mid" || futMode === "d_late") && ds.minV < -1e-6 && ds.maxV > 1e-6) {
      const posColor = (futIdx === "CDD" || futIdx === "SPEI12_drought_pct" || info.cat === "temp") ? "#991b1b" : "#065f46";
      const posLight = (futIdx === "CDD" || futIdx === "SPEI12_drought_pct" || info.cat === "temp") ? "#fca5a5" : "#6ee7b7";
      const negColor = (futIdx === "CDD" || futIdx === "SPEI12_drought_pct") ? "#075985" : "#9a3412";
      const negLight = (futIdx === "CDD" || futIdx === "SPEI12_drought_pct") ? "#7dd3fc" : "#fdba74";
      leg.innerHTML = `<div class="legend-title">${info.code}${snTag} ${modeName} (${unitLabel}) · ${storyTag}</div>
        <div class="legend-row" data-divbin="pos_hi"><span class="legend-swatch" style="background:${posColor}"></span><span>Strong Increase (up to ${sgn(ds.maxV, 1)})</span></div>
        <div class="legend-row" data-divbin="pos_lo"><span class="legend-swatch" style="background:${posLight}"></span><span>Mild Increase (&gt; 0)</span></div>
        <div class="legend-row" data-divbin="neg_lo"><span class="legend-swatch" style="background:${negLight}"></span><span>Mild Decrease (&lt; 0)</span></div>
        <div class="legend-row" data-divbin="neg_hi"><span class="legend-swatch" style="background:${negColor}"></span><span>Strong Decrease (down to ${fmt(ds.minV, 1)})</span></div>`;
      return;
    }

    let palette = PAL_RAIN;
    if (info.cat === "temp") {
      palette = (futIdx === "FD" || futIdx === "TXb3TNb3") && (futMode === "mid" || futMode === "late") ? PAL_COLD : PAL_WARM;
      if ((futIdx === "FD" || futIdx === "TXb3TNb3") && (futMode === "d_mid" || futMode === "d_late")) {
        palette = PAL_COLD_DROP;
      }
    } else if (futIdx === "CDD" || futIdx === "SPEI12_drought_pct") {
      palette = PAL_WARM;
    }
    const dec = autoDec([ds.q20, ds.q40, ds.q60, ds.q80]);
    const isSigned = futMode === "d_mid" || futMode === "d_late";
    const fmtQ = v => (isSigned ? sgn(v, dec) : fmt(v, dec));
    if (ds.zeroInflated) {
      leg.innerHTML = `<div class="legend-title">${info.code}${snTag} ${modeName} (${unitLabel}) · ${storyTag}</div>
        <div class="legend-row"><span class="legend-swatch" style="background:${palette[0]}"></span><span>0 (None)</span></div>
        <div class="legend-row"><span class="legend-swatch" style="background:${palette[1]}"></span><span>&gt; 0 – ${fmtQ(ds.q40)}</span></div>
        <div class="legend-row"><span class="legend-swatch" style="background:${palette[2]}"></span><span>${fmtQ(ds.q40)} – ${fmtQ(ds.q60)}</span></div>
        <div class="legend-row"><span class="legend-swatch" style="background:${palette[3]}"></span><span>${fmtQ(ds.q60)} – ${fmtQ(ds.q80)}</span></div>
        <div class="legend-row"><span class="legend-swatch" style="background:${palette[4]}"></span><span>&gt; ${fmtQ(ds.q80)} (Highest)</span></div>`;
      return;
    }
    if (ds.negZeroInflated) {
      leg.innerHTML = `<div class="legend-title">${info.code}${snTag} ${modeName} (${unitLabel}) · ${storyTag}</div>
        <div class="legend-row"><span class="legend-swatch" style="background:${palette[0]}"></span><span>&le; ${fmtQ(ds.q20)} (Strongest drop)</span></div>
        <div class="legend-row"><span class="legend-swatch" style="background:${palette[1]}"></span><span>${fmtQ(ds.q20)} – ${fmtQ(ds.q40)}</span></div>
        <div class="legend-row"><span class="legend-swatch" style="background:${palette[2]}"></span><span>${fmtQ(ds.q40)} – ${fmtQ(ds.q60)}</span></div>
        <div class="legend-row"><span class="legend-swatch" style="background:${palette[3]}"></span><span>${fmtQ(ds.q60)} – &lt; 0</span></div>
        <div class="legend-row"><span class="legend-swatch" style="background:${palette[4]}"></span><span>0 (No change)</span></div>`;
      return;
    }
    leg.innerHTML = `<div class="legend-title">${info.code}${snTag} ${modeName} (${unitLabel}) · ${storyTag}</div>
      <div class="legend-row"><span class="legend-swatch" style="background:${palette[0]}"></span><span>&le; ${fmtQ(ds.q20)} (Lowest 20%)</span></div>
      <div class="legend-row"><span class="legend-swatch" style="background:${palette[1]}"></span><span>${fmtQ(ds.q20)} – ${fmtQ(ds.q40)}</span></div>
      <div class="legend-row"><span class="legend-swatch" style="background:${palette[2]}"></span><span>${fmtQ(ds.q40)} – ${fmtQ(ds.q60)}</span></div>
      <div class="legend-row"><span class="legend-swatch" style="background:${palette[3]}"></span><span>${fmtQ(ds.q60)} – ${fmtQ(ds.q80)}</span></div>
      <div class="legend-row"><span class="legend-swatch" style="background:${palette[4]}"></span><span>&gt; ${fmtQ(ds.q80)} (Highest 20%)</span></div>`;
  }

  /* ---------- Left Panel Rendering ---------- */
  function syncStorylineControls() {
    $("storyEnsBtn").classList.toggle("active", activeCorner === "ensemble");
    document.querySelectorAll(".corner-btn").forEach(btn => {
      const c = btn.dataset.corner;
      btn.classList.toggle("active", activeCorner === c);
      const lbl = btn.querySelector("[data-model-label]");
      if (lbl) lbl.textContent = CORNER_INFO[c][activeSsp];
    });
  }

  function syncSeasonButtons() {
    const isSeasIdx = SEAS_INDICES.includes(futIdx);
    $("futSeasonNote").classList.toggle("hidden", isSeasIdx);
    document.querySelectorAll(".seas-tab").forEach(btn => {
      const sn = btn.dataset.season;
      btn.disabled = sn !== "ANNUAL" && !isSeasIdx;
      btn.classList.toggle("active", sn === effectiveSeason());
    });
  }

  function renderFutureIndexPills() {
    const container = $("futIndexPills");
    container.innerHTML = "";
    Object.values(FUTURE_INDEX_KB)
      .filter(item => item.cat === futCat)
      .forEach(item => {
        const btn = document.createElement("button");
        btn.className = "index-pill" + (item.code === futIdx ? " active" : "");
        const seasTag = SEAS_INDICES.includes(item.code) ? item.code : `${item.code} · Ann`;
        btn.innerHTML = `<b>${item.name}</b><small>${seasTag}</small>`;
        btn.onclick = () => switchFutureIndex(item.code);
        container.appendChild(btn);
      });
  }

  function refreshFutureDataAndUI() {
    const sn = effectiveSeason();
    const needSeas = SEAS_INDICES.includes(futIdx);
    const needTS = activeCorner !== "ensemble" || futMode === "year" || document.body.classList.contains("inspector-open");

    let pending = 1;
    const doneOne = () => {
      pending--;
      if (pending > 0) return;
      if (futMode === "year") ensureValidStartYear();
      updateFutureExplainer();
      updateMapStyles();
      if (document.body.classList.contains("inspector-open")) renderFutureInspector(selectedPalikaId);
    };

    if (needSeas) {
      pending++;
      ensureIndexSeasonal(futIdx, doneOne);
    }
    if (needTS) {
      pending++;
      ensureIndexTS(futIdx, sn, doneOne);
    }
    doneOne();
  }

  function switchFutureIndex(code) {
    futIdx = code;
    syncSeasonButtons();
    renderFutureIndexPills();
    updateFutureExplainer();
    refreshFutureDataAndUI();
  }

  function updateFutureExplainer() {
    const info = FUTURE_INDEX_KB[futIdx];
    const sn = effectiveSeason();
    $("futExpCode").textContent = sn === "ANNUAL" ? info.code : `${info.code} · ${sn}`;
    $("futExpUnit").textContent = info.unit;
    $("futExpTitle").textContent = sn === "ANNUAL" ? info.name : `${info.name} — ${SEAS_LABELS[sn]}`;
    $("futExpWhat").textContent = info.what;
    $("futExpHigh").textContent = info.high;
    $("futExpLow").textContent = info.low;
    $("futExpPolicy").textContent = info.policy;

    $("futUnitToggleRow").classList.toggle("hidden", !(info.hasPct && (futMode === "d_mid" || futMode === "d_late")));
    $("futRegimePeriodRow").classList.toggle("hidden", futMode !== "regime");
    renderFutureHotspots();

    if (!FS) {
      $("futNatStatStrip").innerHTML = "Loading national statistics…";
      return;
    }

    const sspKey = activeSsp === "ssp245" ? "SSP2-4.5" : "SSP5-8.5";
    const storyLabel = activeCorner === "ensemble" ? "Ensemble" : `${CORNER_INFO[activeCorner].label} (${CORNER_INFO[activeCorner][activeSsp]})`;

    let hSum = 0, mSum = 0, lSum = 0, emSum = 0, elSum = 0, sigUp = 0, sigDown = 0, n = 0;
    for (let i = 0; i < geoData.features.length; i++) {
      const s = getPalikaStats(geoData.features[i].properties.id);
      if (s) {
        hSum += s.hist; mSum += s.d_mid; lSum += s.d_late;
        emSum += s.ens_d_mid; elSum += s.ens_d_late; n++;
        if (s.mk_sig) {
          if (s.d_late >= 0) sigUp++;
          else sigDown++;
        }
      }
    }
    if (!n) {
      $("futNatStatStrip").innerHTML = `Loading ${storyLabel} ${SEAS_LABELS[sn]} snapshot…`;
      return;
    }

    const sigSummary =
      `Clear shift (<em>p &lt; 0.05</em>): <strong>${sigUp + sigDown} of ${n} local levels</strong> ` +
      `(<span style="color:#1b3a9e;font-weight:700">↑ ${sigUp} rising</span>, <span style="color:#a14f00;font-weight:700">↓ ${sigDown} falling</span>).`;

    if (sn === "ANNUAL" && activeCorner === "ensemble") {
      const annRow = FS.tables.annual_changes.find(r => r.Index.startsWith(info.code + " "));
      if (annRow) {
        const baseClean = annRow["Observed_1985–2014"] === "-0.0" ? "0.0" : annRow["Observed_1985–2014"];
        $("futNatStatStrip").innerHTML =
          `<strong>National ${sspKey} Snapshot (753 LLAUs):</strong><br/>` +
          `Reference Baseline: <strong>${baseClean} ${info.unit}</strong><br/>` +
          `Mid-Century Δ: <strong>${annRow[sspKey + "_Mid_Delta"]}</strong><br/>` +
          `Late-Century Δ: <strong>${annRow[sspKey + "_Late_Delta"]}</strong><br/>` +
          sigSummary;
        return;
      }
    }

    const cmpLine = activeCorner !== "ensemble"
      ? `<br/><span style="color:var(--muted)">vs Ensemble Mean: Mid ${sgn(emSum / n, 2)}, Late ${sgn(elSum / n, 2)} ${info.unit}</span>`
      : "";
    $("futNatStatStrip").innerHTML =
      `<strong>National ${sspKey} · ${SEAS_LABELS[sn]} · ${storyLabel}:</strong><br/>` +
      `Reference Baseline: <strong>${fmt(hSum / n)} ${info.unit}</strong><br/>` +
      `Mid-Century Δ: <strong>${sgn(mSum / n)} ${info.unit}</strong> · Late-Century Δ: <strong>${sgn(lSum / n)} ${info.unit}</strong>${cmpLine}<br/>` +
      sigSummary;
  }

  /* ---------- Right Inspector Rendering ---------- */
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

  function renderFutureInspector(pid) {
    if (activePeriod !== "future" || !FS) return;
    const feat = geoData.features.find(f => f.properties.id === Number(pid));
    if (!feat) return;
    const p = feat.properties;
    const pData = FS.palikas[String(pid)];
    if (!pData) return;

    const info = FUTURE_INDEX_KB[futIdx];
    const sn = effectiveSeason();
    const st = getPalikaStats(pid);
    const sspLabel = activeSsp === "ssp245" ? "SSP2-4.5" : "SSP5-8.5";
    const prefix = activeSsp === "ssp245" ? "s245" : "s585";
    const reg = pData.reg;

    const clEl = $("inspCluster");
    const lateReg = reg[prefix + "_l"];
    clEl.textContent = `${lateReg} (Late ${sspLabel})`;
    const rc = REGIME_COLORS[lateReg] || "#0f766e";
    clEl.style.background = rc + "22";
    clEl.style.color = rc;

    $("futTablePalikaName").textContent = p.name;

    const obsReg = getObsRegime(pid);
    const midReg = reg[prefix + "_m"];
    const hasShift = obsReg !== lateReg;
    const chgBadge = hasShift ? `<span class="reg-shift-badge">Regime Shift: ${obsReg} → ${lateReg}</span>` : "";
    const novBadge = reg[prefix + "_l_nov"] ? `<span class="reg-novel-badge">Novel Non-Analog Climate</span>` : "";
    $("futRegimeBanner").innerHTML =
      `<strong>Climate Regime Trajectory (${sspLabel}):</strong> ` +
      `Observed (1995–2024): <strong>${obsReg}</strong> → Mid: <strong>${midReg}</strong> → Late: <strong>${lateReg}</strong>` +
      `${chgBadge}${novBadge}`;

    if (st) {
      const storyName = activeCorner === "ensemble"
        ? "4-GCM Ensemble Mean"
        : `${CORNER_INFO[activeCorner].label} (${CORNER_INFO[activeCorner][activeSsp]})`;
      const pctMidTxt = info.hasPct ? ` (${sgn(st.d_mid_pct, 1)}%)` : "";
      const pctLateTxt = info.hasPct ? ` (${sgn(st.d_late_pct, 1)}%)` : "";
      const sigDet = laymanSigDetail(st.mk_p, st.d_late >= 0);
      const vsEnsNote = st.isCorner
        ? ` Compared to the Ensemble Mean (Late Δ ${sgn(st.ens_d_late)} ${info.unit}), this storyline differs by <strong>${sgn(st.d_late - st.ens_d_late)} ${info.unit}</strong>.`
        : "";
      $("futInspPlainSummary").innerHTML =
        `<strong>In plain words, for ${p.name} (${SEAS_LABELS[sn]} · ${sspLabel} · ${storyName}):</strong> ` +
        `From a reference baseline of <strong>${fmt(st.hist)} ${info.unit}</strong>, ` +
        `<strong>${info.code}</strong> is projected to shift by <strong>${sgn(st.d_mid)} ${info.unit}${pctMidTxt}</strong> in mid-century (2041–2070) ` +
        `and <strong>${sgn(st.d_late)} ${info.unit}${pctLateTxt}</strong> by late century (2071–2100).${vsEnsNote} ${sigDet.sentence}`;

      $("futKpiBase").textContent = `${fmt(st.hist)} ${info.unit}`;
      $("futKpiBaseSub").textContent = st.isCorner ? `${CORNER_INFO[activeCorner].label} (Ens: ${fmt(st.ens_hist)})` : "Reference model mean";

      $("futKpiMid").textContent = `${fmt(st.mid)} ${info.unit}`;
      $("futKpiMidSub").textContent = st.isCorner
        ? `Δ ${sgn(st.d_mid)} (Ens Δ: ${sgn(st.ens_d_mid)})`
        : `Δ ${sgn(st.d_mid)} (${fmt(st.mid_min)} to ${fmt(st.mid_max)})`;

      $("futKpiLate").textContent = `${fmt(st.late)} ${info.unit}`;
      $("futKpiLateSub").textContent = st.isCorner
        ? `Δ ${sgn(st.d_late)} (Ens Δ: ${sgn(st.ens_d_late)})`
        : `Δ ${sgn(st.d_late)} (${fmt(st.late_min)} to ${fmt(st.late_max)})`;

      const sigEl = $("futKpiTrend");
      sigEl.textContent = sigDet.label;
      sigEl.style.color = st.mk_sig ? (st.d_late >= 0 ? "#1b3a9e" : "#a14f00") : "#475569";
      $("futKpiTrendSub").textContent = sigDet.sub;
    }

    $("futChartTitle").textContent = `${info.code} (${SEAS_LABELS[sn]}, ${info.unit}) in ${p.name} (2015–2100)`;

    // Toggle UI visibility depending on whether a corner is active
    $("futCmpEnsLabel").classList.toggle("hidden", activeCorner === "ensemble");
    $("futShowBothSspLabel").classList.toggle("hidden", activeCorner !== "ensemble" && $("futCmpEnsToggle").checked);

    ensureIndexTS(futIdx, sn, payload => {
      drawFutureTSChart(pid, futIdx, payload);
      renderCornerTable(pid, futIdx, sn, payload);
    });
    ensureIndexSeasonal(futIdx, () => renderSeasonalCard(pid, futIdx));
    renderFutureIndicesTable(pid);
    syncFutCmpUI();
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

    const i0 = Math.max(0, payload.years.indexOf(FUT_Y0));
    const years = payload.years.slice(i0);
    const palTs = payload.ts[String(pid)];
    if (!palTs) return;

    const isCorner = activeCorner !== "ensemble";
    const cmpEns = isCorner && $("futCmpEnsToggle").checked;
    const showBothSsp = (!isCorner || !cmpEns) && $("futShowBothSsp").checked;
    const showSpread = $("futShowSpread").checked;
    const showAllCorners = $("futShowModels").checked;
    const sspsToDraw = showBothSsp ? ["ssp245", "ssp585"] : [activeSsp];

    const statsBySsp = {};
    const allVals = [];
    sspsToDraw.forEach(ssp => {
      const modelsArr = palTs[ssp].map(arr => arr.slice(i0));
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
          if (showSpread || showAllCorners) allVals.push(Math.min(...vs), Math.max(...vs));
          else allVals.push(mean[mean.length - 1]);
        } else {
          mean.push(null); mn.push(null); mx.push(null);
        }
      }
      if (isCorner) {
        const cArr = modelsArr[CORNER_INFO[activeCorner].idx];
        cArr.forEach(v => { if (v != null) allVals.push(v); });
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

    // Y gridlines
    ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 1;
    ctx.fillStyle = "#64748b"; ctx.font = "10px Public Sans, sans-serif"; ctx.textAlign = "right";
    for (let g = 0; g <= 4; g++) {
      const val = minY + (g / 4) * (maxY - minY);
      const y = yPos(val);
      ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(w - pad.right, y); ctx.stroke();
      ctx.fillText(fmt(val, 1), pad.left - 6, y + 3);
    }

    ctx.textAlign = "center";
    [2015, 2030, 2045, 2060, 2075, 2090, 2100].forEach(yr => {
      const i = years.indexOf(yr);
      if (i !== -1) ctx.fillText(String(yr), xPos(i), h - 8);
    });

    const drawLine = (arr, color, width, dash = [], alpha = 1) => {
      ctx.save();
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.globalAlpha = alpha; ctx.setLineDash(dash);
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < arr.length; i++) {
        const v = arr[i];
        if (v == null) continue;
        if (!started) { ctx.moveTo(xPos(i), yPos(v)); started = true; }
        else ctx.lineTo(xPos(i), yPos(v));
      }
      ctx.stroke();
      ctx.restore();
    };

    const drawBand = (mn, mx, fill) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < years.length; i++) {
        if (mx[i] == null) continue;
        if (!started) { ctx.moveTo(xPos(i), yPos(mx[i])); started = true; } else ctx.lineTo(xPos(i), yPos(mx[i]));
      }
      for (let i = years.length - 1; i >= 0; i--) {
        if (mn[i] == null) continue;
        ctx.lineTo(xPos(i), yPos(mn[i]));
      }
      ctx.closePath();
      ctx.fill();
    };

    const legEl = $("futChartLegend");
    if (isCorner) {
      const cMeta = CORNER_INFO[activeCorner];
      const { mean, mn, mx, modelsArr } = statsBySsp[activeSsp];
      if (showSpread) drawBand(mn, mx, "rgba(100, 116, 139, 0.14)");
      if (showAllCorners) {
        CORNER_KEYS.forEach(ck => {
          if (ck === activeCorner) return;
          drawLine(modelsArr[CORNER_INFO[ck].idx], CORNER_INFO[ck].color, 1.3, [], 0.55);
        });
      }
      if (cmpEns) {
        drawLine(mean, "#0f172a", 2.1, [6, 4], 0.9);
      } else if (showBothSsp) {
        const otherSsp = activeSsp === "ssp245" ? "ssp585" : "ssp245";
        drawLine(statsBySsp[otherSsp].modelsArr[cMeta.idx], "#64748b", 1.8, [5, 3], 0.9);
      }
      // Active corner bold solid line on top
      drawLine(modelsArr[cMeta.idx], cMeta.color, 2.6);

      const sspLbl = activeSsp === "ssp245" ? "SSP2-4.5" : "SSP5-8.5";
      let legHtml = `<span class="fut-leg-item"><span class="fut-leg-swatch" style="background:${cMeta.color};height:3px"></span><strong>${cMeta.label}</strong> (${cMeta[activeSsp]}, ${sspLbl})</span>`;
      if (cmpEns) {
        legHtml += `<span class="fut-leg-item"><span class="fut-leg-swatch" style="border-top:2px dashed #0f172a;background:none"></span>Ensemble Mean (${sspLbl})</span>`;
      } else if (showBothSsp) {
        const otherSsp = activeSsp === "ssp245" ? "ssp585" : "ssp245";
        legHtml += `<span class="fut-leg-item"><span class="fut-leg-swatch" style="border-top:2px dashed #64748b;background:none"></span>${cMeta.label} (${otherSsp === "ssp245" ? "SSP2-4.5" : "SSP5-8.5"})</span>`;
      }
      if (showSpread) legHtml += `<span class="fut-leg-item"><span class="fut-leg-band" style="background:rgba(100,116,139,0.2)"></span>4-Corner Range</span>`;
      legEl.innerHTML = legHtml;
      saveFutChartHoverState(canvas, ctx, dpr, w, h, pad, pw, ph, years, xPos, yPos, [
        { label: cMeta.label, color: cMeta.color, arr: modelsArr[cMeta.idx] },
        ...(cmpEns ? [{ label: "Ens. Mean", color: "#0f172a", arr: mean }] : []),
        ...(showBothSsp && !cmpEns ? [{ label: `${cMeta.label} (${activeSsp === "ssp245" ? "SSP5-8.5" : "SSP2-4.5"})`, color: "#64748b", arr: statsBySsp[activeSsp === "ssp245" ? "ssp585" : "ssp245"].modelsArr[cMeta.idx] }] : [])
      ], mn, mx, FUTURE_INDEX_KB[idx].unit);
      return;
    }

    // Ensemble view
    const sspColors = {
      ssp245: { line: "#0284c7", fill: "rgba(2, 132, 199, 0.16)" },
      ssp585: { line: "#dc2626", fill: "rgba(220, 38, 38, 0.15)" }
    };
    sspsToDraw.forEach(ssp => {
      const { mean, mn, mx, modelsArr } = statsBySsp[ssp];
      const col = sspColors[ssp];
      if (showSpread) drawBand(mn, mx, col.fill);
      if (showAllCorners && ssp === activeSsp) {
        CORNER_KEYS.forEach(ck => drawLine(modelsArr[CORNER_INFO[ck].idx], CORNER_INFO[ck].color, 1.3, [], 0.6));
      }
      drawLine(mean, col.line, ssp === activeSsp ? 2.4 : 1.7);
    });

    legEl.innerHTML = sspsToDraw.map(ssp => {
      const lbl = ssp === "ssp245" ? "SSP2-4.5" : "SSP5-8.5";
      const c = sspColors[ssp];
      return `<span class="fut-leg-item"><span class="fut-leg-swatch" style="background:${c.line}"></span>${lbl} Ensemble Mean</span>` +
        (showSpread ? `<span class="fut-leg-item"><span class="fut-leg-band" style="background:${c.fill}"></span>${lbl} 4-Corner Range</span>` : "");
    }).join("");

    const activeStats = statsBySsp[activeSsp];
    saveFutChartHoverState(
      canvas, ctx, dpr, w, h, pad, pw, ph, years, xPos, yPos,
      sspsToDraw.map(ssp => ({ label: ssp === "ssp245" ? "SSP2-4.5" : "SSP5-8.5", color: sspColors[ssp].line, arr: statsBySsp[ssp].mean })),
      activeStats?.mn, activeStats?.mx, FUTURE_INDEX_KB[idx].unit
    );
  }

  function renderCornerTable(pid, idx, sn, payload) {
    $("futGcmSspLabel").textContent = `${activeSsp === "ssp245" ? "SSP2-4.5" : "SSP5-8.5"} · ${SEAS_LABELS[sn]}`;
    const tbody = $("futGcmTbody");
    tbody.innerHTML = "";
    const ensSt = getPalikaStats(pid, activeSsp, idx, sn, "ensemble");
    const hArr = payload.horizons[String(pid)]?.[activeSsp] || [];

    CORNER_KEYS.forEach(ck => {
      const cMeta = CORNER_INFO[ck];
      const row = hArr[cMeta.idx];
      if (!row) return;
      const [h, m, l] = row;
      const dl = l - h;
      const diffVsEns = ensSt ? dl - ensSt.ens_d_late : null;
      const tr = document.createElement("tr");
      if (activeCorner === ck) tr.className = "active-row";
      const vsTxt = diffVsEns != null ? ` · <span style="color:${cMeta.color};font-weight:600">${sgn(diffVsEns)} vs Ens</span>` : "";
      tr.innerHTML = `<td><span class="corner-badge" style="background:${cMeta.color}20;color:${cMeta.color}">${cMeta.label}</span><br/><small style="color:var(--muted)">${cMeta[activeSsp]}</small></td>
        <td>${fmt(h)}</td>
        <td>${fmt(m)}<br/><small style="color:var(--muted)">(${sgn(m - h)})</small></td>
        <td>${fmt(l)}<br/><small style="color:var(--muted)">(${sgn(dl)}${vsTxt})</small></td>`;
      tr.onclick = () => {
        activeCorner = activeCorner === ck ? "ensemble" : ck;
        syncStorylineControls();
        updateFutureExplainer();
        updateMapStyles();
        renderFutureInspector(selectedPalikaId);
      };
      tbody.appendChild(tr);
    });
  }

  function renderSeasonalCard(pid, idx) {
    const card = $("futSeasCard");
    const sPack = seasCache[idx];
    if (!SEAS_INDICES.includes(idx) || !sPack) {
      card.classList.add("hidden");
      return;
    }
    const sData = sPack.palikas[String(pid)]?.[activeSsp];
    if (!sData) { card.classList.add("hidden"); return; }

    card.classList.remove("hidden");
    $("futSeasIdxLabel").textContent = idx;
    const isCorner = activeCorner !== "ensemble";
    const cMeta = isCorner ? CORNER_INFO[activeCorner] : null;
    $("futSeasHint").textContent = isCorner
      ? `Comparing ${cMeta.label} (${cMeta[activeSsp]}) vs. Ensemble Mean across DJF, MAM, JJAS, and ON.`
      : "Ensemble mean across Winter (DJF), Pre-monsoon (MAM), Monsoon (JJAS), and Post-monsoon (ON).";

    const tbody = $("futSeasTbody");
    tbody.innerHTML = "";
    SEASONS.forEach(sn => {
      const rows = sData[sn]; // [ens, ww, wd, cw, cd]
      const ens = rows[0];
      const act = isCorner ? rows[1 + cMeta.idx] : ens;
      const tr = document.createElement("tr");
      if (effectiveSeason() === sn) tr.className = "active-row";
      const ensCmp = isCorner ? `<br/><small style="color:var(--muted)">Ens: ${sgn(ens[2] - ens[0])}</small>` : "";
      tr.innerHTML = `<td><strong>${SEAS_LABELS[sn]}</strong></td>
        <td>${fmt(act[0])}</td>
        <td>${fmt(act[1])} <small style="color:var(--muted)">(${sgn(act[1] - act[0])})</small></td>
        <td>${fmt(act[2])} <small style="color:var(--muted)">(${sgn(act[2] - act[0])})</small>${ensCmp}</td>`;
      tr.onclick = () => {
        futSeason = effectiveSeason() === sn ? "ANNUAL" : sn;
        syncSeasonButtons();
        refreshFutureDataAndUI();
      };
      tbody.appendChild(tr);
    });

    // Grouped Bar Chart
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

    const vals = [];
    SEASONS.forEach(sn => {
      const rows = sData[sn];
      if (isCorner) {
        vals.push(rows[0][1], rows[0][2], rows[1 + cMeta.idx][1], rows[1 + cMeta.idx][2]);
      } else {
        vals.push(rows[0][0], rows[0][1], rows[0][2]);
      }
    });
    let minY = Math.min(0, ...vals.filter(v => v != null)), maxY = Math.max(0, ...vals.filter(v => v != null));
    if (maxY === minY) maxY += 1;
    const pad = { top: 20, right: 12, bottom: 26, left: 42 };
    const pw = w - pad.left - pad.right, ph = h - pad.top - pad.bottom;
    const yPos = v => pad.top + ph - ((v - minY) / (maxY - minY)) * ph;

    ctx.strokeStyle = "#e2e8f0"; ctx.fillStyle = "#64748b"; ctx.font = "10px Public Sans, sans-serif"; ctx.textAlign = "right";
    for (let g = 0; g <= 3; g++) {
      const v = minY + (g / 3) * (maxY - minY);
      const y = yPos(v);
      ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(w - pad.right, y); ctx.stroke();
      ctx.fillText(fmt(v, 1), pad.left - 5, y + 3);
    }

    const gw = pw / SEASONS.length;
    const y0 = yPos(0);
    if (isCorner) {
      const bw = Math.min(13, (gw - 18) / 4);
      const cols = ["#94a3b8", cMeta.color + "99", "#334155", cMeta.color];
      SEASONS.forEach((sn, si) => {
        const rows = sData[sn];
        const ens = rows[0], cr = rows[1 + cMeta.idx];
        const bars = [ens[1], cr[1], ens[2], cr[2]];
        const gx = pad.left + si * gw + (gw - bw * 4 - 6) / 2;
        bars.forEach((v, bi) => {
          if (v == null) return;
          const bx = gx + bi * (bw + 2);
          const yv = yPos(v);
          ctx.fillStyle = cols[bi];
          ctx.fillRect(bx, Math.min(y0, yv), bw, Math.max(1, Math.abs(yv - y0)));
        });
        ctx.fillStyle = "#334155"; ctx.textAlign = "center";
        ctx.fillText(sn, pad.left + si * gw + gw / 2, h - 8);
      });
      ctx.textAlign = "left";
      [["Ens Mid", cols[0]], [`${cMeta.label} Mid`, cols[1]], ["Ens Late", cols[2]], [`${cMeta.label} Late`, cols[3]]].forEach(([lbl, c], i) => {
        const lx = pad.left + i * 82;
        ctx.fillStyle = c; ctx.fillRect(lx, 4, 9, 8);
        ctx.fillStyle = "#334155"; ctx.fillText(lbl, lx + 12, 11);
      });
    } else {
      const bw = Math.min(18, (gw - 16) / 3);
      const cols = ["#94a3b8", "#0284c7", "#dc2626"];
      SEASONS.forEach((sn, si) => {
        const ens = sData[sn][0];
        const gx = pad.left + si * gw + (gw - bw * 3 - 4) / 2;
        [ens[0], ens[1], ens[2]].forEach((v, bi) => {
          if (v == null) return;
          const bx = gx + bi * (bw + 2);
          const yv = yPos(v);
          ctx.fillStyle = cols[bi];
          ctx.fillRect(bx, Math.min(y0, yv), bw, Math.max(1, Math.abs(yv - y0)));
        });
        ctx.fillStyle = "#334155"; ctx.textAlign = "center";
        ctx.fillText(sn, pad.left + si * gw + gw / 2, h - 8);
      });
      ctx.textAlign = "left";
      [["Hist", cols[0]], ["Mid", cols[1]], ["Late", cols[2]]].forEach(([lbl, c], i) => {
        const lx = pad.left + i * 62;
        ctx.fillStyle = c; ctx.fillRect(lx, 4, 10, 8);
        ctx.fillStyle = "#334155"; ctx.fillText(lbl, lx + 14, 11);
      });
    }
  }

  function renderFutureIndicesTable(pid) {
    const tbody = $("futPalikaIndicesTbody");
    tbody.innerHTML = "";
    FS.meta.indices.forEach(code => {
      const info = FUTURE_INDEX_KB[code];
      const st = getPalikaStats(pid, activeSsp, code, "ANNUAL", activeCorner);
      if (!info || !st) return;
      const row = document.createElement("tr");
      if (code === futIdx) row.className = "active-row";
      let badgeCls = "sig-none";
      const pShort = st.mk_p < 0.001 ? "p<0.001" : `p=${st.mk_p < 0.01 ? st.mk_p.toFixed(3) : st.mk_p.toFixed(2)}`;
      let badgeTxt = `ns (${pShort})`;
      let badgeTitle = `Uncertain — within normal yearly swings (${fmtP(st.mk_p)})`;
      if (st.mk_sig) {
        badgeCls = st.d_late >= 0 ? "sig-up" : "sig-down";
        badgeTxt = `${st.d_late >= 0 ? "↑" : "↓"} ${pShort}`;
        badgeTitle = `${st.d_late >= 0 ? "Clear rise" : "Clear drop"} (${fmtP(st.mk_p)})`;
      }
      const shortCode = code === "SPEI12_drought_pct" ? "SPEI12%" : code;
      row.innerHTML = `<td title="${info.name} (${code})"><strong>${shortCode}</strong></td>
        <td>${fmt(st.hist, 1)} <span style="color:#64748b;font-size:.66rem">${info.unit}</span></td>
        <td>${sgn(st.d_mid, 1)}</td>
        <td>${sgn(st.d_late, 1)}</td>
        <td><span class="badge-sig ${badgeCls}" title="${badgeTitle}">${badgeTxt}</span></td>`;
      row.onclick = () => {
        futCat = info.cat;
        document.querySelectorAll(".fut-cat-tab").forEach(t => t.classList.toggle("active", t.dataset.cat === futCat));
        switchFutureIndex(code);
      };
      tbody.appendChild(row);
    });
  }

  /* ---------- Future Year-by-year Animation (2015–2100) ---------- */
  function ensureValidStartYear() {
    if (Math.round(futYearPos) !== 0) return;
    const samplePid = geoData.features[0]?.properties?.id;
    if (samplePid != null && futValueAtYear(samplePid, 0) == null && futValueAtYear(samplePid, 1) != null) {
      futYearPos = 1;
      futYearLabelUpdate();
    }
  }
  function refreshFutureHoverTooltip() {
    if (!futHoveredLayer || activePeriod !== "future" || !FS) return;
    const p = futHoveredLayer.feature.properties;
    if (window.__hidden && window.__hidden(p)) return;
    const info = FUTURE_INDEX_KB[futIdx];
    const sn = effectiveSeason();
    const snTag = sn === "ANNUAL" ? "" : ` (${sn})`;
    const sspLbl = activeSsp === "ssp245" ? "SSP2-4.5" : "SSP5-8.5";
    const storyLbl = activeCorner === "ensemble" ? "Ens. Mean" : CORNER_INFO[activeCorner].label;
    if (futMode === "year") {
      const yr = FUT_Y0 + Math.round(futYearPos);
      const v = futValueAtYear(p.id, Math.round(futYearPos));
      futHoveredLayer.setTooltipContent(`<strong>${p.name}</strong> (${p.district})<br/>${info.code}${snTag} in ${yr} (${storyLbl}): <strong>${v == null ? "n/a" : fmt(v) + " " + info.unit}</strong>`);
      return;
    }
    if (futMode === "regime") {
      const reg = FS.palikas[String(p.id)]?.reg;
      if (!reg) return;
      const obsReg = getObsRegime(p.id);
      const prefix = activeSsp === "ssp245" ? "s245" : "s585";
      const lateReg = reg[prefix + "_l"];
      const shiftTxt = obsReg === lateReg ? "No shift" : `${obsReg} → ${lateReg}`;
      futHoveredLayer.setTooltipContent(`<strong>${p.name}</strong> (${p.district})<br/>Observed (1995–2024): <strong>${obsReg}</strong> → Late ${sspLbl}: <strong>${lateReg}</strong><br/>Status: ${shiftTxt}`);
      return;
    }
    const st = getPalikaStats(p.id);
    if (!st) return;
    const vsEns = st.isCorner ? ` (Ens: ${sgn(st.ens_d_late)})` : "";
    const sigTag = st.mk_sig ? (st.d_late >= 0 ? `Clear rise, ${fmtP(st.mk_p)}` : `Clear drop, ${fmtP(st.mk_p)}`) : `Uncertain, ${fmtP(st.mk_p)}`;
    futHoveredLayer.setTooltipContent(
      `<strong>${p.name}</strong> (${p.district})<br/>` +
      `${info.code}${snTag} · ${sspLbl} · ${storyLbl}<br/>` +
      `Mid Δ: <strong>${sgn(st.d_mid)}</strong> · Late Δ: <strong>${sgn(st.d_late)} ${info.unit}</strong>${vsEns}<br/>` +
      `Signal: <strong>${sigTag}</strong>`
    );
  }
  function syncFutureYearBar() {
    const on = activePeriod === "future" && futMode === "year";
    const bar = $("futureYearBar");
    const wasHidden = bar.classList.contains("hidden");
    bar.classList.toggle("hidden", !on);
    document.body.classList.toggle("year-mode", activePeriod === "future" ? on : activeMode === "year");
    if (!on && futPlaying) stopFutureYear();
    $("futureYearToggleBtn").classList.toggle("active", on);
    $("futureYearToggleBtn").textContent = on ? "■ Exit year view" : "▶ Year by year (2015–2100)";
    if (wasHidden !== !on) {
      setTimeout(() => { map.invalidateSize(); if (window.__refitIfNation) window.__refitIfNation(); }, 0);
    }
  }
  function futYearLabelUpdate() {
    $("futureYearLabel").textContent = FUT_Y0 + Math.round(futYearPos);
    $("futureYearSlider").value = futYearPos;
  }
  function paintFutureYear(fastFillOnly = false) {
    if (window.__fastBatchPaint) {
      window.__fastBatchPaint(getFutureColor, fastFillOnly);
    } else {
      geojsonLayer.eachLayer(l => {
        const p = l.feature.properties;
        if (window.__hidden && window.__hidden(p)) return;
        l.setStyle({ fillColor: getFutureColor(p) });
      });
    }
    refreshFutureHoverTooltip();
    drawChartYearMarker("future", futYearPos);
  }
  function setFutureYearPos(p, fast = false) { futYearPos = Math.max(0, Math.min(FUT_MAX_POS, p)); futYearLabelUpdate(); paintFutureYear(fast); }
  function stopFutureYear() {
    futPlaying = false;
    cancelAnimationFrame(futRaf);
    $("futureYearPlay").textContent = "▶ Play";
    $("futureYearPlay").classList.remove("is-playing");
    paintFutureYear(false);
  }
  function playFutureYear() {
    if (futYearPos >= FUT_MAX_POS - 0.1) futYearPos = 0;
    futPlaying = true; futLastT = performance.now();
    $("futureYearPlay").textContent = "❚❚ Pause";
    $("futureYearPlay").classList.add("is-playing");
    futRaf = requestAnimationFrame(tickFutureYear);
  }
  function tickFutureYear(t) {
    if (!futPlaying) return;
    const dt = Math.min(0.06, (t - futLastT) / 1000);
    futYearPos += dt * Number($("futureYearSpeed").value);
    futLastT = t;
    if (futYearPos >= FUT_MAX_POS) { futYearPos = FUT_MAX_POS; futYearLabelUpdate(); stopFutureYear(); return; }
    futYearLabelUpdate(); paintFutureYear(true);
    futRaf = requestAnimationFrame(tickFutureYear);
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
    if ($("footObsText")) $("footObsText").classList.toggle("hidden", period === "future");
    if ($("footFutText")) $("footFutText").classList.toggle("hidden", period !== "future");
    if ($("openCite")) $("openCite").classList.toggle("hidden", period === "future");

    if (period === "future") {
      $("brandSubtitle").textContent = "CMIP6 multi-model climate projections & 4 climate storylines across 753 local levels, 2015–2100";
      if (activeMode === "year") {
        activeMode = "mean";
        document.querySelectorAll(".mode-btn").forEach(b => b.classList.toggle("active", b.dataset.mode === "mean"));
        if (obsYearBtn) obsYearBtn.textContent = "▶ Year by year";
        $("yearBar").classList.add("hidden");
      }
      syncStorylineControls();
      syncSeasonButtons();
      renderFutureIndexPills();
      updateFutureExplainer();
      syncFutureYearBar();
      ensureFutureSummary(() => {
        populateFutCmpIdxSel();
        refreshFutureDataAndUI();
      });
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

  /* ---------- Hotspots, Interactive Legend Filter, Chart Crosshairs & Basemaps ---------- */
  function renderHotspotChips(containerId, hiFeat, hiTxt, loFeat, loTxt) {
    const box = $(containerId);
    if (!box) return;
    if (!hiFeat || !loFeat) { box.innerHTML = ""; return; }
    box.innerHTML =
      `<button type="button" class="hotspot-chip hs-hi" data-pid="${hiFeat.properties.id}" title="Jump to highest local level">` +
      `<span class="hs-tag">▲ Highest</span><span><strong>${hiFeat.properties.name}</strong> (${hiTxt})</span></button>` +
      `<button type="button" class="hotspot-chip hs-lo" data-pid="${loFeat.properties.id}" title="Jump to lowest local level">` +
      `<span class="hs-tag">▼ Lowest</span><span><strong>${loFeat.properties.name}</strong> (${loTxt})</span></button>`;
    box.querySelectorAll(".hotspot-chip").forEach(btn => {
      btn.onclick = () => {
        const pid = Number(btn.dataset.pid);
        if (window.__jumpToPalika) window.__jumpToPalika(pid);
        else selectPalika(pid, true);
      };
    });
  }

  function renderObservedHotspots() {
    const box = $("obsHotspots");
    if (!box || typeof INDEX_KB === "undefined") return;
    const info = INDEX_KB[activeIndex];
    if (!info) return;
    const useSlope = activeMode === "slope" || activeMode === "sig";
    let hiF = null, hiV = -Infinity, loF = null, loV = Infinity;
    geoData.features.forEach(f => {
      const v = useSlope ? f.properties.trends[activeIndex]?.slope : f.properties.means[activeIndex];
      if (v == null || isNaN(v)) return;
      if (v > hiV) { hiV = v; hiF = f; }
      if (v < loV) { loV = v; loF = f; }
    });
    const unit = useSlope ? info.slopeUnit : info.unit;
    const fVal = v => (useSlope ? sgn(v, 2) : fmt(v, 1)) + " " + unit;
    renderHotspotChips("obsHotspots", hiF, fVal(hiV), loF, fVal(loV));
  }

  function renderFutureHotspots() {
    const box = $("futHotspots");
    if (!box) return;
    if (!FS || futMode === "regime" || futMode === "sig" || futMode === "year") {
      box.innerHTML = "";
      return;
    }
    const info = FUTURE_INDEX_KB[futIdx];
    const usePct = futPct && info.hasPct && (futMode === "d_mid" || futMode === "d_late");
    const unit = usePct ? "%" : info.unit;
    const isSigned = futMode === "d_mid" || futMode === "d_late";
    let hiF = null, hiV = -Infinity, loF = null, loV = Infinity;
    for (let i = 0; i < geoData.features.length; i++) {
      const f = geoData.features[i];
      const v = getMapMetricValue(f.properties.id);
      if (v == null || isNaN(v)) continue;
      if (v > hiV) { hiV = v; hiF = f; }
      if (v < loV) { loV = v; loF = f; }
    }
    if (!hiF || !loF) { box.innerHTML = ""; return; }
    const fVal = v => (isSigned ? sgn(v, 2) : fmt(v, 1)) + " " + unit;
    renderHotspotChips("futHotspots", hiF, fVal(hiV), loF, fVal(loV));
  }

  function normRgb(col) {
    if (!col) return "";
    const d = normRgb._el || (normRgb._el = document.createElement("span"));
    d.style.color = "";
    d.style.color = col;
    return d.style.color.replace(/\s+/g, "");
  }

  let activeLegRowIdx = -1;
  function wireInteractiveLegend() {
    const leg = $("mapLegend");
    if (!leg) return;
    leg.querySelectorAll(".legend-hint,.legend-filter-note").forEach(e => e.remove());
    const isAnimYear = (activePeriod === "future" && futMode === "year") || (activePeriod === "observed" && activeMode === "year");
    if (isAnimYear) return;
    const rows = [...leg.querySelectorAll(".legend-row")];
    if (!rows.length) return;

    const hintEl = document.createElement("div");
    hintEl.className = "legend-hint";
    hintEl.textContent = "Click a colour row to isolate areas on map";
    leg.appendChild(hintEl);

    function applyRowFilter(ri) {
      const prevNote = leg.querySelector(".legend-filter-note");
      if (prevNote) prevNote.remove();
      if (ri < 0 || ri === activeLegRowIdx) {
        activeLegRowIdx = -1;
        window.__activeLegendFilter = null;
        rows.forEach(r => { r.classList.remove("selected", "dimmed"); });
        hintEl.classList.remove("hidden");
        if (geojsonLayer) geojsonLayer.setStyle(styleFeature);
        return;
      }
      activeLegRowIdx = ri;
      hintEl.classList.add("hidden");
      rows.forEach((r, idx) => {
        r.classList.toggle("selected", idx === ri);
        r.classList.toggle("dimmed", idx !== ri);
      });
      const row = rows[ri];
      const divBin = row.dataset.divbin;
      const swatchBg = normRgb(row.querySelector(".legend-swatch")?.style.backgroundColor || row.querySelector(".legend-swatch")?.style.background);

      if (activePeriod === "observed" && activeMode === "slope") {
        const slopes = geoData.features.map(f => f.properties.trends[activeIndex]?.slope || 0);
        const maxPos = Math.max(...slopes, 0.001), minNeg = Math.min(...slopes, -0.001);
        window.__activeLegendFilter = (_col, p) => {
          const s = p.trends[activeIndex]?.slope || 0;
          if (ri === 0) return s >= maxPos * 0.325;
          if (ri === 1) return s >= 0 && s < maxPos * 0.325;
          if (ri === 2) return s < 0 && s > minNeg * 0.325;
          return s <= minNeg * 0.325;
        };
      } else if (divBin) {
        const ds = getActiveDistStats();
        window.__activeLegendFilter = (_col, p) => {
          const v = getMapMetricValue(p.id);
          if (v == null || !ds) return false;
          if (divBin === "pos_hi") return v >= ds.maxV * 0.425;
          if (divBin === "pos_lo") return v >= 0 && v < ds.maxV * 0.425;
          if (divBin === "neg_lo") return v < 0 && v > ds.minV * 0.425;
          return v <= ds.minV * 0.425;
        };
      } else {
        window.__activeLegendFilter = col => normRgb(col) === swatchBg;
      }

      let matchCnt = 0;
      geojsonLayer.eachLayer(l => {
        const p = l.feature.properties;
        const c = getFeatureColor(p);
        if (window.__activeLegendFilter(c, p)) matchCnt++;
      });
      geojsonLayer.setStyle(styleFeature);

      const note = document.createElement("div");
      note.className = "legend-filter-note";
      note.innerHTML = `<span>Showing ${matchCnt} of 753 local levels</span><button type="button">Show all</button>`;
      note.querySelector("button").onclick = ev => { ev.stopPropagation(); applyRowFilter(-1); };
      leg.appendChild(note);
    }

    rows.forEach((r, ri) => {
      r.onclick = ev => { ev.stopPropagation(); applyRowFilter(ri); };
    });
  }

  let futChartHover = null;
  function saveFutChartHoverState(canvas, ctx, dpr, w, h, pad, pw, ph, years, xPos, yPos, seriesList, mnArr, mxArr, unit) {
    try {
      const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
      futChartHover = { canvas, ctx, dpr, w, h, pad, pw, ph, years, xPos, yPos, seriesList, mnArr, mxArr, unit, snap };
    } catch (e) { futChartHover = null; }
    const ro = $("futChartReadout");
    if (ro) ro.innerHTML = `<span class="cr-hint">Hover chart to inspect annual projections (2015–2100)</span>`;
  }

  let obsChartHover = null;
  function captureObsChartHoverState(pid, idxCode) {
    const canvas = $("tsCanvas");
    if (!canvas || typeof tsData === "undefined" || typeof INDEX_KB === "undefined") return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    const ctx = canvas.getContext("2d");
    const years = tsData.years;
    const yVals = tsData.palika_timeseries[pid]?.[idxCode];
    const natVals = tsData.national_yearly[idxCode];
    if (!yVals) return;
    const showNat = $("showNatLine").checked;
    const allPlotVals = showNat ? [...yVals, ...natVals] : [...yVals];
    let minY = Math.min(...allPlotVals), maxY = Math.max(...allPlotVals);
    if (maxY === minY) { maxY += 1; minY -= 1; }
    const padY = (maxY - minY) * 0.12;
    minY -= padY; maxY += padY;
    const pad = { top: 14, right: 16, bottom: 26, left: 46 };
    const pw = rect.width - pad.left - pad.right, ph = rect.height - pad.top - pad.bottom;
    const xPos = i => pad.left + (i / (years.length - 1)) * pw;
    const yPos = v => pad.top + ph - ((v - minY) / (maxY - minY)) * ph;
    const feat = geoData.features.find(f => f.properties.id === Number(pid));
    const pName = feat ? feat.properties.name : "Local level";
    try {
      const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const series = [{ label: pName, color: "#0284c7", arr: yVals }];
      if (showNat) series.push({ label: "Nepal Avg", color: "#64748b", arr: natVals });
      obsChartHover = { canvas, ctx, w: rect.width, h: rect.height, pad, pw, ph, years, xPos, yPos, seriesList: series, unit: INDEX_KB[idxCode].unit, snap };
    } catch (e) { obsChartHover = null; }
    const ro = $("obsChartReadout");
    if (ro) ro.innerHTML = `<span class="cr-hint">Hover chart to inspect annual values (1995–2024)</span>`;
  }

  function drawChartYearMarker(period, floatPos) {
    if (!document.body.classList.contains("inspector-open")) return;
    const st = period === "future" ? futChartHover : obsChartHover;
    if (!st || !st.snap || !st.years.length) return;
    const maxI = st.years.length - 1;
    const clamped = Math.max(0, Math.min(maxI, floatPos));
    const i0 = Math.floor(clamped), i1 = Math.min(maxI, i0 + 1), frac = clamped - i0;
    const x = st.pad.left + (clamped / (maxI || 1)) * st.pw;
    const ctx = st.ctx;
    ctx.putImageData(st.snap, 0, 0);
    ctx.save();
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.strokeStyle = period === "future" ? "rgba(15, 118, 110, 0.72)" : "rgba(2, 132, 199, 0.72)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, st.pad.top);
    ctx.lineTo(x, st.pad.top + st.ph);
    ctx.stroke();

    const yrNear = st.years[Math.round(clamped)];
    const parts = [`<strong>▶ ${yrNear}</strong>`];
    st.seriesList.forEach(s => {
      const a = s.arr[i0], b = s.arr[i1];
      const v = (a != null && b != null) ? a + (b - a) * frac : (a != null ? a : b);
      if (v == null) return;
      const y = st.yPos(v);
      ctx.fillStyle = "rgba(255,255,255,0.95)";
      ctx.beginPath(); ctx.arc(x, y, 5.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = s.color;
      ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fill();
      parts.push(`<span style="color:${s.color};font-weight:600">${s.label}: ${fmt(v)} ${st.unit}</span>`);
    });
    ctx.restore();
    const ro = $(period === "future" ? "futChartReadout" : "obsChartReadout");
    if (ro) ro.innerHTML = parts.join(" · ");
  }
  window.__drawChartYearMarker = drawChartYearMarker;

  function bindCanvasCrosshair(canvasId, readoutId, getState, onYearClick) {
    const cv = $(canvasId);
    if (!cv) return;
    cv.style.cursor = "crosshair";
    cv.addEventListener("mousemove", ev => {
      const st = getState();
      if (!st || !st.snap) return;
      const rect = cv.getBoundingClientRect();
      const mx = ev.clientX - rect.left;
      const rel = Math.max(0, Math.min(1, (mx - st.pad.left) / (st.pw || 1)));
      const idx = Math.round(rel * (st.years.length - 1));
      const x = st.xPos(idx);
      const ctx = st.ctx;
      ctx.putImageData(st.snap, 0, 0);
      ctx.save();
      const dpr = window.devicePixelRatio || 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.strokeStyle = "rgba(15, 23, 42, 0.45)";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(x, st.pad.top);
      ctx.lineTo(x, st.pad.top + st.ph);
      ctx.stroke();
      ctx.setLineDash([]);

      const parts = [`<strong>${st.years[idx]}</strong>`];
      st.seriesList.forEach(s => {
        const v = s.arr[idx];
        if (v == null) return;
        const y = st.yPos(v);
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = s.color;
        ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
        parts.push(`<span style="color:${s.color};font-weight:600">${s.label}: ${fmt(v)} ${st.unit}</span>`);
      });
      if (st.mnArr && st.mxArr && st.mnArr[idx] != null && st.mxArr[idx] != null) {
        parts.push(`<span style="color:var(--muted)">Range: ${fmt(st.mnArr[idx])} to ${fmt(st.mxArr[idx])}</span>`);
      }
      ctx.restore();
      const ro = $(readoutId);
      if (ro) ro.innerHTML = parts.join(" · ");
    });
    cv.addEventListener("mouseleave", () => {
      const st = getState();
      if (st && st.snap) st.ctx.putImageData(st.snap, 0, 0);
      const ro = $(readoutId);
      if (ro) ro.innerHTML = `<span class="cr-hint">Hover chart to inspect annual values</span>`;
    });
    if (onYearClick) {
      cv.addEventListener("click", ev => {
        const st = getState();
        if (!st) return;
        const rect = cv.getBoundingClientRect();
        const rel = Math.max(0, Math.min(1, (ev.clientX - rect.left - st.pad.left) / (st.pw || 1)));
        onYearClick(Math.round(rel * (st.years.length - 1)));
      });
    }
  }

  function setupBasemapBar() {
    const bar = $("basemapBar");
    if (!bar || typeof map === "undefined") return;
    let osmLayer = window.__baseLayers?.osm || null;
    let topoLayer = window.__baseLayers?.topo || null;
    if (!osmLayer || !topoLayer) {
      map.eachLayer(l => {
        if (!osmLayer && l._url && l._url.includes("openstreetmap.org")) osmLayer = l;
        if (!topoLayer && l._url && l._url.includes("opentopomap.org")) topoLayer = l;
      });
    }
    if (!osmLayer) {
      osmLayer = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19, noWrap: true, attribution: "&copy; OpenStreetMap contributors"
      });
    }
    if (!topoLayer) {
      topoLayer = L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", {
        maxZoom: 17, noWrap: true, attribution: "&copy; OpenStreetMap contributors, SRTM | &copy; OpenTopoMap"
      });
    }
    const setBase = (mode, userClick = false) => {
      [osmLayer, topoLayer].forEach(l => { if (l && map.hasLayer(l)) map.removeLayer(l); });
      const mapEl = $("map");
      mapEl.classList.toggle("studio-bg", mode === "studio");
      mapEl.classList.toggle("clean-bg", mode === "clean");
      if ((mode === "clean" || mode === "osm") && osmLayer) osmLayer.addTo(map);
      else if (mode === "topo" && topoLayer) topoLayer.addTo(map);
      if (window.__refreshUnderlay) window.__refreshUnderlay();
      if (userClick && mode === "studio" && window.__focusNepalOrSelection) {
        window.__focusNepalOrSelection(true);
      }
      bar.querySelectorAll(".bmap-btn").forEach(b => b.classList.toggle("active", b.dataset.bmap === mode));
    };
    bar.querySelectorAll(".bmap-btn").forEach(b => {
      b.onclick = () => setBase(b.dataset.bmap, true);
    });
    setBase("clean", false);
  }

  // Wrap globals cleanly
  const _origUpdateExplainer = updateExplainerCard;
  updateExplainerCard = function () {
    _origUpdateExplainer();
    renderObservedHotspots();
  };

  const _origGetFeatureColor = getFeatureColor;
  getFeatureColor = function (props) {
    return activePeriod === "future" ? getFutureColor(props) : _origGetFeatureColor(props);
  };

  const _origUpdateLegend = updateLegend;
  updateLegend = function () {
    if (activePeriod === "future") updateFutureLegend();
    else _origUpdateLegend();
    wireInteractiveLegend();
  };

  const _origUpdateMapStyles = updateMapStyles;
  updateMapStyles = function () {
    activeLegRowIdx = -1;
    window.__activeLegendFilter = null;
    if (window.__hideFastBorderMesh) window.__hideFastBorderMesh();
    _origUpdateMapStyles();
    if (activePeriod === "future") syncFutureYearBar();
    else renderObservedHotspots();
  };

  const _origDrawTS = drawTimeSeriesChart;
  drawTimeSeriesChart = function (pid, idxCode) {
    if (activePeriod === "future") renderFutureInspector(pid);
    else {
      _origDrawTS(pid, idxCode);
      captureObsChartHoverState(pid, idxCode);
    }
  };

  /* ---------- Future Compare Modal Support ---------- */
  let futCmpPopulated = false;
  function populateFutCmpIdxSel() {
    if (futCmpPopulated || !FS) return;
    futCmpPopulated = true;
    const sel = $("futCmpIdxSel");
    sel.innerHTML = "";
    FS.meta.indices.forEach(c => sel.appendChild(new Option(`${FUTURE_INDEX_KB[c].name} (${c})`, c)));
  }

  function drawFutureCmpChart(cv, idx, ssp) {
    const payload = tsCache[idx + "|ANNUAL"];
    if (!payload) return;
    const dpr = window.devicePixelRatio || 1, W = cv.clientWidth || 800, H = 290;
    cv.width = W * dpr; cv.height = H * dpr;
    const c = cv.getContext("2d"); c.scale(dpr, dpr); c.clearRect(0, 0, W, H);
    const COLORS = ["#0072B2", "#D55E00", "#009E73", "#CC79A7", "#56B4E9"];
    const i0 = Math.max(0, payload.years.indexOf(FUT_Y0));
    const yrs = payload.years.slice(i0);
    const cIdx = activeCorner === "ensemble" ? -1 : CORNER_INFO[activeCorner].idx;
    const series = futCmpIds.map(id => {
      const runs = payload.ts[String(id)]?.[ssp] || [];
      return yrs.map((_, i) => {
        const k = i0 + i;
        if (cIdx >= 0) return runs[cIdx]?.[k] ?? null;
        const vs = runs.map(r => r[k]).filter(v => v != null);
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
    [2015, 2030, 2045, 2060, 2075, 2090, 2100].forEach(y => {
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
    if (!FS) return;
    populateFutCmpIdxSel();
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
    tbl.innerHTML = `<thead><tr><th></th><th>Local level</th><th>Baseline (${info.unit})</th><th>Mid Δ (2041–2070)</th><th>Late Δ (2071–2100)</th><th>Is the change real?</th></tr></thead><tbody></tbody>`;
    const tb = tbl.querySelector("tbody");
    ensureIndexTS(futCmpIdx, "ANNUAL", () => {
      tb.innerHTML = "";
      futCmpIds.forEach((id, i) => {
        const f = geoData.features.find(x => x.properties.id === id);
        const st = getPalikaStats(id, futCmpSsp, futCmpIdx, "ANNUAL", activeCorner);
        if (!f || !st) return;
        const sigTxt = st.mk_sig ? `${st.d_late >= 0 ? "↑ Clear rise" : "↓ Clear drop"} (${fmtP(st.mk_p)})` : `No clear shift (${fmtP(st.mk_p)})`;
        const tr = document.createElement("tr");
        tr.innerHTML = `<td><i style="display:inline-block;width:.8rem;height:.8rem;border-radius:50%;background:${COLORS[i]}"></i></td>
          <td><strong>${f.properties.name}</strong> <small style="color:var(--muted)">(${f.properties.district})</small></td>
          <td>${fmt(st.hist)}</td><td>${sgn(st.d_mid)}</td><td>${sgn(st.d_late)}</td><td>${sigTxt}</td>`;
        tb.appendChild(tr);
      });
      drawFutureCmpChart(cv, futCmpIdx, futCmpSsp);
    });
    body.appendChild(tbl);
  }

  /* ---------- Event Wiring ---------- */
  window.addEventListener("DOMContentLoaded", () => {
    setupBasemapBar();
    renderObservedHotspots();
    wireInteractiveLegend();
    captureObsChartHoverState(selectedPalikaId, activeIndex);
    bindCanvasCrosshair("futTsCanvas", "futChartReadout", () => futChartHover, yrIdx => {
      if (futMode === "year") setFutureYearPos(yrIdx);
    });
    bindCanvasCrosshair("tsCanvas", "obsChartReadout", () => obsChartHover);

    // Background idle preload of Future summary so switching tabs is instantaneous without delaying Observed boot
    const bgPreload = () => ensureFutureSummary();
    if (window.requestIdleCallback) requestIdleCallback(bgPreload, { timeout: 1500 });
    else setTimeout(bgPreload, 500);

    $("tabObserved").onclick = () => setPeriod("observed");
    $("tabFuture").onclick = () => setPeriod("future");

    document.querySelectorAll(".scen-tab").forEach(btn => {
      btn.onclick = () => {
        activeSsp = btn.dataset.ssp;
        document.querySelectorAll(".scen-tab").forEach(b => b.classList.toggle("active", b.dataset.ssp === activeSsp));
        syncStorylineControls();
        refreshFutureDataAndUI();
      };
    });

    // Storyline buttons: Ensemble Mean + 4 corners
    $("storyEnsBtn").onclick = () => {
      activeCorner = "ensemble";
      syncStorylineControls();
      refreshFutureDataAndUI();
    };
    document.querySelectorAll(".corner-btn").forEach(btn => {
      btn.onclick = () => {
        activeCorner = activeCorner === btn.dataset.corner ? "ensemble" : btn.dataset.corner;
        syncStorylineControls();
        refreshFutureDataAndUI();
      };
    });

    // Category tabs
    document.querySelectorAll(".fut-cat-tab").forEach(btn => {
      btn.onclick = () => {
        futCat = btn.dataset.cat;
        document.querySelectorAll(".fut-cat-tab").forEach(b => b.classList.toggle("active", b.dataset.cat === futCat));
        const first = Object.values(FUTURE_INDEX_KB).find(i => i.cat === futCat);
        if (first) switchFutureIndex(first.code);
      };
    });

    // Season buttons
    document.querySelectorAll(".seas-tab").forEach(btn => {
      btn.onclick = () => {
        if (btn.disabled) return;
        futSeason = btn.dataset.season;
        syncSeasonButtons();
        refreshFutureDataAndUI();
      };
    });

    document.querySelectorAll(".fut-mode-btn").forEach(btn => {
      btn.onclick = () => {
        futMode = btn.dataset.fmode;
        document.querySelectorAll(".fut-mode-btn").forEach(b => b.classList.toggle("active", b.dataset.fmode === futMode));
        refreshFutureDataAndUI();
      };
    });

    $("futPctToggle").onchange = e => { futPct = e.target.checked; updateMapStyles(); };
    $("futRegimeHorizon").onchange = e => { futRegHorizon = e.target.value; updateMapStyles(); };

    $("futCmpEnsToggle").onchange = () => renderFutureInspector(selectedPalikaId);
    $("futShowBothSsp").onchange = () => renderFutureInspector(selectedPalikaId);
    $("futShowSpread").onchange = () => renderFutureInspector(selectedPalikaId);
    $("futShowModels").onchange = () => renderFutureInspector(selectedPalikaId);

    // Future Year-by-year
    $("futureYearToggleBtn").onclick = () => {
      if (futMode === "year") {
        futMode = "d_mid";
        document.querySelectorAll(".fut-mode-btn").forEach(b => b.classList.toggle("active", b.dataset.fmode === futMode));
        refreshFutureDataAndUI();
      } else {
        futMode = "year";
        document.querySelectorAll(".fut-mode-btn").forEach(b => b.classList.remove("active"));
        ensureIndexTS(futIdx, effectiveSeason(), () => {
          ensureValidStartYear();
          updateFutureExplainer();
          updateMapStyles();
          futYearLabelUpdate();
        });
      }
    };
    $("futureYearPlay").onclick = () => (futPlaying ? stopFutureYear() : playFutureYear());
    $("futureYearSlider").addEventListener("input", e => { if (futPlaying) stopFutureYear(); setFutureYearPos(Number(e.target.value), true); });
    $("futureYearSlider").addEventListener("change", e => setFutureYearPos(Math.round(Number(e.target.value)), false));
    $("futureYearSlider").addEventListener("keydown", e => {
      const step = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : e.key === "PageUp" ? 5 : e.key === "PageDown" ? -5 : 0;
      if (step) { e.preventDefault(); if (futPlaying) stopFutureYear(); setFutureYearPos(Math.round(futYearPos) + step); }
      else if (e.key === "Home") { e.preventDefault(); if (futPlaying) stopFutureYear(); setFutureYearPos(0); }
      else if (e.key === "End") { e.preventDefault(); if (futPlaying) stopFutureYear(); setFutureYearPos(FUT_MAX_POS); }
    });
    document.addEventListener("keydown", e => {
      if (activePeriod !== "future" || futMode !== "year" || e.target.matches("input[type=text],select,textarea")) return;
      if (e.key === " " && e.target.tagName !== "BUTTON") { e.preventDefault(); futPlaying ? stopFutureYear() : playFutureYear(); }
    });

    // Future tooltips on GeoJSON layers
    geojsonLayer.eachLayer(l => {
      l.on("mouseover", () => {
        futHoveredLayer = l;
        refreshFutureHoverTooltip();
      });
      l.on("mouseout", () => {
        if (futHoveredLayer === l) futHoveredLayer = null;
      });
    });

    // Future Compare modal wiring
    $("futCmpSspSel").onchange = e => { futCmpSsp = e.target.value; renderFutureCmp(); };
    $("futCmpIdxSel").onchange = e => { futCmpIdx = e.target.value; renderFutureCmp(); };
    $("futCmpClose").onclick = () => $("futCmpModal").classList.add("hidden");
    $("futCmpModal").addEventListener("click", e => { if (e.target === $("futCmpModal")) $("futCmpModal").classList.add("hidden"); });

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

    obsOpenCmp = $("openCmp").onclick;
    $("openCmp").onclick = () => {
      if (activePeriod !== "future") return obsOpenCmp();
      futCmpSsp = activeSsp;
      futCmpIdx = futIdx;
      if (!futCmpIds.length && selectedPalikaId) futCmpIds.push(selectedPalikaId);
      $("futCmpModal").classList.remove("hidden");
      ensureFutureSummary(() => { syncFutCmpUI(); renderFutureCmp(); });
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
