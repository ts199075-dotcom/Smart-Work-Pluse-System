// Reward.

import { shapes } from '../lib/expect.mjs';

export default function register(runner) {
  const group = 'Reward';

  runner.add({
    group,
    name: 'GET my-rewards للموظف',
    role: 'employee',
    method: 'GET',
    path: '/Reward/my-rewards',
    expect: [200],
    shape: { message: 'string', data: { __array: shapes.reward } },
    verify: (res, ctx) => {
      const list = res.data && res.data.data;
      if (Array.isArray(list) && list.length) ctx.state.rewardId = list[0].id;
      return null;
    },
  });

  runner.add({
    group,
    name: 'GET my-rewards بفلتر isIncludedInPayroll=false',
    role: 'employee',
    method: 'GET',
    path: '/Reward/my-rewards',
    query: () => ({ isIncludedInPayroll: 'false' }),
    expect: [200],
    shape: { message: 'string', data: { __array: shapes.reward } },
  });

  runner.add({
    group,
    name: 'GET ملخص المكافآت للموظف',
    role: 'employee',
    method: 'GET',
    path: '/Reward/summary',
    expect: [200],
    shape: {
      message: 'string',
      data: {
        totalEarned: 'number',
        pendingPayrollAmount: 'number',
        includedInPayrollAmount: 'number',
        netActiveGreenCards: 'number',
        greenCardsRequiredForReward: 'number',
        cardsRemainingForNextReward: 'number',
        progressPercentage: 'number',
      },
    },
  });

  runner.add({
    group,
    name: 'GET leaderboard',
    role: 'employee',
    method: 'GET',
    path: '/Reward/leaderboard',
    query: () => ({ top: 5 }),
    expect: [200],
    shape: {
      message: 'string',
      data: {
        __array: {
          rank: 'number',
          employeeId: 'string',
          employeeName: 'string',
          netActiveGreenCards: 'number',
          totalRewardsEarned: 'number',
        },
      },
    },
  });

  runner.add({
    group,
    name: 'GET leaderboard بعدد غلط',
    role: 'employee',
    method: 'GET',
    path: '/Reward/leaderboard',
    query: () => ({ top: 0 }),
    expect: [200, 400],
    warn: { 400: 'top لازم يكون أكبر من صفر' },
  });

  runner.add({
    group,
    name: 'GET كل المكافآت (أدمن)',
    role: 'admin',
    method: 'GET',
    path: '/Reward/all',
    expect: [200],
    shape: { message: 'string', data: { __array: shapes.reward } },
    verify: (res, ctx) => {
      const list = res.data && res.data.data;
      if (Array.isArray(list) && list.length) ctx.state.anyRewardId = list[0].id;
      return null;
    },
  });

  runner.add({
    group,
    name: 'GET كل المكافآت (Finance)',
    role: 'finance',
    method: 'GET',
    path: '/Reward/all',
    expect: [200],
    shape: { message: 'string', data: { __array: shapes.reward } },
  });

  runner.add({
    group,
    name: 'GET مكافأة بالمعرّف',
    role: 'admin',
    method: 'GET',
    path: (state) => '/Reward/' + (state.anyRewardId || state.rewardId),
    needs: (state) => (state.anyRewardId || state.rewardId ? null : 'مفيش مكافآت'),
    expect: [200],
    shape: { message: 'string', data: shapes.reward },
  });

  runner.add({
    group,
    name: 'GET مكافأة مش موجودة',
    role: 'admin',
    method: 'GET',
    path: '/Reward/999999',
    expect: [404],
  });

  runner.add({
    group,
    name: 'POST تقييم مكافآت موظف (WRITE)',
    role: 'admin',
    method: 'POST',
    path: (state) => '/Reward/evaluate/' + state.employeeUserId,
    write: true,
    needs: (state) => (state.employeeUserId ? null : 'مفيش معرّف موظف'),
    expect: [200],
    shape: {
      message: 'string',
      data: {
        employeeId: 'string',
        employeeName: 'string',
        greenCardsBeforeSettlement: 'number',
        settledCardsCount: 'number',
        netActiveGreenCards: 'number',
        greenCardsRequiredForReward: 'number',
        rewardsCreated: 'number',
        totalRewardAmount: 'number',
        remainingGreenCards: 'number',
      },
    },
  });

  runner.add({
    group,
    name: 'POST تقييم مكافآت كل الموظفين (WRITE)',
    role: 'finance',
    method: 'POST',
    path: '/Reward/evaluate-all',
    write: true,
    expect: [200],
    shape: {
      message: 'string',
      data: {
        employeesEvaluated: 'number',
        employeesRewarded: 'number',
        totalRewardsCreated: 'number',
        totalRewardAmount: 'number',
        results: 'array',
      },
    },
  });

  runner.add({
    group,
    name: 'منع الموظف من قائمة كل المكافآت',
    role: 'employee',
    method: 'GET',
    path: '/Reward/all',
    expect: [403],
  });

  runner.add({
    group,
    name: 'منع HR من قائمة كل المكافآت',
    role: 'hr',
    method: 'GET',
    path: '/Reward/all',
    expect: [403],
  });

  runner.add({
    group,
    name: 'منع الموظف من تقييم المكافآت',
    role: 'employee',
    method: 'POST',
    path: '/Reward/evaluate-all',
    expect: [403],
  });
}
