const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const qrcode = require('qrcode-terminal');
const pino = require('pino');
async function start() {
  const { state, saveCreds } = await useMultiFileAuthState('auth');
  const sock = makeWASocket({ auth: state, logger: pino({ level: 'silent' }), printQRInTerminal: true });
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', (u) => {
    const { connection, qr } = u;
    if (qr) { console.log('--- SCAN THIS QR ---'); qrcode.generate(qr, { small: true }); }
    if (connection === 'open') console.log('CONNECTED - البوت شغال');
    if (connection === 'close') start();
  });
  sock.ev.on('messages.upsert', async ({ messages }) => {
    const m = messages[0];
    if (!m.message || m.key.fromMe) return;
    const text = m.message.conversation || m.message.extendedTextMessage?.text || '';
    const jid = m.key.remoteJid;
    let reply = '';
    if (text.includes('مرحبا') || text.includes('هاي') || text.toLowerCase().includes('hello')) reply = 'أهلاً فيك 👋 كيف فيني ساعدك؟ اكتب: 1 للأسعار، 2 للعنوان، 3 للتواصل';
    else if (text.trim() === '1') reply = 'أسعارنا: حط هون أسعارك';
    else if (text.trim() === '2') reply = 'عنواننا: حط هون عنوانك';
    else if (text.trim() === '3') reply = 'للتواصل معنا مباشرة على هاد الرقم';
    else reply = 'وصلتني رسالتك، رح نرد عليك بأسرع وقت. اكتب 1 للأسعار، 2 للعنوان';
    await sock.sendMessage(jid, { text: reply });
  });
}
start();
