require('dotenv').config();
const { chat } = require('./src/services/chatService');
(async () => {
  try {
    const r = await chat({ userId: 'probe-user-123', message: 'Hello', language: 'english' });
    console.log('OK:', r.reply);
  } catch (e) {
    console.log('ERR code:', e.code, 'status:', e.status);
    console.log('ERR msg:', e && e.message);
    console.log('ERR name:', e && e.name);
    if (e && e.stack) console.log('STACK:', e.stack);
  }
  process.exit(0);
})();
