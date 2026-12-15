// BioLeg health-clock calculation engine.
// Ported from the reference bioleg-health-score-calculator (CBMI / CBLAI models):
//   raw value -> Z-score -> domain mean |Z| -> domain weight -> domain score
//   -> composite score -> alpha coefficient -> delta-age contribution -> biological age

export function calculateZScore(value, mean, sd, direction) {
  const safeSd = sd || 1;
  if (direction === 'up_bad') return (value - mean) / safeSd;
  if (direction === 'down_bad') return (mean - value) / safeSd;
  return Math.abs(value - mean) / safeSd; // normal_best
}

export function classifySeverity(score) {
  if (score <= 2.0) return 'Normal';
  if (score <= 3.0) return 'Mild';
  if (score <= 4.0) return 'Moderate';
  if (score <= 6.0) return 'Severe';
  return 'Extreme';
}

export function classifyDomainSeverity(score) {
  if (score <= 0.3) return 'Normal';
  if (score <= 0.6) return 'Mild';
  if (score <= 1.0) return 'Moderate';
  if (score <= 2.0) return 'Severe';
  return 'Extreme';
}

export const SEVERITY_COLORS = {
  Normal: '#10b981',
  Mild: '#fbbf24',
  Moderate: '#15a6e0',
  Severe: '#f97316',
  Extreme: '#dc2626',
};

export const SEVERITY_BG = {
  Normal: 'bg-emerald-50 text-emerald-700',
  Mild: 'bg-amber-50 text-amber-700',
  Moderate: 'bg-sky-50 text-sky-700',
  Severe: 'bg-orange-50 text-orange-700',
  Extreme: 'bg-red-50 text-red-700',
};

const round = (n, p = 2) => Math.round(n * 10 ** p) / 10 ** p;

export function biomarkerValuesToMap(biomarkers = []) {
  const map = {};
  biomarkers.forEach((b) => {
    if (b && b.id !== undefined) {
      const v = Number(b.value);
      // Treat null, undefined, or non-finite as missing so the calculator
      // substitutes bm.mean instead of skewing Z-scores with 0.
      map[b.id] = Number.isFinite(v) ? v : undefined;
    }
  });
  return map;
}

/**
 * @param {object} model   IndexModel (CBMI 5-domain or CBLAI 7-domain)
 * @param {object} values  { [biomarkerId]: number }
 * @param {number} chronoAge
 * @param {number} kFactor years per composite unit (reference default 1.0)
 */
export function calculateModelResults(model, values = {}, chronoAge = 42, kFactor = 1.0) {
  if (!model || !Array.isArray(model.domains) || model.domains.length === 0) {
    return emptyResults(chronoAge, kFactor);
  }

  const domainMeanAbsZ = {};
  const domainBiomarkerResults = {};
  let overallSumMeanAbsZ = 0;

  model.domains.forEach((dom) => {
    const bmResults = (dom.bms || []).map((bm) => {
      const raw = values[bm.id];
      const val = typeof raw === 'number' && Number.isFinite(raw) ? raw : bm.mean;
      const z = calculateZScore(val, bm.mean, bm.sd, bm.direction);
      const absZ = Math.max(0, z); // risk deviation
      return { biomarker: bm, value: val, zScore: z, absZ };
    });

    domainBiomarkerResults[dom.code] = bmResults;
    const meanAbsZ = bmResults.reduce((sum, b) => sum + b.absZ, 0) / (bmResults.length || 1);
    domainMeanAbsZ[dom.code] = meanAbsZ;
    overallSumMeanAbsZ += meanAbsZ;
  });

  const safeSum = overallSumMeanAbsZ || 1.0;
  const domainWeights = {};
  const domainScores = {};

  model.domains.forEach((dom) => {
    const weight = domainMeanAbsZ[dom.code] / safeSum;
    domainWeights[dom.code] = weight;
    domainScores[dom.code] = domainMeanAbsZ[dom.code] * weight;
  });

  const compositeScore = Object.values(domainScores).reduce((a, b) => a + b, 0);

  const allMeanAbsZ = Object.values(domainMeanAbsZ);
  const minAbsZ = Math.min(...allMeanAbsZ);
  const maxAbsZ = Math.max(...allMeanAbsZ);
  const diffAbsZ = maxAbsZ - minAbsZ;

  const domainResults = {};
  const domains = [];
  let totalDeltaAge = 0;
  let dominantDomainCode = model.domains[0].code;
  let maxDomainScore = -1;

  model.domains.forEach((dom) => {
    const code = dom.code;
    const meanAbsZ = domainMeanAbsZ[code];
    const weight = domainWeights[code];
    const score = domainScores[code];

    let alpha = 1.0;
    if (diffAbsZ > 0.00001) {
      alpha = 5 * ((meanAbsZ - minAbsZ) / diffAbsZ) + 1;
    }
    const alphaRounded = Math.round(alpha);
    const deltaAgeContrib = kFactor * alphaRounded * score;
    totalDeltaAge += deltaAgeContrib;

    if (score > maxDomainScore) {
      maxDomainScore = score;
      dominantDomainCode = code;
    }

    const severity = classifyDomainSeverity(score);
    domainResults[code] = {
      domain: dom,
      biomarkerResults: domainBiomarkerResults[code],
      meanAbsZ,
      weight,
      domainScore: score,
      alpha,
      alphaRounded,
      deltaAgeContrib,
      severity,
    };
    domains.push({
      code,
      name: dom.name,
      meanAbsZ,
      weight,
      score,
      alpha,
      alphaRounded,
      deltaAgeContrib,
      severity,
    });
  });

  const deltaAge = round(totalDeltaAge, 2);
  const bioAge = round(chronoAge + deltaAge, 2);

  const biomarkers = [];
  model.domains.forEach((dom) => {
    (domainBiomarkerResults[dom.code] || []).forEach((r) => {
      biomarkers.push({
        id: r.biomarker.id,
        name: r.biomarker.name,
        tag: r.biomarker.tag,
        unit: r.biomarker.unit,
        value: r.value,
        mean: r.biomarker.mean,
        sd: r.biomarker.sd,
        direction: r.biomarker.direction,
        domain: dom.name,
        domainCode: dom.code,
        z: round(r.zScore, 2),
        absZ: round(r.absZ, 2),
      });
    });
  });

  return {
    domainResults,
    domains,
    biomarkers,
    sumMeanAbsZ: round(overallSumMeanAbsZ, 3),
    compositeScore: round(compositeScore, 2),
    deltaAge,
    bioAge,
    chronoAge,
    dominantDomainCode,
    severity: classifySeverity(compositeScore),
    kFactor,
    modelId: model.id,
    modelName: model.name,
  };
}

function emptyResults(chronoAge, kFactor) {
  return {
    domainResults: {},
    domains: [],
    biomarkers: [],
    sumMeanAbsZ: 0,
    compositeScore: 0,
    deltaAge: 0,
    bioAge: chronoAge,
    chronoAge,
    dominantDomainCode: '',
    severity: 'Normal',
    kFactor,
    modelId: '',
    modelName: '',
  };
}
