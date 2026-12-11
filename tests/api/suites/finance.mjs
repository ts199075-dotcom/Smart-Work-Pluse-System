// Finance and Payroll.

import { shapes } from '../lib/expect.mjs';

export default function register(runner) {
  const group = 'Finance';

  runner.add({
    group,
    name: 'GET GetAllNotification',
    role: 'finance',
    method: 'GET',
    path: '/Finance/GetAllNotification',
    expect: [200],
    shape: { __array: shapes.notification },
  });

  runner.add({
    group,
    name: 'GET GetNotificationById/1',
    role: 'finance',
    method: 'GET',
    path: '/Finance/GetNotificationById/1',
    expect: [200, 404],
    warn: { 404: 'مفيش إشعار بالمعرّف ده' },
  });

  runner.add({
    group,
    name: 'GET ShowAllFines',
    role: 'finance',
    method: 'GET',
    path: '/Finance/ShowAllFines',
    expect: [200],
    shape: { __array: shapes.fine },
    verify: (res, ctx) => {
      if (Array.isArray(res.data) && res.data.length) ctx.state.financeFineId = res.data[0].id;
      return null;
    },
  });

  runner.add({
    group,
    name: 'GET ShowFineById/{id}',
    role: 'finance',
    method: 'GET',
    path: (state) => '/Finance/ShowFineById/' + state.financeFineId,
    needs: (state) => (state.financeFineId ? null : 'مفيش غرامات'),
    expect: [200],
    shape: shapes.fine,
  });

  runner.add({
    group,
    name: 'GET ShowFineById لمعرّف مش موجود',
    role: 'finance',
    method: 'GET',
    path: '/Finance/ShowFineById/999999',
    expect: [404],
  });

  runner.add({
    group,
    name: 'PUT PaidFine لمستخدم مش موجود',
    role: 'finance',
    method: 'PUT',
    path: '/Finance/PaidFine/no-such-user',
    expect: [404],
  });

  runner.add({
    group,
    name: 'GET AddBasicSalaryToUser بنفس الراتب (WRITE)',
    role: 'finance',
    method: 'GET',
    path: '/Finance/AddBasicSalaryToUser',
    write: true,
    needs: (state) =>
      state.employeeUserId && state.employeeSalary !== null && state.employeeSalary !== undefined
        ? null
        : 'محتاج معرّف موظف وراتبه من ShowAllMembers',
    query: (state) => ({ userId: state.employeeUserId, basicSalary: state.employeeSalary }),
    expect: [200],
  });

  runner.add({
    group,
    name: 'الأدمن يقدر يدخل على Finance',
    role: 'admin',
    method: 'GET',
    path: '/Finance/ShowAllFines',
    expect: [200],
    shape: { __array: shapes.fine },
  });

  runner.add({
    group,
    name: 'منع الموظف من شاشات المالية',
    role: 'employee',
    method: 'GET',
    path: '/Finance/ShowAllFines',
    expect: [403],
  });

  runner.add({
    group,
    name: 'منع HR من شاشات المالية',
    role: 'hr',
    method: 'GET',
    path: '/Finance/ShowAllFines',
    expect: [403],
  });

  // ---------------------------------------------------------------------
  const payroll = 'Payroll';

  runner.add({
    group: payroll,
    name: 'GET كل الرواتب للشهر الحالي',
    role: 'finance',
    method: 'GET',
    path: '/Payroll',
    query: (state) => ({ year: state.period.year, month: state.period.month }),
    expect: [200],
    shape: { __array: shapes.payroll },
    verify: (res, ctx) => {
      const list = Array.isArray(res.data) ? res.data : [];
      const draft = list.find((item) => item.status === 1);
      if (draft) ctx.state.draftPayrollId = draft.id;
      if (list.length) ctx.state.payrollId = list[0].id;
      return list.length ? null : 'مفيش رواتب متولدة للشهر الحالي';
    },
  });

  runner.add({
    group: payroll,
    name: 'GET my-payrolls للموظف',
    role: 'employee',
    method: 'GET',
    path: '/Payroll/my-payrolls',
    expect: [200],
    shape: { __array: shapes.payroll },
    verify: (res, ctx) => {
      if (Array.isArray(res.data) && res.data.length) ctx.state.myPayrollId = res.data[0].id;
      return null;
    },
  });

  runner.add({
    group: payroll,
    name: 'GET راتب بالمعرّف (Finance)',
    role: 'finance',
    method: 'GET',
    path: (state) => '/Payroll/' + state.payrollId,
    needs: (state) => (state.payrollId ? null : 'مفيش رواتب'),
    expect: [200],
    shape: shapes.payroll,
  });

  runner.add({
    group: payroll,
    name: 'GET راتب الموظف نفسه',
    role: 'employee',
    method: 'GET',
    path: (state) => '/Payroll/' + state.myPayrollId,
    needs: (state) => (state.myPayrollId ? null : 'الموظف ملوش رواتب'),
    expect: [200],
    shape: shapes.payroll,
  });

  runner.add({
    group: payroll,
    name: 'GET راتب مش موجود',
    role: 'admin',
    method: 'GET',
    path: '/Payroll/999999',
    expect: [404],
    warn: { 500: 'باج: KeyNotFoundException مش متعالجة في الكونترولر فبترجع 500' },
  });

  runner.add({
    group: payroll,
    name: 'GET ملخص الشهر',
    role: 'finance',
    method: 'GET',
    path: '/Payroll/summary',
    query: (state) => ({ year: state.period.year, month: state.period.month }),
    expect: [200],
    shape: {
      year: 'number',
      month: 'number',
      totalEmployees: 'number',
      totalBaseSalary: 'number',
      totalOvertime: 'number',
      totalRewards: 'number',
      totalGrossSalary: 'number',
      totalFines: 'number',
      totalDeductions: 'number',
      totalNetSalary: 'number',
      draftCount: 'number',
      pendingApprovalCount: 'number',
      approvedCount: 'number',
      paidCount: 'number',
    },
  });

  runner.add({
    group: payroll,
    name: 'GET ملخص الشهر بشهر غلط',
    role: 'finance',
    method: 'GET',
    path: '/Payroll/summary',
    query: (state) => ({ year: state.period.year, month: 13 }),
    expect: [400],
    warn: { 500: 'باج: ArgumentException مش متعالجة في الكونترولر فبترجع 500' },
  });

  runner.add({
    group: payroll,
    name: 'POST توليد رواتب الشهر الحالي (WRITE)',
    role: 'finance',
    method: 'POST',
    path: '/Payroll/generate',
    write: true,
    body: (state) => ({ year: state.period.year, month: state.period.month }),
    expect: [200],
    shape: { __array: shapes.payroll },
    verify: (res, ctx) => {
      const list = Array.isArray(res.data) ? res.data : [];
      const draft = list.find((item) => item.status === 1);
      if (draft) ctx.state.draftPayrollId = draft.id;
      return null;
    },
  });

  runner.add({
    group: payroll,
    name: 'POST submit لراتب مسودة (WRITE)',
    role: 'finance',
    method: 'POST',
    path: (state) => '/Payroll/' + state.draftPayrollId + '/submit',
    write: true,
    needs: (state) => (state.draftPayrollId ? null : 'مفيش راتب بحالة Draft'),
    expect: [200],
    shape: shapes.payroll,
    verify: (res) => (res.data.status === 2 ? null : 'بعد submit المتوقع PendingApproval=2، وصل ' + res.data.status),
  });

  runner.add({
    group: payroll,
    name: 'POST approve لنفس الراتب (WRITE)',
    role: 'finance',
    method: 'POST',
    path: (state) => '/Payroll/' + state.draftPayrollId + '/approve',
    write: true,
    needs: (state) => (state.draftPayrollId ? null : 'مفيش راتب بحالة Draft'),
    expect: [200],
    shape: shapes.payroll,
  });

  runner.add({
    group: payroll,
    name: 'POST mark-paid لنفس الراتب (WRITE)',
    role: 'finance',
    method: 'POST',
    path: (state) => '/Payroll/' + state.draftPayrollId + '/mark-paid',
    write: true,
    needs: (state) => (state.draftPayrollId ? null : 'مفيش راتب بحالة Draft'),
    expect: [200],
    shape: shapes.payroll,
    verify: (res) => (res.data.status === 4 ? null : 'بعد mark-paid المتوقع Paid=4، وصل ' + res.data.status),
  });

  runner.add({
    group: payroll,
    name: 'منع الموظف من قائمة كل الرواتب',
    role: 'employee',
    method: 'GET',
    path: '/Payroll',
    expect: [403],
  });

  runner.add({
    group: payroll,
    name: 'منع الموظف من ملخص الرواتب',
    role: 'employee',
    method: 'GET',
    path: '/Payroll/summary',
    query: (state) => ({ year: state.period.year, month: state.period.month }),
    expect: [403],
  });

  runner.add({
    group: payroll,
    name: 'منع التيم ليدر من توليد الرواتب',
    role: 'manager',
    method: 'POST',
    path: '/Payroll/generate',
    body: (state) => ({ year: state.period.year, month: state.period.month }),
    expect: [403],
  });
}
