// UserAuth and Profile.

import { config, emailFor } from '../lib/harness.mjs';

export default function register(runner) {
  const group = 'UserAuth';

  runner.add({
    group,
    name: 'تسجيل دخول الأدمن بالحساب التجريبي',
    role: null,
    method: 'POST',
    path: '/UserAuth/login',
    body: () => ({ email: emailFor('admin'), password: config.password }),
    expect: [200],
    shape: { status: 'number', token: 'string', validtoken: 'string' },
    verify: (res) => {
      const problems = [];
      if (res.data.status !== 0) problems.push('status لازم يكون 0 (Success)، وصل ' + res.data.status);
      if (String(res.data.token).split('.').length !== 3) problems.push('التوكن مش JWT سليم');
      return problems;
    },
  });

  runner.add({
    group,
    name: 'تسجيل دخول بإيميل مش موجود بيرجع UserNotFound',
    role: null,
    method: 'POST',
    path: '/UserAuth/login',
    body: () => ({ email: 'no.such.user@smartworkspace.local', password: 'Whatever1' }),
    expect: [200],
    shape: { status: 'number' },
    verify: (res) =>
      res.data.status === 1 ? null : 'متوقع status=1 (UserNotFound)، وصل ' + res.data.status,
  });

  runner.add({
    group,
    name: 'تسجيل دخول بجسم فاضي بيرجع 400',
    role: null,
    method: 'POST',
    path: '/UserAuth/login',
    body: () => ({}),
    expect: [400],
  });

  runner.add({
    group,
    name: 'إنشاء مستخدم من غير توكن بيرجع 401',
    role: null,
    method: 'POST',
    path: '/UserAuth/register',
    form: () => new FormData(),
    expect: [401],
  });

  runner.add({
    group,
    name: 'إنشاء مستخدم من حساب موظف بيرجع 403',
    role: 'employee',
    method: 'POST',
    path: '/UserAuth/register',
    form: () => new FormData(),
    expect: [403],
  });

  runner.add({
    group,
    name: 'إنشاء مستخدم من HR بفورم ناقص بيرجع 400',
    role: 'hr',
    method: 'POST',
    path: '/UserAuth/register',
    form: () => new FormData(),
    expect: [400],
  });

  runner.add({
    group,
    name: 'إنشاء مستخدم موظف كامل (WRITE)',
    role: 'hr',
    method: 'POST',
    path: '/UserAuth/register',
    write: true,
    form: () => {
      const form = new FormData();
      const stamp = Date.now();
      form.append('FullName', 'API Test User ' + stamp);
      form.append('Phone', '01000000000');
      form.append('Email', 'api.test.' + stamp + '@smartworkspace.local');
      form.append('Password', 'Test@12345');
      form.append('ConfirmPassword', 'Test@12345');
      form.append('Department', 'QA');
      form.append('Gavernate', 'Cairo');
      form.append('City', 'Cairo');
      form.append('gender', '0');
      form.append('Role', 'Employee');
      form.append('ImageUrl', new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' }), 'test.png');
      return form;
    },
    expect: [200],
    verify: (res) => (res.data === true ? null : 'متوقع true، وصل ' + JSON.stringify(res.data)),
  });

  // ---------------------------------------------------------------------
  const profile = 'Profile';

  runner.add({
    group: profile,
    name: 'GET ShowProfile للموظف',
    role: 'employee',
    method: 'GET',
    path: '/Profile/ShowProfile',
    expect: [200],
    shape: {
      fullName: 'string',
      email: 'string',
      phone: 'string|null',
      basicSalary: 'number',
      department: 'string',
      gavernate: 'string',
      city: 'string',
      gender: 'number|string',
      imageUrl: 'string',
      managerId: 'string|null',
    },
    verify: (res, ctx) => {
      ctx.state.profile = res.data;
      return null;
    },
  });

  runner.add({
    group: profile,
    name: 'GET ShowProfile من غير توكن',
    role: null,
    method: 'GET',
    path: '/Profile/ShowProfile',
    expect: [401],
  });

  runner.add({
    group: profile,
    name: 'PUT UpdateProfile بنفس البيانات (WRITE)',
    role: 'employee',
    method: 'PUT',
    path: '/Profile/UpdateProfile',
    write: true,
    needs: (state) => (state.profile ? null : 'محتاج ShowProfile ينجح الأول'),
    form: (state) => {
      const form = new FormData();
      form.append('FullName', state.profile.fullName);
      form.append('Phone', state.profile.phone || '01000000000');
      form.append('Gavernate', state.profile.gavernate);
      form.append('City', state.profile.city);
      form.append('gender', String(state.profile.gender));
      return form;
    },
    expect: [200],
  });

  runner.add({
    group: profile,
    name: 'PUT UpdatePassword بكلمة سر قديمة غلط بيرجع 400',
    role: 'employee',
    method: 'PUT',
    path: '/Profile/UpdatePassword',
    body: () => ({
      currentPassword: 'definitely-not-the-password',
      newPassword: 'Temp@12345',
      confirmPassword: 'Temp@12345',
    }),
    expect: [400],
  });

  runner.add({
    group: profile,
    name: 'PUT UpdatePassword بجسم فاضي بيرجع 400',
    role: 'employee',
    method: 'PUT',
    path: '/Profile/UpdatePassword',
    body: () => ({}),
    expect: [400],
  });
}
