import { useStore } from '../store/useStore.js'
import { isFav, toggleFav } from '../lib/favourites.js'
import { t } from '../lib/i18n.js'
import { exerciseNameText } from '../lib/format.js'
import { nameIn } from '../lib/a11y-name.js'
import Icon from './Icon.jsx'

/**
 * Single-click star button shown on each exercise card/row so favourites can be managed inline
 * without opening the detail sheet.
 */
export function FavToggle({ ex }) {
  const fav = useStore(s => isFav(s.S, ex.id))
  const update = useStore(s => s.update)
  const label = fav ? t('Remove from favourites') : t('Add to favourites')
  return (
    <button
      type="button"
      className={'iconbtn ex-fav' + (fav ? ' on' : '')}
      aria-pressed={fav}
      aria-label={nameIn(exerciseNameText(ex), label)}
      title={label}
      onClick={ev => {
        ev.stopPropagation()
        update(s => { toggleFav(s, ex.id) })
      }}
    >
      <Icon name={fav ? 'starFill' : 'star'} />
    </button>
  )
}
