// HR and Manager.

import { shapes } from '../lib/expect.mjs';

export default function register(runner) {
  const group = 'HR';

  runner.add({
    group,
    name: 'GET GetAllNotification',
    role: 'hr',
    method: 'GET',
    path: '/HR/GetAllNotification',
    expect: [200],
    shape: { __array: shapes.notification },
  });

  runner.add({
    group,
    name: 'GET GetNotificationById/1',
    role: 'hr',
    method: 'GET',
    path: '/HR/GetNotificationById/1',
    expect: [200, 404],
    warn: { 404: 'مفيش إشعار بالمعرّف ده' },
  });

  runner.add({
    group,
    name: 'GET ShowAllAttendanceRecords',
    role: 'hr',
    method: 'GET',
    path: '/HR/ShowAllAttendanceRecords',
    expect: [200, 404],
    warn: { 404: 'مفيش سجلات حضور' },
    shape: { message: 'string', data: { __array: shapes.attendanceRecord } },
    verify: (res, ctx) => {
      const list = res.data && res.data.data;
      if (Array.isArray(list) && list.length) ctx.state.hrAttendanceId = list[0].id;
      return null;
    },
  });

  runner.add({
    group,
    name: 'GET ShowAttendanceRecordById/{id}',
    role: 'hr',
    method: 'GET',
    path: (state) => '/HR/ShowAttendanceRecordById/' + state.hrAttendanceId,
    needs: (state) => (state.hrAttendanceId ? null : 'مفيش سجل حضور نستعمله'),
    expect: [200, 404],
    shape: { message: 'string', data: { id: 'number', username: 'string' } },
  });

  runner.add({
    group,
    name: 'GET ShowAllCards',
    role: 'hr',
    method: 'GET',
    path: '/HR/ShowAllCards',
    expect: [200, 404],
    warn: { 404: 'مفيش كروت' },
    shape: { message: 'string', data: { __array: shapes.card } },
    verify: (res, ctx) => {
      const list = res.data && res.data.data;
      if (Array.isArray(list) && list.length) ctx.state.hrCardId = list[0].id;
      return null;
    },
  });

  runner.add({
    group,
    name: 'GET ShowCardById/{id}',
    role: 'hr',
    method: 'GET',
    path: (state) => '/HR/ShowCardById/' + state.hrCardId,
    needs: (state) => (state.hrCardId ? null : 'مفيش كارت نستعمله'),
    expect: [200, 404],
    shape: { message: 'string', data: { id: 'number', userId: 'string' } },
  });

  runner.add({
    group,
    name: 'منع الموظف من شاشات HR',
    role: 'employee',
    method: 'GET',
    path: '/HR/ShowAllAttendanceRecords',
    expect: [403],
  });

  runner.add({
    group,
    name: 'منع Finance من شاشات HR',
    role: 'finance',
    method: 'GET',
    path: '/HR/ShowAllCards',
    expect: [403],
  });

  // ---------------------------------------------------------------------
  const manager = 'Manager';

  runner.add({
    group: manager,
    name: 'GET GetAllNotification',
    role: 'manager',
    method: 'GET',
    path: '/Manager/GetAllNotification',
    expect: [200],
    shape: { __array: shapes.notification },
  });

  runner.add({
    group: manager,
    name: 'GET GetNotificationById/1',
    role: 'manager',
    method: 'GET',
    path: '/Manager/GetNotificationById/1',
    expect: [200, 404],
    warn: { 404: 'مفيش إشعار بالمعرّف ده' },
  });

  runner.add({
    group: manager,
    name: 'GET ShowMYAllProject',
    role: 'manager',
    method: 'GET',
    path: '/Manager/ShowMYAllProject',
    expect: [200],
    shape: {
      __array: {
        id: 'number',
        name: 'string',
        leaderName: 'string',
        status: 'string',
        projectTasks: 'array|null',
      },
    },
    verify: async (res, ctx) => {
      const me = await ctx.login('manager');
      ctx.state.managerUserId = me.userId;
      if (Array.isArray(res.data) && res.data.length) ctx.state.managerProjectId = res.data[0].id;
      return null;
    },
  });

  runner.add({
    group: manager,
    name: 'GET ShowMYProjectWithDetails/{id}',
    role: 'manager',
    method: 'GET',
    path: (state) => '/Manager/ShowMYProjectWithDetails/' + state.managerProjectId,
    needs: (state) => (state.managerProjectId ? null : 'التيم ليدر ملوش مشاريع'),
    expect: [200],
    shape: { id: 'number', name: 'string', status: 'string' },
  });

  runner.add({
    group: manager,
    name: 'GET ShowMYProjectWithDetails لمشروع مش بتاعه',
    role: 'manager',
    method: 'GET',
    path: '/Manager/ShowMYProjectWithDetails/999999',
    expect: [404],
  });

  runner.add({
    group: manager,
    name: 'منع الموظف من شاشات المدير',
    role: 'employee',
    method: 'GET',
    path: '/Manager/ShowMYAllProject',
    expect: [403],
  });
}
