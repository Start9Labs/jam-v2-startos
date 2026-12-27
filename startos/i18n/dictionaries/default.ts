export const DEFAULT_LANG = 'en_US'

const dict = {
  // main.ts
  'Starting Jam!': 0,
  'Jam is not set up yet': 1,
  'Web Interface': 2,
  'The web interface is ready': 3,
  'The web interface is not ready': 4,
  'JoinMarket Daemon': 5,
  'The JoinMarket daemon is ready': 6,
  'The JoinMarket daemon is not ready': 19,

  // interfaces.ts
  'Web UI': 7,
  'The web interface of Jam': 8,

  // actions/setPassword.ts
  'Create Password': 9,
  'Reset Password': 10,
  'Create your Jam password': 11,
  'Reset your Jam password': 12,
  Success: 13,
  'Your Jam password has been set. Use the credentials below to log in.': 14,
  Username: 15,
  Password: 16,
  'This replaces your Jam password with a new random one. The current password stops working, and Jam restarts if it is running.': 20,

  // actions/initCommitmentHistory.ts
  'Initialize Commitment History': 21,
  'Create the empty commitment history JoinMarket requires before a wallet can send a CoinJoin': 22,
  'Even a failed CoinJoin can use a commitment. If any wallet has tried to send one, use Restore Commitment History instead. Starting empty can link CoinJoin attempts.': 23,
  'The commitment history already exists': 24,
  'An empty commitment history was created.': 25,
  'Create or recover a wallet in Jam before initializing commitment history.': 26,
  'I confirm that no wallet that will use this history has ever tried to send a CoinJoin.': 27,

  // actions/restoreCommitmentHistory.ts
  'Restore Commitment History': 28,
  'Upload the commitments.json from the Jam or JoinMarket where your wallet sent CoinJoins, so it can keep sending them here': 29,
  'Commitment History File': 30,
  'The Instructions show how to copy this file from the old Jam.': 31,
  'I confirm this is the latest trusted history for these wallets, copied after stopping the old service. I will not send CoinJoins with them on the old service again.': 32,
  'An attempt missing from this history could be linked to a new one. JoinMarket checks the file format, not which wallets it belongs to.': 33,
  'That file is not a commitment history JoinMarket can use. Upload the commitments.json itself, unmodified.': 34,
  'Your commitment history was restored. Import your wallet in Jam if you have not already.': 35,

  // dependencies.ts
  'Jam requires an archival Bitcoin node with its wallet enabled': 18,
} as const

/**
 * Plumbing. DO NOT EDIT.
 */
export type I18nKey = keyof typeof dict
export type LangDict = Record<(typeof dict)[I18nKey], string>
export default dict
