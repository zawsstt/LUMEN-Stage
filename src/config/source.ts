// Vite resolves this module to the validated JSON data alone (see dev/presets.ts).
// Direct Node imports use factory values for deterministic offline tests.
import { defaults, lookDefaults, tierDefaults, schema, looks } from './schema.ts'

const { curve, ...state } = defaults
export const source = structuredClone({ defaults: state, looks: lookDefaults, tiers: tierDefaults, curve })

// Small, public controls for concertgoers, extracted at build time.
function limits({min,max,step}: typeof schema.volume) {return {min,max,step}}
export const viewer = {
  lightOffset: limits(schema.lightOffset), scenes:schema.cinema.labels,
  relays:schema.cinemaRoute.labels, lengths:schema.cinemaLength.labels,
  volume: limits(schema.volume), quality: schema.quality.choices, looks,
  patterns:schema.pattern.labels,
  photo: (['exposure','focus','grain'] as const).map(key => ({
    key,label:schema[key].label,range:limits(schema[key])
  }))
}
