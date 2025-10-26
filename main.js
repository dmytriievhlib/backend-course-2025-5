import { Command } from 'commander';
import http from 'http';
import fs from 'fs';
import path from 'path';

// --- Налаштування командних параметрів ---
const program = new Command();

program
  .requiredOption('-h, --host <host>', 'server host (наприклад, 127.0.0.1)')
  .requiredOption('-p, --port <port>', 'server port (наприклад, 3000)')
  .requiredOption('-c, --cache <path>', 'cache directory path');

program.parse(process.argv);
const options = program.opts();

// --- Перевірка існування директорії кешу ---
if (!fs.existsSync(options.cache)) {
  fs.mkdirSync(options.cache, { recursive: true });
  console.log(`✅ Створено директорію кешу: ${options.cache}`);
}

// --- Створення базового HTTP сервера ---
const server = http.createServer((req, res) => {
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/plain');
  res.end('Proxy server is running...');
});

// --- Запуск сервера ---
server.listen(options.port, options.host, () => {
  console.log(`🚀 Сервер запущено на http://${options.host}:${options.port}/`);
  console.log(`📂 Кеш-директорія: ${path.resolve(options.cache)}`);
});
