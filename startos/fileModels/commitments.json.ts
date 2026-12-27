import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'

/** A zero-byte history is present and must not be initialized. */
export const commitmentHistoryExists = FileHelper.string(
  { base: sdk.volumes.main, subpath: './data/cmtdata/commitments.json' },
  z.literal(true),
  {
    onRead: () => true,
    onWrite: () => {
      throw new Error('Only JoinMarket writes commitment history')
    },
  },
).read()
