# Đặc tả: Một người chỉ giữ một phòng trong cùng khung giờ

## 1. Bối cảnh

Trên `starter-booking-app`, hệ thống hiện chỉ kiểm tra trùng giờ **theo cùng một phòng** (`room_id`). Vì vậy một người (ví dụ `Nam`) có thể đặt đồng thời cả `Phòng Sen` và `Phòng Trúc` trong cùng khung giờ, gây giữ phòng lãng phí.

## 2. Quy tắc nghiệp vụ & Các tiêu chí chấp nhận

### Tiêu chí 1 (Từ chối chồng giờ khác phòng)
Một người (`owner`) đã có lịch `booked` ở một phòng thì **không được** đặt thêm lịch ở phòng khác chồng giờ trong cùng ngày (`start_time < newEndTime && end_time > newStartTime`).
- Máy chủ trả HTTP `409`.
- Thông báo lỗi: `"Bạn đã có lịch đặt khác trong khung giờ này"` (phải khác với lỗi trùng phòng `"Phòng đã có người đặt trong giờ này"` để người dùng phân biệt rõ nguyên nhân).
- Không lưu bản ghi mới vào cơ sở dữ liệu.

### Tiêu chí 2 (Ranh giới — lịch liền kề)
Hai lịch liền kề nhau của cùng một người ở hai phòng khác nhau (ví dụ `09:00–10:00` ở `Phòng Sen` và `10:00–11:00` ở `Phòng Trúc`) **không** tính là chồng giờ và đều được nhận (`201`).

### Tiêu chí 3 (Ranh giới — lịch đã hủy)
Lịch ở trạng thái `cancelled` **không** tính là đang giữ phòng. Nếu lịch `09:00–10:00` ở `Phòng Sen` đã bị hủy, cùng người đó có thể đặt `Phòng Trúc` vào đúng khung `09:00–10:00` (`201`).

### Tiêu chí 4 (Đường đúng — người khác đặt phòng khác cùng giờ)
Hai người khác nhau (ví dụ `Nam` và `Linh`) đặt hai phòng khác nhau trong cùng khung giờ (`09:00–10:00`) vẫn được chấp nhận (`201`).

### Tiêu chí 5 (Đặt lặp hằng tuần — quyết định xử lý tuần bị vướng)
**Quyết định thiết kế:** Áp dụng cùng cơ chế phát hiện xung đột từng tuần như đặt lặp hiện có:
- Ở mỗi tuần trong chuỗi lặp, máy chủ kiểm tra cả trùng phòng (`room_id`) lẫn trùng lịch cá nhân (`owner`) ở trạng thái `booked` có chồng giờ.
- Tuần nào bị vướng sẽ được đưa vào danh sách `conflictDates`; các tuần không vướng nằm trong `availableDates`.
- Khi `skipConflicts = false`:
  - Nếu **tất cả** các tuần đều bị vướng do trùng lịch cá nhân: trả HTTP `409` với thông báo `"Bạn đã có lịch đặt khác trong tất cả các tuần được chọn"`, không lưu buổi nào.
  - Nếu **một số** tuần bị vướng do trùng lịch cá nhân (chỉ trùng cá nhân): trả HTTP `409` với `{error: "Bạn đã có lịch đặt khác trong một số tuần được chọn", partialConflict: true, conflictDates, availableDates}`, không lưu buổi nào.
  - Nếu vừa có tuần trùng phòng vừa có tuần trùng lịch cá nhân: trả HTTP `409` với `{error: "Một số tuần bị trùng phòng hoặc trùng lịch cá nhân của bạn", partialConflict: true, conflictDates, availableDates}`, không lưu buổi nào.
  - Nếu chỉ trùng phòng: giữ nguyên thông báo `"Một số tuần đã có lịch đặt"` (hoặc `"Tất cả các tuần được chọn đều đã có lịch đặt"`).
- Khi `skipConflicts = true`: máy chủ chỉ lưu các tuần trong `availableDates` và trả HTTP `201`.

## 3. Hiển thị trên giao diện
- Đặt một buổi bị từ chối vì trùng lịch cá nhân: hiển thị thông báo lỗi đỏ `"Bạn đã có lịch đặt khác trong khung giờ này"`.
- Đặt lặp bị vướng một số tuần vì trùng lịch cá nhân: hộp thoại xung đột hiển thị rõ lý do (`conflictModal.error`), danh sách ngày trùng, và cho phép người dùng chọn hủy thao tác hoặc chỉ đặt các tuần còn trống.
