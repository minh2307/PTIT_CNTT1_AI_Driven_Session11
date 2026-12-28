# Báo cáo Bài 07: [Nâng cao] Một người giữ hai phòng cùng giờ

> Ghi chú gói tài nguyên: Dự án được chép từ `starter-booking-app` sang `ex07/app`. Trong tệp `homework-session-11-bank.zip` tải từ Google Drive, tất cả tên tệp bị cắt mất 1 ký tự cuối (ví dụ `.gitignor`, `AGENTS.m`, `package.jso`, `server/index.j`, `src/BookingForm.js`). Toàn bộ 19 tệp trong `ex07/app` đã được khôi phục nguyên vẹn phần mở rộng gốc trước khi commit mốc ban đầu (`2948665`).

---

## 1. Đặc tả tiêu chí (`docs/specs/one-room-per-person.md`)

Đã viết 5 tiêu chí (commit `b61b116`):

1. **Từ chối chồng giờ khác phòng:** Cùng `owner` đã có lịch `booked` ở phòng này thì không được đặt phòng khác chồng giờ (`start_time < newEndTime && end_time > newStartTime`). Máy chủ trả `409` với thông báo `"Bạn đã có lịch đặt khác trong khung giờ này"` (khác với lỗi `"Phòng đã có người đặt trong giờ này"`), không lưu bản ghi mới.
2. **Ranh giới — lịch liền kề:** Hai lịch liền kề nhau của cùng một người ở hai phòng khác nhau (`09:00–10:00` và `10:00–11:00`) được chấp nhận (`201`).
3. **Ranh giới — lịch đã hủy:** Lịch `cancelled` không tính là chồng giờ; cùng người có thể đặt phòng khác đúng khung giờ đó (`201`).
4. **Đường đúng — người khác đặt phòng khác cùng giờ:** Hai người khác nhau (`Nam`, `Linh`) đặt hai phòng khác nhau cùng khung giờ vẫn được chấp nhận (`201`).
5. **Đặt lặp hằng tuần (quyết định xử lý tuần bị vướng):** Dùng chung cơ chế xung đột từng tuần như đặt lặp hiện có:
   - Tuần nào `owner` trùng phòng hoặc trùng lịch cá nhân thì đưa vào `conflictDates`.
   - Khi `skipConflicts = false`: nếu vướng hết thì trả `409`; nếu vướng một phần thì trả `409` với `partialConflict: true`, `conflictDates`, `availableDates` và lý do rõ ràng, không lưu buổi nào.
   - Khi `skipConflicts = true`: chỉ lưu các tuần trong `availableDates` (`201`).

---

## 2. Pha Đỏ (Red) — Viết test và dừng trước khi sửa code

- Tệp test: `tests/one-room-per-person.test.js` (commit riêng: `1703e67`).
- Kết quả chạy `npm test`: `evidence/01-red-test-run.txt` (`tests 13, pass 11, fail 2`).

| Test | Kết quả pha Đỏ | Dòng lỗi chính / Giải thích |
|---|---|---|
| `T1: cùng một người không được đặt hai phòng khác nhau cùng khung giờ` | **FAIL** | `201 !== 409` (nhận `201`, mong `409`) — máy chủ cũ chưa kiểm trùng theo `owner`. |
| `T2: cùng một người đặt hai lịch liền kề ở hai phòng khác nhau thì được` | **PASS** | Qua ngay vì máy chủ cũ không chặn đặt khác phòng. |
| `T3: lịch đã hủy không chặn người đó đặt phòng khác cùng giờ` | **PASS** | Qua ngay vì máy chủ cũ không chặn đặt khác phòng. |
| `T4: hai người khác nhau đặt hai phòng khác nhau cùng giờ vẫn được` | **PASS** | Qua ngay vì hai phòng khác nhau không đụng kiểm tra `room_id`. |
| `T5: đặt lặp hằng tuần vướng lịch cá nhân ở phòng khác sẽ báo tuần trùng và chỉ lưu tuần trống khi bỏ qua tuần trùng` | **FAIL** | `201 !== 409` (nhận `201`, mong `409`) — máy chủ cũ chưa kiểm trùng `owner` trong vòng lặp tuần. |

---

## 3. Pha Xanh (Green) — Không sửa tệp test

- Thay đổi ở `server/index.js`: thêm `ownerClashStmt` kiểm `owner = ? AND date = ? AND status = 'booked' AND start_time < ? AND end_time > ?` cho cả đặt một buổi và đặt lặp hằng tuần.
- Phân biệt rõ thông báo lỗi:
  - Trùng phòng: `"Phòng đã có người đặt trong giờ này"`
  - Trùng lịch cá nhân (1 buổi): `"Bạn đã có lịch đặt khác trong khung giờ này"`
  - Trùng lịch cá nhân (chuỗi lặp, tất cả tuần): `"Bạn đã có lịch đặt khác trong tất cả các tuần được chọn"`
  - Trùng lịch cá nhân (chuỗi lặp, một số tuần): `"Bạn đã có lịch đặt khác trong một số tuần được chọn"`
  - Vừa trùng phòng vừa trùng lịch cá nhân (chuỗi lặp): `"Một số tuần bị trùng phòng hoặc trùng lịch cá nhân của bạn"`
- Thay đổi ở `src/BookingForm.jsx`: lưu `result.error` vào `conflictModal` và hiển thị rõ lý do trong hộp thoại xung đột tuần.
- Kết quả `npm test`: `evidence/02-green-test-run.txt` (`tests 13, pass 13, fail 0`).
- `git diff --stat` (lưu tại `evidence/03-git-diff-stat.txt`):

```text
 server/index.js     | 26 +++++++++++++++++++++++---
 src/BookingForm.jsx |  3 ++-
 2 files changed, 25 insertions(+), 4 deletions(-)
```

- `git diff -- tests`: rỗng. Commit pha Xanh: `65223db`.

---

## 4. Thử làm yếu quy tắc (Mutation Test) và bổ sung test

| Bước | Hành động | Kết quả `npm test` | Bằng chứng |
|---|---|---|---|
| 1 | Tạm làm yếu `ownerClashStmt` trong `server/index.js` chỉ so giờ bắt đầu (`start_time = ?`) thay vì chồng khoảng giờ (`start_time < ? AND end_time > ?`). | **Vẫn xanh: 13/13 pass** (vì `T1` và `T5` đều dùng đúng `09:00–10:00` trùng hệt giờ bắt đầu!). | `evidence/04-weakened-rule-still-green.txt` |
| 2 | Bổ sung `T6: cùng người đặt chồng một phần giờ (khác giờ bắt đầu) ở phòng khác vẫn bị từ chối` (`09:00–10:00` vs `09:30–10:30`). Chạy khi quy tắc vẫn đang bị làm yếu. | **Đỏ đúng chỗ: 13 pass, 1 fail (`T6`: `201 !== 409`)**. | `evidence/05-weakened-rule-caught-red.txt` |
| 3 | Khôi phục kiểm tra đầy đủ `start_time < ? AND end_time > ?` trong `server/index.js`. | **Xanh toàn bộ: 14/14 pass**. | `evidence/06-final-green-test-run.txt` |

- Commit bổ sung test `T6`: `9357577` (`test: catch partial-overlap booking by same owner`).

---

## 5. Kiểm tra trên trình duyệt (`http://localhost:5191`)

Đã đặt trước `Họp Phòng Sen` (`Phòng Sen`, `30/12/2026`, `09:00–10:00`), sau đó thử hai đường bị từ chối:

| Đường thử | Dữ liệu nhập | Kết quả trên giao diện | Ảnh chụp màn hình |
|---|---|---|---|
| Đặt một buổi (chồng một phần giờ, khác phòng) | `Phòng Trúc`, `Họp Phòng Trúc`, `30/12/2026`, `09:30–10:30` | HTTP `409`; hiện thông báo đỏ: **`Bạn đã có lịch đặt khác trong khung giờ này`** | `evidence/07-browser-single-conflict.png` |
| Đặt lặp hằng tuần (vướng tuần 2) | `Phòng Trúc`, `Chuỗi họp tuần`, `23/12/2026`, `09:00–10:00`, lặp `3` tuần | Mở modal **`Trùng lịch một số tuần`**: **`Bạn đã có lịch đặt khác trong một số tuần được chọn. Các ngày sau bị vướng trong khung giờ 09:00–10:00: • 30/12/2026`** | `evidence/08-browser-weekly-conflict.png` |

---

## 6. Tóm tắt lịch sử Git

| Commit | Thông điệp | Tệp thay đổi |
|---|---|---|
| `2948665` | `chore: initial baseline from starter-booking-app` | 19 tệp gốc (đã khôi phục đuôi tệp) |
| `b61b116` | `docs: add spec for one-room-per-person rule` | `docs/specs/one-room-per-person.md` |
| `1703e67` | `test: add tests for one-room-per-person rule` | `tests/one-room-per-person.test.js` |
| `65223db` | `feat: prevent same person from booking overlapping rooms` | `server/index.js`, `src/BookingForm.jsx` |
| `9357577` | `test: catch partial-overlap booking by same owner` | `tests/one-room-per-person.test.js` |
