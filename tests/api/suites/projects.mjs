// Project and ProjectTask.

import { shapes } from '../lib/expect.mjs';

export default function register(runner) {
  const group = 'Project';

  runner.add({
    group,
    name: 'GET كل المشاريع (موظف)',
    role: 'employee',
    method: 'GET',
    path: '/Project',
    expect: [200],
    shape: { __array: shapes.project },
    verify: (res, ctx) => {
      if (Array.isArray(res.data) && res.data.length) ctx.state.projectId = res.data[0].id;
      return null;
    },
  });

  runner.add({
    group,
    name: 'GET المشاريع بفلتر status=InProgress',
    role: 'employee',
    method: 'GET',
    path: '/Project',
    query: () => ({ status: 'InProgress' }),
    expect: [200],
    shape: { __array: shapes.project },
  });

  runner.add({
    group,
    name: 'GET المشاريع بفلتر غلط بيرجع 400',
    role: 'employee',
    method: 'GET',
    path: '/Project',
    query: () => ({ status: 'NotAStatus' }),
    expect: [400],
  });

  runner.add({
    group,
    name: 'GET تفاصيل مشروع',
    role: 'employee',
    method: 'GET',
    path: (state) => '/Project/' + state.projectId,
    needs: (state) => (state.projectId ? null : 'مفيش مشاريع'),
    expect: [200],
    shape: {
      id: 'number',
      name: 'string',
      leaderId: 'string',
      leaderName: 'string',
      status: 'string',
      totalTasks: 'number',
      completedTasks: 'number',
    },
    verify: (res, ctx) => {
      ctx.state.projectStatus = res.data.status;
      return null;
    },
  });

  runner.add({
    group,
    name: 'GET مشروع مش موجود',
    role: 'employee',
    method: 'GET',
    path: '/Project/999999',
    expect: [404],
  });

  runner.add({
    group,
    name: 'GET أعضاء المشروع (تيم ليدر)',
    role: 'manager',
    method: 'GET',
    path: (state) => '/Project/' + state.projectId + '/members',
    needs: (state) => (state.projectId ? null : 'مفيش مشاريع'),
    expect: [200, 403, 404],
    warn: { 403: 'المدير مش ليدر المشروع ده', 404: 'المشروع مش موجود' },
    shape: {
      __array: {
        employeeId: 'string',
        fullName: 'string',
        email: 'string|null',
        assignedTasksCount: 'number',
      },
    },
  });

  runner.add({
    group,
    name: 'GET أعضاء المشروع (أدمن) — صلاحية ناقصة',
    role: 'admin',
    method: 'GET',
    path: (state) => '/Project/' + state.projectId + '/members',
    needs: (state) => (state.projectId ? null : 'مفيش مشاريع'),
    expect: [403],
    warn: { 403: 'الأدمن ممنوع من endpoint الأعضاء: الصلاحية Manager بس' },
  });

  runner.add({
    group,
    name: 'PUT تغيير حالة المشروع لنفس الحالة (WRITE)',
    role: 'admin',
    method: 'PUT',
    path: (state) => '/Project/' + state.projectId + '/status',
    write: true,
    needs: (state) => (state.projectId && state.projectStatus ? null : 'مفيش مشروع أو حالته'),
    body: (state) => ({ status: state.projectStatus }),
    expect: [200],
  });

  runner.add({
    group,
    name: 'POST مشروع جديد وبعدها حذفه (WRITE)',
    role: 'manager',
    method: 'POST',
    path: '/Project',
    write: true,
    needs: (state) => (state.managerUserId ? null : 'مفيش معرّف للتيم ليدر'),
    body: (state) => ({
      name: 'API Test Project ' + Date.now(),
      leaderId: state.managerUserId,
      startDate: new Date().toISOString(),
      expectedEndDate: new Date(Date.now() + 7 * 86400000).toISOString(),
    }),
    expect: [201],
    shape: shapes.project,
    verify: async (res, ctx) => {
      if (!res.data || !res.data.id) return ['المشروع الجديد مش راجع id'];
      const removed = await ctx.http('DELETE', '/Project/' + res.data.id, {
        token: (await ctx.login('manager')).token,
      });
      return removed.status === 204
        ? 'اتعمل مشروع ' + res.data.id + ' واتمسح'
        : 'اتعمل مشروع ' + res.data.id + ' بس الحذف رجع ' + removed.status;
    },
  });

  runner.add({
    group,
    name: 'DELETE مشروع مش موجود',
    role: 'admin',
    method: 'DELETE',
    path: '/Project/999999',
    expect: [404],
  });

  runner.add({
    group,
    name: 'منع الموظف من إنشاء مشروع',
    role: 'employee',
    method: 'POST',
    path: '/Project',
    body: () => ({ name: 'x', leaderId: 'x', startDate: '', expectedEndDate: '' }),
    expect: [403],
  });

  // ---------------------------------------------------------------------
  const tasks = 'ProjectTask';

  runner.add({
    group: tasks,
    name: 'GET my-tasks للموظف',
    role: 'employee',
    method: 'GET',
    path: '/ProjectTask/my-tasks',
    expect: [200],
    shape: { __array: shapes.projectTask },
    verify: (res, ctx) => {
      if (Array.isArray(res.data) && res.data.length) {
        ctx.state.taskId = res.data[0].id;
        ctx.state.taskPercent = res.data[0].percentComplete;
      }
      return null;
    },
  });

  runner.add({
    group: tasks,
    name: 'GET مهام مشروع',
    role: 'employee',
    method: 'GET',
    path: (state) => '/ProjectTask/project/' + state.projectId,
    needs: (state) => (state.projectId ? null : 'مفيش مشاريع'),
    expect: [200],
    shape: { __array: shapes.projectTask },
  });

  runner.add({
    group: tasks,
    name: 'GET مهام مشروع مش موجود',
    role: 'employee',
    method: 'GET',
    path: '/ProjectTask/project/999999',
    expect: [200, 404],
    warn: { 200: 'بيرجع قائمة فاضية بدل 404' },
    shape: { __array: shapes.projectTask },
  });

  runner.add({
    group: tasks,
    name: 'PUT تحديث نسبة مهمة لنفس النسبة (WRITE)',
    role: 'employee',
    method: 'PUT',
    path: (state) => '/ProjectTask/' + state.taskId + '/progress',
    write: true,
    needs: (state) => (state.taskId ? null : 'الموظف ملوش مهام'),
    body: (state) => ({ percentComplete: state.taskPercent, notes: 'API test' }),
    expect: [200],
  });

  runner.add({
    group: tasks,
    name: 'PUT تحديث مهمة مش موجودة',
    role: 'employee',
    method: 'PUT',
    path: '/ProjectTask/999999/progress',
    body: () => ({ percentComplete: 50 }),
    expect: [404],
  });

  runner.add({
    group: tasks,
    name: 'POST مهمة جديدة وبعدها حذفها (WRITE)',
    role: 'manager',
    method: 'POST',
    path: '/ProjectTask',
    write: true,
    needs: (state) =>
      state.projectId && state.employeeUserId ? null : 'محتاج مشروع وموظف',
    body: (state) => ({
      projectId: state.projectId,
      title: 'API test task ' + Date.now(),
      assignedToId: state.employeeUserId,
      dueDate: new Date(Date.now() + 3 * 86400000).toISOString(),
    }),
    expect: [200],
    shape: shapes.projectTask,
    verify: async (res, ctx) => {
      if (!res.data || !res.data.id) return ['المهمة الجديدة مش راجعة id'];
      const removed = await ctx.http('DELETE', '/ProjectTask/' + res.data.id, {
        token: (await ctx.login('manager')).token,
      });
      return removed.status === 200
        ? 'اتعملت مهمة ' + res.data.id + ' واتمسحت'
        : 'اتعملت مهمة ' + res.data.id + ' بس الحذف رجع ' + removed.status;
    },
  });

  runner.add({
    group: tasks,
    name: 'DELETE مهمة مش موجودة',
    role: 'manager',
    method: 'DELETE',
    path: '/ProjectTask/999999',
    expect: [404],
  });

  runner.add({
    group: tasks,
    name: 'منع HR من إنشاء مهمة',
    role: 'hr',
    method: 'POST',
    path: '/ProjectTask',
    body: () => ({ projectId: 1, title: 'nope', assignedToId: 'x' }),
    expect: [403],
  });
}
