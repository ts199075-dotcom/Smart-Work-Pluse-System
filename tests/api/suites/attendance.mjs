// AttendanceRecordAndCard and Card.

export default function register(runner) {
  const group = 'AttendanceRecordAndCard';

  runner.add({
    group,
    name: 'GET GetAllAttendanceRecords للموظف',
    role: 'employee',
    method: 'GET',
    path: '/AttendanceRecordAndCard/GetAllAttendanceRecords',
    expect: [200],
    shape: {
      success: 'boolean',
      message: 'string',
      data: {
        __array: {
          id: 'number',
          applicationuserId: 'string',
          fullName: 'string',
          date: 'string',
          statusRecord: 'number|string',
          isLeaveDay: 'boolean',
        },
      },
    },
    verify: (res, ctx) => {
      const list = res.data && res.data.data;
      if (Array.isArray(list) && list.length) ctx.state.myAttendanceId = list[0].id;
      return null;
    },
  });

  runner.add({
    group,
    name: 'GET GetAttendanceRecordById لسجل بتاع الموظف',
    role: 'employee',
    method: 'GET',
    path: (state) => '/AttendanceRecordAndCard/GetAttendanceRecordById/' + state.myAttendanceId,
    needs: (state) => (state.myAttendanceId ? null : 'الموظف ملوش سجلات حضور'),
    expect: [200],
    shape: { success: 'boolean', data: { id: 'number', fullName: 'string' } },
  });

  runner.add({
    group,
    name: 'GET GetAttendanceRecordById لمعرّف مش موجود',
    role: 'employee',
    method: 'GET',
    path: '/AttendanceRecordAndCard/GetAttendanceRecordById/999999',
    expect: [404],
  });

  runner.add({
    group,
    name: 'POST Checkin (WRITE)',
    role: 'employee',
    method: 'POST',
    path: '/AttendanceRecordAndCard/Checkin',
    write: true,
    expect: [200, 400],
    warn: {
      400: 'الحضور مقفول في الوقت ده أو الموظف سجّل حضوره قبل كده',
    },
    verify: (res) => {
      if (res.status === 400) return null;
      if (!res.data || res.data.success !== true) return ['رد الحضور الناجح لازم يكون success=true'];
      if (!res.data.attendance || typeof res.data.attendance.id !== 'number') {
        return ['الرد ناقص attendance.id'];
      }
      return null;
    },
  });

  runner.add({
    group,
    name: 'POST CheckOut (WRITE)',
    role: 'employee',
    method: 'POST',
    path: '/AttendanceRecordAndCard/CheckOut',
    write: true,
    expect: [200, 400],
    warn: { 400: 'الانصراف مسموح في آخر 10 دقايق من يوم العمل بس' },
  });

  runner.add({
    group,
    name: 'الحضور من غير توكن',
    role: null,
    method: 'GET',
    path: '/AttendanceRecordAndCard/GetAllAttendanceRecords',
    expect: [401],
  });

  // ---------------------------------------------------------------------
  const cards = 'Card';

  runner.add({
    group: cards,
    name: 'GET GetAllCards للموظف',
    role: 'employee',
    method: 'GET',
    path: '/Card/GetAllCards',
    expect: [200, 404],
    warn: { 404: 'الموظف ملوش كروت' },
    shape: {
      __array: {
        applicationUserId: 'string',
        color: 'number|string',
        source: 'string',
        status: 'number|string',
        issuedAt: 'string',
      },
    },
  });

  runner.add({
    group: cards,
    name: 'GET GetCardById/999999',
    role: 'employee',
    method: 'GET',
    path: '/Card/GetCardById/999999',
    expect: [404],
  });

  runner.add({
    group: cards,
    name: 'PUT settle للموظف (WRITE)',
    role: 'employee',
    method: 'PUT',
    path: '/Card/settle',
    write: true,
    expect: [200, 400],
    warn: { 400: 'مفيش كروت تستاهل تسوية' },
  });

  runner.add({
    group: cards,
    name: 'PUT cancel لكارت مش موجود (أدمن)',
    role: 'admin',
    method: 'PUT',
    path: '/Card/cancel/999999',
    expect: [404],
  });

  runner.add({
    group: cards,
    name: 'منع الموظف من إلغاء كارت',
    role: 'employee',
    method: 'PUT',
    path: '/Card/cancel/1',
    expect: [403],
  });

  runner.add({
    group: cards,
    name: 'منع Finance من إلغاء كارت',
    role: 'finance',
    method: 'PUT',
    path: '/Card/cancel/1',
    expect: [403],
  });
}
