// Admin and CompanySetting.

import { shapes } from '../lib/expect.mjs';

const memberShape = {
  id: 'string',
  fullName: 'string',
  email: 'string',
  basicSalary: 'number',
  department: 'string',
  isActive: 'boolean',
  role: 'string',
};

export default function register(runner) {
  const group = 'Admin';

  runner.add({
    group,
    name: 'GET GetAllNotification',
    role: 'admin',
    method: 'GET',
    path: '/Admin/GetAllNotification',
    expect: [200],
    shape: { __array: shapes.notification },
  });

  runner.add({
    group,
    name: 'GET GetNotificationById/1',
    role: 'admin',
    method: 'GET',
    path: '/Admin/GetNotificationById/1',
    expect: [200, 404],
    warn: { 404: 'مفيش إشعار بالمعرّف ده' },
    shape: { id: 'number', message: 'string', isRead: 'boolean' },
  });

  runner.add({
    group,
    name: 'GET ShowAllMembers',
    role: 'admin',
    method: 'GET',
    path: '/Admin/ShowAllMembers',
    expect: [200, 404],
    warn: { 404: 'مفيش مستخدمين في الداتابيز' },
    shape: { __array: memberShape },
    verify: (res, ctx) => {
      if (!Array.isArray(res.data) || !res.data.length) return null;
      const employee = res.data.find((user) => user.role === 'Employee');
      const finance = res.data.find((user) => user.role === 'Finance');
      const hr = res.data.find((user) => user.role === 'HR');
      ctx.state.employeeUserId = employee ? employee.id : null;
      ctx.state.employeeSalary = employee ? employee.basicSalary : null;
      ctx.state.financeSalaryTarget = finance || hr || null;
      return null;
    },
  });

  runner.add({
    group,
    name: 'GET ShowAllProjects',
    role: 'admin',
    method: 'GET',
    path: '/Admin/ShowAllProjects',
    expect: [200, 404],
    warn: { 404: 'مفيش مشاريع' },
    shape: {
      message: 'string',
      data: {
        __array: {
          id: 'number',
          name: 'string',
          leaderName: 'string',
          status: 'string',
          projectTasks: 'array|null',
        },
      },
    },
    verify: (res, ctx) => {
      const list = res.data && res.data.data;
      if (Array.isArray(list) && list.length) ctx.state.adminProjectId = list[0].id;
      return null;
    },
  });

  runner.add({
    group,
    name: 'GET ShowProjectWithDetails/{id}',
    role: 'admin',
    method: 'GET',
    path: (state) => '/Admin/ShowProjectWithDetails/' + state.adminProjectId,
    needs: (state) => (state.adminProjectId ? null : 'مفيش مشروع نستعمله'),
    expect: [200, 404],
    shape: { message: 'string', data: { id: 'number', name: 'string', status: 'string' } },
  });

  runner.add({
    group,
    name: 'GET ShowAllAttendanceRecords',
    role: 'admin',
    method: 'GET',
    path: '/Admin/ShowAllAttendanceRecords',
    expect: [200, 404],
    warn: { 404: 'مفيش سجلات حضور' },
    shape: { message: 'string', data: { __array: shapes.attendanceRecord } },
    verify: (res, ctx) => {
      const list = res.data && res.data.data;
      if (Array.isArray(list) && list.length) ctx.state.attendanceRecordId = list[0].id;
      return null;
    },
  });

  runner.add({
    group,
    name: 'GET ShowAttendanceRecordById/{id}',
    role: 'admin',
    method: 'GET',
    path: (state) => '/Admin/ShowAttendanceRecordById/' + state.attendanceRecordId,
    needs: (state) => (state.attendanceRecordId ? null : 'مفيش سجل حضور نستعمله'),
    expect: [200, 404],
    shape: { message: 'string', data: { id: 'number', username: 'string', status: 'string' } },
  });

  runner.add({
    group,
    name: 'GET ShowAllCards',
    role: 'admin',
    method: 'GET',
    path: '/Admin/ShowAllCards',
    expect: [200, 404],
    warn: { 404: 'مفيش كروت' },
    shape: { message: 'string', data: { __array: shapes.card } },
    verify: (res, ctx) => {
      const list = res.data && res.data.data;
      if (Array.isArray(list) && list.length) ctx.state.cardId = list[0].id;
      return null;
    },
  });

  runner.add({
    group,
    name: 'GET ShowCardById/{id}',
    role: 'admin',
    method: 'GET',
    path: (state) => '/Admin/ShowCardById/' + state.cardId,
    needs: (state) => (state.cardId ? null : 'مفيش كارت نستعمله'),
    expect: [200, 404],
    shape: { message: 'string', data: { id: 'number', userId: 'string', color: 'string' } },
  });

  runner.add({
    group,
    name: 'GET ShowAllFines',
    role: 'admin',
    method: 'GET',
    path: '/Admin/ShowAllFines',
    expect: [200, 404],
    warn: { 404: 'مفيش غرامات' },
    shape: { message: 'string', data: { __array: shapes.fine } },
    verify: (res, ctx) => {
      const list = res.data && res.data.data;
      if (Array.isArray(list) && list.length) ctx.state.fineId = list[0].id;
      return null;
    },
  });

  runner.add({
    group,
    name: 'GET ShowFineById/{id}',
    role: 'admin',
    method: 'GET',
    path: (state) => '/Admin/ShowFineById/' + state.fineId,
    needs: (state) => (state.fineId ? null : 'مفيش غرامة نستعملها'),
    expect: [200, 404],
    shape: { message: 'string', data: { id: 'number', userId: 'string', amount: 'number' } },
  });

  runner.add({
    group,
    name: 'PUT AddBasicSalaryToHRANDFinance بنفس الراتب الحالي (WRITE)',
    role: 'admin',
    method: 'PUT',
    path: '/Admin/AddBasicSalaryToHRANDFinance',
    write: true,
    needs: (state) =>
      state.financeSalaryTarget ? null : 'مفيش حساب HR/Finance في ShowAllMembers',
    query: (state) => ({
      userId: state.financeSalaryTarget.id,
      basicSalary: state.financeSalaryTarget.basicSalary,
    }),
    expect: [200],
  });

  runner.add({
    group,
    name: 'PUT LockUnlock قفل وفك على موظف (WRITE)',
    role: 'admin',
    method: 'PUT',
    path: (state) => '/Admin/LockUnlock/' + state.employeeUserId,
    write: true,
    needs: (state) => (state.employeeUserId ? null : 'مفيش حساب موظف نستعمله'),
    expect: [200],
    verify: async (res, ctx) => {
      // Call it a second time so the account goes back to its original state.
      const again = await ctx.http('PUT', '/Admin/LockUnlock/' + ctx.state.employeeUserId, {
        token: (await ctx.login('admin')).token,
      });
      return again.status === 200 ? 'اتنفذ مرتين فرجع الحساب لحالته' : 'النداء التاني رجع ' + again.status;
    },
  });

  runner.add({
    group,
    name: 'DELETE DeleteAttendanceRecord لمعرّف مش موجود',
    role: 'admin',
    method: 'DELETE',
    path: '/Admin/DeleteAttendanceRecord/999999',
    expect: [404],
  });

  runner.add({
    group,
    name: 'منع الموظف من Admin',
    role: 'employee',
    method: 'GET',
    path: '/Admin/ShowAllMembers',
    expect: [403],
  });

  runner.add({
    group,
    name: 'منع Finance من Admin',
    role: 'finance',
    method: 'GET',
    path: '/Admin/ShowAllMembers',
    expect: [403],
  });

  runner.add({
    group,
    name: 'Admin من غير توكن',
    role: null,
    method: 'GET',
    path: '/Admin/ShowAllMembers',
    expect: [401],
  });

  // ---------------------------------------------------------------------
  const settings = 'CompanySetting';

  runner.add({
    group: settings,
    name: 'GET كل الإعدادات',
    role: 'admin',
    method: 'GET',
    path: '/CompanySetting',
    expect: [200, 404],
    warn: { 404: 'مفيش إعدادات' },
    shape: { __array: shapes.companySetting },
    verify: (res, ctx) => {
      if (Array.isArray(res.data) && res.data.length) ctx.state.setting = res.data[0];
      return null;
    },
  });

  runner.add({
    group: settings,
    name: 'GET إعداد بالمعرّف',
    role: 'admin',
    method: 'GET',
    path: (state) => '/CompanySetting/' + state.setting.id,
    needs: (state) => (state.setting ? null : 'مفيش إعداد نستعمله'),
    expect: [200],
    shape: shapes.companySetting,
  });

  runner.add({
    group: settings,
    name: 'GET إعداد مش موجود',
    role: 'admin',
    method: 'GET',
    path: '/CompanySetting/999999',
    expect: [404],
  });

  runner.add({
    group: settings,
    name: 'POST إعداد جديد للتجربة (WRITE)',
    role: 'admin',
    method: 'POST',
    path: '/CompanySetting',
    write: true,
    body: () => ({
      workStartTime: '08:00:00',
      workEndTime: '17:00:00',
      blueWindowMinutes: 77,
      greenCardsPerEarlyArrival: 1,
      blueCardsPerLateArrival: 1,
      blackCardsPerLateArrival: 1,
      blackCardsPerAbsence: 3,
      monthlyApprovedLeaveDays: 3,
      greenForReward: 65,
      blueForFine: 40,
      blackForFine: 30,
      rewardAmount: 700,
      blueFineAmount: 1000,
      blackFineAmount: 1500,
      requireFinePaymentBeforeCheckIn: false,
      enableOvertime: true,
      overtimeMultiplier: 1.5,
      holidayOvertimeMultiplier: 2,
      overtimeBaseRatePerHour: 50,
      workingHoursPerDay: 8,
      maxOvertimeMinutes: 240,
    }),
    expect: [200],
  });

  runner.add({
    group: settings,
    name: 'GET نلاقي الإعداد اللي اتضاف (WRITE)',
    role: 'admin',
    method: 'GET',
    path: '/CompanySetting',
    write: true,
    expect: [200],
    verify: (res, ctx) => {
      const list = Array.isArray(res.data) ? res.data : [];
      const created = list.find((item) => item.blueWindowMinutes === 77);
      if (!created) return ['الإعداد اللي اتضاف مش موجود في القائمة'];
      ctx.state.testSettingId = created.id;
      return null;
    },
  });

  runner.add({
    group: settings,
    name: 'PUT تعديل الإعداد التجريبي (WRITE)',
    role: 'admin',
    method: 'PUT',
    path: (state) => '/CompanySetting/' + state.testSettingId,
    write: true,
    needs: (state) => (state.testSettingId ? null : 'الإعداد التجريبي مش موجود'),
    body: () => ({
      workStartTime: '08:00:00',
      workEndTime: '17:00:00',
      blueWindowMinutes: 78,
      greenCardsPerEarlyArrival: 1,
      blueCardsPerLateArrival: 1,
      blackCardsPerLateArrival: 1,
      blackCardsPerAbsence: 3,
      monthlyApprovedLeaveDays: 3,
      greenForReward: 65,
      blueForFine: 40,
      blackForFine: 30,
      rewardAmount: 700,
      blueFineAmount: 1000,
      blackFineAmount: 1500,
      requireFinePaymentBeforeCheckIn: false,
      enableOvertime: true,
      overtimeMultiplier: 1.5,
      holidayOvertimeMultiplier: 2,
      overtimeBaseRatePerHour: 50,
      workingHoursPerDay: 8,
      maxOvertimeMinutes: 240,
    }),
    expect: [204],
  });

  runner.add({
    group: settings,
    name: 'DELETE الإعداد التجريبي (WRITE)',
    role: 'admin',
    method: 'DELETE',
    path: (state) => '/CompanySetting/' + state.testSettingId,
    write: true,
    needs: (state) => (state.testSettingId ? null : 'الإعداد التجريبي مش موجود'),
    expect: [204],
  });

  runner.add({
    group: settings,
    name: 'PUT إعداد مش موجود',
    role: 'admin',
    method: 'PUT',
    path: '/CompanySetting/999999',
    body: () => ({}),
    expect: [400, 404],
  });

  runner.add({
    group: settings,
    name: 'منع الموظف من إعدادات الشركة',
    role: 'employee',
    method: 'GET',
    path: '/CompanySetting',
    expect: [403],
  });

  runner.add({
    group: settings,
    name: 'منع HR من إعدادات الشركة',
    role: 'hr',
    method: 'GET',
    path: '/CompanySetting',
    expect: [403],
  });
}
