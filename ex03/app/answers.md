# Báo cáo Bài 03: [Cơ bản] Đỏ nhưng đỏ sai lý do

> Ghi chú gói tài nguyên: Trong tệp `homework-session-11-bank.zip` tải từ Google Drive, tất cả tên tệp bị cắt mất 1 ký tự cuối (ví dụ `.gitignor`, `AGENTS.m`, `package.jso`, `server/index.j`, `src/App.js`, `tests/blank-title.test.j`). Các tên tệp trong `ex03/app` đã được khôi phục nguyên vẹn phần mở rộng gốc trước khi commit mốc ban đầu (`bf3bff5`). Nội dung bên trong tệp không bị thay đổi.

---

## 1. Lần chạy `npm test` đầu tiên (đỏ sai lý do)

- Kết quả lưu tại: `evidence/01-initial-test-run.txt`
- Dòng tổng kết: `tests 9, suites 0, pass 8, fail 1`
- **Dòng lỗi đầu tiên:**

```text
Error [ERR_MODULE_NOT_FOUND]: Cannot find module '/home/nguyen-son-minh/Downloads/ss11/ex03/app/tests/support/server.js' imported from /home/nguyen-son-minh/Downloads/ss11/ex03/app/tests/blank-title.test.js
```

- **Máy chủ đã được gọi chưa?**
  **Chưa.** Node.js gặp lỗi `ERR_MODULE_NOT_FOUND` ngay ở bước nạp/liên kết module ESM trước khi chạy hook `before(async () => { app = await startTestServer(); })`. Vì vậy máy chủ test chưa hề được khởi động, và hai test `T1`, `T2` đều chưa được thực thi.

---

## 2. Sửa riêng lỗi làm test không chạy được (không sửa code sản phẩm)

- Nguyên nhân: `tests/blank-title.test.js` dòng 3 import sai đường dẫn `./support/server.js`, trong khi tệp hỗ trợ thực tế là `tests/support/app-server.js`.
- Thay đổi duy nhất trong `tests/blank-title.test.js`:

```diff
-import {startTestServer} from './support/server.js';
+import {startTestServer} from './support/app-server.js';
```

- Không chỉnh sửa bất kỳ tệp code sản phẩm nào (`server/`, `src/`).

---

## 3. Chạy lại `npm test` (đỏ đúng lý do) và commit riêng tệp test

- Kết quả lưu tại: `evidence/02-red-right-reason.txt`
- Dòng tổng kết: `tests 10, suites 0, pass 9, fail 1`
  - `T1: nội dung chỉ có dấu cách thì bị từ chối` → **FAIL**
  - `T2: nội dung bình thường vẫn được nhận` → **PASS**
- **Dòng lỗi "nhận ... mong ...":**

```text
AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:

201 !== 400
```

  Chi tiết từ assertion: `actual: 201, expected: 400` (**nhận `201`, mong `400`**). Máy chủ đã được gọi thật và đã lưu lịch đặt có nội dung `'   '` thay vì từ chối `400` như tiêu chí 1 trong `docs/criteria.md`.

- **Commit riêng tệp test:** `c1af995` (`test: fix test setup so it fails for missing behavior`)
  - Chỉ thay đổi 1 tệp: `tests/blank-title.test.js | 2 +-`

---

## 4. Viết code sản phẩm để cả bộ qua (không sửa tệp test)

- Thay đổi tối thiểu trong `server/index.js` dòng 117 (`POST /api/bookings`):

```diff
-    if (!roomId || !owner || !title || !isValidDate || !startTime || !endTime || endTime <= startTime) {
+    if (!roomId || !owner || typeof title !== 'string' || !title.trim() || !isValidDate || !startTime || !endTime || endTime <= startTime) {
       return send(response, 400, {error: 'Thông tin chưa hợp lệ'});
     }
```

- Kết quả chạy `npm test` sau khi sửa lưu tại: `evidence/03-green-test-run.txt`
  - Dòng tổng kết: `tests 10, suites 0, pass 10, fail 0`
- **Kiểm tra bằng `git diff --stat` (trước khi commit code sản phẩm)**, lưu tại `evidence/04-git-diff-stat.txt`:

```text
 server/index.js | 2 +-
 1 file changed, 1 insertion(+), 1 deletion(-)
```

- Kiểm tra `git diff -- tests`: rỗng (không có thay đổi nào ở tệp test).
- **Commit code sản phẩm:** `1638e8c` (`feat: enforce meeting content criteria`)

---

## 5. Kiểm tra trên trình duyệt (`http://localhost:5191`)

| Trường hợp | Nội dung nhập | Phản hồi trên giao diện | Ảnh chụp màn hình |
|---|---|---|---|
| Nội dung toàn dấu cách | `"     "` (5 dấu cách) | Lỗi màu đỏ: `Vui lòng nhập nội dung cuộc họp` (từ chối đặt) | `evidence/05-browser-whitespace.png` |
| Nội dung bình thường | `"Họp nhóm"` | Thành công màu xanh: `Đã đặt phòng` | `evidence/06-browser-normal.png` |

---

## 6. Tóm tắt lịch sử Git

| Commit | Thông điệp | Tệp thay đổi |
|---|---|---|
| `bf3bff5` | `chore: initial baseline from homework pack` | Toàn bộ 21 tệp gốc (đã khôi phục đuôi tệp) |
| `c1af995` | `test: fix test setup so it fails for missing behavior` | `tests/blank-title.test.js` |
| `1638e8c` | `feat: enforce meeting content criteria` | `server/index.js` |
