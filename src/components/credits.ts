import type { Example, ExampleSource } from '../lookup/types.ts'

const EXAMPLE_SOURCES = {
  tatoeba: 'Tatoeba (CC BY 2.0 FR)',
  wiktionary: 'Wiktionary (CC BY-SA 4.0)',
} as const satisfies Record<ExampleSource, string>

export function creditFor({ source, machineTranslated }: Example): string {
  return `Example from ${EXAMPLE_SOURCES[source]}${machineTranslated ? ', machine-translated' : ''}`
}
