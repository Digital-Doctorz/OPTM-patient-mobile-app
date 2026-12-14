// BioLeg biomarker clinical reference data for the Patient App.
// Mirrors the depth of bioleg-health-score-calculator's biomarkerInfo.ts
// Each entry: importance (what it measures + why it matters) + physical symptoms + how to improve.
// Covers both CBMI (5-domain) and CBLAI (7-domain) biomarkers.

export const BIOMARKER_CLINICAL_INFO = {
  // ============================================================
  // CBMI MODEL — 5-Domain Composite Biological Musculoskeletal Index
  // ============================================================

  // --- IR: Inflammatory Risk ---
  hscrp: {
    title: 'hs-CRP (High-Sensitivity C-Reactive Protein)',
    category: 'Inflammatory Risk',
    tag: 'hs-CRP',
    unit: 'mg/L',
    importance: {
      whatItMeasures: 'A blood protein that rises when there is inflammation anywhere in the body, including joints and muscles.',
      whyItMatters: 'Chronically high hs-CRP signals ongoing low-grade inflammation that accelerates musculoskeletal aging and joint degeneration.',
      grade5Analogy: 'Think of hs-CRP like smoke from a fire — where there’s smoke, there’s inflammation burning in your body.',
    },
    physicalSymptoms: [
      'Joint stiffness and swelling',
      'Muscle soreness that lingers',
      'Fatigue and low energy',
      'General body aches',
    ],
    howToImprove: [
      'Eat anti-inflammatory foods (fatty fish, berries, leafy greens)',
      'Stay physically active with regular walking',
      'Manage stress and get quality sleep',
      'Maintain a healthy body weight',
    ],
    refRange: '0.2 – 3.0 mg/L',
    mean: '1.6 ± 0.7 mg/L',
  },

  nlr: {
    title: 'NLR (Neutrophil-to-Lymphocyte Ratio)',
    category: 'Inflammatory Risk',
    tag: 'NLR',
    unit: 'ratio',
    importance: {
      whatItMeasures: 'The ratio of neutrophils (first-responders to infection/injury) to lymphocytes (immune memory cells) in the blood.',
      whyItMatters: 'A high NLR indicates systemic inflammation and immune imbalance, which is linked to faster biological aging and poor recovery.',
      grade5Analogy: 'It is like comparing the number of firefighters to police officers in your body — too many firefighters means there is an ongoing emergency.',
    },
    physicalSymptoms: [
      'Slow wound healing',
      'Frequent infections',
      'Persistent fatigue',
      'Joint and muscle inflammation',
    ],
    howToImprove: [
      'Eat a balanced, nutrient-rich diet',
      'Exercise regularly to support immune balance',
      'Get adequate sleep (7–9 hours)',
      'Avoid smoking and excess alcohol',
    ],
    refRange: '1.0 – 3.0 ratio',
    mean: '2.0 ± 0.5 ratio',
  },

  il6: {
    title: 'IL-6 (Interleukin-6)',
    category: 'Inflammatory Risk',
    tag: 'IL-6',
    unit: 'pg/mL',
    importance: {
      whatItMeasures: 'A signaling protein (cytokine) that promotes inflammation and is involved in immune response and tissue repair.',
      whyItMatters: 'Elevated IL-6 drives chronic inflammation, muscle wasting, and cartilage breakdown — key drivers of musculoskeletal aging.',
      grade5Analogy: 'IL-6 is like an alarm bell that keeps ringing — it tells your body to stay inflamed even when there is no injury to fix.',
    },
    physicalSymptoms: [
      'Muscle weakness and loss',
      'Joint pain and stiffness',
      'Persistent tiredness',
      'Slow recovery after activity',
    ],
    howToImprove: [
      'Regular moderate exercise (walking, swimming)',
      'Anti-inflammatory diet rich in omega-3s',
      'Weight management',
      'Good sleep hygiene',
    ],
    refRange: '0.5 – 7.0 pg/mL',
    mean: '3.75 ± 1.625 pg/mL',
  },

  // --- MCDR: Muscle-Cartilage Degeneration Risk ---
  ckmm: {
    title: 'CK-MM (Creatine Kinase-MM)',
    category: 'Muscle-Cartilage Degeneration Risk',
    tag: 'CK-MM',
    unit: 'U/L',
    importance: {
      whatItMeasures: 'An enzyme found mainly in skeletal muscle that leaks into blood when muscle fibers are damaged.',
      whyItMatters: 'High CK-MM indicates ongoing muscle breakdown, which contributes to sarcopenia (age-related muscle loss) and frailty.',
      grade5Analogy: 'CK-MM is like bits of a broken wall showing up in the street — it means muscle tissue is being damaged.',
    },
    physicalSymptoms: [
      'Muscle soreness and weakness',
      'Reduced strength',
      'Difficulty with physical tasks',
      'Slower recovery after exercise',
    ],
    howToImprove: [
      'Progressive resistance training',
      'Adequate protein intake',
      'Proper warm-up and cool-down',
      'Avoid overtraining without recovery',
    ],
    refRange: '50 – 170 U/L',
    mean: '110 ± 30 U/L',
  },

  aldoa: {
    title: 'Aldolase A',
    category: 'Muscle-Cartilage Degeneration Risk',
    tag: 'Aldolase A',
    unit: 'U/L',
    importance: {
      whatItMeasures: 'An enzyme involved in energy production in muscle and liver cells; elevated levels indicate muscle tissue damage.',
      whyItMatters: 'High aldolase A signals muscle injury or disease, reflecting muscle degeneration that accelerates biological aging.',
      grade5Analogy: 'Aldolase A is like smoke leaking from a damaged engine — it shows your muscles are under stress.',
    },
    physicalSymptoms: [
      'Muscle weakness',
      'Muscle pain or cramping',
      'Reduced endurance',
      'Trouble climbing stairs or standing',
    ],
    howToImprove: [
      'Gentle strengthening exercises',
      'Adequate protein and nutrition',
      'Rest and recovery between activities',
      'Physical therapy as prescribed',
    ],
    refRange: '1.2 – 7.5 U/L',
    mean: '4.35 ± 1.575 U/L',
  },

  igf1: {
    title: 'IGF-1 (Insulin-like Growth Factor 1)',
    category: 'Muscle-Cartilage Degeneration Risk',
    tag: 'IGF-1',
    unit: 'ng/mL',
    importance: {
      whatItMeasures: 'A hormone that promotes muscle growth, repair, and maintenance; levels decline with age.',
      whyItMatters: 'Low IGF-1 is associated with muscle loss, reduced bone density, and faster biological aging.',
      grade5Analogy: 'IGF-1 is like a repair crew for your muscles — when levels drop, your body cannot fix and rebuild muscle as well.',
    },
    physicalSymptoms: [
      'Loss of muscle mass',
      'Decreased strength',
      'Increased body fat',
      'Reduced stamina',
    ],
    howToImprove: [
      'Resistance/strength training',
      'Adequate protein intake',
      'Quality sleep',
      'Maintain healthy vitamin D levels',
    ],
    refRange: '90 – 360 ng/mL',
    mean: '225 ± 67.5 ng/mL',
  },

  myostatin: {
    title: 'Myostatin',
    category: 'Muscle-Cartilage Degeneration Risk',
    tag: 'Myostatin',
    unit: 'ng/mL',
    importance: {
      whatItMeasures: 'A protein that inhibits muscle growth; high levels prevent muscle development and promote muscle wasting.',
      whyItMatters: 'Elevated myostatin blocks muscle building and contributes to age-related muscle loss and weakness.',
      grade5Analogy: 'Myostatin is like a brake pedal on muscle growth — too much of it stops your muscles from getting stronger.',
    },
    physicalSymptoms: [
      'Muscle weakness',
      'Reduced muscle size',
      'Difficulty building strength',
      'Fatigue with activity',
    ],
    howToImprove: [
      'Regular resistance exercise',
      'Adequate protein nutrition',
      'Maintain healthy hormone balance',
      'Physical therapy as prescribed',
    ],
    refRange: '2 – 12 ng/mL',
    mean: '7.0 ± 2.5 ng/mL',
  },

  ctx2: {
    title: 'CTX-II (C-telopeptide of Type II Collagen)',
    category: 'Muscle-Cartilage Degeneration Risk',
    tag: 'CTX-II',
    unit: 'pg/mL',
    importance: {
      whatItMeasures: 'A breakdown product of type II collagen from cartilage; elevated levels indicate cartilage degradation.',
      whyItMatters: 'High CTX-II reflects active joint cartilage breakdown, a hallmark of osteoarthritis and joint aging.',
      grade5Analogy: 'CTX-II is like crumbs from a crumbling cookie — it shows your joint cartilage is wearing away.',
    },
    physicalSymptoms: [
      'Joint pain and stiffness',
      'Reduced joint flexibility',
      'Swelling around joints',
      'Grinding sensation in joints',
    ],
    howToImprove: [
      'Low-impact exercise (swimming, cycling)',
      'Maintain healthy weight',
      'Joint-protective nutrition',
      'Physical therapy as prescribed',
    ],
    refRange: '120 – 450 pg/mL',
    mean: '285 ± 82.5 pg/mL',
  },

  // --- BTR: Bone Turnover Risk ---
  pth: {
    title: 'PTH (Parathyroid Hormone)',
    category: 'Bone Turnover Risk',
    tag: 'PTH',
    unit: 'pg/mL',
    importance: {
      whatItMeasures: 'A hormone that regulates calcium and phosphate balance in bones and blood.',
      whyItMatters: 'Abnormal PTH disrupts bone remodeling, leading to weaker bones and higher fracture risk with age.',
      grade5Analogy: 'PTH is like a thermostat for calcium — if it is set wrong, your bones lose strength.',
    },
    physicalSymptoms: [
      'Bone pain or tenderness',
      'Muscle weakness',
      'Increased fracture risk',
      'Fatigue',
    ],
    howToImprove: [
      'Adequate calcium and vitamin D intake',
      'Weight-bearing exercise',
      'Regular monitoring if you have kidney or bone disease',
      'Follow endocrinologist recommendations',
    ],
    refRange: '15 – 65 pg/mL',
    mean: '40 ± 12.5 pg/mL',
  },

  cap: {
    title: 'Ca/P (Calcium-to-Phosphate Ratio)',
    category: 'Bone Turnover Risk',
    tag: 'Ca/P',
    unit: 'ratio',
    importance: {
      whatItMeasures: 'The balance between calcium and phosphate in blood, critical for bone mineralization.',
      whyItMatters: 'Imbalanced Ca/P ratio impairs bone formation and can lead to weak or brittle bones.',
      grade5Analogy: 'Ca/P is like the recipe for concrete — too much or too little of one ingredient makes weak bones.',
    },
    physicalSymptoms: [
      'Bone weakness',
      'Muscle cramps',
      'Fatigue',
      'Increased fracture risk',
    ],
    howToImprove: [
      'Balanced diet with adequate calcium and phosphorus',
      'Vitamin D supplementation if deficient',
      'Regular bone density monitoring',
      'Follow doctor’s advice on supplements',
    ],
    refRange: '2.0 – 2.8 ratio',
    mean: '2.4 ± 0.2 ratio',
  },

  vitd: {
    title: 'Vitamin D',
    category: 'Bone Turnover Risk',
    tag: 'Vitamin D',
    unit: 'ng/mL',
    importance: {
      whatItMeasures: 'A fat-soluble vitamin essential for calcium absorption and bone health.',
      whyItMatters: 'Low vitamin D causes poor calcium absorption, weak bones, and increased fall and fracture risk.',
      grade5Analogy: 'Vitamin D is like a key that unlocks calcium so your bones can use it — without the key, calcium cannot get into your bones.',
    },
    physicalSymptoms: [
      'Bone pain',
      'Muscle weakness',
      'Frequent infections',
      'Low mood or fatigue',
    ],
    howToImprove: [
      'Safe sun exposure (10–15 minutes daily)',
      'Vitamin D-rich foods (fatty fish, egg yolks, fortified foods)',
      'Vitamin D supplements as prescribed',
      'Regular blood level monitoring',
    ],
    refRange: '30 – 100 ng/mL',
    mean: '65 ± 17.5 ng/mL',
  },

  osteo: {
    title: 'Osteocalcin',
    category: 'Bone Turnover Risk',
    tag: 'Osteocalcin',
    unit: 'ng/mL',
    importance: {
      whatItMeasures: 'A protein made by bone-building cells (osteoblasts); a marker of bone formation activity.',
      whyItMatters: 'Low osteocalcin indicates reduced bone formation, contributing to osteoporosis and bone aging.',
      grade5Analogy: 'Osteocalcin is like the bricks your body uses to build new bone — fewer bricks means weaker bones.',
    },
    physicalSymptoms: [
      'Bone pain or tenderness',
      'Height loss over time',
      'Easy fractures',
      'Posture changes (stooped back)',
    ],
    howToImprove: [
      'Weight-bearing exercise (walking, dancing)',
      'Calcium and vitamin D rich diet',
      'Avoid smoking and excess alcohol',
      'Bone density screening as recommended',
    ],
    refRange: '11 – 43 ng/mL',
    mean: '27 ± 8 ng/mL',
  },

  pinp: {
    title: 'PINP (Procollagen Type I N-Terminal Propeptide)',
    category: 'Bone Turnover Risk',
    tag: 'PINP',
    unit: 'ng/mL',
    importance: {
      whatItMeasures: 'A marker of bone formation; reflects type I collagen synthesis by osteoblasts.',
      whyItMatters: 'Low PINP indicates reduced bone formation, contributing to osteoporosis and age-related bone loss.',
      grade5Analogy: 'PINP is like fresh cement being poured to build new bone — low levels mean less new bone is being made.',
    },
    physicalSymptoms: [
      'Bone pain',
      'Reduced height',
      'Easy fractures',
      'Back pain',
    ],
    howToImprove: [
      'Weight-bearing and resistance exercise',
      'Adequate calcium and vitamin D',
      'Bone-healthy diet',
      'Medical management if osteoporosis is diagnosed',
    ],
    refRange: '20 – 80 ng/mL',
    mean: '50 ± 15 ng/mL',
  },

  // --- CMR: Cardiometabolic Risk ---
  hba1c: {
    title: 'HbA1c (Glycated Hemoglobin)',
    category: 'Cardiometabolic Risk',
    tag: 'HbA1c',
    unit: '%',
    importance: {
      whatItMeasures: 'Average blood sugar level over the past 2–3 months.',
      whyItMatters: 'High HbA1c indicates poor blood sugar control, which damages blood vessels, nerves, and accelerates aging.',
      grade5Analogy: 'HbA1c is like a sugar coating on your blood cells — too much coating makes your blood sticky and damages vessels.',
    },
    physicalSymptoms: [
      'Increased thirst and urination',
      'Fatigue',
      'Blurred vision',
      'Slow wound healing',
    ],
    howToImprove: [
      'Balanced diet with controlled carbohydrates',
      'Regular physical activity',
      'Maintain healthy weight',
      'Take diabetes medications as prescribed',
    ],
    refRange: '4.0 – 5.6 %',
    mean: '4.8 ± 0.4 %',
  },

  tc: {
    title: 'TC (Total Cholesterol)',
    category: 'Cardiometabolic Risk',
    tag: 'Total Cholesterol',
    unit: 'mg/dL',
    importance: {
      whatItMeasures: 'The total amount of cholesterol in the blood, including HDL, LDL, and VLDL.',
      whyItMatters: 'High total cholesterol increases cardiovascular risk, which is linked to faster biological aging.',
      grade5Analogy: 'Total cholesterol is like the total amount of grease in your pipes — too much can clog your arteries.',
    },
    physicalSymptoms: [
      'Often no symptoms until advanced',
      'Chest pain (if arteries are blocked)',
      'Poor circulation',
      'Fatigue',
    ],
    howToImprove: [
      'Heart-healthy diet (low saturated fat)',
      'Regular aerobic exercise',
      'Maintain healthy weight',
      'Statins or other medications as prescribed',
    ],
    refRange: '120 – 199 mg/dL',
    mean: '159.5 ± 19.75 mg/dL',
  },

  ldl: {
    title: 'LDL-C (LDL Cholesterol)',
    category: 'Cardiometabolic Risk',
    tag: 'LDL-C',
    unit: 'mg/dL',
    importance: {
      whatItMeasures: 'Low-density lipoprotein cholesterol, known as “bad” cholesterol that deposits in artery walls.',
      whyItMatters: 'High LDL contributes to plaque buildup, atherosclerosis, and cardiovascular aging.',
      grade5Analogy: 'LDL is like a delivery truck that drops off grease inside your artery pipes — too many deliveries cause blockages.',
    },
    physicalSymptoms: [
      'Often no symptoms until advanced',
      'Angina (chest pain)',
      'Poor circulation in limbs',
      'Fatigue',
    ],
    howToImprove: [
      'Low saturated fat, high fiber diet',
      'Regular aerobic exercise',
      'Maintain healthy weight',
      'Cholesterol-lowering medication if prescribed',
    ],
    refRange: '50 – 99 mg/dL',
    mean: '74.5 ± 12.25 mg/dL',
  },

  hdl: {
    title: 'HDL-C (HDL Cholesterol)',
    category: 'Cardiometabolic Risk',
    tag: 'HDL-C',
    unit: 'mg/dL',
    importance: {
      whatItMeasures: 'High-density lipoprotein cholesterol, known as “good” cholesterol that removes excess cholesterol from arteries.',
      whyItMatters: 'Low HDL reduces the body’s ability to clear cholesterol, increasing cardiovascular and aging risk.',
      grade5Analogy: 'HDL is like a garbage truck that hauls away grease from your artery pipes — fewer trucks means buildup.',
    },
    physicalSymptoms: [
      'Often no symptoms',
      'Increased cardiovascular risk',
      'Poor circulation',
    ],
    howToImprove: [
      'Regular aerobic exercise',
      'Healthy fats (olive oil, nuts, avocado)',
      'Avoid smoking',
      'Maintain healthy weight',
    ],
    refRange: '40 – 80 mg/dL',
    mean: '60 ± 10 mg/dL',
  },

  // --- NVFR: Neurovascular Function Risk ---
  bdnf: {
    title: 'BDNF (Brain-Derived Neurotrophic Factor)',
    category: 'Neurovascular Function Risk',
    tag: 'BDNF',
    unit: 'ng/mL',
    importance: {
      whatItMeasures: 'A protein that supports nerve cell growth, survival, and function in the brain and peripheral nerves.',
      whyItMatters: 'Low BDNF is linked to nerve degeneration, cognitive decline, and faster biological aging.',
      grade5Analogy: 'BDNF is like fertilizer for your nerves — it helps them grow, stay healthy, and repair themselves.',
    },
    physicalSymptoms: [
      'Nerve tingling or numbness',
      'Memory or focus problems',
      'Mood changes',
      'Slower reflexes',
    ],
    howToImprove: [
      'Regular aerobic exercise',
      'Mental stimulation and learning',
      'Omega-3 rich diet',
      'Quality sleep',
    ],
    refRange: '15 – 40 ng/mL',
    mean: '27.5 ± 6.25 ng/mL',
  },

  vegf: {
    title: 'VEGF (Vascular Endothelial Growth Factor)',
    category: 'Neurovascular Function Risk',
    tag: 'VEGF',
    unit: 'pg/mL',
    importance: {
      whatItMeasures: 'A protein that stimulates the growth of new blood vessels (angiogenesis).',
      whyItMatters: 'Abnormal VEGF affects blood vessel health and circulation, contributing to tissue aging and poor wound healing.',
      grade5Analogy: 'VEGF is like a gardener planting new water pipes (blood vessels) to deliver nutrients to tissues.',
    },
    physicalSymptoms: [
      'Poor circulation',
      'Slow wound healing',
      'Cold hands and feet',
      'Fatigue',
    ],
    howToImprove: [
      'Regular exercise to improve circulation',
      'Antioxidant-rich diet (berries, citrus, dark chocolate)',
      'Maintain healthy blood pressure',
      'Avoid smoking',
    ],
    refRange: '30 – 250 pg/mL',
    mean: '140 ± 55 pg/mL',
  },

  nox: {
    title: 'NOx (Nitric Oxide Metabolites)',
    category: 'Neurovascular Function Risk',
    tag: 'NOx',
    unit: 'µmol/L',
    importance: {
      whatItMeasures: 'Breakdown products of nitric oxide, a molecule that relaxes blood vessels and improves blood flow.',
      whyItMatters: 'Low NOx means poor blood vessel relaxation, reduced circulation, and increased cardiovascular aging.',
      grade5Analogy: 'NOx is like the oil that keeps your blood vessel pipes flexible — without it, vessels become stiff and narrow.',
    },
    physicalSymptoms: [
      'Poor circulation',
      'Cold extremities',
      'High blood pressure',
      'Fatigue',
    ],
    howToImprove: [
      'Nitrate-rich foods (beets, leafy greens)',
      'Regular cardiovascular exercise',
      'Deep breathing and relaxation',
      'Maintain healthy weight',
    ],
    refRange: '20 – 60 µmol/L',
    mean: '40 ± 10 µmol/L',
  },

  // ============================================================
  // CBLAI MODEL — 7-Domain Composite BioLeg Aging Index
  // ============================================================

  // --- IRF: Inflammatory / Redox ---
  hscrp_7: {
    title: 'hs-CRP (High-Sensitivity C-Reactive Protein)',
    category: 'Inflammatory / Redox',
    tag: 'hs-CRP',
    unit: 'mg/L',
    importance: {
      whatItMeasures: 'A blood protein that rises with systemic inflammation.',
      whyItMatters: 'Chronic inflammation accelerates biological aging across all organ systems.',
      grade5Analogy: 'hs-CRP is smoke showing there is a fire of inflammation in your body.',
    },
    physicalSymptoms: ['Joint stiffness', 'Muscle soreness', 'Fatigue', 'Body aches'],
    howToImprove: ['Anti-inflammatory diet', 'Regular activity', 'Stress management', 'Healthy weight'],
    refRange: '0.2 – 3.0 mg/L',
    mean: '1.6 ± 0.7 mg/L',
  },

  il6_7: {
    title: 'IL-6 (Interleukin-6)',
    category: 'Inflammatory / Redox',
    tag: 'IL-6',
    unit: 'pg/mL',
    importance: {
      whatItMeasures: 'A pro-inflammatory cytokine that drives immune response.',
      whyItMatters: 'Elevated IL-6 causes chronic inflammation, muscle loss, and tissue aging.',
      grade5Analogy: 'IL-6 is an alarm bell that keeps ringing even when there is no danger.',
    },
    physicalSymptoms: ['Muscle weakness', 'Joint pain', 'Fatigue', 'Slow recovery'],
    howToImprove: ['Moderate exercise', 'Omega-3 rich diet', 'Weight management', 'Good sleep'],
    refRange: '0.5 – 7.0 pg/mL',
    mean: '3.75 ± 1.625 pg/mL',
  },

  mda_7: {
    title: 'MDA (Malondialdehyde)',
    category: 'Inflammatory / Redox',
    tag: 'MDA',
    unit: 'µmol/L',
    importance: {
      whatItMeasures: 'A byproduct of lipid peroxidation — a marker of oxidative stress in the body.',
      whyItMatters: 'High MDA indicates oxidative damage to cells and tissues, accelerating aging.',
      grade5Analogy: 'MDA is like rust forming on your cells from oxidative stress.',
    },
    physicalSymptoms: ['Premature aging signs', 'Fatigue', 'Slow healing', 'Inflammation'],
    howToImprove: ['Antioxidant-rich foods', 'Regular exercise', 'Avoid smoking', 'Stress reduction'],
    refRange: '1.0 – 3.5 µmol/L',
    mean: '2.25 ± 0.625 µmol/L',
  },

  // --- AVF: Angiogenic / Vascular ---
  vegf_7: {
    title: 'VEGF (Vascular Endothelial Growth Factor)',
    category: 'Angiogenic / Vascular',
    tag: 'VEGF',
    unit: 'pg/mL',
    importance: {
      whatItMeasures: 'A protein that promotes new blood vessel formation.',
      whyItMatters: 'Balanced VEGF supports healthy circulation and tissue oxygenation.',
      grade5Analogy: 'VEGF plants new water pipes to deliver blood to your tissues.',
    },
    physicalSymptoms: ['Poor circulation', 'Slow healing', 'Cold extremities', 'Fatigue'],
    howToImprove: ['Exercise', 'Antioxidant diet', 'Healthy blood pressure', 'No smoking'],
    refRange: '30 – 250 pg/mL',
    mean: '140 ± 55 pg/mL',
  },

  mmp9_7: {
    title: 'MMP-9 (Matrix Metalloproteinase-9)',
    category: 'Angiogenic / Vascular',
    tag: 'MMP-9',
    unit: 'ng/mL',
    importance: {
      whatItMeasures: 'An enzyme that breaks down extracellular matrix, involved in tissue remodeling.',
      whyItMatters: 'High MMP-9 contributes to tissue breakdown, vascular instability, and aging.',
      grade5Analogy: 'MMP-9 is like scissors cutting the scaffolding that holds your tissues together.',
    },
    physicalSymptoms: ['Joint stiffness', 'Poor circulation', 'Slow healing', 'Tissue weakness'],
    howToImprove: ['Anti-inflammatory diet', 'Regular exercise', 'Maintain healthy weight', 'Medical management'],
    refRange: '20 – 140 ng/mL',
    mean: '80 ± 30 ng/mL',
  },

  tgfb1_7: {
    title: 'TGF-β1 (Transforming Growth Factor-beta 1)',
    category: 'Angiogenic / Vascular',
    tag: 'TGF-β1',
    unit: 'ng/mL',
    importance: {
      whatItMeasures: 'A protein that regulates cell growth, tissue repair, and immune response.',
      whyItMatters: 'Abnormal TGF-β1 contributes to fibrosis, tissue stiffening, and vascular aging.',
      grade5Analogy: 'TGF-β1 is like a construction foreman — when it gives wrong instructions, tissues become stiff and scarred.',
    },
    physicalSymptoms: ['Tissue stiffness', 'Reduced flexibility', 'Poor circulation', 'Organ fibrosis signs'],
    howToImprove: ['Anti-inflammatory lifestyle', 'Regular activity', 'Maintain healthy weight', 'Medical follow-up'],
    refRange: '10 – 40 ng/mL',
    mean: '25 ± 7.5 ng/mL',
  },

  // --- PNF: Peripheral Neurotrophic ---
  bdnf_7: {
    title: 'BDNF (Brain-Derived Neurotrophic Factor)',
    category: 'Peripheral Neurotrophic',
    tag: 'BDNF',
    unit: 'ng/mL',
    importance: {
      whatItMeasures: 'A protein supporting nerve cell growth and survival.',
      whyItMatters: 'Low BDNF leads to nerve degeneration and cognitive/mobility decline.',
      grade5Analogy: 'BDNF is fertilizer that keeps your nerves healthy and growing.',
    },
    physicalSymptoms: ['Nerve tingling', 'Memory issues', 'Mood changes', 'Slower reflexes'],
    howToImprove: ['Aerobic exercise', 'Mental stimulation', 'Omega-3 foods', 'Quality sleep'],
    refRange: '15 – 40 ng/mL',
    mean: '27.5 ± 6.25 ng/mL',
  },

  sp_7: {
    title: 'SP (Substance P)',
    category: 'Peripheral Neurotrophic',
    tag: 'Substance P',
    unit: 'pg/mL',
    importance: {
      whatItMeasures: 'A neuropeptide involved in pain transmission and inflammation.',
      whyItMatters: 'High Substance P amplifies pain signals and neurogenic inflammation.',
      grade5Analogy: 'Substance P turns up the volume on pain signals in your body.',
    },
    physicalSymptoms: ['Increased pain sensitivity', 'Chronic pain', 'Inflammation', 'Nerve discomfort'],
    howToImprove: ['Pain management', 'Gentle exercise', 'Stress reduction', 'Medical treatment'],
    refRange: '30 – 200 pg/mL',
    mean: '115 ± 42.5 pg/mL',
  },

  // --- CMF: Cardiometabolic ---
  hba1c_7: {
    title: 'HbA1c (Glycated Hemoglobin)',
    category: 'Cardiometabolic',
    tag: 'HbA1c',
    unit: '%',
    importance: {
      whatItMeasures: 'Average blood sugar over 2–3 months.',
      whyItMatters: 'High HbA1c damages blood vessels and accelerates metabolic aging.',
      grade5Analogy: 'HbA1c is a sugar coating on blood cells — too much makes blood sticky.',
    },
    physicalSymptoms: ['Thirst', 'Frequent urination', 'Fatigue', 'Blurred vision'],
    howToImprove: ['Balanced diet', 'Exercise', 'Healthy weight', 'Medications as prescribed'],
    refRange: '4.0 – 5.6 %',
    mean: '4.8 ± 0.4 %',
  },

  tc_7: {
    title: 'TC (Total Cholesterol)',
    category: 'Cardiometabolic',
    tag: 'Total Chol.',
    unit: 'mg/dL',
    importance: {
      whatItMeasures: 'Total cholesterol in the blood.',
      whyItMatters: 'High total cholesterol raises cardiovascular and aging risk.',
      grade5Analogy: 'Total cholesterol is grease in your pipes — too much causes blockages.',
    },
    physicalSymptoms: ['Often silent', 'Chest pain', 'Poor circulation', 'Fatigue'],
    howToImprove: ['Heart-healthy diet', 'Aerobic exercise', 'Healthy weight', 'Medication if prescribed'],
    refRange: '120 – 199 mg/dL',
    mean: '159.5 ± 19.75 mg/dL',
  },

  ldl_7: {
    title: 'LDL (Low-Density Lipoprotein)',
    category: 'Cardiometabolic',
    tag: 'LDL',
    unit: 'mg/dL',
    importance: {
      whatItMeasures: '“Bad” cholesterol that deposits in artery walls.',
      whyItMatters: 'High LDL causes plaque buildup and cardiovascular aging.',
      grade5Analogy: 'LDL drops off grease inside your artery pipes.',
    },
    physicalSymptoms: ['Often silent', 'Angina', 'Poor circulation', 'Fatigue'],
    howToImprove: ['Low saturated fat diet', 'Exercise', 'Healthy weight', 'Cholesterol medication if needed'],
    refRange: '50 – 99 mg/dL',
    mean: '74.5 ± 12.25 mg/dL',
  },

  hdl_7: {
    title: 'HDL (High-Density Lipoprotein)',
    category: 'Cardiometabolic',
    tag: 'HDL',
    unit: 'mg/dL',
    importance: {
      whatItMeasures: '“Good” cholesterol that removes excess cholesterol from arteries.',
      whyItMatters: 'Low HDL means less cholesterol clearance, raising cardiovascular risk.',
      grade5Analogy: 'HDL hauls away grease from your artery pipes.',
    },
    physicalSymptoms: ['Often silent', 'Increased cardiovascular risk', 'Poor circulation'],
    howToImprove: ['Aerobic exercise', 'Healthy fats', 'No smoking', 'Healthy weight'],
    refRange: '40 – 80 mg/dL',
    mean: '60 ± 10 mg/dL',
  },

  // --- MHF: Musculoskeletal ---
  comp_7: {
    title: 'COMP (Cartilage Oligomeric Matrix Protein)',
    category: 'Musculoskeletal',
    tag: 'COMP',
    unit: 'ng/mL',
    importance: {
      whatItMeasures: 'A protein found in cartilage; released into blood when cartilage breaks down.',
      whyItMatters: 'High COMP indicates active cartilage degeneration and joint aging.',
      grade5Analogy: 'COMP is like crumbs from crumbling cartilage in your joints.',
    },
    physicalSymptoms: ['Joint pain', 'Stiffness', 'Reduced mobility', 'Joint swelling'],
    howToImprove: ['Low-impact exercise', 'Healthy weight', 'Joint-protective nutrition', 'Physical therapy'],
    refRange: '200 – 600 ng/mL',
    mean: '400 ± 100 ng/mL',
  },

  ckmm_7: {
    title: 'CK-MM (Creatine Kinase-MM)',
    category: 'Musculoskeletal',
    tag: 'CK-MM',
    unit: 'U/L',
    importance: {
      whatItMeasures: 'Muscle enzyme that rises with muscle damage.',
      whyItMatters: 'High CK-MM indicates muscle breakdown and sarcopenia risk.',
      grade5Analogy: 'CK-MM shows muscle fibers are being damaged.',
    },
    physicalSymptoms: ['Muscle soreness', 'Weakness', 'Reduced strength', 'Slow recovery'],
    howToImprove: ['Resistance training', 'Protein intake', 'Recovery between sessions', 'Avoid overtraining'],
    refRange: '50 – 170 U/L',
    mean: '110 ± 30 U/L',
  },

  aldoa_7: {
    title: 'Aldolase A',
    category: 'Musculoskeletal',
    tag: 'Aldo-A',
    unit: 'U/L',
    importance: {
      whatItMeasures: 'An enzyme released from damaged muscle cells.',
      whyItMatters: 'Elevated aldolase A signals muscle injury and degeneration.',
      grade5Analogy: 'Aldolase A is smoke from a damaged muscle engine.',
    },
    physicalSymptoms: ['Muscle weakness', 'Muscle pain', 'Reduced endurance', 'Fatigue'],
    howToImprove: ['Gentle strengthening', 'Protein nutrition', 'Rest and recovery', 'Physical therapy'],
    refRange: '1.2 – 7.5 U/L',
    mean: '4.35 ± 1.575 U/L',
  },

  // --- BHF: Bone Health ---
  cap_7: {
    title: 'Ca/P (Calcium-to-Phosphate Ratio)',
    category: 'Bone Health',
    tag: 'Ca/P ratio',
    unit: 'ratio',
    importance: {
      whatItMeasures: 'Balance of calcium and phosphate for bone mineralization.',
      whyItMatters: 'Imbalanced Ca/P weakens bones and raises fracture risk.',
      grade5Analogy: 'Ca/P is the recipe for strong concrete bones.',
    },
    physicalSymptoms: ['Bone weakness', 'Muscle cramps', 'Fatigue', 'Fracture risk'],
    howToImprove: ['Balanced diet', 'Vitamin D if deficient', 'Bone monitoring', 'Doctor’s supplement advice'],
    refRange: '2.0 – 2.8 ratio',
    mean: '2.4 ± 0.2 ratio',
  },

  pth_7: {
    title: 'PTH (Parathyroid Hormone)',
    category: 'Bone Health',
    tag: 'PTH',
    unit: 'pg/mL',
    importance: {
      whatItMeasures: 'Hormone regulating calcium and phosphate balance.',
      whyItMatters: 'Abnormal PTH disrupts bone remodeling, causing weaker bones.',
      grade5Analogy: 'PTH is the thermostat for calcium in your bones.',
    },
    physicalSymptoms: ['Bone pain', 'Muscle weakness', 'Fracture risk', 'Fatigue'],
    howToImprove: ['Calcium and vitamin D', 'Weight-bearing exercise', 'Monitoring', 'Endocrinologist advice'],
    refRange: '15 – 65 pg/mL',
    mean: '40 ± 12.5 pg/mL',
  },

  vitd_7: {
    title: 'Vitamin D',
    category: 'Bone Health',
    tag: 'Vitamin D',
    unit: 'ng/mL',
    importance: {
      whatItMeasures: 'Vitamin essential for calcium absorption and bone health.',
      whyItMatters: 'Low vitamin D causes weak bones and increased fracture risk.',
      grade5Analogy: 'Vitamin D is the key that unlocks calcium for your bones.',
    },
    physicalSymptoms: ['Bone pain', 'Muscle weakness', 'Infections', 'Fatigue'],
    howToImprove: ['Sun exposure', 'Vitamin D foods', 'Supplements as prescribed', 'Level monitoring'],
    refRange: '30 – 100 ng/mL',
    mean: '65 ± 17.5 ng/mL',
  },

  osteo_7: {
    title: 'Osteocalcin',
    category: 'Bone Health',
    tag: 'Osteocalcin',
    unit: 'ng/mL',
    importance: {
      whatItMeasures: 'Bone formation protein made by osteoblasts.',
      whyItMatters: 'Low osteocalcin means reduced bone formation and osteoporosis risk.',
      grade5Analogy: 'Osteocalcin is the bricks for building new bone.',
    },
    physicalSymptoms: ['Bone pain', 'Height loss', 'Easy fractures', 'Stooped posture'],
    howToImprove: ['Weight-bearing exercise', 'Calcium and vitamin D', 'No smoking/excess alcohol', 'Bone density screening'],
    refRange: '11 – 43 ng/mL',
    mean: '27 ± 8 ng/mL',
  },

  // --- RFF: Renal Function ---
  creat_7: {
    title: 'Creatinine',
    category: 'Renal Function',
    tag: 'Creat',
    unit: 'mg/dL',
    importance: {
      whatItMeasures: 'A waste product from muscle metabolism, cleared by the kidneys.',
      whyItMatters: 'High creatinine indicates reduced kidney function, which accelerates systemic aging.',
      grade5Analogy: 'Creatinine is trash that your kidneys should take out — high levels mean the kidneys are falling behind.',
    },
    physicalSymptoms: ['Fatigue', 'Swelling (edema)', 'Changes in urination', 'Nausea'],
    howToImprove: ['Adequate hydration', 'Kidney-friendly diet', 'Control blood pressure', 'Medical management'],
    refRange: '0.7 – 1.3 mg/dL',
    mean: '1.0 ± 0.15 mg/dL',
  },

  bun_7: {
    title: 'BUN (Blood Urea Nitrogen)',
    category: 'Renal Function',
    tag: 'BUN',
    unit: 'mg/dL',
    importance: {
      whatItMeasures: 'A nitrogen waste product from protein breakdown, cleared by kidneys.',
      whyItMatters: 'High BUN indicates impaired kidney function and potential dehydration.',
      grade5Analogy: 'BUN is another waste product your kidneys filter — high levels mean they need help.',
    },
    physicalSymptoms: ['Fatigue', 'Swelling', 'Urination changes', 'Confusion (severe)'],
    howToImprove: ['Hydration', 'Balanced protein intake', 'Blood pressure control', 'Medical follow-up'],
    refRange: '7 – 20 mg/dL',
    mean: '13.5 ± 3.25 mg/dL',
  },

  egfr_7: {
    title: 'eGFR (Estimated Glomerular Filtration Rate)',
    category: 'Renal Function',
    tag: 'eGFR',
    unit: 'mL/min',
    importance: {
      whatItMeasures: 'Estimates how well the kidneys filter blood per minute.',
      whyItMatters: 'Low eGFR indicates chronic kidney disease and faster systemic aging.',
      grade5Analogy: 'eGFR is the speed of your kidney’s blood-filtering pump — slower means aging faster.',
    },
    physicalSymptoms: ['Fatigue', 'Swelling', 'Urination changes', 'Itching (advanced)'],
    howToImprove: ['Kidney-friendly diet', 'Blood pressure control', 'Blood sugar control', 'Nephrologist care'],
    refRange: '90 – 120 mL/min',
    mean: '105 ± 7.5 mL/min',
  },
};

export function getBiomarkerClinicalInfo(biomarkerId) {
  if (BIOMARKER_CLINICAL_INFO[biomarkerId]) {
    return BIOMARKER_CLINICAL_INFO[biomarkerId];
  }
  return {
    title: biomarkerId.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    category: 'General',
    tag: biomarkerId,
    unit: '',
    importance: {
      whatItMeasures: `A clinical marker for ${biomarkerId}.`,
      whyItMatters: 'Deviations from the normal range contribute to biological aging and mobility risk.',
      grade5Analogy: 'This marker helps your care team understand how your muscles and joints are doing.',
    },
    physicalSymptoms: ['General discomfort', 'Reduced mobility'],
    howToImprove: ['Follow your clinician’s advice', 'Stay active within your limits', 'Attend scheduled therapy sessions'],
    refRange: '–',
    mean: '–',
  };
}
