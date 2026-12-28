const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');

let pairingRequested = false;

async function start() {
    const { state, saveCreds } = await useMultiFileAuthState('auth3');

    const sock = makeWASocket({
        auth: state,
        logger: pino({ level: 'silent' })
    });

    sock.ev.on('creds.update', saveCreds);

    if (!sock.authState.creds.registered && !pairingRequested) {
        pairingRequested = true;
        setTimeout(async () => {
            try {
                const code = await sock.requestPairingCode("963985968570");
                console.log('=== YOUR PAIRING CODE ===');
                console.log(code);
                console.log('=== YOUR PAIRING CODE ===');
                console.log('Go to WhatsApp > Linked Devices > Link with phone number, and enter this code');
            } catch (e) {
                console.log('Pairing error:', e.message);
                pairingRequested = false;
            }
        }, 3000);
    }

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect } = update;
        if (connection === 'close') {
            const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
            console.log('Connection closed, reconnecting:', shouldReconnect);
            if (shouldReconnect) {
                setTimeout(() => start(), 10000);
            } else {
                console.log('Logged out,
