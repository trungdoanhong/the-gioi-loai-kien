// Chạy sau mỗi lần sửa app:  node tools-sw.mjs   để ghi lại danh sách tệp cho sw.js. Máy đã cài app chỉ tải lại những tệp đổi nội dung.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'; import { createHash } from 'node:crypto'; import { dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
process.chdir(dirname(fileURLToPath(import.meta.url)));
const dirs = ['css', 'fonts', 'icons', 'img', 'js', 'lib', 'tex', 'audio'], list = ['index.html', 'manifest.webmanifest', ...dirs.flatMap(d => readdirSync(d).filter(f => !/\.txt$/.test(f)).sort().map(f => `${d}/${f}`))];
const files = Object.fromEntries(list.map(f => [f, createHash('sha256').update(readFileSync(f)).digest('hex').slice(0, 10)]));
const s = readFileSync('sw.js', 'utf8'); writeFileSync('sw.js', s.replace(/\/\*FILES\*\/[\s\S]*?\/\*END\*\//, () => `/*FILES*/${JSON.stringify(files, null, 1)}/*END*/`)); console.log(list.length, 'tệp');
