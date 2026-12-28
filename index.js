const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');
const qrcode = require('qrcode-terminal');
const fs = require('fs');

async function start() {
    const { state, saveCreds } = await useMultiFileAuthState('auth2');

    const sock = makeWASocket({
        auth: state,
        logger: pino({ level: 'silent' })
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect, qr } = update;
        if (qr) {
            console.log('=== SCAN THIS QR ===');
            qrcode.generate(qr, { small: true });
            console.log('=== SCAN THIS QR ===');
        }
        if (connection === 'close') {
            const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
            console.log('Connection closed, reconnecting:', shouldReconnect);
            if (shouldReconnect) start();
        } else if (connection === 'open') {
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

            if (text.trim() === '!ping') {
                await sock.sendMessage(from, { text: 'pong 🏓 البوت شغال!' });
            }
            if (text.trim() === '!زاد' || text.trim() === '!zad') {
                await sock.sendMessage(from, { text: 'أهلا فيك بزاد 🌿 كيف بقدر ساعدك؟' });
            }
        } catch (e) { console.log('Error:', e.message); }
    });
}

start();
console.log('Bot starting... waiting for QR...');
