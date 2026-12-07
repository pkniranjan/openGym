import { useStore } from '../store/useStore.js'
import { gymModeInfo, switchCatalogMode } from '../lib/equipment.js'
import { t } from '../lib/i18n.js'
import Icon from './Icon.jsx'
import { Segmented } from './ui.jsx'

// Switches between the instance's gym preset (e.g. AnFit Gym) and the full global catalogue.
// Only shown when the server enabled the gym preset for this user (or opened it to everyone).
export default function CatalogModeBar({ onModeChange, style }) {
  const S = useStore(s => s.S)
  const config = useStore(s => s.config)
  const update = useStore(s => s.update)
  const { available, preset, inGymMode, locked } = gymModeInfo(S, config)
  if (!available) return null

  if (locked) {
    return (
      <div className="small dim row" data-catalog-mode="locked" style={{ margin: '-2px 2px 10px', gap: 6, alignItems: 'center', ...style }}>
        <Icon name="house" style={{ fontSize: 'var(--fs-footnote)' }} />
        <span>{t('Showing {0} equipment only', preset.name)}</span>
      </div>
    )
  }

  return (
    <div data-catalog-mode={inGymMode ? 'gym' : 'global'} style={{ margin: '0 0 10px', ...style }}>
      <Segmented
        of={t('Catalog mode')}
        value={inGymMode ? 'gym' : 'global'}
        onChange={mode => {
          update(s => { switchCatalogMode(s, preset, mode) })
          onModeChange?.(mode)
        }}
        options={[
          { value: 'gym', icon: 'house', label: preset.name },
          { value: 'global', icon: 'globe', label: t('Global catalog') },
        ]}
      />
    </div>
  )
}
