import { describe, expect, test } from 'vitest'
import { EXDB, EXIDX } from './exercises.js'
import { ANFIT_GYM_PRESET } from '../../../api/coach/core/gym-preset.js'
import { applyGymPreset, exAvailable, gymModeInfo, presetEquipmentList, switchCatalogMode } from './equipment.js'

describe('AnFit Gym preset & mode switching', () => {
  test('starts in Global catalog by default and filters accurately when switched to AnFit Gym', () => {
    const S = { equipProfiles: [], activeEquipId: null, equipFilterOn: false }
    applyGymPreset(S, ANFIT_GYM_PRESET)

    // Starts in Global catalog mode with AnFit Gym seeded as the ready profile.
    expect(S.equipFilterOn).toBe(false)
    expect(S.activeEquipId).toBe('anfit-gym')
    expect(gymModeInfo(S, { gym_preset: ANFIT_GYM_PRESET }).inGymMode).toBe(false)

    // Switch to AnFit Gym mode:
    switchCatalogMode(S, ANFIT_GYM_PRESET, 'gym')
    expect(S.equipFilterOn).toBe(true)
    expect(gymModeInfo(S, { gym_preset: ANFIT_GYM_PRESET }).inGymMode).toBe(true)

    // Confirmed available in AnFit Gym:
    expect(exAvailable(S, EXIDX['0739'])).toBe(true) // 45° leg press
    expect(exAvailable(S, EXIDX['0596'])).toBe(true) // lever chest press
    expect(exAvailable(S, EXIDX['3666'])).toBe(true) // walking on incline treadmill
    expect(exAvailable(S, EXIDX['2138'])).toBe(true) // stationary bike
    expect(exAvailable(S, EXIDX['0463'])).toBe(true) // front plank
    expect(exAvailable(S, EXIDX['0652'])).toBe(true) // pull-up
    expect(exAvailable(S, EXIDX['5107'])).toBe(true) // captains chair leg raise
    expect(exAvailable(S, EXIDX['5972'])).toBe(true) // ladder drill (agility ladder)

    const tricepsMachine = EXDB.find(e => e.mk === 'triceps-machine')
    const ezCurl = EXDB.find(e => e.eq === 'ez barbell' && e.cat === 'strength')
    const stability = EXDB.find(e => e.eq === 'stability ball' && e.cat === 'strength')
    const bosu = EXDB.find(e => e.eq === 'bosu ball' && e.cat === 'strength')
    expect(exAvailable(S, tricepsMachine)).toBe(true)
    expect(exAvailable(S, ezCurl)).toBe(true)
    expect(exAvailable(S, stability)).toBe(true)
    expect(exAvailable(S, bosu)).toBe(true)

    // Stretching, mobility, yoga, pilates, rehab, combat are hidden in AnFit Gym mode:
    for (const cat of ['stretching', 'mobility', 'yoga', 'pilates', 'rehab', 'combat']) {
      const sample = EXDB.find(e => e.cat === cat)
      expect(exAvailable(S, sample), `category ${cat} should be hidden`).toBe(false)
    }

    // Excluded machines & non-AnFit instruments:
    expect(exAvailable(S, EXDB.find(e => e.mk === 'leg-extension'))).toBe(false)
    expect(exAvailable(S, EXDB.find(e => e.mk === 'leg-curl'))).toBe(false)
    expect(exAvailable(S, EXDB.find(e => e.mk === 'hack-squat'))).toBe(false)
    expect(exAvailable(S, EXDB.find(e => e.eq === 'band'))).toBe(false)
    expect(exAvailable(S, EXIDX['1161'])).toBe(false) // rowing machine
    expect(exAvailable(S, EXIDX['0938'])).toBe(false) // lever stepper
    expect(exAvailable(S, EXIDX['3893'])).toBe(false) // assault bike

    // Switching back to Global catalog restores yoga/stretching & other machines:
    switchCatalogMode(S, ANFIT_GYM_PRESET, 'global')
    expect(exAvailable(S, EXDB.find(e => e.cat === 'yoga'))).toBe(true)
    expect(exAvailable(S, EXDB.find(e => e.mk === 'leg-extension'))).toBe(true)
  })

  test('preserves user inventories on preset updates and supports lock', () => {
    const S = { equipProfiles: [], activeEquipId: null, equipFilterOn: false }
    applyGymPreset(S, ANFIT_GYM_PRESET)
    S.equipProfiles[0].plates = { kg: { 20: 4, _ts: 100 } }

    switchCatalogMode(S, ANFIT_GYM_PRESET, 'gym')
    expect(S.equipFilterOn).toBe(true)
    switchCatalogMode(S, ANFIT_GYM_PRESET, 'global')
    expect(S.equipFilterOn).toBe(false)

    // Re-applying same preset leaves user choice untouched and keeps plates:
    expect(applyGymPreset(S, ANFIT_GYM_PRESET)).toBe(false)
    expect(S.equipFilterOn).toBe(false)
    expect(S.equipProfiles[0].plates.kg[20]).toBe(4)

    // Locked preset forces AnFit Gym mode on and refuses switching to global:
    const lockedPreset = { ...ANFIT_GYM_PRESET, locked: true }
    expect(applyGymPreset(S, lockedPreset)).toBe(true)
    expect(S.equipFilterOn).toBe(true)
    switchCatalogMode(S, lockedPreset, 'global')
    expect(S.equipFilterOn).toBe(true)

    // Revoking preset removes only the preset profile:
    S.equipProfiles.push({ id: 'home', name: 'Home', equipment: ['dumbbell'] })
    applyGymPreset(S, null)
    expect(S.equipProfiles.map(p => p.id)).toEqual(['home'])
    expect(S.activeEquipId).toBe('home')
  })

  test('presetEquipmentList narrows custom exercise equipment options', () => {
    const list = presetEquipmentList(ANFIT_GYM_PRESET)
    expect(list).toContain('body weight')
    expect(list).toContain('ez barbell')
    expect(list).toContain('kettlebell')
    expect(list).not.toContain('band')
    expect(list).not.toContain('trap bar')
  })
})
