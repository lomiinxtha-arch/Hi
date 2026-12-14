const {
    default: makeWASocket,
    useMultiFileAuthState,
    DisconnectReason,
    fetchLatestBaileysVersion
} = require('@whiskeysockets/baileys');

const pino = require('pino');
const readline = require('readline');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const question = (text) =>
    new Promise(resolve => rl.question(text, resolve));

const SECRET_PASSWORD = process.env.BOT_PASSWORD || 'SASKE@980';
const AUTH_FOLDER = 'auth_info_baileys';

async function startBot() {
    try {
        const { state, saveCreds } =
            await useMultiFileAuthState(AUTH_FOLDER);

        const { version } = await fetchLatestBaileysVersion();

        const sock = makeWASocket({
            version,
            logger: pino({ level: 'silent' }),
            auth: state,
            browser: ['KRIX BOT', 'Chrome', '1.0.0']
        });

        if (!sock.authState.creds.registered) {
            const number = await question(
                'Enter WhatsApp number (without +): '
            );

            const code = await sock.requestPairingCode(number);
            console.log('PAIRING CODE:', code);
        }

        sock.ev.on('creds.update', saveCreds);

        sock.ev.on('connection.update', async update => {
            const { connection, lastDisconnect } = update;

            if (connection === 'open') {
                console.log('SASKE BOT CONNECTED!');
                console.log('Use !password help');
            }

            if (connection === 'close') {
                const status =
                    lastDisconnect?.error?.output?.statusCode;

                if (status !== DisconnectReason.loggedOut) {
                    setTimeout(startBot, 5000);
                } else {
                    console.log('Logged out. Login again.');
                }
            }
        });

        sock.ev.on('messages.upsert', async ({ messages }) => {
            try {
                const msg = messages[0];

                if (!msg?.message || msg.key.fromMe) return;

                const from = msg.key.remoteJid;

                if (from === 'status@broadcast') return;

                const text =
                    msg.message.conversation ||
                    msg.message.extendedTextMessage?.text ||
                    '';

                if (!text.startsWith('!')) return;

                const [password, command, ...args] =
                    text.trim().split(/\s+/);

                if (password !== `!${SECRET_PASSWORD}`) return;

                switch (command?.toLowerCase()) {
                    case 'help':
                        await sock.sendMessage(from, {
                            text:
                                '👑 KRIX BOT\n\n' +
                                '!password help - Commands\n' +
                                '!password ping - Check bot\n' +
                                '!password announce <message> - Group announcement'
                        });
                        break;

                    case 'ping':
                        await sock.sendMessage(from, {
                            text: '🔥 SASKE BOT ONLINE!'
                        });
                        break;

                    case 'announce': {
                        const isGroup = from.endsWith('@g.us');

                        if (!isGroup) {
                            await sock.sendMessage(from, {
                                text: 'This command works in groups only.'
                            });
                            break;
                        }

                        const announcement = args.join(' ');

                        if (!announcement) {
                            await sock.sendMessage(from, {
                                text: 'Please provide an announcement.'
                            });
                            break;
                        }

                        const metadata = await sock.groupMetadata(from);
                        const sender = msg.key.participant;

                        const admin = metadata.participants.find(
                            p => p.id === sender
                        );

                        if (!admin || !['admin', 'superadmin'].includes(admin.admin)) {
                            await sock.sendMessage(from, {
                                text: 'Only group admins can announce.'
                            });
                            break;
                        }

                        await sock.sendMessage(from, {
                            text: `📢 GROUP ANNOUNCEMENT\n\n${announcement}`
                        });
                        break;
                    }

                    default:
                        await sock.sendMessage(from, {
                            text: 'Unknown command. Use !password help'
                        });
                }
            } catch (error) {
                console.log('Message error:', error.message);
            }
        });

    } catch (error) {
        console.log('Bot error:', error.message);
        setTimeout(startBot, 5000);
    }
}

startBot();
