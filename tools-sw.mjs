// Chạy sau mỗi lần sửa app:  node tools-sw.mjs   để ghi lại danh sách tệp cho sw.js. Máy đã cài app chỉ tải lại những tệp đổi nội dung.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'; import { createHash } from 'node:crypto'; import { dirname, posix } from 'node:path'; import { fileURLToPath } from 'node:url';
process.chdir(dirname(fileURLToPath(import.meta.url)));
// Các tệp js mà main.js kéo theo: ghi vào index.html để trình duyệt xin cùng một lượt.
const js = new Set(), walk = f => { if (js.has(f)) return; js.add(f); for (const [, m] of readFileSync(f, 'utf8').matchAll(/(?:^|;|\n)\s*(?:import|export)[^;'"]*?(?:from)?\s*['"](\.[^'"]+)['"]/g)) walk(posix.join(posix.dirname(f), m)); }; walk('js/main.js'); walk('lib/three.core.min.js');
const page = readFileSync('index.html', 'utf8'); writeFileSync('index.html', page.replace(/<!--JS-->[\s\S]*?<!--\/JS-->/, () => `<!--JS-->${[...js].sort((a, b) => (b.startsWith('lib') - a.startsWith('lib')) || a.localeCompare(b)).map(f => `<link rel="modulepreload" href="${f}">`).join('')}<!--/JS-->`));
// Tệp giọng đọc cũ còn để lại cho máy đang mở bản cũ thì không ghi vào danh sách: chỉ lấy những tệp mà voice-index.json gọi tên.
const voice = Object.values(JSON.parse(readFileSync('audio/voice-index.json', 'utf8')).files);
const dirs = ['css', 'fonts', 'icons', 'img', 'js', 'lib', 'tex', 'audio'], list = ['index.html', 'manifest.webmanifest', ...dirs.flatMap(d => readdirSync(d).filter(f => !/\.txt$/.test(f) && (!/^voice-.*mp3$/.test(f) || voice.includes(f))).sort().map(f => `${d}/${f}`))];
// Tệp giọng đọc thì ghi thêm số byte và mã của từng mảnh 256 KB, để máy tải và cất theo mảnh. C phải bằng C trong sw.js và js/voices.js.
const C = 262144, code = b => createHash('sha256').update(b).digest('hex').slice(0, 10), split = b => Array.from({ length: Math.ceil(b.length / C) }, (_, i) => code(b.subarray(i * C, (i + 1) * C)));
const files = Object.fromEntries(list.map(f => { const b = readFileSync(f), v = voice.includes(f.slice(6)) && f.startsWith('audio/'); return [f, [code(b), Math.ceil(b.length / 1024), ...(v ? [b.length, split(b)] : [])]]; }));
const s = readFileSync('sw.js', 'utf8'); writeFileSync('sw.js', s.replace(/\/\*FILES\*\/[\s\S]*?\/\*END\*\//, () => `/*FILES*/{\n${list.map(f => ` ${JSON.stringify(f)}: ${JSON.stringify(files[f])}`).join(',\n')}\n}/*END*/`)); console.log(list.length, 'tệp');
