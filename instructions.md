# Jam

Jam runs CoinJoins against a live market of other traders. Your wallet seed is created inside Jam and is the only way to recover your funds — write it down when Jam shows it to you.

## Documentation

- [Start9 Bitcoin Guides](https://docs.start9.com/bitcoin-guides/) — Bitcoin wallets on StartOS, and archival versus pruned nodes.
- [Jam documentation](https://jamdocs.org/) — the upstream user guide, including the FAQ and a walkthrough of the sending and earning flows.

## What you get on StartOS

- A **Web UI** for JoinMarket: create a wallet, send collaborative transactions, and earn by offering liquidity to other traders.
- Tor runs inside Jam, so there is nothing separate to install or configure for market connectivity.
- Your wallet files, fidelity bonds, and transaction history live on this server and are covered by StartOS backups.

## Getting set up

1. **Install Bitcoin first.** Jam reads the blockchain and broadcasts transactions through it, and will not start until Bitcoin is installed and running.
2. **Leave Bitcoin archival with its wallet enabled.** Jam uses Bitcoin's wallet and scans the whole chain when it imports one, which a pruned node cannot serve. StartOS will prompt you to turn pruning off or enable Bitcoin's wallet if needed — expect to need roughly 1 TB of free disk for the Bitcoin node.
3. **Run the Create Password task.** StartOS asks you for this before Jam will start. It generates the password for the Jam web interface and shows it to you once — copy it somewhere safe. Jam connects to Bitcoin on its own, so there are no RPC credentials to set up.
4. **Open the Web UI** and log in with the username `jam` and the password from step 3.
5. **Create or recover a wallet.** Jam will show you a seed phrase — write it down and store it offline. For a recovered wallet, check [commitment history](#commitment-history) before sending a collaborative transaction.

After the wallet is created, Jam imports it into Bitcoin and rescans the chain. This can take anywhere from minutes to several hours before your balance appears; the interface will tell you it is rescanning.

## Coming from the old Jam

Jam 2.0 cannot open the old Jam's wallet. The seed phrase recovers access to your funds, but not the commitment history of past CoinJoin attempts. Restore a trusted history **before generating a wallet** in Jam 2.0. The history Jam creates for a generated wallet does not authorize a different recovered wallet.

1. **Get your seed phrase.** In the old Jam, open Settings and choose **Show seed phrase**. Without it the wallet cannot be brought over.
2. **Stop the old Jam.** Wait until StartOS reports it stopped, then copy its commitment history. This needs [SSH access](https://docs.start9.com/start-os/ssh.html). In a shell on your computer, use the command for the old server's StartOS version and replace `SERVER-HOSTNAME` with its address. The commands create a private local file and refuse to overwrite an existing copy.

   StartOS 0.4:

   ```sh
   (umask 077; set -C; ssh start9@SERVER-HOSTNAME sudo cat /media/startos/data/package-data/volumes/jam/data/jam/cmtdata/commitments.json > commitments.json)
   ```

   StartOS 0.3.5.1:

   ```sh
   (umask 077; set -C; ssh start9@SERVER-HOSTNAME sudo cat /embassy-data/package-data/volumes/jam/data/jam/cmtdata/commitments.json > commitments.json)
   ```

   If the command fails, retry in a new local directory and leave earlier copies intact. Do not upload an empty or incomplete file. A missing source file does not prove the wallet was unused. If the wallet has ever attempted a CoinJoin, recover its trusted history before sending another one.

3. **Set Jam 2.0 up** as described above.
4. **If you copied a history,** run **Restore Commitment History** on the Jam service page and upload `commitments.json`.
5. **In the Web UI, choose Import existing wallet** and enter the seed phrase. Under the import options, a lower **Rescan height** searches further back for your funds; the older the wallet, the lower it needs to be.
6. **If no history was restored and you know the wallet has never tried to send a CoinJoin anywhere,** run **Initialize Commitment History**.
7. **Wait for the rescan, then confirm your balance.** Back up the old Jam before you remove it.

## Using Jam

### Web interface

Logging in lands you on your wallet. From here you can send a collaborative transaction, receive to a fresh address, and move funds between jars.

### Earning

The **Earn** tab offers your coins as liquidity to other traders and pays you a fee when someone uses them. Jam publishes an onion service over its own Tor daemon so other participants can reach you; leaving the service running is what keeps you earning.

### Sending

The **Send** tab performs a collaborative transaction. You choose the number of counterparties and the amount, and Jam pays them a small fee to join your transaction and break the link to your coins' history.

### Commitment history

Sending a CoinJoin or running a scheduled sweep requires a valid commitment history. Earning, receiving, and ordinary sends do not need it.

- **First wallet created on a fresh install:** Jam normally sets up the history itself.
- **Missing history for wallets that have never tried to send a CoinJoin:** After creating or recovering the wallet in Jam, open **Initialize Commitment History** on the StartOS service page. Confirm that none of the wallets that will use the record has tried to send a CoinJoin. This works on an existing installation without deleting wallet data.
- **Missing or damaged history for a previously used wallet:** Run **Restore Commitment History** and upload its `commitments.json`. The steps for the old Jam are in [Coming from the old Jam](#coming-from-the-old-jam); any other JoinMarket keeps the file in `cmtdata` inside its data directory. A damaged history already in Jam 2.0 cannot be replaced this way. Even a failed attempt can use a commitment. Starting empty can link earlier attempts to new ones, and the seed cannot restore that record. See [JoinMarket's recovery guidance](https://github.com/joinmarket-ng/joinmarket-ng/blob/0.45.0/taker/README.md#commitment-history-and-recovery).

History automatically created for a generated wallet is only for wallets generated in that data directory. If it does not authorize your recovered wallet, follow the recovery guidance rather than replacing the current history. Reinstalling Jam does not recover a wallet's history.

### Web interface password

- **Create Password / Reset Password** — generates a new password for the web interface and shows it to you. Run it if you lose the password or want to rotate it. Resetting asks you to confirm first, because the old password stops working and Jam restarts.

## Limitations

- **This is beta software.** Jam 2.0 and its JoinMarket backend are both new and under active development. Do not put more into it than you are willing to lose.
- **This does not upgrade an older Jam install.** Jam 2.0 uses a different backend with an incompatible wallet format, so it installs alongside the old one rather than replacing it. See [Coming from the old Jam](#coming-from-the-old-jam).
