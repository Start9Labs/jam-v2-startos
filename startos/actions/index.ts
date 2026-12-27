import { sdk } from '../sdk'
import { initCommitmentHistory } from './initCommitmentHistory'
import { restoreCommitmentHistory } from './restoreCommitmentHistory'
import { setPassword } from './setPassword'

export const actions = sdk.Actions.of()
  .addAction(setPassword)
  .addAction(initCommitmentHistory)
  .addAction(restoreCommitmentHistory)
