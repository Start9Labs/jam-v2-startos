import { readdir } from 'node:fs/promises'
import { commitmentHistoryExists } from '../fileModels/commitments.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { dataDir } from '../utils'

export const initCommitmentHistory = sdk.Action.withInput(
  // id
  'init-commitment-history',

  // metadata
  async ({ effects }) => ({
    name: i18n('Initialize Commitment History'),
    description: i18n(
      'Create the empty commitment history JoinMarket requires before a wallet can send a CoinJoin',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: null,
    visibility: (await commitmentHistoryExists.const(effects))
      ? { disabled: i18n('The commitment history already exists') }
      : 'enabled',
  }),

  sdk.InputSpec.of({
    unusedHistory: sdk.Value.acknowledgement({
      name: i18n(
        'I confirm that no wallet that will use this history has ever tried to send a CoinJoin.',
      ),
      footnote: i18n(
        'Even a failed CoinJoin can use a commitment. If any wallet has tried to send one, use Restore Commitment History instead. Starting empty can link CoinJoin attempts.',
      ),
    }),
  }),
  async () => null,

  // execution function
  async ({ effects }) => {
    const wallets = await readdir(sdk.volumes.main.subpath('data/wallets'), {
      withFileTypes: true,
    }).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error
      return []
    })
    const hasWallet = wallets.some(
      (file) => file.isFile() && file.name.endsWith('.jmdat'),
    )
    if (!hasWallet) {
      throw new Error(
        i18n(
          'Create or recover a wallet in Jam before initializing commitment history.',
        ),
      )
    }

    await sdk.SubContainer.withTemp(
      effects,
      { imageId: 'jam' },
      sdk.Mounts.of().mountVolume({
        volume: sdk.volumes.main,
        subpath: './data',
        mountpoint: dataDir,
        readonly: false,
      }),
      'init-commitment-history',
      (sub) =>
        sub.execFail(
          [
            '/opt/venv/bin/jm-taker',
            'init-commitment-history',
            '--data-dir',
            dataDir,
          ],
          { input: 'y\n' },
        ),
    )

    return {
      version: '1',
      title: i18n('Success'),
      message: i18n('An empty commitment history was created.'),
      result: null,
    }
  },
)
