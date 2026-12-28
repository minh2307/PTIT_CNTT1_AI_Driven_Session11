# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào và quyết gì |
|---|---|---|---|
| 1 | `Ghi ít nhất bốn tiêu chí vào docs/specs/one-room-per-person.md.` | Tạo đặc tả gồm 5 tiêu chí (từ chối chồng giờ khác phòng với thông báo riêng, lịch liền kề, lịch đã hủy, người khác cùng giờ, và quyết định cho đặt lặp hằng tuần). | Đọc đối chiếu đủ 3 quy tắc nghiệp vụ trong đề bài; commit riêng tại `b61b116`. |
| 2 | `Giao viết test rồi dừng. Đọc lý do đỏ, commit tệp test.` | Tạo `tests/one-room-per-person.test.js` (`T1`–`T5`), không sửa code sản phẩm. Chạy `npm test`: `T1` và `T5` đỏ (`201 !== 409`), `T2`–`T4` qua ngay. | Kiểm `evidence/01-red-test-run.txt`, xác nhận đỏ đúng lý do (chưa có kiểm `owner`), commit riêng tệp test tại `1703e67`. |
| 3 | `Giao viết code, không sửa test. Câu báo lỗi phải cho người dùng biết vì sao, khác với lỗi "phòng đã có người đặt".` | Sửa `server/index.js` thêm `ownerClashStmt` và thông báo riêng cho từng tình huống; sửa `src/BookingForm.jsx` hiển thị `conflictModal.error` trong hộp thoại trùng tuần. | Chạy `npm test` (`evidence/02-green-test-run.txt`): `13/13 pass`. Xem `git diff --stat` (`evidence/03-git-diff-stat.txt`) và `git diff -- tests` rỗng. Commit tại `65223db`. |
| 4 | `Giao agent làm yếu quy tắc (ví dụ chỉ so giờ bắt đầu), chạy test. Còn xanh thì bổ sung test.` | Tạm đổi `ownerClashStmt` thành `start_time = ?`: cả 13/13 test vẫn xanh! Bổ sung `T6` (chồng một phần `09:30–10:30` vs `09:00–10:00`) → `T6` bắt được lỗi đỏ (`201 !== 409`). Khôi phục quy tắc đầy đủ → `14/14 pass`. | Đối chiếu 3 tệp `evidence/04`, `05`, `06`. Xác nhận `server/index.js` đã khôi phục nguyên trạng (`git checkout -- server/index.js`), commit `T6` tại `9357577`. |
| 5 | `Bấm thử trên web đường bị từ chối, cả đặt một buổi và đặt lặp.` | Build và chạy server tại `http://localhost:5191`, đặt `Họp Phòng Sen` ngày `30/12/2026`, thử đặt `Phòng Trúc` `09:30–10:30` (bị từ chối) và chuỗi lặp `23/12/2026` 3 tuần (bật modal trùng tuần `30/12/2026`). | Mở xem `evidence/07-browser-single-conflict.png` và `evidence/08-browser-weekly-conflict.png`, thấy đúng thông báo phân biệt rõ lý do. |

## 2. Kết quả test

| Mốc | Lệnh | Dòng tổng kết (tests, pass, fail) | Dòng lỗi chính | Commit |
|---|---|---|---|---|
| Đỏ | `npm test` | `tests 13, pass 11, fail 2` | `T1`: `201 !== 409`; `T5`: `201 !== 409` | `1703e67` |
| Xanh | `npm test` | `tests 13, pass 13, fail 0` | Không có | `65223db` |
| Làm yếu quy tắc (trước khi thêm `T6`) | `npm test` | `tests 13, pass 13, fail 0` | Không có (bị lọt lỗi!) | (chỉ mutate tạm `server/index.js`) |
| Làm yếu quy tắc (sau khi thêm `T6`) | `npm test` | `tests 14, pass 13, fail 1` | `T6`: `201 !== 409` | (chỉ mutate tạm `server/index.js`) |
| Xanh cuối (sau khi khôi phục quy tắc) | `npm test` | `tests 14, pass 14, fail 0` | Không có | `9357577` |

## 3. Thử làm hỏng

| Làm hỏng chỗ nào | Test đỏ hay xanh | Mình làm gì tiếp |
|---|---|---|
| Đổi `ownerClashStmt` trong `server/index.js` từ kiểm chồng khoảng (`start_time < ? AND end_time > ?`) thành chỉ so giờ bắt đầu (`start_time = ?`). | **Xanh** (`13/13 pass`) — vì `T1` và `T5` đều dùng khung giờ trùng khít `09:00–10:00`. | Bổ sung `T6` kiểm chồng một phần khác giờ bắt đầu (`09:30–10:30` vs `09:00–10:00`). Chạy lại khi code vẫn bị làm yếu → `T6` **đỏ** (`201 !== 409`). Sau đó khôi phục quy tắc gốc → `14/14 pass`. |

## 4. Một chỗ agent làm lệch hoặc làm thiếu

- Lệch gì: Lúc đầu bộ test `T1`–`T5` do chỉ dùng khung `09:00–10:00` trùng hệt giờ bắt đầu nên đã bỏ lọt trường hợp chồng một phần giờ (`09:30–10:30` vs `09:00–10:00`). Ngoài ra, trong gói `homework-session-11-bank.zip`, mọi tên tệp đều bị cắt 1 ký tự cuối.
- Phát hiện bằng cách nào: Phát hiện lỗ hổng bộ test nhờ bước thử làm yếu quy tắc (`start_time = ?` vẫn cho `13/13 pass`). Phát hiện tên tệp bị cắt khi chép `starter-booking-app` sang `ex07/app`.
- Đã xử lý và kiểm lại ra sao: Bổ sung `T6` (`9357577`) và xác minh `T6` đỏ khi làm yếu quy tắc, xanh khi khôi phục (`14/14 pass`). Đã khôi phục đầy đủ đuôi tệp của 19 tệp trước commit gốc `2948665`.

## 5. Giải thích bằng lời của mình

- Test nào canh quy tắc, nó gửi gì và mong gì?
  Trong `tests/one-room-per-person.test.js`:
  - `T1`: `Nam` đặt phòng 1 (`09:00–10:00`), rồi đặt phòng 2 cùng giờ → mong `409`, thông báo `"Bạn đã có lịch đặt khác trong khung giờ này"` và không lưu bản ghi mới.
  - `T2`: `Nam` đặt phòng 1 (`09:00–10:00`), rồi đặt phòng 2 (`10:00–11:00` liền kề) → mong `201`.
  - `T3`: `Nam` đặt phòng 1 (`09:00–10:00`), hủy lịch đó, rồi đặt phòng 2 cùng giờ → mong `201`.
  - `T4`: `Nam` đặt phòng 1 (`09:00–10:00`), `Linh` đặt phòng 2 cùng giờ → mong `201`.
  - `T5`: `Nam` đã có lịch phòng 1 ngày `2099-10-12`, sau đó đặt lặp 3 tuần ở phòng 2 từ `2099-10-05` → mong `409`, `partialConflict: true`, `conflictDates: ['2099-10-12']`, không lưu buổi nào; khi gửi `skipConflicts: true` → mong `201`, lưu đúng 2 tuần trống.
  - `T6`: `Nam` đặt phòng 1 (`09:00–10:00`), rồi đặt phòng 2 (`09:30–10:30` chồng một phần, khác giờ bắt đầu) → mong `409`, thông báo `"Bạn đã có lịch đặt khác trong khung giờ này"`, không lưu bản ghi mới.
- Bộ test còn chưa canh điều gì?
  - Chưa canh trường hợp chồng một phần giờ ở **đặt lặp hằng tuần** (hiện `T6` mới kiểm đặt một buổi).
  - Chưa canh trường hợp **tất cả các tuần lặp đều bị vướng** vì trùng lịch cá nhân (mong thông báo `"Bạn đã có lịch đặt khác trong tất cả các tuần được chọn"`).
  - Chưa canh trường hợp **bao trùm ngược** (`08:30–10:30` bao toàn bộ `09:00–10:00`) hoặc lồng bên trong (`09:15–09:45` nằm trong `09:00–10:00`).
  - Chưa canh khác biệt hoa/thường hoặc khoảng trắng trong tên `owner` (ví dụ `'Nam'` vs `'nam'` hay `' Nam '`).
