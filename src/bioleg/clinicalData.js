// BioLeg biomarker clinical reference data for the Patient App.
// Mirrors the depth of bioleg-health-score-calculator's biomarkerInfo.ts
// Each entry: importance (what it measures + why it matters) + physical symptoms + how to improve.

export const BIOMARKER_CLINICAL_INFO = {
  // --- MOBILITY domain ---
  knee_flexion: {
    title: 'Knee Flexion',
    category: 'Mobility',
    tag: 'Knee Flexion',
    unit: 'deg',
    importance: {
      whatItMeasures: 'The degree to which your knee can bend (flex) from a fully straight position.',
      whyItMatters: 'Reduced knee flexion limits walking, stair climbing, sitting down, and getting up from chairs. It is a primary marker of joint cartilage health and mobility age.',
      grade5Analogy: 'Think of your knee like a door hinge. If the hinge is stiff and won’t open wide, you can’t walk through the door easily.',
    },
    physicalSymptoms: [
      'Difficulty bending the knee fully',
      'Stiffness when rising from a chair',
      'Pain when climbing stairs',
      'Limited squatting or kneeling',
    ],
    howToImprove: [
      'Perform gentle heel slides and knee bends daily',
      'Use a stationary bike with low resistance',
      'Apply warmth before stretching to loosen the joint',
      'Follow your physiotherapist’s prescribed range-of-motion exercises',
    ],
    refRange: '115 – 135 deg',
    mean: '125 ± 10 deg',
  },

  knee_extension: {
    title: 'Knee Extension Deficit',
    category: 'Mobility',
    tag: 'Ext. Deficit',
    unit: 'deg',
    importance: {
      whatItMeasures: 'The amount your knee cannot fully straighten compared to the healthy side.',
      whyItMatters: 'An extension deficit changes your gait pattern, increases load on the kneecap, and contributes to limping and early joint wear.',
      grade5Analogy: 'It is like a door that will not close all the way — it leaves a gap and makes every step uneven.',
    },
    physicalSymptoms: [
      'Knee will not fully straighten',
      'Limping or uneven gait',
      'Kneecap discomfort when standing',
      'Feeling of knee “giving way”',
    ],
    howToImprove: [
      'Practice passive knee extension stretches (heel prop on a stool)',
      'Gentle quadriceps setting exercises',
      'Avoid prolonged sitting with the knee bent',
      'Use a towel stretch under professional guidance',
    ],
    refRange: '0 – 5 deg',
    mean: '2 ± 3 deg',
  },

  // --- STRENGTH domain ---
  quad_strength: {
    title: 'Quadriceps Strength',
    category: 'Strength',
    tag: 'Quad Strength',
    unit: 'kg',
    importance: {
      whatItMeasures: 'Force-generating capacity of the quadriceps muscle group at the knee.',
      whyItMatters: 'Weak quadriceps reduce knee stability, make rising from chairs difficult, and accelerate joint cartilage breakdown.',
      grade5Analogy: 'Quadriceps are the strong ropes that hold your kneecap steady. If the ropes are loose, the knee wobbles and wears out faster.',
    },
    physicalSymptoms: [
      'Difficulty rising from a chair',
      'Knee buckling or giving way',
      'Reduced power climbing stairs',
      'Muscle thinning around the knee',
    ],
    howToImprove: [
      'Perform seated leg extensions and straight-leg raises',
      'Use resistance bands for progressive loading',
      'Eat adequate protein daily (lean meat, beans, dairy)',
      'Follow a supervised strengthening program',
    ],
    refRange: '20 – 40 kg',
    mean: '30 ± 6 kg',
  },

  sit_to_stand: {
    title: 'Sit-to-Stand (30s)',
    category: 'Strength',
    tag: 'Sit-to-Stand',
    unit: 'reps',
    importance: {
      whatItMeasures: 'How many times a person can stand up from a chair and sit back down in 30 seconds.',
      whyItMatters: 'This is a functional proxy for leg power, balance, and fall risk. Low scores indicate frailty and mobility decline.',
      grade5Analogy: 'It is like counting how many times you can hop up from a chair in half a minute — it shows how strong your legs really are.',
    },
    physicalSymptoms: [
      'Needing armrests to stand up',
      'Unsteadiness when rising',
      'Legs feeling weak after standing',
      'Avoiding chairs without arms',
    ],
    howToImprove: [
      'Practice chair stands with armrest support first, then without',
      'Strengthen thighs and glutes with wall sits',
      'Practice standing up slowly and sitting down with control',
      'Do this daily and track your count',
    ],
    refRange: '10 – 20 reps',
    mean: '14 ± 3 reps',
  },

  // --- FUNCTION domain ---
  walk_speed: {
    title: 'Walking Speed',
    category: 'Function',
    tag: 'Gait Speed',
    unit: 'm/s',
    importance: {
      whatItMeasures: 'How fast a person walks over a short, measured distance at a comfortable pace.',
      whyItMatters: 'Gait speed is known as the “sixth vital sign.” Slower walking speed is linked to higher fall risk, frailty, and biological aging.',
      grade5Analogy: 'Walking speed is like a car’s speedometer for your body. When it reads too low, your legs are aging faster than your years.',
    },
    physicalSymptoms: [
      'Slower walking pace than before',
      'Needing to stop and rest while walking',
      'Unsteadiness on feet',
      'Taking smaller, shuffling steps',
    ],
    howToImprove: [
      'Walk daily for 10–20 minutes at a comfortable pace',
      'Use walking aids if prescribed for safety',
      'Practice heel-to-toe walking on flat ground',
      'Gradually increase distance as tolerated',
    ],
    refRange: '1.0 – 1.4 m/s',
    mean: '1.2 ± 0.2 m/s',
  },

  balance: {
    title: 'Single-Leg Balance',
    category: 'Function',
    tag: 'Balance',
    unit: 's',
    importance: {
      whatItMeasures: 'How long a person can stand on one leg without support.',
      whyItMatters: 'Poor single-leg balance predicts falls, hip fractures, and loss of independence. It reflects proprioception, strength, and vestibular function.',
      grade5Analogy: 'Balance is like standing on one leg like a flamingo. If you wobble and put your foot down quickly, your balance system needs practice.',
    },
    physicalSymptoms: [
      'Unsteadiness when standing on one leg',
      'Feeling off-balance when turning',
      'Holding onto furniture while walking indoors',
      'Fear of falling',
    ],
    howToImprove: [
      'Practice single-leg stands holding a sturdy chair',
      'Try heel-to-toe walking in a straight line',
      'Do gentle Tai Chi or balance exercises',
      'Keep home floors clear of trip hazards',
    ],
    refRange: '20 – 40 s',
    mean: '28 ± 8 s',
  },

  // --- SYMPTOMS domain ---
  pain_index: {
    title: 'Pain Index',
    category: 'Symptoms',
    tag: 'Pain Index',
    unit: '/10',
    importance: {
      whatItMeasures: 'Patient-reported pain intensity on a 0–10 scale.',
      whyItMatters: 'Pain is the primary driver of reduced mobility, sleep disturbance, and reduced quality of life in musculoskeletal conditions.',
      grade5Analogy: 'Pain is your body’s alarm bell. The louder it rings, the more your body is asking for rest, care, and attention.',
    },
    physicalSymptoms: [
      'Joint or muscle ache at rest or movement',
      'Stiffness that worsens after inactivity',
      'Sharp pain during specific motions',
      'Pain that interferes with sleep',
    ],
    howToImprove: [
      'Use prescribed pain medication as directed',
      'Apply heat or cold packs as advised',
      'Practice gentle range-of-motion within pain limits',
      'Pace activities — rest before pain becomes severe',
    ],
    refRange: '0 – 3 /10',
    mean: '2 ± 2 /10',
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