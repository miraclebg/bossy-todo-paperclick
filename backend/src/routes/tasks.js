import db from '../db.js';

export async function taskRoutes(fastify) {
  // All task routes require authentication
  fastify.addHook('onRequest', fastify.authenticate);

  // List tasks with optional filtering and sorting
  fastify.get('/api/tasks', async (request) => {
    const { status, priority, sort = 'created_at', order = 'desc', q } = request.query;

    const conditions = [];
    const params = [];

    if (status) {
      conditions.push('status = ?');
      params.push(status);
    }
    if (priority) {
      conditions.push('priority = ?');
      params.push(priority);
    }
    if (q) {
      conditions.push('(title LIKE ? OR description LIKE ?)');
      params.push(`%${q}%`, `%${q}%`);
    }

    const allowedSorts = ['created_at', 'updated_at', 'due_date', 'priority', 'status', 'title'];
    const sortCol = allowedSorts.includes(sort) ? sort : 'created_at';
    const sortOrder = order === 'asc' ? 'ASC' : 'DESC';

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `SELECT * FROM tasks ${where} ORDER BY ${sortCol} ${sortOrder}`;

    return db.prepare(sql).all(...params);
  });

  // Get single task
  fastify.get('/api/tasks/:id', async (request, reply) => {
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(request.params.id);
    if (!task) return reply.status(404).send({ error: 'Task not found' });
    return task;
  });

  // Create task
  fastify.post('/api/tasks', async (request, reply) => {
    const { title, description, priority, due_date } = request.body || {};

    if (!title || !title.trim()) {
      return reply.status(400).send({ error: 'Title is required' });
    }

    const result = db.prepare(
      `INSERT INTO tasks (title, description, priority, due_date)
       VALUES (?, ?, ?, ?)`
    ).run(
      title.trim(),
      (description || '').trim(),
      priority || 'medium',
      due_date || null
    );

    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(result.lastInsertRowid);
    return reply.status(201).send(task);
  });

  // Update task
  fastify.put('/api/tasks/:id', async (request, reply) => {
    const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(request.params.id);
    if (!existing) return reply.status(404).send({ error: 'Task not found' });

    const { title, description, status, priority, due_date } = request.body || {};

    // Determine completed_at
    let completed_at = existing.completed_at;
    if (status === 'done' && existing.status !== 'done') {
      completed_at = new Date().toISOString();
    } else if (status && status !== 'done') {
      completed_at = null;
    }

    db.prepare(
      `UPDATE tasks SET
        title = ?,
        description = ?,
        status = ?,
        priority = ?,
        due_date = ?,
        completed_at = ?,
        updated_at = datetime('now')
      WHERE id = ?`
    ).run(
      title !== undefined ? title.trim() : existing.title,
      description !== undefined ? description.trim() : existing.description,
      status || existing.status,
      priority || existing.priority,
      due_date !== undefined ? due_date : existing.due_date,
      completed_at,
      request.params.id
    );

    const updated = db.prepare('SELECT * FROM tasks WHERE id = ?').get(request.params.id);

    // If task was just marked done, send Telegram notification
    if (status === 'done' && existing.status !== 'done') {
      sendTelegramNotification(updated).catch(() => {});
    }

    return updated;
  });

  // Delete task
  fastify.delete('/api/tasks/:id', async (request, reply) => {
    const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(request.params.id);
    if (!existing) return reply.status(404).send({ error: 'Task not found' });

    db.prepare('DELETE FROM tasks WHERE id = ?').run(request.params.id);
    return { ok: true };
  });
}

async function sendTelegramNotification(task) {
  const botToken = db.prepare("SELECT value FROM settings WHERE key = 'telegram_bot_token'").get();
  const chatId = db.prepare("SELECT value FROM settings WHERE key = 'telegram_chat_id'").get();

  if (!botToken?.value || !chatId?.value) return;

  const appUrl = db.prepare("SELECT value FROM settings WHERE key = 'app_url'").get();
  const baseUrl = appUrl?.value || 'http://localhost:3000';

  const message = `Task completed: *${escapeMarkdown(task.title)}*\nCompleted at: ${task.completed_at}\n[View task](${baseUrl})`;

  const url = `https://api.telegram.org/bot${botToken.value}/sendMessage`;
  await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId.value,
      text: message,
      parse_mode: 'Markdown',
    }),
  });
}

function escapeMarkdown(text) {
  return text.replace(/[_*[\]()~`>#+\-=|{}.!]/g, '\\$&');
}
