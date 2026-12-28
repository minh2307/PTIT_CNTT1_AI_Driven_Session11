# Báo cáo Bài 06: [Cơ bản] Hủy được cả cuộc họp đã diễn ra

> Ghi chú gói tài nguyên: Trong tệp `homework-session-11-bank.zip` tải từ Google Drive, tất cả tên tệp bị cắt mất 1 ký tự cuối (ví dụ `.gitignor`, `AGENTS.m`, `package.jso`, `server/index.j`, `src/MyBookingsView.js`). Toàn bộ 20 tệp trong `ex06/app` đã được khôi phục nguyên vẹn phần mở rộng gốc trước khi commit mốc ban đầu (`934518b`). Nội dung tệp không bị thay đổi.

---

## 1. Pha Đỏ (Red) — Viết test cho 3 tiêu chí trong `docs/criteria.md`

- Tệp test mới: `tests/cancel-past-booking.test.js` (không sửa code sản phẩm).
- Kết quả chạy `npm test` lưu tại: `evidence/01-red-test-run.txt`
- Dòng tổng kết: `tests 11, suites 0, pass 9, fail 2`

| Test | Tiêu chí | Kết quả ở pha Đỏ | Dòng lỗi chính / Giải thích |
|---|---|---|---|
| `T1: hủy lịch trong tương lai thì được` | Tiêu chí 1 | **PASS** | Qua ngay vì hệ thống cũ đã cho phép hủy mọi lịch (`status === 'booked'`) và trả về `200`, nên lịch tương lai vốn dĩ đã hủy được. |
| `T2: hủy lịch đã bắt đầu hoặc đã qua thì bị từ chối (409), lịch vẫn Đã đặt` | Tiêu chí 2 | **FAIL** | `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal: 200 !== 409` (`actual: 200, expected: 409` — nhận `200`, mong `409`). |
| `T3: "Hủy các buổi còn lại" chỉ hủy những buổi chưa bắt đầu` | Tiêu chí 3 | **FAIL** | `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal: + 'cancelled' - 'booked'` (`actual: 'cancelled', expected: 'booked'` — buổi tuần 1 đã qua vẫn bị đổi sang `cancelled`). |

- **Kiểm tra `git status` trước khi commit test** (lưu tại `evidence/02-git-status-red.txt`):

```text
On branch master
Untracked files:
  (use "git add <file>..." to include in what will be committed)
	evidence/
	tests/cancel-past-booking.test.js
```

- **Commit riêng tệp test:** `20e20fa` (`test: add tests for cancelling only upcoming bookings`) — chỉ thêm `tests/cancel-past-booking.test.js` (69 dòng).

---

## 2. Pha Xanh (Green) — Viết code sản phẩm, không sửa tệp test

- Thay đổi ở `server/index.js`:
  - Đọc thêm `start_time AS startTime` khi tra cứu lịch đặt cần hủy.
  - So sánh thời điểm bắt đầu cuộc họp (`date` + `startTime`) với giờ cục bộ hiện tại của máy chạy máy chủ (`new Date()`): đã bắt đầu nếu `startMs <= nowMs`.
  - Với `scope = 'single'` (hoặc lịch lẻ): từ chối với HTTP `409` và thông báo `'Không thể hủy lịch đã bắt đầu hoặc đã diễn ra'`, không cập nhật DB.
  - Với `scope = 'following'` (chuỗi lặp): chỉ lọc và hủy những buổi `status = 'booked'` chưa bắt đầu; nếu không còn buổi nào chưa bắt đầu thì trả HTTP `409`.
- Thay đổi ở `src/MyBookingsView.jsx`:
  - Đóng hộp thoại xác nhận (`setConfirmTarget(null)`) trong khối `catch` để thông báo lỗi màu đỏ hiện rõ trên màn hình `Lịch của tôi` khi máy chủ trả `409`.
- Kết quả chạy `npm test` lưu tại: `evidence/03-green-test-run.txt`
  - Dòng tổng kết: `tests 11, suites 0, pass 11, fail 0`
- **Kiểm tra bằng `git diff --stat` (trước khi commit pha Xanh)**, lưu tại `evidence/04-git-diff-stat.txt`:

```text
 server/index.js        | 31 +++++++++++++++++++++----------
 src/MyBookingsView.jsx |  1 +
 2 files changed, 22 insertions(+), 10 deletions(-)
```

- Kiểm tra `git diff -- tests`: rỗng (không có thay đổi nào ở tệp test).
- **Commit pha Xanh:** `dc0f15d` (`feat: reject cancelling bookings that have already started`).

---

## 3. Pha Dọn (Refactor) — Không đổi hành vi

- Tách phần kiểm tra và xử lý hủy lịch trong `server/index.js` thành:
  - Hằng số thông báo lỗi dùng chung `STARTED_BOOKING_CANCEL_ERROR`.
  - Hàm `hasBookingStarted(booking, now = new Date())`.
  - Hàm `cancelBooking(bookingId, scope, now = new Date())`.
- Giữ handler HTTP ngắn gọn, dễ đọc; không chạm tới tệp test (`git diff -- tests` rỗng).
- Chạy lại `npm test` (lưu tại `evidence/05-refactor-test-run.txt`): `tests 11, suites 0, pass 11, fail 0`.
- **Commit pha Dọn:** `cf1d856` (`refactor: extract booking cancellation helpers`).

---

## 4. Kiểm tra trên trình duyệt (`http://localhost:5191`, ngày máy chủ `28/12/2026`)

| Trường hợp | Lịch đặt | Thao tác | Kết quả trên giao diện | Ảnh chụp màn hình |
|---|---|---|---|---|
| Lịch ngày hôm qua | `Họp hôm qua` (`Phòng Sen`, `27/12/2026 · 09:00–10:00`) | Bấm `Hủy lịch` → `Xác nhận hủy` | Máy chủ trả `409`; hộp thoại đóng; hiện lỗi đỏ `Không thể hủy lịch đã bắt đầu hoặc đã diễn ra`; trạng thái giữ nguyên `Đã đặt`. | `evidence/06-browser-cancel-yesterday.png` |
| Lịch ngày mai | `Họp ngày mai` (`Phòng Sen`, `29/12/2026 · 09:00–10:00`) | Bấm `Hủy lịch` → `Xác nhận hủy` | Máy chủ trả `200`; `Họp ngày mai` đổi sang `Đã hủy` (ẩn nút `Hủy lịch`), còn `Họp hôm qua` vẫn `Đã đặt`. | `evidence/07-browser-cancel-tomorrow.png` |

---

## 5. Tóm tắt lịch sử Git

| Commit | Thông điệp | Tệp thay đổi |
|---|---|---|
| `934518b` | `chore: initial baseline from homework pack` | 20 tệp gốc (đã khôi phục đuôi tệp) |
| `20e20fa` | `test: add tests for cancelling only upcoming bookings` | `tests/cancel-past-booking.test.js` |
| `dc0f15d` | `feat: reject cancelling bookings that have already started` | `server/index.js`, `src/MyBookingsView.jsx` |
| `cf1d856` | `refactor: extract booking cancellation helpers` | `server/index.js` |
