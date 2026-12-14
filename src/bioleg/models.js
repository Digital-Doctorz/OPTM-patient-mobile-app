// Simplified BioLeg clinical models for the patient-facing app.
// Biomarker IDs match the app's data keys so progress logging stays compatible.

export const BIOLEG_MODEL = {
  id: 'bioleg',
  name: 'CBMI',
  fullName: 'Composite Biological Musculoskeletal Index',
  description: 'Musculoskeletal biological age clock (Mobility, Strength, Function, Symptoms)',
  scoreThresholds: { normal: 2.0, mild: 3.0, moderate: 4.0, severe: 6.0 },
  domains: [
    {
      code: 'MOB',
      name: 'Mobility',
      bms: [
        {
          id: 'knee_flexion',
          tag: 'Knee Flexion',
          name: 'Knee Flexion',
          unit: 'deg',
          refL: 115,
          refU: 135,
          mean: 125,
          sd: 10,
          direction: 'down_bad',
          presetMrBose: 112,
        },
        {
          id: 'knee_extension',
          tag: 'Ext. Deficit',
          name: 'Knee Extension Deficit',
          unit: 'deg',
          refL: 0,
          refU: 5,
          mean: 2,
          sd: 3,
          direction: 'up_bad',
          presetMrBose: 6,
        },
      ],
    },
    {
      code: 'STR',
      name: 'Strength',
      bms: [
        {
          id: 'quad_strength',
          tag: 'Quad Strength',
          name: 'Quadriceps Strength',
          unit: 'kg',
          refL: 20,
          refU: 40,
          mean: 30,
          sd: 6,
          direction: 'down_bad',
          presetMrBose: 24,
        },
        {
          id: 'sit_to_stand',
          tag: 'Sit-to-Stand',
          name: 'Sit-to-Stand (30s)',
          unit: 'reps',
          refL: 10,
          refU: 20,
          mean: 14,
          sd: 3,
          direction: 'down_bad',
          presetMrBose: 11,
        },
      ],
    },
    {
      code: 'FUN',
      name: 'Function',
      bms: [
        {
          id: 'walk_speed',
          tag: 'Gait Speed',
          name: 'Walking Speed',
          unit: 'm/s',
          refL: 1.0,
          refU: 1.4,
          mean: 1.2,
          sd: 0.2,
          direction: 'down_bad',
          presetMrBose: 0.95,
        },
        {
          id: 'balance',
          tag: 'Balance',
          name: 'Single-Leg Balance',
          unit: 's',
          refL: 20,
          refU: 40,
          mean: 28,
          sd: 8,
          direction: 'down_bad',
          presetMrBose: 18,
        },
      ],
    },
    {
      code: 'SYM',
      name: 'Symptoms',
      bms: [
        {
          id: 'pain_index',
          tag: 'Pain Index',
          name: 'Pain Index',
          unit: '/10',
          refL: 0,
          refU: 3,
          mean: 2,
          sd: 2,
          direction: 'up_bad',
          presetMrBose: 3,
        },
      ],
    },
  ],
};

export const MODELS = [BIOLEG_MODEL];

export function defaultBiomarkersFromModel(model = BIOLEG_MODEL) {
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
