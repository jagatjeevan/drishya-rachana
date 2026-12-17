import { Icon } from '../../components/Icon'
import {
  canTransition,
  CROSSFADE_DURATION_SECONDS,
  getMediaDuration,
  TRANSITION_DURATION_SECONDS,
  type MediaItem,
  type TransitionType,
} from './timeline'

type TransitionControlProps = {
  item: MediaItem
  previousItem: MediaItem
  onChange: (id: number, transition: TransitionType) => void
}

export function TransitionControl({ item, previousItem, onChange }: TransitionControlProps) {
  const transitionAvailable = canTransition(previousItem, item)
  const durationsReady = getMediaDuration(previousItem) !== null && getMediaDuration(item) !== null
  const hint = durationsReady
    ? 'Both clips need at least 1 second after trimming.'
    : 'Clip durations are still loading.'

  return (
    <div className="transition-control">
      <Icon name="layers" />
      <select
        aria-label={`Transition into ${item.file.name}`}
        value={item.transitionBefore}
        onChange={(event) => {
          const value = event.currentTarget.value
          if (
            value === 'cut' ||
            value === 'crossfade' ||
            value === 'fade-black' ||
            value === 'wipe' ||
            value === 'slide' ||
            value === 'zoom'
          ) {
            onChange(item.id, value)
          }
        }}
      >
        <option value="cut">Cut</option>
        <option value="crossfade" disabled={!transitionAvailable}>
          Crossfade · {CROSSFADE_DURATION_SECONDS.toFixed(1)} s
        </option>
        <option value="fade-black" disabled={!transitionAvailable}>
          Fade to black · {TRANSITION_DURATION_SECONDS.toFixed(1)} s
        </option>
        <option value="wipe" disabled={!transitionAvailable}>
          Wipe · {TRANSITION_DURATION_SECONDS.toFixed(1)} s
        </option>
        <option value="slide" disabled={!transitionAvailable}>
          Slide · {TRANSITION_DURATION_SECONDS.toFixed(1)} s
        </option>
        <option value="zoom" disabled={!transitionAvailable}>
          Zoom · {TRANSITION_DURATION_SECONDS.toFixed(1)} s
        </option>
      </select>
      {!transitionAvailable && <span className="transition-hint">{hint}</span>}
    </div>
  )
}
