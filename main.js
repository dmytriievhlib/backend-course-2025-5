import { Command } from 'commander';
import http from 'http';
import fs from 'fs';
import fsPromises from 'fs/promises';
import path from 'path';
import superagent from 'superagent';

// --- Параметри командного рядка ---
const program = new Command();
program
  .requiredOption('-h, --host <host>', 'server host')
  .requiredOption('-p, --port <port>', 'server port')
  .requiredOption('-c, --cache <path>', 'cache directory path');
program.parse(process.argv);
const options = program.opts();

// --- Перевірка директорії кешу ---
if (!fs.existsSync(options.cache)) {
  fs.mkdirSync(options.cache, { recursive: true });
  console.log(`✅ Створено директорію кешу: ${options.cache}`);
}

const cacheDir = path.resolve(options.cache);

// --- Створення HTTP сервера ---
const server = http.createServer(async (req, res) => {
  const urlPath = req.url;
  const code = urlPath.startsWith('/') ? urlPath.slice(1) : urlPath;
  const filePath = path.join(cacheDir, `${code}.jpg`);

  console.log(`📥 ${req.method} ${req.url}`);

  try {
    if (req.method === 'GET') {
      try {
        // 1️⃣ Спроба прочитати з кешу
        const data = await fsPromises.readFile(filePath);
        res.writeHead(200, { 'Content-Type': 'image/jpeg' });
        res.end(data);
      } catch {
        // 2️⃣ Якщо немає — завантажуємо з http.cat
        try {
          console.log(`🌐 Завантаження з https://http.cat/${code}`);
          const response = await superagent.get(`https://http.cat/${code}`).buffer(true);
          const image = response.body;
          // Зберігаємо у кеш
          await fsPromises.writeFile(filePath, image);
          res.writeHead(200, { 'Content-Type': 'image/jpeg' });
          res.end(image);
        } catch {
          res.writeHead(404, { 'Content-Type': 'text/plain' });
          res.end('Not Found');
        }
      }

    } else if (req.method === 'PUT') {
      // 3️⃣ Збереження картинки у кеш вручну
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const body = Buffer.concat(chunks);
      await fsPromises.writeFile(filePath, body);
      res.writeHead(201, { 'Content-Type': 'text/plain' });
      res.end('Created');

    } else if (req.method === 'DELETE') {
      // 4️⃣ Видалення з кешу
      await fsPromises.unlink(filePath);
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      res.end('Deleted');

    } else {
      // 5️⃣ Заборонені методи
      res.writeHead(405, { 'Content-Type': 'text/plain' });
      res.end('Method Not Allowed');
    }

  } catch (err) {
    // Загальна обробка помилок
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('Internal Server Error');
    console.error(err);
  }
});

// --- Запуск сервера ---
server.listen(options.port, options.host, () => {
  console.log(`🚀 Сервер працює на http://${options.host}:${options.port}/`);
  console.log(`📂 Кеш-директорія: ${cacheDir}`);
});