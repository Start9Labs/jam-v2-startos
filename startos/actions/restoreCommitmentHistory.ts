import { types as T } from '@start9labs/start-sdk'
import { randomUUID } from 'node:crypto'
import { lstat, mkdir, readFile, readdir, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { commitmentHistoryExists } from '../fileModels/commitments.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { commitmentHistoryUploadDir, dataDir } from '../utils'

const { InputSpec, Value } = sdk

const invalidHistory = 3
// Must outlive a prepared upload and its receipt.
const abandonedUploadAgeMs = 24 * 60 * 60 * 1000

const restoreScript = `
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from jmcore.paths import get_used_commitments_path
from jmcore.secure_files import create_private_file_exclusive
from taker.podle_manager import CommitmentHistoryError, PoDLEManager

contents = sys.stdin.buffer.read()
with TemporaryDirectory() as scratch:
    staged = Path(scratch)
    create_private_file_exclusive(get_used_commitments_path(staged), contents)
    try:
        PoDLEManager(staged)
    except CommitmentHistoryError:
        sys.exit(${invalidHistory})
create_private_file_exclusive(get_used_commitments_path(Path(sys.argv[1])), contents)
`

async function removeAbandonedUploads(directory: string) {
  const cutoff = Date.now() - abandonedUploadAgeMs
  for (const name of await readdir(directory)) {
    if (!name.endsWith('.json')) continue
    const path = join(directory, name)
    const file = await lstat(path).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error
      return null
    })
    if (file?.isFile() && file.mtimeMs < cutoff) await rm(path, { force: true })
  }
}

export const restoreCommitmentHistory = sdk.Action.withInput(
  // id
  'restore-commitment-history',

  // metadata
  async ({ effects }) => ({
    name: i18n('Restore Commitment History'),
    description: i18n(
      'Upload the commitments.json from the Jam or JoinMarket where your wallet sent CoinJoins, so it can keep sending them here',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: null,
    visibility: (await commitmentHistoryExists.const(effects))
      ? { disabled: i18n('The commitment history already exists') }
      : 'enabled',
  }),

  // form input specification
  async ({ effects }: { effects: T.Effects }) => {
    const directory = sdk.volumes.main.subpath(commitmentHistoryUploadDir)
    await mkdir(directory, { recursive: true, mode: 0o700 })
    await removeAbandonedUploads(directory)
    return InputSpec.of({
      history: Value.file({
        name: i18n('Commitment History File'),
        description: i18n(
          'The Instructions show how to copy this file from the old Jam.',
        ),
        uploadId: await sdk.prepareUpload(effects, {
          volume: 'main',
          path: `${commitmentHistoryUploadDir}/${randomUUID()}.json`,
          maxSize: 16 * 1024 * 1024,
          mode: 0o600,
        }),
        extensions: ['.json'],
        required: true,
      }),
      latestCopy: Value.acknowledgement({
        name: i18n(
          'I confirm this is the latest trusted history for these wallets, copied after stopping the old service. I will not send CoinJoins with them on the old service again.',
        ),
        footnote: i18n(
          'An attempt missing from this history could be linked to a new one. JoinMarket checks the file format, not which wallets it belongs to.',
        ),
      }),
    })
  },

  // pre-fill the input form
  async () => null,

  // execution function
  async ({ effects, input }) => {
    const path = sdk.volumes.main.subpath(input.history.path)
    try {
      const contents = await readFile(path)
      await sdk.SubContainer.withTemp(
        effects,
        { imageId: 'jam' },
        sdk.Mounts.of().mountVolume({
          volume: sdk.volumes.main,
          subpath: './data',
          mountpoint: dataDir,
          readonly: false,
        }),
        'restore-commitment-history',
        async (sub) => {
          const res = await sub.exec(
            ['/opt/venv/bin/python', '-c', restoreScript, dataDir],
            { input: contents },
          )
          if (res.exitCode === invalidHistory) {
            throw new Error(
              i18n(
                'That file is not a commitment history JoinMarket can use. Upload the commitments.json itself, unmodified.',
              ),
            )
          }
          res.throw()
        },
      )
    } finally {
      await rm(path, { force: true }).catch((error: unknown) => {
        console.error(error)
      })
    }

    return {
      version: '1',
      title: i18n('Success'),
      message: i18n(
        'Your commitment history was restored. Import your wallet in Jam if you have not already.',
      ),
      result: null,
    }
  },
)
