import bcrypt from 'bcrypt';
import crypto from 'crypto';
import fp from 'fastify-plugin';
import db from '../db.js';

const SESSION_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours
const sessions = new Map();

function generateToken() {
  return crypto.randomBytes(32).toString('hex');
}

async function authPluginFn(fastify) {
  // Setup: create default password if none exists
  const existing = db.prepare('SELECT id FROM auth WHERE id = 1').get();
  if (!existing) {
    const defaultPassword = process.env.DEFAULT_PASSWORD || 'bossy123';
    const hash = await bcrypt.hash(defaultPassword, 10);
    db.prepare('INSERT INTO auth (id, password_hash) VALUES (1, ?)').run(hash);
  }

  // Login endpoint
  fastify.post('/api/auth/login', async (request, reply) => {
    const { password } = request.body || {};
    if (!password) {
      return reply.status(400).send({ error: 'Password is required' });
    }

    const row = db.prepare('SELECT password_hash FROM auth WHERE id = 1').get();
    const valid = await bcrypt.compare(password, row.password_hash);
    if (!valid) {
      return reply.status(401).send({ error: 'Invalid password' });
    }

    const token = generateToken();
    sessions.set(token, { expiresAt: Date.now() + SESSION_DURATION_MS });

    reply.setCookie('session', token, {
      path: '/',
      httpOnly: true,
      sameSite: 'strict',
      maxAge: SESSION_DURATION_MS / 1000,
      secure: process.env.NODE_ENV === 'production',
    });

    return { ok: true };
  });

  // Logout endpoint
  fastify.post('/api/auth/logout', async (request, reply) => {
    const token = request.cookies.session;
    if (token) sessions.delete(token);
    reply.clearCookie('session', { path: '/' });
    return { ok: true };
  });

  // Check session endpoint
  fastify.get('/api/auth/check', async (request, reply) => {
    const token = request.cookies.session;
    if (!token) return reply.status(401).send({ error: 'Not authenticated' });
    const session = sessions.get(token);
    if (!session || session.expiresAt < Date.now()) {
      sessions.delete(token);
      return reply.status(401).send({ error: 'Session expired' });
    }
    return { ok: true };
  });

  // Change password endpoint
  fastify.post('/api/auth/change-password', async (request, reply) => {
    const token = request.cookies.session;
    if (!isValidSession(token)) {
      return reply.status(401).send({ error: 'Not authenticated' });
    }

    const { currentPassword, newPassword } = request.body || {};
    if (!currentPassword || !newPassword) {
      return reply.status(400).send({ error: 'Both currentPassword and newPassword are required' });
    }
    if (newPassword.length < 6) {
      return reply.status(400).send({ error: 'New password must be at least 6 characters' });
    }

    const row = db.prepare('SELECT password_hash FROM auth WHERE id = 1').get();
    const valid = await bcrypt.compare(currentPassword, row.password_hash);
    if (!valid) {
      return reply.status(401).send({ error: 'Current password is incorrect' });
    }

    const hash = await bcrypt.hash(newPassword, 10);
    db.prepare('UPDATE auth SET password_hash = ? WHERE id = 1').run(hash);

    return { ok: true };
  });

  // Auth guard decorator
  fastify.decorate('authenticate', async (request, reply) => {
    const token = request.cookies.session;
    if (!isValidSession(token)) {
      return reply.status(401).send({ error: 'Not authenticated' });
    }
  });
}

function isValidSession(token) {
  if (!token) return false;
  const session = sessions.get(token);
  if (!session || session.expiresAt < Date.now()) {
    if (token) sessions.delete(token);
    return false;
  }
  return true;
}

export const authPlugin = fp(authPluginFn);
