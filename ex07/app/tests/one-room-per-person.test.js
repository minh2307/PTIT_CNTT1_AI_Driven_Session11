import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {startTestServer} from './support/app-server.js';

let app;
before(async () => { app = await startTestServer(); });
after(async () => { await app.stop(); });

test('T1: cùng một người không được đặt hai phòng khác nhau cùng khung giờ', async () => {
  const first = await app.book({
    roomId: 1,
    owner: 'Nam',
    title: 'Họp Phòng Sen',
    date: '2099-10-01',
    startTime: '09:00',
    endTime: '10:00',
  });
  assert.equal(first.status, 201);

  const second = await app.book({
    roomId: 2,
    owner: 'Nam',
    title: 'Họp Phòng Trúc',
    date: '2099-10-01',
    startTime: '09:00',
    endTime: '10:00',
  });
  assert.equal(second.status, 409);
  assert.equal(second.body.error, 'Bạn đã có lịch đặt khác trong khung giờ này');
  assert.notEqual(second.body.error, 'Phòng đã có người đặt trong giờ này');

  const saved = (await app.listBookings()).filter((item) => item.title === 'Họp Phòng Trúc');
  assert.equal(saved.length, 0);
});

test('T2: cùng một người đặt hai lịch liền kề ở hai phòng khác nhau thì được', async () => {
  const first = await app.book({
    roomId: 1,
    owner: 'Nam',
    title: 'Liền kề 1',
    date: '2099-10-02',
    startTime: '09:00',
    endTime: '10:00',
  });
  assert.equal(first.status, 201);

  const second = await app.book({
    roomId: 2,
    owner: 'Nam',
    title: 'Liền kề 2',
    date: '2099-10-02',
    startTime: '10:00',
    endTime: '11:00',
  });
  assert.equal(second.status, 201);
});

test('T3: lịch đã hủy không chặn người đó đặt phòng khác cùng giờ', async () => {
  const first = await app.book({
    roomId: 1,
    owner: 'Nam',
    title: 'Đã hủy trước',
    date: '2099-10-03',
    startTime: '09:00',
    endTime: '10:00',
  });
  assert.equal(first.status, 201);
  const target = (await app.listBookings()).find((item) => item.title === 'Đã hủy trước');
  assert.equal((await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'})).status, 200);

  const second = await app.book({
    roomId: 2,
    owner: 'Nam',
    title: 'Đặt lại phòng khác',
    date: '2099-10-03',
    startTime: '09:00',
    endTime: '10:00',
  });
  assert.equal(second.status, 201);
});

test('T4: hai người khác nhau đặt hai phòng khác nhau cùng giờ vẫn được', async () => {
  const first = await app.book({
    roomId: 1,
    owner: 'Nam',
    title: 'Nam họp',
    date: '2099-10-04',
    startTime: '09:00',
    endTime: '10:00',
  });
  assert.equal(first.status, 201);

  const second = await app.book({
    roomId: 2,
    owner: 'Linh',
    title: 'Linh họp',
    date: '2099-10-04',
    startTime: '09:00',
    endTime: '10:00',
  });
  assert.equal(second.status, 201);
});

test('T5: đặt lặp hằng tuần vướng lịch cá nhân ở phòng khác sẽ báo tuần trùng và chỉ lưu tuần trống khi bỏ qua tuần trùng', async () => {
  const blocker = await app.book({
    roomId: 1,
    owner: 'Nam',
    title: 'Lịch cá nhân tuần 2',
    date: '2099-10-12',
    startTime: '09:00',
    endTime: '10:00',
  });
  assert.equal(blocker.status, 201);

  const blockedSeries = await app.book({
    roomId: 2,
    owner: 'Nam',
    title: 'Chuỗi trùng cá nhân',
    date: '2099-10-05',
    startTime: '09:00',
    endTime: '10:00',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(blockedSeries.status, 409);
  assert.equal(blockedSeries.body.partialConflict, true);
  assert.equal(blockedSeries.body.error, 'Bạn đã có lịch đặt khác trong một số tuần được chọn');
  assert.deepEqual(blockedSeries.body.conflictDates, ['2099-10-12']);
  assert.deepEqual(blockedSeries.body.availableDates, ['2099-10-05', '2099-10-19']);
  assert.equal((await app.listBookings()).filter((item) => item.title === 'Chuỗi trùng cá nhân').length, 0);

  const skipSeries = await app.book({
    roomId: 2,
    owner: 'Nam',
    title: 'Chuỗi bỏ tuần trùng',
    date: '2099-10-05',
    startTime: '09:00',
    endTime: '10:00',
    repeatWeekly: true,
    weeks: 3,
    skipConflicts: true,
  });
  assert.equal(skipSeries.status, 201);
  assert.equal(skipSeries.body.createdCount, 2);
  assert.deepEqual(skipSeries.body.dates, ['2099-10-05', '2099-10-19']);
});

test('T6: cùng người đặt chồng một phần giờ (khác giờ bắt đầu) ở phòng khác vẫn bị từ chối', async () => {
  const first = await app.book({
    roomId: 1,
    owner: 'Nam',
    title: 'Chồng một phần 1',
    date: '2099-10-20',
    startTime: '09:00',
    endTime: '10:00',
  });
  assert.equal(first.status, 201);

  const second = await app.book({
    roomId: 2,
    owner: 'Nam',
    title: 'Chồng một phần 2',
    date: '2099-10-20',
    startTime: '09:30',
    endTime: '10:30',
  });
  assert.equal(second.status, 409);
  assert.equal(second.body.error, 'Bạn đã có lịch đặt khác trong khung giờ này');
  assert.notEqual(second.body.error, 'Phòng đã có người đặt trong giờ này');

  const saved = (await app.listBookings()).filter((item) => item.title === 'Chồng một phần 2');
  assert.equal(saved.length, 0);
});
