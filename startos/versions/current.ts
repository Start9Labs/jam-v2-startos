import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '2.0.0-beta.5:0',
  releaseNotes: {
    en_US:
      'Updates Jam to 2.0.0-beta.5 with JoinMarket NG 0.45.0. If a CoinJoin fails because the commitment history is missing, run Initialize Commitment History for a wallet that has never tried to send one, or Restore Commitment History for a wallet that has.',
    es_ES:
      'Actualiza Jam a 2.0.0-beta.5 con JoinMarket NG 0.45.0. Si un CoinJoin falla porque falta el historial de compromisos, ejecuta Inicializar el historial de compromisos si el monedero nunca ha intentado enviar uno, o Restaurar el historial de compromisos si ya lo ha intentado.',
    de_DE:
      'Aktualisiert Jam auf 2.0.0-beta.5 mit JoinMarket NG 0.45.0. Wenn ein CoinJoin wegen fehlendem Commitment-Verlauf fehlschlägt, führe „Commitment-Verlauf initialisieren“ aus, falls die Wallet noch nie einen zu senden versucht hat, andernfalls „Commitment-Verlauf wiederherstellen“.',
    pl_PL:
      'Aktualizuje Jam do 2.0.0-beta.5 z JoinMarket NG 0.45.0. Jeśli CoinJoin nie powiedzie się z powodu braku historii zobowiązań, uruchom „Zainicjuj historię zobowiązań” dla portfela, który nigdy nie próbował go wysłać, albo „Przywróć historię zobowiązań” dla portfela, który już próbował.',
    fr_FR:
      'Met à jour Jam vers 2.0.0-beta.5 avec JoinMarket NG 0.45.0. Si un CoinJoin échoue parce que l’historique des engagements est manquant, exécutez « Initialiser l’historique des engagements » pour un portefeuille qui n’a jamais tenté d’en envoyer, ou « Restaurer l’historique des engagements » dans le cas contraire.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
