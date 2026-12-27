import { sdk } from './sdk'
import { commitmentHistoryUploadDir } from './utils'

// `tor` is excluded deliberately — it holds only the consensus cache.
export const { createBackup, restoreInit } = sdk.setupBackups(async () =>
  sdk.Backups.ofVolumes().addVolume('main', {
    options: { delete: true, exclude: [`/${commitmentHistoryUploadDir}/`] },
  }),
)
