// OvertimeSession.

import { shapes } from '../lib/expect.mjs';

export default function register(runner) {
  const group = 'OvertimeSession';

  runner.add({
    group,
    name: 'GET my-sessions للموظف',
    role: 'employee',
    method: 'GET',
    path: '/OvertimeSession/my-sessions',
    expect: [200],
    shape: { __array: shapes.overtimeSession },
    verify: (res, ctx) => {
      if (Array.isArray(res.data) && res.data.length) ctx.state.overtimeId = res.data[0].id;
      return null;
    },
  });

  runner.add({
    group,
    name: 'GET my-sessions/summary للموظف',
    role: 'employee',
    method: 'GET',
    path: '/OvertimeSession/my-sessions/summary',
    expect: [200],
    shape: {
      totalSessions: 'number',
      pendingSessions: 'number',
      approvedSessions: 'number',
      rejectedSessions: 'number',
      totalDurationMinutes: 'number',
      todayDurationMinutes: 'number',
      dailyLimitMinutes: 'number',
      remainingTodayMinutes: 'number',
      approvedAmount: 'number',
    },
  });

  runner.add({
    group,
    name: 'GET جلسة بالمعرّف',
    role: 'employee',
    method: 'GET',
    path: (state) => '/OvertimeSession/' + state.overtimeId,
    needs: (state) => (state.overtimeId ? null : 'الموظف ملوش جلسات إضافي'),
    expect: [200],
    shape: shapes.overtimeSession,
  });

  runner.add({
    group,
    name: 'GET جلسة مش موجودة',
    role: 'employee',
    method: 'GET',
    path: '/OvertimeSession/999999',
    expect: [404],
  });

  runner.add({
    group,
    name: 'POST جلسة إضافي جديدة (WRITE)',
    role: 'employee',
    method: 'POST',
    path: '/OvertimeSession',
    write: true,
    needs: (state) =>
      state.projectId || state.adminProjectId || state.managerProjectId
        ? null
        : 'مفيش مشروع نستعمله',
    body: (state) => ({
      projectId: state.projectId || state.adminProjectId || state.managerProjectId,
      reason: 'API test session',
    }),
    expect: [200, 400],
    warn: { 400: 'الموظف مش عضو في المشروع أو الإضافي مقفول' },
    verify: async (res, ctx) => {
      if (res.status === 400 || !res.data || !res.data.id) return null;
      const stopped = await ctx.http('PUT', '/OvertimeSession/' + res.data.id + '/stop');
      return stopped.status === 200
        ? 'اتعملت جلسة ' + res.data.id + ' واتقفلت'
        : 'اتعملت جلسة ' + res.data.id + ' بس /stop رجع ' + stopped.status;
    },
  });

  runner.add({
    group,
    name: 'POST جلسة إضافي بجسم فاضي بيرجع 400',
    role: 'employee',
    method: 'POST',
    path: '/OvertimeSession',
    body: () => ({}),
    expect: [400],
  });

  runner.add({
    group,
    name: 'PUT approve لجلسة مش موجودة (تيم ليدر)',
    role: 'manager',
    method: 'PUT',
    path: '/OvertimeSession/999999/approve',
    expect: [404],
  });

  runner.add({
    group,
    name: 'PUT reject لجلسة مش موجودة (تيم ليدر)',
    role: 'manager',
    method: 'PUT',
    path: '/OvertimeSession/999999/reject',
    expect: [404],
  });

  runner.add({
    group,
    name: 'PUT stop لجلسة مش موجودة (موظف)',
    role: 'employee',
    method: 'PUT',
    path: '/OvertimeSession/999999/stop',
    expect: [404],
  });

  runner.add({
    group,
    name: 'GET كل الجلسات (أدمن)',
    role: 'admin',
    method: 'GET',
    path: '/OvertimeSession',
    expect: [200],
    shape: { __array: shapes.overtimeSession },
  });

  runner.add({
    group,
    name: 'GET كل الجلسات (HR)',
    role: 'hr',
    method: 'GET',
    path: '/OvertimeSession',
    expect: [200],
    shape: { __array: shapes.overtimeSession },
  });

  runner.add({
    group,
    name: 'GET جلسات موظف معيّن (أدمن)',
    role: 'admin',
    method: 'GET',
    path: (state) => '/OvertimeSession/member/' + state.employeeUserId,
    needs: (state) => (state.employeeUserId ? null : 'مفيش معرّف موظف من ShowAllMembers'),
    expect: [200],
    shape: { __array: shapes.overtimeSession },
  });

  runner.add({
    group,
    name: 'منع الموظف من قائمة كل الجلسات',
    role: 'employee',
    method: 'GET',
    path: '/OvertimeSession',
    expect: [403],
  });

  runner.add({
    group,
    name: 'منع الموظف من الموافقة على إضافي',
    role: 'employee',
    method: 'PUT',
    path: '/OvertimeSession/1/approve',
    expect: [403],
  });

  runner.add({
    group,
    name: 'منع التيم ليدر من my-sessions',
    role: 'manager',
    method: 'GET',
    path: '/OvertimeSession/my-sessions',
    expect: [403],
  });

  runner.add({
    group,
    name: 'منع HR من تسجيل إضافي',
    role: 'hr',
    method: 'POST',
    path: '/OvertimeSession',
    body: () => ({ projectId: 1, reason: 'not allowed' }),
    expect: [403],
  });
}
