import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '2.0.0-beta.4:3',
  releaseNotes: {
    en_US: 'Jam V2 now stops in seconds.',
    es_ES: 'Jam V2 ahora se detiene en segundos.',
    de_DE: 'Jam V2 stoppt jetzt innerhalb von Sekunden.',
    pl_PL: 'Jam V2 zatrzymuje się teraz w kilka sekund.',
    fr_FR: 'Jam V2 s’arrête désormais en quelques secondes.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
