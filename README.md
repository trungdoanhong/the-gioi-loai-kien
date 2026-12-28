# Thế giới loài kiến

Bể nuôi kiến 3D cho bé khoảng 5 tuổi. Bé cho kiến ăn, nhìn vào trong tổ, xem kiến làm gì khi nắng, mưa, gió, lạnh, xem các loài kiến và thiên địch của kiến, rồi học chữ cái, nối vần, thanh điệu, tập đọc và hát bằng tiếng Việt và tiếng Anh.

**Mở app:** https://trungdoanhong.github.io/the-gioi-loai-kien/

## Cài lên máy

- **Android:** mở link bằng Chrome, chạm nút ba chấm, chọn “Thêm vào màn hình chính”, rồi chọn Cài đặt.
- **iPhone, iPad:** mở link bằng Safari, chạm nút Chia sẻ, chọn “Thêm vào MH chính”, rồi chạm Thêm.

Lần đầu mở cần có mạng. Khu vườn hiện ra sau vài giây là bé chơi được, app tự tải thêm khoảng 18 MB phía sau. Tải xong thì app chạy được cả khi không có mạng (xem trong Góc bố mẹ). Khi có bản mới, app tự lấy về ở lần mở có mạng tiếp theo.

## Chạy thử trên máy tính

```
python -m http.server 8080
```

Rồi mở http://localhost:8080. Mở thẳng `index.html` sẽ không chạy, vì trình duyệt chặn mã nạp từ ổ đĩa.

## Sửa app

App viết bằng JavaScript thuần, không cần bước đóng gói. Sau mỗi lần sửa, chạy `node tools-sw.mjs` rồi mới đẩy lên. Lệnh này ghi mã của từng tệp vào `sw.js`, để máy đã cài app tải đúng những tệp vừa đổi, và ghi danh sách mã nguồn cần xin sớm vào `index.html`.

Đổi hình của món ăn, thiên địch hay loài kiến thì chụp lại bảng ảnh nhỏ: mở `tools-shots.html` trên máy tính, tải ảnh về rồi chép đè lên `img/shots.webp`.

Đổi giọng đọc thì lưu thành tệp tên mới (ví dụ `audio/voice-vi-3.mp3`), ghi tên đó vào mục `files` trong `audio/voice-index.json`, và để tệp cũ lại trên web khoảng một tuần. Nhờ vậy máy đang mở bản cũ không bị mất tiếng giữa chừng.

| Tệp | Nội dung |
| --- | --- |
| `js/data.js`, `js/rimes.js` | chữ, vần, truyện, bài hát, món ăn |
| `js/species.js` | các loài kiến |
| `js/foes.js` | thiên địch của kiến |
| `js/tale.js` | lời kể khi thiên địch xuất hiện và lời kể về thời tiết, thẻ ghi chú và nhãn trên sân kiến |
| `js/weather.js` | màn Thời tiết: mưa, nắng, gió, lạnh, cầu vồng, kiến có cánh, và thứ tự kể từng chuyện |
| `js/sim.js` | hành vi của đàn kiến |
| `js/world.js` | bể kiến và tổ |
| `js/main.js` | mở app theo từng bước, đổi màn, máy quay, mức hình |
| `js/loa.js` | bộ phát tiếng: điện thoại ngắt tiếng của trang thì tự bật lại, bật không được thì thay bộ mới |
| `js/voices.js` | lấy từng câu trong tệp giọng đọc, rồi giữ dần các tệp ấy trong bộ nhớ |
| `js/ghep.js` | nối phụ âm với vần thành tiếng bằng giọng cô, cho màn Tự ghép |
| `js/pwa.js`, `sw.js` | cài lên máy, giữ app trong máy để chạy không cần mạng, nhận bản mới |
| `js/tex.js`, `js/pack.js` | ảnh chụp dán lên đất, kính, thức ăn (`tex/*-s.webp` là bản nhỏ cho điện thoại) |
| `js/shots.js` | ảnh nhỏ trong khay và trong danh sách loài |
| `js/learn.js` | các màn học |
| `audio/` | giọng đọc và bài hát |

Dùng [three.js](https://threejs.org) (giấy phép MIT), phông chữ Andika và Baloo 2 (giấy phép SIL OFL, xem `fonts/OFL.txt`).
