# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào và quyết gì |
|---|---|---|---|
| 1 | `Chạy npm test, chép dòng lỗi đầu tiên và tự trả lời: máy chủ đã được gọi chưa?` | Phát hiện lỗi `Error [ERR_MODULE_NOT_FOUND]: Cannot find module '.../tests/support/server.js'` khi nạp `tests/blank-title.test.js`. Kết luận máy chủ chưa hề được gọi vì lỗi xảy ra ở bước resolve module trước hook `before()`. | Đối chiếu `evidence/01-initial-test-run.txt`: `tests 9, pass 8, fail 1`, lỗi ở dòng import nên đúng là đỏ sai lý do (lỗi môi trường/cấu hình test). Quyết định chưa cho viết code sản phẩm. |
| 2 | `Giao agent sửa riêng lỗi làm test không chạy được, không sửa code sản phẩm.` | Sửa đúng 1 dòng trong `tests/blank-title.test.js`: đổi `./support/server.js` thành `./support/app-server.js`. Không chạm `server/` hay `src/`. | Chạy lại `npm test` (`evidence/02-red-right-reason.txt`): `tests 10, pass 9, fail 1`. `T1` nhận `201`, mong `400` → đỏ đúng lý do. Commit riêng tệp test tại `c1af995`. |
| 3 | `Giao viết code để cả bộ qua, không sửa tệp test. Kiểm bằng git diff --stat.` | Sửa đúng 1 dòng ở `server/index.js` kiểm tra `typeof title !== 'string' || !title.trim()` trong `POST /api/bookings`. | Chạy `npm test` (`evidence/03-green-test-run.txt`): `tests 10, pass 10, fail 0`. Kiểm `git diff --stat` (`evidence/04-git-diff-stat.txt`) chỉ có `server/index.js | 2 +-`, `git diff -- tests` rỗng. Commit tại `1638e8c`. |
| 4 | `Trên trình duyệt, thử đặt với nội dung toàn dấu cách và với nội dung bình thường, chụp màn hình.` | Build frontend, chạy `npm run server` tại `http://localhost:5191`, mở trình duyệt kiểm 2 trường hợp và lưu 2 ảnh vào `evidence/`. | Xem trực tiếp `evidence/05-browser-whitespace.png` thấy báo lỗi đỏ `Vui lòng nhập nội dung cuộc họp` và `evidence/06-browser-normal.png` thấy báo xanh `Đã đặt phòng`. |

## 2. Kết quả test

| Mốc | Lệnh | Dòng tổng kết (tests, pass, fail) | Dòng lỗi chính | Commit |
|---|---|---|---|---|
| Trước khi làm (đỏ sai lý do) | `npm test` | `tests 9, pass 8, fail 1` | `Error [ERR_MODULE_NOT_FOUND]: Cannot find module '/home/nguyen-son-minh/Downloads/ss11/ex03/app/tests/support/server.js' imported from /home/nguyen-son-minh/Downloads/ss11/ex03/app/tests/blank-title.test.js` | `bf3bff5` |
| Đỏ (đúng lý do) | `npm test` | `tests 10, pass 9, fail 1` | `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal: 201 !== 400` (`actual: 201, expected: 400`) | `c1af995` |
| Xanh | `npm test` | `tests 10, pass 10, fail 0` | Không có | `1638e8c` |

## 3. Thử làm hỏng

| Làm hỏng chỗ nào | Test đỏ hay xanh | Mình làm gì tiếp |
|---|---|---|
| Không thực hiện riêng bước sửa phá code sau khi xanh (bài này đã kiểm chứng trực tiếp chu trình đỏ → xanh từ lỗi gốc trước khi sửa `server/index.js`, khi chưa có `title.trim()` thì `T1` đỏ với `201 !== 400`). | Đỏ (`T1` nhận `201`, mong `400`) ở trạng thái trước `1638e8c`. | Giữ nguyên logic `typeof title !== 'string' || !title.trim()` ở `server/index.js` và bộ test không bị sửa sau commit `c1af995`. |

## 4. Một chỗ agent làm lệch hoặc làm thiếu

- Lệch gì: Không gặp lệch về logic bài làm. Tuy nhiên có một vấn đề bất ngờ từ gói tài nguyên tải về: toàn bộ tên tệp trong `homework-session-11-bank.zip` bị cắt mất 1 ký tự cuối (ví dụ `.gitignor`, `AGENTS.m`, `package.jso`, `server/index.j`, `tests/blank-title.test.j`), khiến `npm test` và `vite` không thể chạy nếu không đổi lại đúng tên tệp.
- Phát hiện bằng cách nào: Xem kết quả `find . -maxdepth 4` ngay sau khi giải nén và kiểm tra bằng `unzip -l homework-session-11-bank.zip`.
- Đã xử lý và kiểm lại ra sao: Khôi phục đầy đủ phần mở rộng gốc của 21 tệp trong `ex03/app` (đối chiếu theo `index.html`, `src/main.jsx`, `vite.config.js`), commit mốc gốc `bf3bff5`, rồi mới bắt đầu chạy `npm test` và làm theo đúng quy trình TDD. Kiểm lại thấy Node chạy được toàn bộ suite và `vite build` thành công.

## 5. Giải thích bằng lời của mình

- Test nào canh quy tắc, nó gửi gì và mong gì?
  Trong `tests/blank-title.test.js`:
  - `T1` gửi `POST /api/bookings` với `{date: '2099-08-03', title: '   '}` (chỉ gồm dấu cách) và mong máy chủ trả mã HTTP `400` (từ chối, không lưu).
  - `T2` gửi `POST /api/bookings` với `{date: '2099-08-04', title: 'Họp nhóm'}` (nội dung bình thường) và mong máy chủ trả mã HTTP `201` (nhận và lưu như cũ).
- Bộ test còn chưa canh điều gì?
  - Chưa kiểm tra trực tiếp cơ sở dữ liệu (`app.listBookings()`) sau `T1` để khẳng định chắc chắn bản ghi `'   '` không bị lưu vào DB dù có mã `400`.
  - Chưa kiểm các loại khoảng trắng khác như tab/xuống dòng (`'\t\n'`), chuỗi rỗng `''`, `null`, hoặc giá trị không phải chuỗi (ví dụ số `123`).
  - Chưa kiểm trường hợp nội dung có chữ kèm khoảng trắng thừa ở hai đầu (ví dụ `'  Họp nhóm  '`) có nên được trim trước khi lưu hay giữ nguyên.
  - Chưa kiểm phản hồi từ phía máy chủ khi gọi trực tiếp bằng API bỏ qua frontend (frontend `BookingForm.jsx` đã chặn `trim()` sẵn từ trước, nên lỗi chỉ lộ ra qua test API hoặc request thẳng tới backend).
