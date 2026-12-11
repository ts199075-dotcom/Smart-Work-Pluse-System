// Shape and status helpers used by the API test runner.
// No dependencies: everything here is plain JavaScript.

export function typeOf(value) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
}

// A spec is either a type string ("string", "number", "boolean", "array",
// "object", "any", or "x|y" unions) or a nested object. Inside an object a key
// ending in "?" is optional, and a "__array" key describes array items.
function typeMatches(value, type) {
  const allowed = type.split('|');
  const actual = typeOf(value);
  return allowed.some((entry) => entry === 'any' || entry === actual);
}

function checkValue(value, spec, label, problems, notes) {
  if (typeof spec === 'string') {
    if (!typeMatches(value, spec)) {
      problems.push(label + ': متوقع ' + spec + '، وصل ' + typeOf(value));
    }
    return;
  }

  if (!spec || typeof spec !== 'object') return;

  if (Object.prototype.hasOwnProperty.call(spec, '__array')) {
    if (typeOf(value) !== 'array') {
      problems.push(label + ': متوقع array، وصل ' + typeOf(value));
      return;
    }
    if (value.length === 0) {
      notes.push(label + ': array فاضي، فشكل العناصر متفحصش');
      return;
    }
    value
      .slice(0, 3)
      .forEach((item, index) =>
        checkValue(item, spec.__array, label + '[' + index + ']', problems, notes)
      );
    return;
  }

  if (typeOf(value) !== 'object') {
    problems.push(label + ': متوقع object، وصل ' + typeOf(value));
    return;
  }

  for (const [rawKey, childSpec] of Object.entries(spec)) {
    const optional = rawKey.endsWith('?');
    const key = optional ? rawKey.slice(0, -1) : rawKey;
    const present = Object.prototype.hasOwnProperty.call(value, key);

    if (!present) {
      if (!optional) problems.push(label + '.' + key + ': الحقل مش موجود');
      continue;
    }

    checkValue(value[key], childSpec, label + '.' + key, problems, notes);
  }
}

export function checkShape(value, spec, label = 'response') {
  const problems = [];
  const notes = [];
  if (!spec) return { problems, notes };
  checkValue(value, spec, label, problems, notes);
  return { problems, notes };
}

// Common shapes reused by more than one endpoint.
export const shapes = {
  notification: {
    id: 'number',
    type: 'string',
    message: 'string',
    isRead: 'boolean',
    createdAt: 'string',
  },
  fine: {
    id: 'number',
    userId: 'string',
    userFullName: 'string',
    type: 'string',
    amount: 'number',
    blocksCheckIn: 'boolean',
    status: 'string',
    issuedAt: 'string',
  },
  card: {
    id: 'number',
    userName: 'string',
    userId: 'string',
    color: 'string',
    source: 'string',
    status: 'string',
    issuedAt: 'string',
  },
  attendanceRecord: {
    id: 'number',
    username: 'string',
    date: 'string',
    status: 'string',
    isLeaveDay: 'boolean',
  },
  overtimeSession: {
    id: 'number',
    employeeId: 'string',
    projectId: 'number',
    projectName: 'string',
    durationMinutes: 'number',
    amount: 'number',
    isHoliday: 'boolean',
    status: 'number|string',
    reason: 'string',
  },
  payroll: {
    id: 'number',
    employeeId: 'string',
    employeeName: 'string',
    year: 'number',
    month: 'number',
    baseSalary: 'number',
    overtimeTotal: 'number',
    rewardsTotal: 'number',
    grossSalary: 'number',
    finesTotal: 'number',
    totalDeductions: 'number',
    netSalary: 'number',
    status: 'number|string',
    createdAt: 'string',
  },
  project: {
    id: 'number',
    name: 'string',
    leaderId: 'string',
    leaderName: 'string',
    status: 'string',
    startDate: 'string',
    expectedEndDate: 'string',
  },
  projectTask: {
    id: 'number',
    projectId: 'number',
    projectName: 'string',
    title: 'string',
    status: 'string',
    percentComplete: 'number',
  },
  reward: {
    id: 'number',
    employeeId: 'string',
    employeeName: 'string',
    amount: 'number',
    createdAt: 'string',
    isIncludedInPayroll: 'boolean',
  },
  companySetting: {
    id: 'number',
    workStartTime: 'string',
    workEndTime: 'string',
    blueWindowMinutes: 'number',
    greenForReward: 'number',
    blueForFine: 'number',
    blackForFine: 'number',
    rewardAmount: 'number',
    blueFineAmount: 'number',
    blackFineAmount: 'number',
    requireFinePaymentBeforeCheckIn: 'boolean',
    enableOvertime: 'boolean',
    workingHoursPerDay: 'number',
    maxOvertimeMinutes: 'number',
  },
};
