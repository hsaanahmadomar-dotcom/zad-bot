const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const pino = require('pino');

let pairingRequested = false;
let isConnected = false;

async function start() {
    const { version } = await fetchLatestBaileysVersion();
    const { state, saveCreds } = await useMultiFileAuthState('auth4');

    const sock = makeWASocket({
        version,
        auth: state,
        logger: pino({ level: 'silent' }),
        browser: ["Chrome", "Chrome", "120.0.0"],
        printQRInTerminal: false,
        connectTimeoutMs: 60000,
        keepAliveIntervalMs: 10000,
    });

    sock.ev.on('creds.update', saveCreds);

    // طلب الكود مرة وحدة بس
    if (!sock.authState.creds.registered && !pairingRequested) {
        pairingRequested = true;
        console.log('Waiting 5 seconds before requesting pairing code...');
        setTimeout(async () => {
            try {
                if (isConnected) return;
                const code = await sock.requestPairingCode("963985968570");
                console.log('=== YOUR PAIRING CODE ===');
                console.log(code);
                console.log('=== YOUR PAIRING CODE ===');
                console.log('Go to WhatsApp > Linked Devices > Link with phone number, and enter this code');
            } catch (e) {
                console.log('Pairing error:', e.message);
                // لا نرجع pairingRequested لـ false فورا، نستنى 15 ثانية
                setTimeout(() => { pairingRequested = false; }, 15000);
            }
        }, 5000);
    }

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect } = update;
        if (connection === 'close') {
            const statusCode = lastDisconnect?.error?.output?.statusCode;
            const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
            console.log('Connection closed. Code:', statusCode, 'Reconnect:', shouldReconnect);
            isConnected = false;
            if (shouldReconnect) {
                console.log('Reconnecting in 10 seconds...');
                setTimeout(() => start(), 10000);
            } else {
                console.log('Logged out, delete auth folder');
            }
        } else if (connection === 'open') {
            isConnected = true;
            console.log('✅ CONNECTED - Bot is online!');
        }
    });

    sock.ev.on('messages.upsert', async (m) => {
        try {
            const msg = m.messages[0];
            if (!msg.message || msg.key.fromMe) return;
            const from = msg.key.remoteJid;
            const text = msg.message.conversation || msg.message.extendedTextMessage?.text || '';
            console.log('Message:', text, 'from:', from);

            if (text.trim() === 'ping') {
                await sock.sendMessage(from, { text: 'pong 🚀 البوت شغال !!' });
            }
            if (text.trim() === 'زاد' || text.trim() === 'zad') {
                await sock.sendMessage(from, { text: 'أهلا فيك بزاد كله بغير ساساالو ' });
            }
        } catch (e) { console.log('Error:', e.message); }
    });
}

start();
console.log('Bot starting... waiting for pairing code...');
