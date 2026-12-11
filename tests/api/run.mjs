#!/usr/bin/env node
// Smart Work Pulse — API test runner.
//
//   node tests/api/run.mjs              read-only checks
//   node tests/api/run.mjs Admin        one controller group only
//   SWPS_WRITES=1 node tests/api/run.mjs   also run the cases that write
//
// See README.md in this folder for the accounts, environment variables and
// what the write cases touch.

import { config, createRunner, http, isLocalHost } from './lib/harness.mjs';
import authSuite from './suites/auth.mjs';
import adminSuite from './suites/admin.mjs';
import attendanceSuite from './suites/attendance.mjs';
import hrSuite from './suites/hr.mjs';
import overtimeSuite from './suites/overtime.mjs';
import financeSuite from './suites/finance.mjs';
import projectsSuite from './suites/projects.mjs';
import rewardSuite from './suites/reward.mjs';

const filterArg = process.argv.slice(2).find((arg) => !arg.startsWith('-'));
const runner = createRunner();

const now = new Date();
runner.state.period = { year: now.getFullYear(), month: now.getMonth() + 1 };

authSuite(runner);
adminSuite(runner);
attendanceSuite(runner);
hrSuite(runner);
overtimeSuite(runner);
financeSuite(runner);
projectsSuite(runner);
rewardSuite(runner);

function pad(text, width) {
  const value = String(text ?? '');
  if (value.length > width) return value.slice(0, Math.max(0, width - 2)) + '..';
  return value + ' '.repeat(width - value.length);
}

function render(results) {
  const groups = [...new Set(results.map((result) => result.group))];
  let lastGroup = null;

  for (const result of results) {
    if (result.group !== lastGroup) {
      lastGroup = result.group;
      console.log('');
      console.log('── ' + result.group + ' ' + '─'.repeat(Math.max(0, 100 - result.group.length)));
      console.log(
        pad('#', 4) +
          pad('ROLE', 11) +
          pad('METHOD', 7) +
          pad('ENDPOINT', 54) +
          pad('EXP', 9) +
          pad('GOT', 5) +
          'RESULT'
      );
    }

    console.log(
      pad(result.index, 4) +
        pad(result.role, 11) +
        pad(result.method, 7) +
        pad(result.path, 54) +
        pad(result.expected, 9) +
        pad(result.actual, 5) +
        result.state
    );

    for (const note of result.notes) {
      console.log('    ↳ ' + note);
    }
  }

  console.log('');
  console.log('المجموعات: ' + groups.join(', '));
}

async function main() {
  console.log('Smart Work Pulse — API tests');
  console.log('السيرفر: ' + config.baseUrl);
  console.log(
    'الوضع: ' +
      (config.writes
        ? isLocalHost
          ? 'قراءة وكتابة (SWPS_WRITES=1)'
          : 'قراءة فقط — الكتابة مرفوضة لأن السيرفر مش localhost'
        : 'قراءة فقط (الكتابة متقفلة)')
  );
  if (filterArg) console.log('فلتر: ' + filterArg);

  try {
    const probe = await http('POST', '/UserAuth/login', { body: {} });
    if (!probe.status) throw new Error('no response');
  } catch (error) {
    console.log('');
    console.log('مش قادر أوصل للسيرفر: ' + config.baseUrl);
    console.log('شغّل الباك الأول (dotnet run) أو ظبط SWPS_API_URL.');
    console.log('التفاصيل: ' + error.message);
    process.exit(2);
  }

  const roles = ['admin', 'manager', 'hr', 'finance', 'employee'];
  for (const role of roles) {
    const session = await runner.login(role);
    runner.state[role + 'UserId'] = session.userId;
    console.log('دخول ' + session.email + ' ✓ (' + role + ')');
  }

  const results = await runner.run(filterArg);
  render(results);

  const count = (state) => results.filter((result) => result.state === state).length;
  const total = results.length;

  console.log('');
  console.log('════════════════════════════════════════════════════════════════════');
  console.log(
    'PASS ' + count('PASS') +
      '   WARN ' + count('WARN') +
      '   FAIL ' + count('FAIL') +
      '   SKIP ' + count('SKIP') +
      '   (إجمالي ' + total + ' حالة)'
  );

  const failed = results.filter((result) => result.state === 'FAIL');
  if (failed.length) {
    console.log('');
    console.log('فشل:');
    for (const result of failed) {
      console.log('  · ' + result.group + ' — ' + result.name + ' (' + result.method + ' ' + result.path + ')');
      for (const note of result.notes) console.log('      ' + note);
    }
  }

  const warned = results.filter((result) => result.state === 'WARN');
  if (warned.length) {
    console.log('');
    console.log('تحذيرات (سلوك موجود بس مش المفروض):');
    for (const result of warned) {
      console.log('  · ' + result.group + ' — ' + result.name + ' → ' + result.notes.join(' | '));
    }
  }

  const skipped = results.filter((result) => result.state === 'SKIP');
  const writeSkipped = skipped.filter((result) => result.name.includes('(WRITE)'));
  const otherSkipped = skipped.filter((result) => !result.name.includes('(WRITE)'));

  if (writeSkipped.length) {
    console.log('');
    console.log(
      'حالات الكتابة المتقفلة: ' + writeSkipped.length + ' — شغّلها بـ SWPS_WRITES=1 على داتابيز محلية'
    );
  }

  if (otherSkipped.length) {
    console.log('');
    console.log('متشغلتش لباقي الأسباب (' + otherSkipped.length + '):');
    for (const result of otherSkipped) {
      console.log('  · ' + result.group + ' — ' + result.name + ': ' + result.notes.join(' | '));
    }
  }

  process.exit(failed.length ? 1 : 0);
}

main().catch((error) => {
  console.error('الرنر وقع: ' + error.message);
  process.exit(2);
});
