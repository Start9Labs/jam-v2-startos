import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '2.0.0-beta.4:2',
  releaseNotes: {
    en_US: 'Fixed a hang that could keep Jam V2 from starting or stopping.',
    es_ES:
      'Se corrigió un bloqueo que podía impedir el inicio o la detención de Jam V2.',
    de_DE:
      'Behebt einen Fehler, durch den Jam V2 beim Starten oder Stoppen hängen bleiben konnte.',
    pl_PL:
      'Naprawiono błąd, który mógł powodować zawieszanie się Jam V2 podczas uruchamiania lub zatrzymywania.',
    fr_FR:
      'Correction d’un blocage qui pouvait empêcher le démarrage ou l’arrêt de Jam V2.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
