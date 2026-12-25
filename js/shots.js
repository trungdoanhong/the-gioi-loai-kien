// Ảnh nhỏ trên các nút: món ăn, thiên địch, kiến nhà và các loài kiến. Tất cả nằm chung một tấm img/shots.webp, chụp sẵn từ chính các mô hình 3D trong app.
// Đổi hình một món hay thêm loài mới thì mở tools-shots.html để chụp lại cả tấm.
import { FOODS } from './data.js';
import { FOES } from './foes.js';
import { SPECIES } from './species.js';

export const ORDER = [...FOODS.map(f => f.id), ...FOES.map(f => f.id), 'k_worker', 'k_soldier', ...SPECIES.map(s => s.id)], COLS = 8, ROWS = Math.ceil(ORDER.length / COLS);
export const hasShot = id => ORDER.includes(id);
export function shot(id) { const i = ORDER.indexOf(id), d = document.createElement('i'); d.className = 'shot'; d.style.backgroundPosition = `${i % COLS / (COLS - 1) * 100}% ${Math.floor(i / COLS) / (ROWS - 1) * 100}%`; return d; }
