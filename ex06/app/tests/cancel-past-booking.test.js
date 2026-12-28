import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {startTestServer} from './support/app-server.js';

let app;
before(async () => { app = await startTestServer(); });
after(async () => { await app.stop(); });

const formatLocalDate = (offsetDays = 0) => {
  const target = new Date();
  target.setDate(target.getDate() + offsetDays);
  const year = target.getFullYear();
  const month = String(target.getMonth() + 1).padStart(2, '0');
  const day = String(target.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

test('T1: hủy lịch trong tương lai thì được', async () => {
  const created = await app.book({date: '2099-09-01', title: 'Lịch tương lai'});
  assert.equal(created.status, 201);
  const target = (await app.listBookings()).find((item) => item.title === 'Lịch tương lai');

  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 200);

  const saved = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(saved.status, 'cancelled');
});

test('T2: hủy lịch đã bắt đầu hoặc đã qua thì bị từ chối (409), lịch vẫn Đã đặt', async () => {
  const created = await app.book({date: '2020-01-01', title: 'Lịch đã qua'});
  assert.equal(created.status, 201);
  const target = (await app.listBookings()).find((item) => item.title === 'Lịch đã qua');

  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 409);

  const saved = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(saved.status, 'booked');
});

test('T3: "Hủy các buổi còn lại" chỉ hủy những buổi chưa bắt đầu', async () => {
  const startDate = formatLocalDate(-5);
  const created = await app.book({
    date: startDate,
    title: 'Chuỗi qua hiện tại',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(created.status, 201);

  const series = (await app.listBookings())
    .filter((item) => item.title === 'Chuỗi qua hiện tại')
    .sort((a, b) => a.date.localeCompare(b.date));
  assert.equal(series.length, 3);
  const [week1, week2, week3] = series;

  const response = await app.api(`/api/bookings/${week1.id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(response.status, 200);

  const afterCancel = await app.listBookings();
  const savedWeek1 = afterCancel.find((item) => item.id === week1.id);
  const savedWeek2 = afterCancel.find((item) => item.id === week2.id);
  const savedWeek3 = afterCancel.find((item) => item.id === week3.id);

  assert.equal(savedWeek1.status, 'booked');
  assert.equal(savedWeek2.status, 'cancelled');
  assert.equal(savedWeek3.status, 'cancelled');
});
