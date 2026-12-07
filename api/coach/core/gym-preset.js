/* Upfront gym equipment preset ("AnFit Gym") shared by the API (/api/config), the Coach, and
 * the frontend. Defined here under api/coach/core/ so both the api image and the web build ship
 * it without changing either Dockerfile.
 */
export const GYM_PRESET_ID = 'anfit-gym';

export const ANFIT_GYM_PRESET = Object.freeze({
  id: GYM_PRESET_ID,
  name: 'AnFit Gym',
  // Reconstructed from AnFit Gym's 28 equipment photos & confirmed hardware:
  //   Barbell bench station, power rack w/ pull-up bar, Smith machine w/ adjustable bench,
  //   decline ab bench, preacher curl bench w/ EZ curl bar, Olympic straight bar & plates,
  //   dumbbells, kettlebells, medicine ball, stability balls, BOSU ball, functional trainer
  //   cable station, seated cable row, spin & recumbent bikes, elliptical trainers, treadmills.
  equipment: Object.freeze([
    'barbell',
    'olympic barbell',
    'ez barbell',
    'dumbbell',
    'kettlebell',
    'cable',
    'medicine ball',
    'stability ball',
    'bosu ball',
    'weight plate',
    'weighted',
    'stationary bike',
    'elliptical machine',
    'bench',
    'adjustable bench',
    'pull-up bar',
    'leverage machine',
    'sled machine',
    'smith machine',
    'assisted',
  ]),
  // Specific machine kinds verified from the photos and gym confirmation:
  //   IMG_9123 shoulder-press, IMG_9122/9085 lat-pulldown, IMG_9120 pec-deck,
  //   IMG_9113/9121 chest-press, IMG_9118/9105 seated-row, IMG_9112/9119 leg-press,
  //   IMG_9116 triceps-machine, IMG_9111 back-extension (GHD), IMG_9099 assisted-pullup,
  //   IMG_9106 smith, IMG_9101/9102 cardio (treadmills), plus leg-extension & leg-curl.
  machines: Object.freeze([
    'shoulder-press',
    'lat-pulldown',
    'pec-deck',
    'chest-press',
    'seated-row',
    'leg-press',
    'leg-extension',
    'leg-curl',
    'triceps-machine',
    'back-extension',
    'assisted-pullup',
    'smith',
    'cardio',
  ]),
  // Exercises inside matched generic buckets (cardio / stationary bike / assisted-none) that
  // require equipment AnFit Gym does not have (rowing machine, stepper, assault bike, bands).
  excludeIds: Object.freeze([
    '1161', // rowing (with rowing machine)
    '0938', // lever stepper
    '3893', // assault bike run
    '2140', // walk wave machine
    '4718', // band assisted chin up
    '2997', // band assisted pull up v. 3
    '3747', // assisted pistol squat with bed sheet
    '0018', // assisted standing triceps extension (with towel)
    '9980', // stick assisted standing shoulder flexion
    '9989', // stick assisted standing shoulder internal rotation
  ]),
  // Non-instrument / non-gym categories hidden in AnFit Gym mode (still in Global catalog).
  excludeCategories: Object.freeze([
    'stretching',
    'mobility',
    'yoga',
    'pilates',
    'rehab',
    'combat',
  ]),
});

const cleanStrList = (xs, max = 64) => (Array.isArray(xs)
  ? [...new Set(xs.map(x => String(x || '').trim()).filter(x => x && x.length <= 48))].slice(0, max)
  : []);

export function sanitizeGymPreset(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const id = String(raw.id || GYM_PRESET_ID).trim().slice(0, 48) || GYM_PRESET_ID;
  const name = String(raw.name || 'AnFit Gym').trim().slice(0, 40) || 'AnFit Gym';
  const equipment = cleanStrList(raw.equipment, 64);
  const machines = cleanStrList(raw.machines, 64);
  const excludeIds = cleanStrList(raw.excludeIds, 256);
  const excludeCategories = cleanStrList(raw.excludeCategories, 32);
  if (!equipment.length && !machines.length) return null;
  return { id, name, equipment, machines, excludeIds, excludeCategories };
}
