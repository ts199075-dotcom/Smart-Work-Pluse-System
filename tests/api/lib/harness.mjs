// Shared runner for the Smart Work Pulse API tests.
// Plain Node: no packages, built-in fetch only.

import { checkShape } from './expect.mjs';

const env = process.env;

export const config = {
  baseUrl: (env.SWPS_API_URL || 'https://localhost:7295').replace(/\/+$/, ''),
  password: env.SWPS_PASSWORD || 'Seed@2026',
  domain: env.SWPS_EMAIL_DOMAIN || '@smartworkspace.local',
  timeoutMs: Number(env.SWPS_TIMEOUT_MS || 20000),
  writes: env.SWPS_WRITES === '1',
  debug: env.SWPS_DEBUG === '1',
};

export const accounts = {
  admin: env.SWPS_ADMIN_EMAIL || 'seed.admin',
  manager: env.SWPS_MANAGER_EMAIL || 'seed.manager',
  hr: env.SWPS_HR_EMAIL || 'seed.hr',
  finance: env.SWPS_FINANCE_EMAIL || 'seed.finance',
  employee: env.SWPS_EMPLOYEE_EMAIL || 'seed.employee1',
  employee2: env.SWPS_EMPLOYEE2_EMAIL || 'seed.employee2',
};

export function emailFor(role) {
  const value = accounts[role];
  if (!value) throw new Error('حساب غير معروف: ' + role);
  return value.includes('@') ? value : value + config.domain;
}

const host = new URL(config.baseUrl).hostname;
export const isLocalHost = ['localhost', '127.0.0.1', '::1'].includes(host);

// The backend runs on a self-signed certificate locally. Only switch
// verification off when the target really is this machine.
if (config.baseUrl.startsWith('https:') && isLocalHost) {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
}

export async function http(method, path, options = {}) {
  const url = new URL(config.baseUrl + '/api' + path);
  const query = typeof options.query === 'function' ? options.query() : options.query;

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
    }
  }

  const headers = {};
  if (options.token) headers.Authorization = 'Bearer ' + options.token;

  let body;
  if (options.form) {
    body = options.form;
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.body);
  }

  const started = Date.now();
  const response = await fetch(url, {
    method,
    headers,
    body,
    signal: AbortSignal.timeout(config.timeoutMs),
  });
  const text = await response.text();

  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  return {
    status: response.status,
    ok: response.ok,
    data,
    text,
    ms: Date.now() - started,
    url: url.toString(),
  };
}

export function decodeJwt(token) {
  const payload = String(token).split('.')[1];
  if (!payload) return {};
  const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(Buffer.from(normalized, 'base64').toString('utf8'));
}

function claim(claims, suffix) {
  const key = Object.keys(claims).find(
    (name) => name === suffix || name.endsWith('/' + suffix)
  );
  return key ? claims[key] : undefined;
}

export function createRunner() {
  const cases = [];
  const results = [];
  const logins = {};
  const state = {};

  async function login(role) {
    if (logins[role]) return logins[role];

    const email = emailFor(role);
    const response = await http('POST', '/UserAuth/login', {
      body: { email, password: config.password, rememberMe: false },
    });

    const data = response.data || {};
    if (response.status !== 200 || !data.token) {
      throw new Error(
        'تسجيل دخول ' + email + ' فشل (HTTP ' + response.status + ')' +
          ' — اتأكد إن السيرفر شغال والحسابات موجودة في الداتابيز'
      );
    }

    if (data.status !== 0) {
      throw new Error('تسجيل دخول ' + email + ' رجع status=' + data.status);
    }

    const claims = decodeJwt(data.token);
    logins[role] = {
      role,
      email,
      token: data.token,
      userId: claim(claims, 'nameidentifier'),
      tokenRole: claim(claims, 'role'),
      claims,
    };

    return logins[role];
  }

  function add(testCase) {
    cases.push(testCase);
  }

  function skipNote(testCase) {
    if (testCase.skip) return testCase.skip;
    if (!testCase.write) return null;
    if (!config.writes) return 'اختبار كتابة: متشغلش. شغّله بـ SWPS_WRITES=1 على داتابيز محلية';
    if (!isLocalHost) return 'اختبار كتابة مرفوض: ' + host + ' مش localhost';
    return null;
  }

  async function runCase(testCase, index) {
    const result = {
      index,
      group: testCase.group,
      name: testCase.name,
      role: testCase.role || 'anon',
      method: testCase.method || 'GET',
      path: typeof testCase.path === 'function' ? '(dynamic)' : testCase.path,
      expected: '',
      actual: '',
      state: 'PASS',
      notes: [],
      ms: 0,
    };

    const skip = skipNote(testCase);
    if (skip) {
      result.state = 'SKIP';
      result.actual = '-';
      result.notes.push(skip);
      return result;
    }

    if (typeof testCase.needs === 'function') {
      const reason = testCase.needs(state);
      if (reason) {
        result.state = 'SKIP';
        result.actual = '-';
        result.notes.push(reason);
        return result;
      }
    }

    const expectedList = testCase.expect || [200];
    result.expected = expectedList.join('/');

    let token;
    try {
      if (testCase.role) token = (await login(testCase.role)).token;
    } catch (error) {
      result.state = 'FAIL';
      result.actual = '-';
      result.notes.push(error.message);
      return result;
    }

    const path = typeof testCase.path === 'function' ? testCase.path(state) : testCase.path;
    result.path = path;

    const query = typeof testCase.query === 'function' ? testCase.query(state) : testCase.query;
    const body = typeof testCase.body === 'function' ? testCase.body(state) : testCase.body;
    const form = typeof testCase.form === 'function' ? testCase.form(state) : testCase.form;

    let response;
    try {
      response = await http(testCase.method || 'GET', path, { token, query, body, form });
    } catch (error) {
      result.state = 'FAIL';
      result.actual = 'ERR';
      result.notes.push(
        error.name === 'TimeoutError'
          ? 'السيرفر مردش خلال ' + config.timeoutMs + 'ms'
          : 'الطلب فشل: ' + error.message
      );
      return result;
    }

    result.actual = String(response.status);
    result.ms = response.ms;

    const warnNote = testCase.warn && testCase.warn[response.status];
    if (!expectedList.includes(response.status)) {
      if (warnNote) {
        result.state = 'WARN';
        result.notes.push('HTTP ' + response.status + ': ' + warnNote);
      } else {
        result.state = 'FAIL';
        result.notes.push('متوقع ' + result.expected + '، وصل ' + response.status);
        const snippet = (response.text || '').slice(0, 220).replace(/\s+/g, ' ');
        if (snippet) result.notes.push('الرد: ' + snippet);
      }
      return result;
    }

    if (warnNote) result.notes.push('HTTP ' + response.status + ': ' + warnNote);

    if (testCase.shape) {
      const shape = checkShape(response.data, testCase.shape, 'body');
      for (const problem of shape.problems) {
        result.state = 'FAIL';
        result.notes.push(problem);
      }
      for (const note of shape.notes) result.notes.push(note);
    }

    if (typeof testCase.verify === 'function' && result.state !== 'FAIL') {
      try {
        const extra = await testCase.verify(response, { state, config, login, http });
        if (Array.isArray(extra) && extra.length) {
          result.state = 'FAIL';
          result.notes.push(...extra);
        } else if (typeof extra === 'string' && extra) {
          result.notes.push(extra);
        }
      } catch (error) {
        result.state = 'FAIL';
        result.notes.push(error.message);
      }
    }

    if (config.debug) {
      result.notes.push('URL: ' + response.url);
      const snippet = (response.text || '').slice(0, 300).replace(/\s+/g, ' ');
      if (snippet) result.notes.push('الرد: ' + snippet);
    }

    return result;
  }

  async function run(filter) {
    let counter = 0;
    for (const testCase of cases) {
      if (filter && !testCase.group.toLowerCase().includes(filter.toLowerCase())) continue;
      counter += 1;
      results.push(await runCase(testCase, counter));
    }
    return results;
  }

  return { add, run, login, state, cases, results };
}
