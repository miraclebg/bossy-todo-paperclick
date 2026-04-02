import db from '../db.js';

export async function settingsRoutes(fastify) {
  fastify.addHook('onRequest', fastify.authenticate);

  // Get Telegram settings
  fastify.get('/api/settings/telegram', async () => {
    const botToken = db.prepare("SELECT value FROM settings WHERE key = 'telegram_bot_token'").get();
    const chatId = db.prepare("SELECT value FROM settings WHERE key = 'telegram_chat_id'").get();
    const appUrl = db.prepare("SELECT value FROM settings WHERE key = 'app_url'").get();

    return {
      telegram_bot_token: botToken?.value || '',
      telegram_chat_id: chatId?.value || '',
      app_url: appUrl?.value || '',
    };
  });

  // Save Telegram settings
  fastify.put('/api/settings/telegram', async (request, reply) => {
    const { telegram_bot_token, telegram_chat_id, app_url } = request.body || {};

    const upsert = db.prepare(
      `INSERT INTO settings (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`
    );

    const saveMany = db.transaction((items) => {
      for (const [key, value] of items) {
        upsert.run(key, value || '');
      }
    });

    saveMany([
      ['telegram_bot_token', telegram_bot_token],
      ['telegram_chat_id', telegram_chat_id],
      ['app_url', app_url],
    ]);

    return { ok: true };
  });

  // Test Telegram connection
  fastify.post('/api/settings/telegram/test', async (request, reply) => {
    const { telegram_bot_token, telegram_chat_id } = request.body || {};

    if (!telegram_bot_token || !telegram_chat_id) {
      return reply.status(400).send({ error: 'Bot token and chat ID are required' });
    }

    const url = `https://api.telegram.org/bot${telegram_bot_token}/sendMessage`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: telegram_chat_id,
        text: 'Bossy TODO: Test notification - connection successful!',
      }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      return reply.status(400).send({
        error: 'Telegram API error',
        details: body.description || 'Unknown error',
      });
    }

    return { ok: true };
  });
}
