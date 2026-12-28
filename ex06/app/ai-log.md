# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào và quyết gì |
|---|---|---|---|
| 1 | `Đỏ: giao viết test cho ba tiêu chí rồi dừng, chưa sửa code. Đọc dòng lỗi từng test. Test nào qua ngay thì giải thích vì sao.` | Thêm `tests/cancel-past-booking.test.js` gồm `T1`, `T2`, `T3`, không sửa code sản phẩm. Chạy `npm test`: `T1` pass ngay, `T2` fail (`200 !== 409`), `T3` fail (`'cancelled' !== 'booked'`). | Đối chiếu `evidence/01-red-test-run.txt` và `git status` (`evidence/02-git-status-red.txt` thấy `tests/cancel-past-booking.test.js` chưa theo dõi). Chấp nhận và commit riêng tệp test tại `20e20fa`. |
| 2 | `Xanh: giao viết code, không sửa tệp test. Tự chạy npm test, xem git diff --stat. Commit.` | Sửa `server/index.js` để kiểm thời điểm bắt đầu theo giờ máy chạy máy chủ cho cả hủy lẻ và `scope = 'following'`; sửa `src/MyBookingsView.jsx` đóng modal khi lỗi để hiện thông báo đỏ. | Chạy `npm test` (`evidence/03-green-test-run.txt`): `tests 11, pass 11, fail 0`. Kiểm `git diff --stat` (`evidence/04-git-diff-stat.txt`) chỉ chạm `server/index.js` và `src/MyBookingsView.jsx`, `git diff -- tests` rỗng. Commit tại `dc0f15d`. |
| 3 | `Dọn: giao dọn phần vừa thêm, không đổi hành vi; chạy lại test.` | Tách `STARTED_BOOKING_CANCEL_ERROR`, `hasBookingStarted`, và `cancelBooking` trong `server/index.js`. | Chạy lại `npm test` (`evidence/05-refactor-test-run.txt`): `tests 11, pass 11, fail 0`, `git diff -- tests` rỗng. Commit tại `cf1d856`. |
| 4 | `Đặt một lịch ngày hôm qua và một lịch ngày mai, bấm hủy cả hai trên web, chụp màn hình.` | Build frontend, chạy server ở `http://localhost:5191`, đặt `Họp hôm qua` (`27/12/2026`) và `Họp ngày mai` (`29/12/2026`), thử hủy cả hai và chụp 2 ảnh. | Mở xem `evidence/06-browser-cancel-yesterday.png` (báo lỗi đỏ `Không thể hủy lịch đã bắt đầu hoặc đã diễn ra`, cả hai `Đã đặt`) và `evidence/07-browser-cancel-tomorrow.png` (`Họp ngày mai` đổi `Đã hủy`, `Họp hôm qua` vẫn `Đã đặt`). |

## 2. Kết quả test

| Mốc | Lệnh | Dòng tổng kết (tests, pass, fail) | Dòng lỗi chính | Commit |
|---|---|---|---|---|
| Đỏ | `npm test` | `tests 11, pass 9, fail 2` | `T2`: `200 !== 409`; `T3`: `'cancelled' !== 'booked'` | `20e20fa` |
| Xanh | `npm test` | `tests 11, pass 11, fail 0` | Không có | `dc0f15d` |
| Dọn (Refactor) | `npm test` | `tests 11, pass 11, fail 0` | Không có | `cf1d856` |

## 3. Thử làm hỏng

| Làm hỏng chỗ nào | Test đỏ hay xanh | Mình làm gì tiếp |
|---|---|---|
| Trạng thái ban đầu trước `dc0f15d` (chưa kiểm thời gian bắt đầu khi hủy lịch) đã đóng vai trò kiểm chứng trực tiếp rằng bộ test phát hiện đúng cả 2 lỗi: hủy lịch đã qua trả `200` (`T2`) và hủy cả buổi đã qua trong chuỗi lặp (`T3`). | Đỏ (`T2` fail `200 !== 409`, `T3` fail `'cancelled' !== 'booked'`). | Sau khi sửa và refactor, giữ nguyên tệp test không chạm tới từ commit `20e20fa` và đảm bảo cả 11/11 test pass. |

## 4. Một chỗ agent làm lệch hoặc làm thiếu

- Lệch gì: Gói `homework-session-11-bank.zip` bị cắt mất 1 ký tự cuối ở mọi tên tệp (ví dụ `.gitignor`, `AGENTS.m`, `server/index.j`, `tests/booking-basics.test.j`). Về phía code sản phẩm trong bài, không phát hiện agent sửa lệch hay chạm vào tệp test.
- Phát hiện bằng cách nào: Liệt kê tệp bằng `find` ngay khi bắt đầu bài trong `ex06/app`.
- Đã xử lý và kiểm lại ra sao: Khôi phục đầy đủ phần mở rộng gốc của 20 tệp trong `ex06/app`, commit mốc ban đầu `934518b`, sau đó thực hiện đúng vòng Red → Green → Refactor.

## 5. Giải thích bằng lời của mình

- Test nào canh quy tắc, nó gửi gì và mong gì?
  Trong `tests/cancel-past-booking.test.js`:
  - `T1` đặt lịch tương lai (`2099-09-01`), gọi `PATCH /api/bookings/:id/cancel` với `{scope: 'single'}`, mong trả `200` và trạng thái chuyển sang `cancelled`.
  - `T2` đặt lịch quá khứ (`2020-01-01`), gọi `PATCH /api/bookings/:id/cancel` với `{scope: 'single'}`, mong trả `409` và trạng thái vẫn giữ `booked`.
  - `T3` đặt chuỗi lặp 3 tuần bắt đầu từ `5 ngày trước` (`T-5d`, `T+2d`, `T+9d`), gọi `PATCH /api/bookings/:week1Id/cancel` với `{scope: 'following'}`, mong trả `200`, buổi 1 (`T-5d`) vẫn `booked`, còn buổi 2 và 3 chuyển sang `cancelled`.
- Bộ test còn chưa canh điều gì?
  - Chưa canh trường hợp biên **cuộc họp bắt đầu ngay trong ngày hôm nay** (so sánh chính xác giờ/phút `startTime <= hiện tại` hay vừa đúng phút bắt đầu).
  - Chưa canh trường hợp gọi `scope: 'following'` khi **toàn bộ các buổi còn lại đều đã bắt đầu/đã qua** (mong trả `409`).
  - Chưa kiểm giao diện (`MyBookingsView.jsx`) xem nút `Hủy lịch` có nên ẩn hay vô hiệu hóa với lịch đã qua hay vẫn cho bấm rồi báo lỗi từ máy chủ.
  - Chưa kiểm múi giờ nếu máy chủ chạy ở UTC trong khi người dùng nhập giờ địa phương.
