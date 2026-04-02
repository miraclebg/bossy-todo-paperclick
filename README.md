# Bossy TODO

A simple, secure TODO list application with Telegram notifications.

## Features

- Full CRUD task management (title, description, priority, due date, status)
- Responsive UI built with React + Tailwind CSS
- Simple password authentication
- Telegram notifications when tasks are completed
- Docker deployment with nginx reverse proxy and Let's Encrypt SSL

## Quick Start (Development)

```bash
# Backend
cd backend
npm install
npm run dev   # Runs on http://localhost:3001

# Frontend (in another terminal)
cd frontend
npm install
npm run dev   # Runs on http://localhost:3000 (proxies API to :3001)
```

Default password: `bossy123`

## Production Deployment

```bash
# 1. Copy and configure environment
cp .env.example .env
# Edit .env with your password and domain

# 2. Start services
docker compose up -d

# 3. Obtain SSL certificate
docker compose run --rm certbot certonly --webroot -w /var/www/certbot -d your-domain.com

# 4. Uncomment the HTTPS server block in nginx.conf, update the domain

# 5. Restart nginx
docker compose restart nginx
```

## Tech Stack

- **Frontend:** React 19, Tailwind CSS, Vite
- **Backend:** Node.js, Fastify, better-sqlite3
- **Deployment:** Docker, nginx, Let's Encrypt (certbot)
