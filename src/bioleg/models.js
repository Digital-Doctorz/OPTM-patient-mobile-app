// BioLeg clinical models — CBMI (Composite Biological Musculoskeletal Index) + CBLAI (Composite BioLeg Aging Index)
// Ported from bioleg-health-score-calculator/src/data/models.ts
// Calculation formulas per CALCULATION_FORMULAS.md

export const CBMI_MODEL = {
  id: 'cbmi',
  name: 'CBMI',
  fullName: 'Composite Biological Musculoskeletal Index',
  description: 'Comprehensive 5-Domain Musculoskeletal Aging Clock (IR, MCDR, BTR, CMR, NVFR)',
  scoreThresholds: { normal: 2.00, mild: 3.00, moderate: 4.00, severe: 6.00 },
  domains: [
    {
      code: 'IR',
      name: 'Inflammatory Risk',
      bms: [
        { id: 'hscrp', tag: 'hs-CRP', name: 'hs-CRP', unit: 'mg/L', refL: 0.2, refU: 3.0, mean: 1.6, sd: 0.7, direction: 'up_bad', lo: 0.1, hi: 15.0, step: 0.1, presetMrBose: 3.5 },
        { id: 'nlr', tag: 'NLR', name: 'NLR', unit: 'ratio', refL: 1.0, refU: 3.0, mean: 2.0, sd: 0.5, direction: 'up_bad', lo: 0.5, hi: 8.0, step: 0.1, presetMrBose: 3.2 },
        { id: 'il6', tag: 'IL-6', name: 'IL-6', unit: 'pg/mL', refL: 0.5, refU: 7.0, mean: 3.75, sd: 1.625, direction: 'up_bad', lo: 0.2, hi: 20.0, step: 0.1, presetMrBose: 9.8 },
      ],
    },
    {
      code: 'MCDR',
      name: 'Muscle-Cartilage Degeneration Risk',
      bms: [
        { id: 'ckmm', tag: 'CK-MM', name: 'CK-MM', unit: 'U/L', refL: 50, refU: 170, mean: 110, sd: 30, direction: 'up_bad', lo: 20, hi: 500, step: 5, presetMrBose: 190 },
        { id: 'aldoa', tag: 'Aldolase A', name: 'Aldolase A', unit: 'U/L', refL: 1.2, refU: 7.5, mean: 4.35, sd: 1.575, direction: 'up_bad', lo: 0.5, hi: 20.0, step: 0.1, presetMrBose: 8.5 },
        { id: 'igf1', tag: 'IGF-1', name: 'IGF-1', unit: 'ng/mL', refL: 90, refU: 360, mean: 225, sd: 67.5, direction: 'down_bad', lo: 30, hi: 450, step: 1, presetMrBose: 82.8 },
        { id: 'myostatin', tag: 'Myostatin', name: 'Myostatin', unit: 'ng/mL', refL: 2, refU: 12, mean: 7.0, sd: 2.5, direction: 'up_bad', lo: 1, hi: 30, step: 0.1, presetMrBose: 18.3 },
        { id: 'ctx2', tag: 'CTX-II', name: 'CTX-II', unit: 'pg/mL', refL: 120, refU: 450, mean: 285, sd: 82.5, direction: 'up_bad', lo: 50, hi: 900, step: 1, presetMrBose: 510.7 },
      ],
    },
    {
      code: 'BTR',
      name: 'Bone Turnover Risk',
      bms: [
        { id: 'pth', tag: 'PTH', name: 'PTH', unit: 'pg/mL', refL: 15, refU: 65, mean: 40, sd: 12.5, direction: 'up_bad', lo: 5, hi: 150, step: 1, presetMrBose: 75.3 },
        { id: 'cap', tag: 'Ca/P', name: 'Ca/P ratio', unit: 'ratio', refL: 2.0, refU: 2.8, mean: 2.4, sd: 0.2, direction: 'normal_best', lo: 1.0, hi: 4.5, step: 0.1, presetMrBose: 2.9 },
        { id: 'vitd', tag: 'Vit D', name: 'Vitamin D', unit: 'ng/mL', refL: 30, refU: 100, mean: 65, sd: 17.5, direction: 'down_bad', lo: 5, hi: 120, step: 0.5, presetMrBose: 25.4 },
        { id: 'osteo', tag: 'Osteocalcin', name: 'Osteocalcin', unit: 'ng/mL', refL: 11, refU: 43, mean: 27, sd: 8.0, direction: 'down_bad', lo: 2, hi: 80, step: 0.5, presetMrBose: 8.9 },
        { id: 'pinp', tag: 'PINP', name: 'PINP', unit: 'ng/mL', refL: 20, refU: 80, mean: 50, sd: 15.0, direction: 'down_bad', lo: 2, hi: 100, step: 0.5, presetMrBose: 9.7 },
      ],
    },
    {
      code: 'CMR',
      name: 'Cardiometabolic Risk',
      bms: [
        { id: 'hba1c', tag: 'HbA1c', name: 'HbA1c', unit: '%', refL: 4.0, refU: 5.6, mean: 4.8, sd: 0.4, direction: 'up_bad', lo: 3.5, hi: 12.0, step: 0.1, presetMrBose: 7.6 },
        { id: 'tc', tag: 'TC', name: 'Total Cholesterol', unit: 'mg/dL', refL: 120, refU: 199, mean: 159.5, sd: 19.75, direction: 'up_bad', lo: 80, hi: 350, step: 1, presetMrBose: 225.6 },
        { id: 'ldl', tag: 'LDL-C', name: 'LDL Cholesterol', unit: 'mg/dL', refL: 50, refU: 99, mean: 74.5, sd: 12.25, direction: 'up_bad', lo: 30, hi: 300, step: 1, presetMrBose: 185.5 },
        { id: 'hdl', tag: 'HDL-C', name: 'HDL Cholesterol', unit: 'mg/dL', refL: 40, refU: 80, mean: 60, sd: 10.0, direction: 'down_bad', lo: 10, hi: 100, step: 0.5, presetMrBose: 35.7 },
      ],
    },
    {
      code: 'NVFR',
      name: 'Neurovascular Function Risk',
      bms: [
        { id: 'bdnf', tag: 'BDNF', name: 'BDNF', unit: 'ng/mL', refL: 15, refU: 40, mean: 27.5, sd: 6.25, direction: 'down_bad', lo: 2, hi: 60, step: 0.5, presetMrBose: 12.8 },
        { id: 'vegf', tag: 'VEGF', name: 'VEGF', unit: 'pg/mL', refL: 30, refU: 250, mean: 140, sd: 55.0, direction: 'up_bad', lo: 20, hi: 500, step: 5, presetMrBose: 305.6 },
        { id: 'nox', tag: 'NOx', name: 'Nitric Oxide (NOx)', unit: 'µmol/L', refL: 20, refU: 60, mean: 40, sd: 10.0, direction: 'down_bad', lo: 2, hi: 80, step: 0.5, presetMrBose: 18.9 },
      ],
    },
  ],
};

export const CBLAI_MODEL = {
  id: 'cblai',
  name: 'CBLAI',
  fullName: 'Composite BioLeg Aging Index',
  description: '7-Domain BioLeg Aging Clock (IRF, AVF, PNF, CMF, MHF, BHF, RFF)',
  scoreThresholds: { normal: 0.20, mild: 0.30, moderate: 0.50, severe: 1.50 },
  domains: [
    {
      code: 'IRF',
      name: 'Inflammatory / Redox',
      tgt: 0.28,
      bms: [
        { id: 'hscrp_7', tag: 'hs-CRP', name: 'hs-CRP', unit: 'mg/L', refL: 0.2, refU: 3.0, mean: 1.6, sd: 0.7, direction: 'up_bad', lo: 0, hi: 20, step: 0.1, presetMrBose: 3.96 },
        { id: 'il6_7', tag: 'IL-6', name: 'IL-6', unit: 'pg/mL', refL: 0.5, refU: 7.0, mean: 3.75, sd: 1.625, direction: 'up_bad', lo: 0, hi: 15, step: 0.1, presetMrBose: 3.04 },
        { id: 'mda_7', tag: 'MDA', name: 'MDA', unit: 'µmol/L', refL: 1.0, refU: 3.5, mean: 2.25, sd: 0.625, direction: 'up_bad', lo: 0, hi: 5, step: 0.05, presetMrBose: 1.23 },
      ],
    },
    {
      code: 'AVF',
      name: 'Angiogenic / Vascular',
      tgt: 0.19,
      bms: [
        { id: 'vegf_7', tag: 'VEGF', name: 'VEGF', unit: 'pg/mL', refL: 30, refU: 250, mean: 140, sd: 55.0, direction: 'up_bad', lo: 20, hi: 500, step: 5, presetMrBose: 257 },
        { id: 'mmp9_7', tag: 'MMP-9', name: 'MMP-9', unit: 'ng/mL', refL: 20, refU: 140, mean: 80, sd: 30, direction: 'up_bad', lo: 20, hi: 1000, step: 10, presetMrBose: 235.5 },
        { id: 'tgfb1_7', tag: 'TGF-β1', name: 'TGF-β1', unit: 'ng/mL', refL: 10, refU: 40, mean: 25, sd: 7.5, direction: 'up_bad', lo: 5, hi: 120, step: 1, presetMrBose: 45.8 },
      ],
    },
    {
      code: 'PNF',
      name: 'Peripheral Neurotrophic',
      tgt: 0.29,
      bms: [
        { id: 'bdnf_7', tag: 'BDNF', name: 'BDNF', unit: 'ng/mL', refL: 15, refU: 40, mean: 27.5, sd: 6.25, direction: 'down_bad', lo: 2, hi: 60, step: 0.5, presetMrBose: 12.8 },
        { id: 'sp_7', tag: 'SP', name: 'Substance P', unit: 'pg/mL', refL: 30, refU: 200, mean: 115, sd: 42.5, direction: 'up_bad', lo: 2, hi: 300, step: 1, presetMrBose: 190 },
      ],
    },
    {
      code: 'CMF',
      name: 'Cardiometabolic',
      tgt: 0.32,
      bms: [
        { id: 'hba1c_7', tag: 'HbA1c', name: 'HbA1c', unit: '%', refL: 4.0, refU: 5.6, mean: 4.8, sd: 0.4, direction: 'up_bad', lo: 3.5, hi: 12, step: 0.1, presetMrBose: 7.6 },
        { id: 'tc_7', tag: 'TC', name: 'Total Chol.', unit: 'mg/dL', refL: 120, refU: 199, mean: 159.5, sd: 19.75, direction: 'up_bad', lo: 80, hi: 350, step: 1, presetMrBose: 225.6 },
        { id: 'ldl_7', tag: 'LDL', name: 'LDL', unit: 'mg/dL', refL: 50, refU: 99, mean: 74.5, sd: 12.25, direction: 'up_bad', lo: 30, hi: 300, step: 1, presetMrBose: 185.5 },
        { id: 'hdl_7', tag: 'HDL', name: 'HDL', unit: 'mg/dL', refL: 40, refU: 80, mean: 60, sd: 10, direction: 'down_bad', lo: 10, hi: 100, step: 0.5, presetMrBose: 35.7 },
      ],
    },
    {
      code: 'MHF',
      name: 'Musculoskeletal',
      tgt: 0.20,
      bms: [
        { id: 'comp_7', tag: 'COMP', name: 'COMP', unit: 'ng/mL', refL: 200, refU: 600, mean: 400, sd: 100, direction: 'up_bad', lo: 50, hi: 1200, step: 5, presetMrBose: 520 },
        { id: 'ckmm_7', tag: 'CK-MM', name: 'CK-MM', unit: 'U/L', refL: 50, refU: 170, mean: 110, sd: 30, direction: 'up_bad', lo: 10, hi: 600, step: 5, presetMrBose: 190 },
        { id: 'aldoa_7', tag: 'Aldo-A', name: 'Aldolase A', unit: 'U/L', refL: 1.2, refU: 7.5, mean: 4.35, sd: 1.575, direction: 'up_bad', lo: 0.5, hi: 25, step: 0.1, presetMrBose: 8.5 },
      ],
    },
    {
      code: 'BHF',
      name: 'Bone Health',
      tgt: 0.31,
      bms: [
        { id: 'cap_7', tag: 'Ca/P', name: 'Ca/P ratio', unit: 'ratio', refL: 2.0, refU: 2.8, mean: 2.4, sd: 0.2, direction: 'normal_best', lo: 1, hi: 5, step: 0.1, presetMrBose: 2.9 },
        { id: 'pth_7', tag: 'PTH', name: 'PTH', unit: 'pg/mL', refL: 15, refU: 65, mean: 40, sd: 12.5, direction: 'up_bad', lo: 5, hi: 150, step: 1, presetMrBose: 75.3 },
        { id: 'vitd_7', tag: 'Vit-D', name: 'Vitamin D', unit: 'ng/mL', refL: 30, refU: 100, mean: 65, sd: 17.5, direction: 'down_bad', lo: 5, hi: 120, step: 0.5, presetMrBose: 25.4 },
        { id: 'osteo_7', tag: 'Osteo', name: 'Osteocalcin', unit: 'ng/mL', refL: 11, refU: 43, mean: 27, sd: 8, direction: 'down_bad', lo: 2, hi: 90, step: 0.5, presetMrBose: 8.9 },
      ],
    },
    {
      code: 'RFF',
      name: 'Renal Function',
      tgt: 0.19,
      bms: [
        { id: 'creat_7', tag: 'Creat', name: 'Creatinine', unit: 'mg/dL', refL: 0.7, refU: 1.3, mean: 1.0, sd: 0.15, direction: 'up_bad', lo: 0.3, hi: 4, step: 0.05, presetMrBose: 1.8 },
        { id: 'bun_7', tag: 'BUN', name: 'BUN', unit: 'mg/dL', refL: 7, refU: 20, mean: 13.5, sd: 3.25, direction: 'up_bad', lo: 3, hi: 60, step: 0.5, presetMrBose: 21.8 },
        { id: 'egfr_7', tag: 'eGFR', name: 'eGFR', unit: 'mL/min', refL: 90, refU: 120, mean: 105, sd: 7.5, direction: 'down_bad', lo: 10, hi: 150, step: 1, presetMrBose: 82.7 },
      ],
    },
  ],
};

export const MODELS = [CBMI_MODEL, CBLAI_MODEL];

export function getModelById(id) {
  return MODELS.find((m) => m.id === id) || CBMI_MODEL;
}

export function defaultBiomarkersFromModel(model = CBMI_MODEL) {
  return model.domains.flatMap((dom) =>
    dom.bms.map((bm) => ({
      id: bm.id,
      name: bm.name,
      tag: bm.tag,
      unit: bm.unit,
      value: bm.presetMrBose,
      mean: bm.mean,
      sd: bm.sd,
      direction: bm.direction,
      domain: dom.name,
      domainCode: dom.code,
    }))
  );
}
