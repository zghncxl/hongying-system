'use strict';
/**
 * 端到端接口测试：启动独立服务（临时端口 + 临时数据副本），覆盖只读口径与写流程。
 * 运行：node test/e2e.test.js
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

const ROOT = path.join(__dirname, '..');
const PORT = 18091;
const BASE = `http://127.0.0.1:${PORT}`;
const TMP_DIR = path.join(ROOT, '.tmp');
const TMP_DATA = path.join(TMP_DIR, `e2e-${process.pid}.json`);

let passed = 0;
let failed = 0;
const failures = [];
function ok(cond, name, extra) {
  if (cond) {
    passed += 1;
  } else {
    failed += 1;
    failures.push(`${name}${extra !== undefined ? ' :: ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)) : ''}`);
    console.log(`  ✗ ${name}${extra !== undefined ? ' :: ' + (typeof extra === 'string' ? extra.slice(0, 300) : JSON.stringify(extra).slice(0, 300)) : ''}`);
  }
}
function eq(actual, expected, name) {
  ok(actual === expected, name, `expected=${JSON.stringify(expected)} actual=${JSON.stringify(actual)}`);
}
function deepEq(actual, expected, name) {
  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  ok(a === b, name, `expected=${b} actual=${a}`);
}
function section(t) {
  console.log(`\n== ${t}`);
}

function shToday() {
  return new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
}

async function req(method, urlPath, { token, body, headers } = {}) {
  const h = { ...(headers || {}) };
  if (token) h['X-App-Auth-Token'] = `Bearer ${token}`;
  let payload;
  if (body !== undefined) {
    if (typeof body === 'string') {
      payload = body;
    } else {
      h['Content-Type'] = 'application/json';
      payload = JSON.stringify(body);
    }
  }
  const res = await fetch(BASE + urlPath, { method, headers: h, body: payload });
  const ct = res.headers.get('content-type') || '';
  let data;
  if (ct.includes('application/json')) data = await res.json();
  else data = await res.text();
  return { status: res.status, data, headers: res.headers };
}
async function login(username, password) {
  const r = await req('POST', '/api/auth/login', { body: { username, password } });
  if (r.status !== 201 || !r.data.token) throw new Error(`login failed ${username}: ${r.status} ${JSON.stringify(r.data)}`);
  return r.data.token;
}

async function waitReady(child) {
  const start = Date.now();
  let stderr = '';
  child.stderr.on('data', (d) => {
    stderr += String(d);
  });
  while (Date.now() - start < 15000) {
    try {
      const r = await fetch(BASE + '/api/ping');
      if (r.ok) return;
    } catch {}
    if (child.exitCode !== null) throw new Error(`server exited early: ${stderr}`);
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`server start timeout: ${stderr}`);
}

async function main() {
  fs.mkdirSync(TMP_DIR, { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'data', 'app.json'), TMP_DATA);
  const child = spawn(process.execPath, ['server.js'], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(PORT), DATA_FILE: TMP_DATA },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let serverLog = '';
  child.stdout.on('data', (d) => {
    serverLog += String(d);
  });
  child.stderr.on('data', (d) => {
    serverLog += String(d);
  });

  try {
    await waitReady(child);
    const today = shToday();

    /* ----------------------------- A. 静态与安全 ----------------------------- */
    section('A. 静态资源与安全');
    {
      const r = await req('GET', '/');
      ok(r.status === 200 && String(r.data).includes('红鹰突击队实战应用管理系统'), 'GET / 返回入口页');
      ok(String(r.data).includes('/assets/hy-session.js') && String(r.data).includes('/assets/index-oMCwfPxe.js'), '入口页引用本地资源');
      ok(!String(r.data).includes('app_17k6khzthwx'), '入口页不含镜像路径');
      const csp = r.headers.get('content-security-policy') || '';
      ok(csp.includes("default-src 'self'") && csp.includes("script-src 'self'"), '入口页带 CSP');
      eq(r.headers.get('x-content-type-options'), 'nosniff', 'nosniff 头');
      const r2 = await req('GET', '/login');
      ok(r2.status === 200 && String(r2.data).includes('id="root"'), 'GET /login SPA 回退');
      const r3 = await req('GET', '/admin/personnel');
      ok(r3.status === 200 && String(r3.data).includes('id="root"'), 'GET /admin/* SPA 回退');
      const r4 = await req('GET', '/assets/basename.js');
      ok(r4.status === 200 && String(r4.data).includes('__BASENAME__'), '静态脚本 basename.js');
      const r5 = await req('GET', '/assets/not-exist-xyz.js');
      eq(r5.status, 404, '缺失静态资源 404');
      const r6 = await req('GET', '/api/not-exist');
      eq(r6.status, 404, '未知接口 404');
      eq(r6.data.error.code, 'NOT_FOUND', '错误 code');
      ok(typeof r6.data.error.details === 'string' && JSON.parse(r6.data.error.details).statusCode === 404, '错误 details 结构');
      ok(typeof r6.data.error.timestamp === 'number', '错误 timestamp');
      const r7 = await req('GET', '/api/auth/me');
      eq(r7.status, 401, '未登录 401');
      eq(r7.data.error.message, '请先登录', '401 提示');
      const r8 = await req('POST', '/api/auth/login', { body: { username: 'admin', password: 'wrong-pass' } });
      eq(r8.status, 401, '密码错误 401');
      eq(r8.data.error.message, '用户名或密码错误', '密码错误提示');
      const r9 = await req('POST', '/api/auth/login', { body: { username: 'admin', password: 'admin123' }, headers: { Origin: 'http://evil.example.com' } });
      eq(r9.status, 403, '跨站 Origin 被拒绝');
      const r10 = await req('POST', '/api/auth/login', { body: 'username=admin', headers: { 'Content-Type': 'text/plain' } });
      eq(r10.status, 415, '非 JSON 请求被拒绝');
    }

    const admin = await login('admin', 'admin123');
    const member0 = await login('zghncxl', 'Hongying@2026');
    const me0 = await req('GET', '/api/auth/me', { token: member0 });
    eq(me0.data.role, 'member', '队员登录角色');
    eq(me0.data.personnelId, '2f783be3-4a79-4b44-9048-b20a58d1dc4b', '队员绑定人员');

    /* ----------------------------- B. 只读接口口径 ----------------------------- */
    section('B. 只读接口与数据口径');
    {
      const r = await req('GET', '/api/readiness', { token: admin });
      eq(r.data.level, 'normal', '初始战备等级');
      eq(r.data.label, '常规备勤', '战备标签');

      const ov = await req('GET', '/api/combat/overview', { token: admin });
      eq(ov.data.total, 38, '战力总览人数');
      eq(ov.data.items[0].name, '郑浩南', '战力第一名');
      eq(ov.data.items[0].comprehensiveScore, 98.5, '第一名综合分');
      const cxl = ov.data.items.find((x) => x.name === '陈潇磊');
      eq(cxl.rank, 5, '陈潇磊总排名');
      eq(cxl.positionRank, 1, '陈潇磊岗位排名');
      eq(cxl.positionTotal, 2, '狙击手人数');
      const scoresOrdered = ov.data.items.every((x, i, arr) => i === 0 || arr[i - 1].comprehensiveScore >= x.comprehensiveScore);
      ok(scoresOrdered, '总览按综合分降序');
      eq(ov.data.items[18].name, '沈剑伟', '同分按 ID 升序（第19名）');
      eq(ov.data.items[37].name, '韩晓', '同分按 ID 升序（第38名）');

      const grouped = await req('GET', '/api/combat/ranking/grouped', { token: admin });
      eq(grouped.data.groups.length, 5, '分组排行岗位数');
      deepEq(grouped.data.groups[0].items.map((x) => x.rank), [1, 2, 3], '分组内排名从1开始');
      eq(grouped.data.groups[0].position, '指挥员', '首组岗位');
      eq(grouped.data.total, 38, '分组总数');

      const around = await req('GET', '/api/combat/ranking/2f783be3-4a79-4b44-9048-b20a58d1dc4b/around', { token: admin });
      eq(around.data.currentRank, 5, 'around 当前排名');
      deepEq(around.data.items.map((x) => x.rank), [3, 4, 5, 6, 7], 'around 前后2名');
      eq(around.data.positionRank, 1, 'around 岗位排名');
      const around404 = await req('GET', '/api/combat/ranking/3944ed92-b3f9-4131-9f0e-5e8961aef5f4/around', { token: admin });
      eq(around404.status, 404, '非人员ID的 around 404');

      const p1 = await req('GET', '/api/combat/personnel/2f783be3-4a79-4b44-9048-b20a58d1dc4b', { token: admin });
      deepEq(
        {
          s: p1.data.shooting,
          e: p1.data.endurance,
          c: p1.data.core,
          p: p1.data.professional,
          comp: p1.data.comprehensive,
          avg: p1.data.average,
          sd: p1.data.stdDev,
          low: p1.data.lowestTwo,
        },
        {
          s: { score: 95, label: '待测' },
          e: { score: 90, label: '待测' },
          c: { score: 90, label: '待测' },
          p: { score: 95, label: '待测' },
          comp: { score: 92.5, label: '已计算' },
          avg: 92.5,
          sd: 2.2,
          low: ['速耐能力', '核心力量'],
        },
        '个人战力口径（陈潇磊）'
      );
      const p2 = await req('GET', '/api/combat/personnel/d9e2e301-a7d4-4a1d-bd93-4f296a87b1e9', { token: admin });
      deepEq([p2.data.shooting.score, p2.data.endurance.score, p2.data.core.score, p2.data.professional.score, p2.data.comprehensive.score, p2.data.stdDev, p2.data.lowestTwo], [92, 91, 100, 100, 95.8, 3.8, ['速耐能力', '射击能力']], '个人战力口径（陈嘉威）');
      const p3 = await req('GET', '/api/combat/personnel/e9625faa-cc11-4612-b56c-825e233dd5b4', { token: admin });
      eq(p3.data.comprehensive.score, 60, '0 基础分兜底为 60');

      const ao = await req('GET', '/api/analysis/overview', { token: admin });
      deepEq(ao.data.avgScores, { shooting: 72.6, endurance: 76, core: 78.7, professional: 72.7, comprehensive: 75 }, '总览均分');
      eq(ao.data.totalPersonnel, 38, '总览总人数');
      eq(ao.data.weakPersonnelCount, 20, '短板人数');
      eq(ao.data.warningCount, 0, '预警人数');
      eq(ao.data.pendingPersonnel.length, 21, '待录考核人数');
      eq(ao.data.latestAssessmentDate, '2026-12-31', '最近考核日期');
      eq(ao.data.cityInnerStats.total, 18, '市内人数');
      eq(ao.data.cityOuterStats.total, 20, '市外人数');
      deepEq(ao.data.dutyStatusStats[0], { status: '在岗', count: 35, percentage: 92.1 }, '在岗统计');
      deepEq(ao.data.regionStats, [
        { region: '东部协作区', count: 8 },
        { region: '中部协作区（市本级）', count: 5 },
        { region: '西部协作区', count: 12 },
        { region: '市局部门', count: 13 },
      ], '区域统计');

      const as = await req('GET', '/api/analysis/situation', { token: admin });
      eq(as.data.totalUnits, 14, '单位数');
      eq(as.data.assessmentCount, 67, '考核数');
      eq(as.data.positionStats.length, 7, '岗位统计数');
      eq(as.data.recentAssessments.length, 5, '最近考核数');
      eq(as.data.recentAssessments[0].personnelName, '陈国宇', '最近考核人员');
      deepEq(as.data.reviewWarnings.scope, 'self', '态势复评默认范围');
      deepEq(as.data.todayLocationStats, { inside: 35, outside: 3, total: 38 }, '今日市域分布');
      deepEq(as.data.areaSummaries.map((a) => [a.key, a.total, a.onDuty]), [['east', 8, 8], ['central', 5, 5], ['west', 12, 12], ['city', 13, 10]], '区域在位汇总');

      const rd = await req('GET', '/api/analysis/review-due?days=365&scope=365', { token: admin });
      eq(rd.status, 400, 'review-due 非法 scope 400');
      const rd2 = await req('GET', '/api/analysis/review-due?days=365&scope=all', { token: admin });
      eq(rd2.data.upcomingCount, 22, '复评 365 天预警人数');
      eq(rd2.data.items.length, 22, '复评清单条数');
      eq(rd2.data.items[0].name, '余泽欣', '复评清单按姓名排序');
      deepEq([rd2.data.items[0].daysLeft, rd2.data.items[0].dueDate, rd2.data.items[0].status], [364, '2027-12-30', 'upcoming'], '复评到期日计算');
      const rd3 = await req('GET', '/api/analysis/review-due', { token: admin });
      deepEq([rd3.data.scope, rd3.data.windowDays, rd3.data.totalWarningCount], ['self', 60, 0], '复评默认参数');
      const rd4 = await req('GET', '/api/analysis/review-due?days=365&scope=all', { token: member0 });
      eq(rd4.status, 403, '队员无 data:view_all 不能查全员复评');

      const wk = await req('GET', '/api/analysis/weak-personnel', { token: admin });
      eq(wk.data.length, 20, '短板清单人数');
      deepEq([wk.data[0].averageScore, wk.data[0].weakDimensions.length], [60, 4], '短板清单条目');
      const wk400 = await req('GET', '/api/analysis/weak-personnel?dimension=bad', { token: admin });
      eq(wk400.status, 400, 'weak-personnel 非法维度 400');
      const wk2 = await req('GET', '/api/analysis/weak-personnel?dimension=shooting', { token: admin });
      eq(wk2.data.length, 20, 'weak-personnel 维度筛选');
      const wkSelf = await req('GET', '/api/analysis/weak-personnel', { token: member0 });
      eq(wkSelf.status, 403, '队员无 analysis:view 403');

      const ar = await req('GET', '/api/analysis/areas', { token: admin });
      deepEq(ar.data.groups.map((g) => [g.key, g.total, g.onDuty, g.members[0].name]), [['east', 8, 8, '余泽欣'], ['central', 5, 5, '叶陈宸'], ['west', 12, 12, '宓思威'], ['city', 13, 10, '卢海']], '区域分布分组');
      eq(ar.data.totalPersonnel, 38, '区域分布总人数');

      const br = await req('GET', '/api/analysis/by-region', { token: admin });
      deepEq(br.data[0].avgScores, { shooting: 83.5, endurance: 92.1, core: 95, professional: 82.9, comprehensive: 88.4 }, '区域均分');
      const bp = await req('GET', '/api/analysis/by-position', { token: admin });
      eq(bp.data.length, 7, '岗位均分条目');
      eq(bp.data[1].count, 26, '突击手人数');

      const ds = await req('GET', '/api/dispatch/summary', { token: admin });
      eq(ds.data.total, 38, '调警汇总总数');
      const dsScope = await req('GET', '/api/dispatch/summary?regionScope=city_department', { token: admin });
      eq(dsScope.data.total, 13, '市局部门人数');
      const dsBad = await req('GET', '/api/dispatch/summary?regionScope=xx', { token: admin });
      eq(dsBad.status, 400, '非法区域范围 400');
      const bu = await req('GET', '/api/dispatch/by-unit', { token: admin });
      eq(bu.data.length, 14, '单位数');
      deepEq([bu.data[0].unit, bu.data[0].total], ['南湖巡特警大队', 2], '单位排序');
      const dp = await req('GET', '/api/dispatch/personnel?page=1&pageSize=10', { token: admin });
      eq(dp.data.total, 38, '调警人员总数');
      eq(typeof dp.data.items[0].professionalBase, 'string', '调警列表专业建档分为字符串');
      ok(/^\d+\.\d$/.test(dp.data.items[0].professionalBase), '专业建档分保留1位小数');
      ok('contactPhone' in dp.data.items[0] && 'todayReport' in dp.data.items[0], '调警人员附加字段');
      const dpFilter = await req('GET', '/api/dispatch/personnel?onDutyStatus=在岗&page=1&pageSize=100', { token: admin });
      const dp2 = await req('GET', '/api/dispatch/personnel?status=' + encodeURIComponent('在岗') + '&page=1&pageSize=100', { token: admin });
      eq(dp2.data.total, 35, '调警按在岗状态筛选');
      const dpTech = await req('GET', '/api/dispatch/personnel?keyword=' + encodeURIComponent('陈潇磊'), { token: admin });
      eq(dpTech.data.total, 1, '调警关键字筛选');
      eq(dpTech.data.items[0].todayReport.reportDate, today, '今日报备信息');
      const dpUnreported = await req('GET', '/api/dispatch/personnel?reportFilter=unreported&page=1&pageSize=100', { token: admin });
      eq(dpUnreported.data.total, 38 - 2, '未报备筛选');
      const dpPage = await req('GET', '/api/dispatch/personnel?page=1&pageSize=101', { token: admin });
      eq(dpPage.status, 400, 'pageSize 超过 100 返回 400');

      const ms = await req('GET', '/api/dispatch/me/status-history?page=1&pageSize=20', { token: member0 });
      eq(ms.status, 200, '队员状态记录 200');
      ok(ms.data.items.every((x) => x.personnelId === '2f783be3-4a79-4b44-9048-b20a58d1dc4b'), '队员状态记录仅本人');
      const cal = await req('GET', '/api/dispatch/me/duty-calendar?startDate=2026-12-01&endDate=2026-12-31', { token: member0 });
      eq(cal.status, 200, '队员日历 200');
      eq(cal.data.totalDays, 31, '日历总天数');
      eq(cal.data.unknownDays, 30, '日历未记录天数');
      eq(cal.data.days.length, 31, '日历条目数');
      const d31 = cal.data.days.find((x) => x.date === '2026-12-31');
      eq(d31.status, '在岗', '12-31 状态');
      eq(d31.segments.length, 3, '12-31 状态时段数');
      eq(d31.segments[0].startAt, '2026-12-30T16:00:00.000Z', '12-31 首段起点为本地零点');
      deepEq(cal.data.summary[0], { status: '在岗', days: 1, percentage: 3.2 }, '日历汇总在岗');
      const calBad = await req('GET', '/api/dispatch/me/duty-calendar?startDate=2025-01-01&endDate=2026-12-31', { token: member0 });
      eq(calBad.status, 400, '日历区间超 366 天 400');

      const asList = await req('GET', '/api/assessments?page=1&pageSize=10', { token: admin });
      eq(asList.data.total, 67, '考核列表总数');
      eq(asList.data.items[0].personnelName, '陈国宇', '考核列表按创建时间倒序');
      eq(asList.data.items[0].grade, '良好', '考核等级');
      const asFilter = await req('GET', '/api/assessments?dimension=' + encodeURIComponent('射击能力') + '&page=1&pageSize=200', { token: admin });
      ok(asFilter.data.items.length > 0 && asFilter.data.items.every((x) => x.dimension === '射击能力'), '考核按维度筛选');
      const asMineAdmin = await req('GET', '/api/assessments/mine', { token: admin });
      eq(asMineAdmin.status, 403, '未绑定人员的账号查询 mine 403');

      const logs = await req('GET', '/api/logs?page=1&pageSize=20', { token: admin });
      eq(logs.status, 200, '日志列表 200');
      ok(logs.data.total >= 474, '日志总数');
      eq(logs.data.items.length, 20, '日志分页大小');
      const logsF = await req('GET', '/api/logs?action=readiness_update&page=1&pageSize=20', { token: admin });
      eq(logsF.data.total, 4, '日志按动作筛选');
      const logsD = await req('GET', '/api/logs?startDate=2026-12-31&endDate=2026-12-31&page=1&pageSize=100', { token: admin });
      ok(logsD.data.items.every((x) => (x.createdAt >= '2026-12-30T16:00:00.000Z')), '日志日期筛选');

      const up = await req('GET', '/api/users?page=1&pageSize=100', { token: admin });
      eq(up.data.total, 42, '账号总数');
      ok(!('passwordHash' in up.data.items[0]), '账号列表不含密码哈希');
      eq(up.data.items[0].personnelName, '陈琪剑', '账号列表按创建时间倒序');
      const upPending = await req('GET', '/api/users?status=pending&page=1&pageSize=100', { token: admin });
      eq(upPending.data.total, 0, '初始无待审核账号');

      const tplP = await req('GET', '/api/data/template/personnel', { token: admin });
      eq(tplP.data.fields.length, 16, '人员模板字段数');
      ok(tplP.data.fields[0].label === '姓名' && tplP.data.example['姓名'] === '张三', '人员模板内容');
      const tplA = await req('GET', '/api/data/template/assessments', { token: admin });
      eq(tplA.data.fields.length, 12, '考核模板字段数');

      const exP = await req('GET', '/api/data/export/personnel', { token: admin });
      eq(exP.status, 200, '导出人员 200');
      ok(exP.data.replace(/^\uFEFF/, '').startsWith('姓名,编号,性别,所属区域,单位,联系电话,岗位,特长,在岗状态,入队时间,备注,射击能力建档分,速耐能力建档分,核心力量建档分,专业能力建档分,最近报备日期,在嘉情况'), '人员导出表头');
      const exLines = exP.data.split(/\r?\n/).filter(Boolean);
      eq(exLines.length, 39, '人员导出行数');
      ok(exLines[1].startsWith('余泽欣,'), '人员导出按姓名排序');
      ok(exLines[1].includes(',60,60,60,60.0,'), '专业能力建档分保留1位小数');
      const exA = await req('GET', '/api/data/export/assessments', { token: admin });
      ok(exA.data.replace(/^\uFEFF/, '').startsWith('人员姓名,考核名称,考核类型,能力维度,开始日期,结束日期,地点,教官,考核科目,成绩,等级,评语,参训时间（天）'), '考核导出表头');
      eq(exA.data.split(/\r?\n/).filter(Boolean).length, 68, '考核导出行数');

      const bk = await req('GET', '/api/data/backup', { token: admin });
      deepEq(Object.keys(bk.data), ['personnel', 'assessments', 'appUsers', 'combatSnapshots', 'operationLogs', 'statusChanges', 'dispatchPlans', 'dailyDutyReports'], '备份键集合');
      ok(!JSON.stringify(bk.data.appUsers).includes('passwordHash'), '备份不含密码哈希');
      eq(bk.data.personnel.length, 38, '备份人员数');

      const pl = await req('GET', '/api/dispatch/plans?page=1&pageSize=10', { token: admin });
      eq(pl.data.total, 1, '调警方案数');
      eq(pl.data.canManage, true, '管理员可管理方案');
      const plMember = await req('GET', '/api/dispatch/plans?page=1&pageSize=10', { token: member0 });
      eq(plMember.status, 200, '队员可查看方案列表');
      eq(plMember.data.canManage, false, '队员不可管理方案');
      const pex = await req('GET', '/api/dispatch/plans/export?id=4293fbc3-5167-483a-99a4-1ccc22b1c5f6', { token: admin });
      ok(pex.status === 200 && pex.data.replace(/^\uFEFF/, '').startsWith('调兵遣将方案ID,方案名称,备注,事件类型,特殊条件,警力需求,各岗人选,生成方式,计入出差人员,降低要求,创建人,创建时间'), '方案导出表头');
      ok(pex.data.includes('指挥员：叶朝有(002)；突击手：柴赞、陈国宇、陈嘉威；破拆手：戴建海；狙击手：陈潇磊(007)；支援手：宓思威'), '方案导出各岗人选格式');
      ok(pex.data.includes('2026-12-25 01:00:20'), '方案导出时间格式');
    }

    /* ----------------------------- C. 队员端流程 ----------------------------- */
    section('C. 队员端与权限');
    const memberId = me0.data.id;
    const memberPid = me0.data.personnelId;
    {
      const me = await req('GET', '/api/personnel/me/profile', { token: member0 });
      eq(me.status, 200, '队员个人档案 200');
      eq(me.data.id, memberPid, '队员个人档案 ID');
      const up = await req('PATCH', '/api/personnel/me/profile', { token: member0, body: { phone: '13800000000', remark: '队员自改' } });
      eq(up.status, 200, '队员修改个人资料 200');
      eq(up.data.phone, '13800000000', '队员修改电话');
      const upBad = await req('PATCH', '/api/personnel/me/profile', { token: member0, body: { joinDate: '2025/01/01' } });
      eq(upBad.status, 400, '非法入队日期 400');

      for (const [m, p, label] of [
        ['GET', '/api/users', '用户列表'],
        ['POST', '/api/personnel', '新增人员'],
        ['POST', '/api/assessments', '录入考核'],
        ['GET', '/api/logs', '操作日志'],
        ['GET', '/api/analysis/overview', '数据分析'],
        ['GET', '/api/data/backup', '整库备份'],
        ['POST', '/api/data/reset', '重置数据'],
        ['POST', '/api/dispatch/event-response/recommend', '事件推荐'],
        ['POST', '/api/dispatch/plans', '保存方案'],
        ['POST', '/api/combat/snapshot', '季度快照'],
        ['PUT', '/api/readiness', '切换战备'],
      ]) {
        const r = await req(m, p, { token: member0, body: m === 'GET' ? undefined : {} });
        eq(r.status, 403, `队员越权访问${label} 403`);
      }
      const own = await req('GET', '/api/combat/personnel/' + memberPid, { token: member0 });
      eq(own.status, 200, '队员查看本人战力 200');
      const other = await req('GET', '/api/combat/personnel/3916b23b-2d8f-452f-b9aa-8ed25a8390a2', { token: member0 });
      eq(other.status, 200, '队员可只读查看他人战力 200');

      const t0 = await req('GET', '/api/duty-reports/today', { token: member0 });
      eq(t0.status, 200, '今日报备查询 200');
      eq(t0.data.reported, true, '当日已报备');
      eq(t0.data.report.onDutyStatus, '在岗', '当日报备状态');
      const histBefore = await req('GET', '/api/dispatch/me/status-history?page=1&pageSize=100', { token: member0 });
      const beforeCount = histBefore.data.total;

      const put1 = await req('PUT', '/api/duty-reports/today', { token: member0, body: { personnelId: memberPid, onDutyStatus: '培训', locationScope: 'outside' } });
      eq(put1.status, 200, '提交报备 200');
      eq(put1.data.onDutyStatus, '培训', '报备返回状态');
      eq(put1.data.locationScope, 'outside', '报备返回位置');
      eq(put1.data.reportDate, today, '报备返回日期');
      ok(typeof put1.data.updatedAt === 'string', '报备返回更新时间');
      const prof1 = await req('GET', '/api/personnel/me/profile', { token: member0 });
      deepEq([prof1.data.onDutyStatus, prof1.data.lastLocationScope, prof1.data.lastReportDate], ['培训', 'outside', today], '报备同步更新人员档案');
      const hist1 = await req('GET', '/api/dispatch/me/status-history?page=1&pageSize=100', { token: member0 });
      eq(hist1.data.total, beforeCount + 1, '状态变化写入状态记录');
      deepEq([hist1.data.items[0].oldStatus, hist1.data.items[0].newStatus, hist1.data.items[0].source, hist1.data.items[0].locationScope], ['在岗', '培训', '每日报备', 'outside'], '状态记录内容');

      const put2 = await req('PUT', '/api/duty-reports/today', { token: member0, body: { personnelId: memberPid, onDutyStatus: '培训', locationScope: 'inside' } });
      eq(put2.status, 200, '仅位置变化报备 200');
      const hist2 = await req('GET', '/api/dispatch/me/status-history?page=1&pageSize=100', { token: member0 });
      eq(hist2.data.total, hist1.data.total, '状态未变化不新增记录');
      const prof2 = await req('GET', '/api/personnel/me/profile', { token: member0 });
      eq(prof2.data.lastLocationScope, 'inside', '仅位置变化更新位置');
      const putBad = await req('PUT', '/api/duty-reports/today', { token: member0, body: { personnelId: memberPid, onDutyStatus: '飞行', locationScope: 'inside' } });
      eq(putBad.status, 400, '非法状态报备 400');
      const putOther = await req('PUT', '/api/duty-reports/today', { token: member0, body: { personnelId: '3916b23b-2d8f-452f-b9aa-8ed25a8390a2', onDutyStatus: '在岗', locationScope: 'inside' } });
      eq(putOther.status, 403, '队员不能替他人报备 403');

      const calToday = await req('GET', `/api/dispatch/me/duty-calendar?startDate=${today}&endDate=${today}`, { token: member0 });
      eq(calToday.data.days[0].status, '培训', '当日在岗日历反映最新状态');

      const logsBefore = (await req('GET', '/api/logs?action=daily_report&page=1&pageSize=5', { token: admin })).data.total;
      ok(logsBefore >= 1, '每日报备产生日志');
    }

    /* ----------------------------- D. 账号审核与授权 ----------------------------- */
    section('D. 账号注册、审核与授权');
    let newUserId = null;
    let newUserToken = null;
    let memberPersonId = null;
    {
      const reg1 = await req('POST', '/api/auth/register', { body: { username: 'testuser01', password: 'Test@12345', confirmPassword: 'Test@12345', realName: '测试队员甲', phone: '13900001111', unit: '测试大队', remark: '申请入队' } });
      eq(reg1.status, 201, '注册申请 201');
      eq(reg1.data.user.status, 'pending', '注册后为待审核');
      const regDup = await req('POST', '/api/auth/register', { body: { username: 'testuser01', password: 'Test@12345', confirmPassword: 'Test@12345', realName: '重复' } });
      eq(regDup.status, 409, '重复用户名 409');
      const regBad = await req('POST', '/api/auth/register', { body: { username: 'ab', password: '123', confirmPassword: '456', realName: '' } });
      eq(regBad.status, 400, '注册参数校验 400');
      const loginPending = await req('POST', '/api/auth/login', { body: { username: 'testuser01', password: 'Test@12345' } });
      eq(loginPending.status, 403, '待审核账号不能登录');
      eq(loginPending.data.error.code, 'ACCOUNT_PENDING', '待审核错误码');
      const pc = await req('GET', '/api/users/pending-count', { token: admin });
      eq(pc.data.count, 1, '待审核数量');
      const pend = await req('GET', '/api/users?status=pending&page=1&pageSize=100', { token: admin });
      eq(pend.data.total, 1, '待审核列表');
      newUserId = pend.data.items[0].id;
      const okNote = '只读账号';
      const appr = await req('POST', `/api/users/${newUserId}/approve`, { token: admin, body: { userId: newUserId, action: 'approve', role: 'member', permissions: ['personnel:view'], autoCreatePersonnel: true } });
      eq(appr.status, 200, '审核通过 200');
      ok(String(appr.data.bindingNotice).includes('自动新建人员档案'), '审核通过提示自动建档', appr.data.bindingNotice);
      const created = await req('GET', '/api/users?keyword=testuser01&page=1&pageSize=10', { token: admin });
      eq(created.data.items[0].status, 'active', '审核后账号激活');
      eq(created.data.items[0].personnelName, '测试队员甲', '自动建档姓名');
      eq(created.data.items[0].personnelPosition, '突击手', '自动建档岗位');
      memberPersonId = created.data.items[0].personnelId;
      ok(!!memberPersonId, '自动建档绑定 personnelId');
      newUserToken = await login('testuser01', 'Test@12345');
      const meNew = await req('GET', '/api/auth/me', { token: newUserToken });
      deepEq(meNew.data.permissions, ['personnel:view'], '审核授权权限');
      const pNew = await req('GET', '/api/personnel/' + memberPersonId, { token: admin });
      eq(pNew.status, 200, '自动建档可查询');

      // 驳回流程
      const reg2 = await req('POST', '/api/auth/register', { body: { username: 'testuser02', password: 'Test@12345', confirmPassword: 'Test@12345', realName: '测试队员乙' } });
      eq(reg2.status, 201, '第二个注册 201');
      const pend2 = await req('GET', '/api/users?keyword=testuser02&page=1&pageSize=10', { token: admin });
      const uid2 = pend2.data.items[0].id;
      const rej = await req('POST', `/api/users/${uid2}/approve`, { token: admin, body: { action: 'reject', rejectReason: '资料不全' } });
      eq(rej.status, 200, '驳回 200');
      const loginRej = await req('POST', '/api/auth/login', { body: { username: 'testuser02', password: 'Test@12345' } });
      eq(loginRej.status, 403, '已驳回账号不能登录');
      ok(String(loginRej.data.error.message).includes('资料不全'), '驳回原因展示');
      const delRej = await req('DELETE', `/api/users/${uid2}`, { token: admin });
      eq(delRej.status, 200, '删除驳回账号 200');

      // 权限与密码管理
      const permUp = await req('PATCH', `/api/users/${newUserId}/permissions`, { token: admin, body: { permissions: ['personnel:view', 'assessment:create', 'bogus:perm'] } });
      eq(permUp.status, 200, '配置权限 200');
      deepEq(permUp.data.permissions, ['personnel:view', 'assessment:create'], '配置权限过滤非法项');
      const asCreate = await req('POST', '/api/assessments', { token: newUserToken, body: { personnelId: memberPersonId, name: '月度考核', assessmentType: '日常训练', dimension: '射击能力', score: 85 } });
      eq(asCreate.status, 201, '授权后可录入考核 201');
      eq(asCreate.data.grade, '良好', '考核等级按分数计算');
      eq(asCreate.data.personnelName, '测试队员甲', '考核返回人员姓名');
      const asEdit403 = await req('PATCH', `/api/assessments/${asCreate.data.id}`, { token: newUserToken, body: { score: 90 } });
      eq(asEdit403.status, 403, '无考核编辑权限 403');
      const mineNew = await req('GET', '/api/assessments/mine?page=1&pageSize=10', { token: newUserToken });
      eq(mineNew.data.total, 1, '队员查看本人考核');
      eq(mineNew.data.items[0].name, '月度考核', '本人考核内容');

      const pwdReset = await req('PATCH', `/api/users/${newUserId}/password`, { token: admin, body: { newPassword: 'NewPass@123' } });
      eq(pwdReset.status, 200, '管理员重置密码 200');
      const oldToken = await req('GET', '/api/auth/me', { token: newUserToken });
      eq(oldToken.status, 401, '重置密码后旧令牌失效');
      newUserToken = await login('testuser01', 'NewPass@123');
      const selfPwdBad = await req('PATCH', '/api/auth/password', { token: newUserToken, body: { oldPassword: 'wrong', newPassword: 'Another@123', confirmPassword: 'Another@123' } });
      eq(selfPwdBad.status, 400, '原密码错误 400');
      const selfPwd = await req('PATCH', '/api/auth/password', { token: newUserToken, body: { oldPassword: 'NewPass@123', newPassword: 'Another@123', confirmPassword: 'Another@123' } });
      eq(selfPwd.status, 200, '本人修改密码 200');
      const oldTok2 = await req('GET', '/api/auth/me', { token: newUserToken });
      eq(oldTok2.status, 401, '修改密码后旧令牌失效');
      newUserToken = await login('testuser01', 'Another@123');

      // 人员绑定
      const avail = await req('GET', '/api/personnel/available', { token: admin });
      ok(Array.isArray(avail.data), '可绑定人员列表为数组');
      const bind = await req('PATCH', `/api/users/${newUserId}/personnel-binding`, { token: admin, body: { personnelId: memberPersonId } });
      eq(bind.status, 200, '重复绑定本人已绑档案 200');
      const bindBad = await req('PATCH', `/api/users/${newUserId}/personnel-binding`, { token: admin, body: { personnelId: 'not-exist' } });
      eq(bindBad.status, 400, '绑定不存在档案 400');
      const bindNull = await req('PATCH', `/api/users/${newUserId}/personnel-binding`, { token: admin, body: { personnelId: null } });
      eq(bindNull.status, 200, '解除绑定 200');
      const meNoBind = await req('GET', '/api/personnel/me/profile', { token: newUserToken });
      eq(meNoBind.status, 403, '未绑定人员的个人档案 403');
    }

    /* ----------------------------- E. 人员与考核 CRUD ----------------------------- */
    section('E. 人员档案与考核记录 CRUD');
    let tmpPersonId = null;
    let tmpAssessId = null;
    {
      const c1 = await req('POST', '/api/personnel', { token: admin, body: { name: '测试人员乙', gender: '男', region: '东部协作区', position: '突击手', lastLocationScope: 'inside', policeNumber: 'T-001' } });
      eq(c1.status, 201, '新增人员 201');
      deepEq([c1.data.shootingBase, c1.data.enduranceBase, c1.data.coreBase, c1.data.professionalBase, c1.data.onDutyStatus, c1.data.lastLocationScope], [60, 60, 60, 60, '在岗', 'inside'], '新增人员默认值');
      tmpPersonId = c1.data.id;
      const cDup = await req('POST', '/api/personnel', { token: admin, body: { name: '重复编号', gender: '男', region: '东部协作区', position: '突击手', policeNumber: 'T-001' } });
      eq(cDup.status, 400, '编号重复 400');
      const cBad = await req('POST', '/api/personnel', { token: admin, body: { name: '', gender: '男', region: '东部协作区', position: '突击手' } });
      eq(cBad.status, 400, '缺少姓名 400');
      eq(cBad.data.error.message, '请输入姓名', '缺少姓名提示');
      const cBad2 = await req('POST', '/api/personnel', { token: admin, body: { name: '区域错误', gender: '男', region: '火星', position: '突击手' } });
      eq(cBad2.status, 400, '非法区域 400');
      const cBad3 = await req('POST', '/api/personnel', { token: admin, body: { name: '分数错误', gender: '男', region: '东部协作区', position: '突击手', shootingBase: 120 } });
      eq(cBad3.status, 400, '建档分越界 400');
      const cBad4 = await req('POST', '/api/personnel', { token: admin, body: { name: '日期错误', gender: '男', region: '东部协作区', position: '突击手', joinDate: '2025/01/01' } });
      eq(cBad4.status, 400, '非法日期 400');

      const u1 = await req('PATCH', `/api/personnel/${tmpPersonId}`, { token: admin, body: { position: '狙击手', onDutyStatus: '出差', lastLocationScope: 'outside', shootingBase: 88 } });
      eq(u1.status, 200, '修改人员 200');
      deepEq([u1.data.position, u1.data.onDutyStatus, u1.data.lastLocationScope, u1.data.shootingBase], ['狙击手', '出差', 'outside', 88], '修改人员结果');
      const g1 = await req('GET', `/api/personnel/${tmpPersonId}`, { token: admin });
      eq(g1.data.position, '狙击手', '人员详情');

      const a1 = await req('POST', '/api/assessments', { token: admin, body: { personnelId: tmpPersonId, name: '专项集训考核', assessmentType: '专项集训', dimension: '专业能力', startDate: '2026-12-01', endDate: '2026-12-05', location: '训练基地', instructor: '李教官', subjects: '战术突击', score: 95, comment: '表现优秀', trainingDays: 1.5 } });
      eq(a1.status, 201, '新增考核 201');
      eq(a1.data.grade, '优秀', '考核等级优秀');
      tmpAssessId = a1.data.id;
      const aBad = await req('POST', '/api/assessments', { token: admin, body: { personnelId: tmpPersonId, dimension: '专业能力', score: 50 } });
      eq(aBad.status, 400, '缺少考核名称 400');
      const aBad2 = await req('POST', '/api/assessments', { token: admin, body: { personnelId: tmpPersonId, name: '日期错误', dimension: '专业能力', score: 50, startDate: '2026-12-10', endDate: '2026-12-01' } });
      eq(aBad2.status, 400, '结束日期早于开始日期 400');
      const aBad3 = await req('POST', '/api/assessments', { token: admin, body: { personnelId: tmpPersonId, name: '成绩越界', dimension: '专业能力', score: 150 } });
      eq(aBad3.status, 400, '成绩越界 400');
      const aBad4 = await req('POST', '/api/assessments', { token: admin, body: { personnelId: tmpPersonId, name: '精度', dimension: '专业能力', score: 80, trainingDays: 1.234 } });
      eq(aBad4.status, 400, '参训时间超过两位小数 400');

      const det = await req('GET', `/api/combat/personnel/${tmpPersonId}`, { token: admin });
      deepEq([det.data.shooting, det.data.professional], [{ score: 88, label: '待测' }, { score: 95, label: '已测' }], '考核计入战力（取最新）');
      eq(det.data.comprehensive.score, 75.8, '综合分按四维平均');
      const detail2 = await req('GET', '/api/personnel?keyword=' + encodeURIComponent('测试人员乙'), { token: admin });
      ok(detail2.data.total === 1 && detail2.data.items[0].id === tmpPersonId, '人员关键字检索');

      const up2 = await req('PATCH', `/api/assessments/${tmpAssessId}`, { token: admin, body: { score: 65 } });
      eq(up2.status, 200, '修改考核 200');
      eq(up2.data.grade, '不合格', '修改成绩后等级重算');
      const upBad = await req('PATCH', `/api/assessments/${tmpAssessId}`, { token: admin, body: { endDate: '2026-11-01' } });
      eq(upBad.status, 400, '修改后结束早于开始 400');

      const g2 = await req('GET', '/api/combat/personnel/' + tmpPersonId, { token: admin });
      eq(g2.data.professional.score, 65, '考核修改后战力更新');
    }

    /* ----------------------------- F. 调警推荐与方案 ----------------------------- */
    section('F. 调警推荐与方案管理');
    let createdPlanId = null;
    {
      const rec = await req('POST', '/api/dispatch/event-response/recommend', { token: admin, body: { eventType: '劫持人质', specialConditions: ['破拆', '攀登速降'], requirements: { commander: 1, assaulter: 3, breacher: 1, sniper: 2, support: 2 }, includeBusinessTrip: false, relaxed: false } });
      eq(rec.status, 200, '推荐接口 200');
      eq(rec.data.totalRequired, 9, '推荐需求总数');
      eq(rec.data.candidates.length, 40, '候选人数（含新增）');
      eq(rec.data.groups.length, 5, '推荐分组数');
      deepEq(rec.data.gaps.map((g) => [g.position, g.shortage]), [['狙击手', 2], ['支援手', 2]], '推荐缺口统计');
      eq(rec.data.totalSelected, 5, '推荐入选总数');
      ok(rec.data.groups.every((g) => g.selected.every((m) => m.matchReason && m.scores)), '入选人员带 matchReason 与 scores');
      const cmd = rec.data.groups.find((g) => g.position === '指挥员');
      ok(cmd.selected[0].matchReason.includes('岗位匹配：指挥员'), '推荐理由格式');
      const badRec = await req('POST', '/api/dispatch/event-response/recommend', { token: admin, body: { eventType: '未知事件' } });
      eq(badRec.status, 400, '非法事件类型 400');
      const gapRec = await req('POST', '/api/dispatch/event-response/recommend', { token: admin, body: { eventType: '车辆冲撞', requirements: { commander: 0, assaulter: 50, breacher: 0, sniper: 0, support: 0 } } });
      eq(gapRec.status, 200, '缺口推荐 200');
      ok(gapRec.data.gaps.length === 1 && gapRec.data.gaps[0].position === '突击手' && gapRec.data.gaps[0].shortage > 0, '缺口信息');
      const relaxedRec = await req('POST', '/api/dispatch/event-response/recommend', { token: admin, body: { eventType: '劫持人质', includeBusinessTrip: false, relaxed: true, requirements: { commander: 0, assaulter: 0, breacher: 0, sniper: 2, support: 0 } } });
      eq(relaxedRec.data.relaxed, true, '降低要求回显');

      const members = rec.data.groups.flatMap((g) => g.selected.map((m) => ({ personnelId: m.personnelId, slotPosition: g.position })));
      const save = await req('POST', '/api/dispatch/plans', { token: admin, body: { name: '测试调警方案', remark: '自动化测试', eventType: '劫持人质', specialConditions: ['破拆', '攀登速降'], requirements: { commander: 1, assaulter: 3, breacher: 1, sniper: 2, support: 2 }, selectedMembers: members, generationMode: 'auto', includeBusinessTrip: false, relaxed: false } });
      eq(save.status, 201, '保存方案 201');
      createdPlanId = save.data.id;
      eq(save.data.creatorName, '总管理员', '方案创建人');
      eq(save.data.selectedMembers.length, 5, '方案人员数');
      ok(save.data.selectedMembers.every((m) => m.slotPosition && m.matchReason && m.comprehensiveScore !== undefined), '方案人员补齐字段');
      const saveBad = await req('POST', '/api/dispatch/plans', { token: admin, body: { name: '', eventType: '劫持人质', requirements: { commander: 1 } } });
      eq(saveBad.status, 400, '方案名称必填 400');
      const saveBad2 = await req('POST', '/api/dispatch/plans', { token: admin, body: { name: '空需求', eventType: '劫持人质', requirements: { commander: 0 } } });
      eq(saveBad2.status, 400, '需求为空 400');
      const saveBad3 = await req('POST', '/api/dispatch/plans', { token: admin, body: { name: '坏人员', eventType: '劫持人质', requirements: { commander: 1 }, selectedMembers: [{ personnelId: 'nope', slotPosition: '指挥员' }] } });
      eq(saveBad3.status, 400, '方案人员不存在 400');

      const upd = await req('PUT', `/api/dispatch/plans/${createdPlanId}`, { token: admin, body: { name: '测试调警方案（改）', remark: '已修改', eventType: '暴力极端事件', specialConditions: [], requirements: { commander: 1, assaulter: 1 }, selectedMembers: members.slice(0, 2), generationMode: 'manual', includeBusinessTrip: true, relaxed: false } });
      eq(upd.status, 200, '修改方案 200');
      deepEq([upd.data.name, upd.data.generationMode, upd.data.selectedMembers.length], ['测试调警方案（改）', 'manual', 2], '方案修改结果');

      const exp = await req('GET', `/api/dispatch/plans/export?id=${createdPlanId}`, { token: admin });
      ok(exp.status === 200 && exp.data.includes('测试调警方案（改）'), '方案导出单条');
      const del = await req('DELETE', `/api/dispatch/plans/${createdPlanId}`, { token: admin });
      eq(del.status, 200, '删除方案 200');
      const del404 = await req('DELETE', `/api/dispatch/plans/${createdPlanId}`, { token: admin });
      eq(del404.status, 404, '删除不存在方案 404');

      // 手动调整在岗状态 + 历史
      const st = await req('POST', '/api/dispatch/personnel/3916b23b-2d8f-452f-b9aa-8ed25a8390a2/status', { token: admin, body: { status: '出差', reason: '外派任务', locationScope: 'outside' } });
      eq(st.status, 200, '调警调整状态 200');
      eq(st.data.personnel.onDutyStatus, '出差', '调警状态更新');
      eq(st.data.personnel.lastLocationScope, 'outside', '调警位置更新');
      const hist = await req('GET', '/api/dispatch/personnel/3916b23b-2d8f-452f-b9aa-8ed25a8390a2/history?page=1&pageSize=10', { token: admin });
      eq(hist.data.total, 1, '状态记录写入');
      deepEq([hist.data.items[0].oldStatus, hist.data.items[0].newStatus, hist.data.items[0].reason, hist.data.items[0].source], ['在岗', '出差', '外派任务', null], '手动状态记录内容');
      const stBad = await req('POST', '/api/dispatch/personnel/3916b23b-2d8f-452f-b9aa-8ed25a8390a2/status', { token: admin, body: { status: '飞行' } });
      eq(stBad.status, 400, '非法状态 400');
    }

    /* ----------------------------- G. 战备、快照、导入 ----------------------------- */
    section('G. 战备等级、季度快照与数据导入');
    {
      const rd = await req('PUT', '/api/readiness', { token: admin, body: { level: 'level1' } });
      eq(rd.status, 200, '切换战备 200');
      deepEq([rd.data.level, rd.data.label, rd.data.updatedByName], ['level1', '一级战备', '总管理员'], '战备切换结果');
      const rdBad = await req('PUT', '/api/readiness', { token: admin, body: { level: 'level9' } });
      eq(rdBad.status, 400, '非法战备等级 400');
      const logsR = await req('GET', '/api/logs?action=readiness_update&page=1&pageSize=5', { token: admin });
      eq(logsR.data.items[0].description, '切换战备等级：常规备勤 -> 一级战备', '战备日志描述');
      const rdBack = await req('PUT', '/api/readiness', { token: admin, body: { level: 'normal' } });
      eq(rdBack.data.level, 'normal', '恢复战备等级');

      const snap = await req('POST', '/api/combat/snapshot', { token: admin, body: {} });
      eq(snap.status, 201, '生成快照 201');
      eq(snap.data.quarter, '2026-Q4', '快照季度');
      ok(snap.data.count >= 39, '快照人数');
      const ao = await req('GET', '/api/analysis/overview', { token: admin });
      ok(ao.data.latestQuarterAssessmentDate === '2026-12-31' || ao.data.latestQuarterAssessmentDate === null, '快照影响最近季度日期');

      const imp = await req('POST', '/api/data/import/personnel', { token: admin, body: { data: [
        { 姓名: '导入人员甲', 编号: 'IMP-001', 性别: '男', 所属区域: '市局支队', 单位: '导入大队', 岗位: '突击手', 在岗状态: '公差', 在嘉情况: '市外', 射击能力建档分: '88', 入队时间: '2025-06-01' },
        { 姓名: '', 性别: '男', 所属区域: '市局部门', 岗位: '突击手' },
        { 姓名: '导入人员乙', 性别: '未知', 所属区域: '市局部门', 岗位: '突击手' },
      ] } });
      eq(imp.status, 200, '导入人员 200');
      deepEq([imp.data.success, imp.data.failed, imp.data.errors.length], [1, 2, 2], '导入人员统计');
      ok(imp.data.errors[0].startsWith('第3行：'), '导入错误行号');
      const impLookup = await req('GET', '/api/personnel?keyword=IMP-001', { token: admin });
      eq(impLookup.data.total, 1, '导入人员可查');
      const ip = impLookup.data.items[0];
      deepEq([ip.region, ip.onDutyStatus, ip.lastLocationScope, ip.shootingBase, ip.joinDate], ['市局部门', '出差', 'outside', 88, '2025-06-01'], '导入字段归一化');
      const impAgain = await req('POST', '/api/data/import/personnel', { token: admin, body: { data: [{ 姓名: '导入人员甲改', 编号: 'IMP-001', 性别: '男', 所属区域: '市局部门', 岗位: '狙击手' }] } });
      deepEq([impAgain.data.success, impAgain.data.failed], [1, 0], '按编号去重更新');
      const impAfter = await req('GET', '/api/personnel?keyword=IMP-001', { token: admin });
      eq(impAfter.data.total, 1, '编号更新不新增');
      deepEq([impAfter.data.items[0].name, impAfter.data.items[0].position], ['导入人员甲改', '狙击手'], '编号更新内容');

      const impA = await req('POST', '/api/data/import/assessments', { token: admin, body: { data: [
        { 人员姓名: '导入人员甲改', 考核名称: '导入考核', 考核类型: '日常训练', 能力维度: '射击能力', 成绩: 90 },
        { 人员姓名: '不存在的人', 考核名称: '导入考核', 能力维度: '射击能力', 成绩: 80 },
        { 人员姓名: '导入人员甲改', 考核名称: '导入考核', 能力维度: '射击能力', 成绩: 200 },
        { 人员姓名: '导入人员甲改', 考核名称: '导入考核', 能力维度: '射击能力', 成绩: 80, '参训时间（天）': 0.5, 开始日期: '2026-11-01' },
      ] } });
      deepEq([impA.data.success, impA.data.failed, impA.data.errors.length], [2, 2, 2], '导入考核统计');
      const calImport = await req('GET', '/api/combat/personnel/' + impAfter.data.items[0].id, { token: admin });
      eq(calImport.data.shooting.score, 80, '导入考核计入战力（最新一条）');
      eq(calImport.data.shooting.label, '已测', '导入考核标记已测');

      // 删除人员级联
      await req('DELETE', `/api/personnel/${ip.id}`, { token: admin });
      const gone = await req('GET', `/api/personnel/${ip.id}`, { token: admin });
      eq(gone.status, 404, '删除人员后 404');
      const assAfter = await req('GET', '/api/assessments?personnelId=' + ip.id, { token: admin });
      eq(assAfter.data.total, 0, '删除人员级联清理考核');
      const delMissing = await req('DELETE', `/api/personnel/${ip.id}`, { token: admin });
      eq(delMissing.status, 404, '重复删除人员 404');
    }

    /* ----------------------------- H. 备份恢复与重置 ----------------------------- */
    section('H. 备份恢复与数据重置');
    {
      const bk = await req('GET', '/api/data/backup', { token: admin });
      eq(bk.status, 200, '备份 200');
      const restored = await req('POST', '/api/data/restore', { token: admin, body: bk.data });
      eq(restored.status, 200, '恢复备份 200');
      eq(restored.data.message, '数据恢复成功', '恢复提示');
      const after = await req('GET', '/api/personnel?page=1&pageSize=100', { token: admin });
      eq(after.data.total, bk.data.personnel.length, '恢复后人员数一致');
      const adminLogin = await login('admin', 'admin123');
      ok(!!adminLogin, '恢复后管理员仍可登录');
      const badRestore = await req('POST', '/api/data/restore', { token: admin, body: { foo: 1 } });
      eq(badRestore.status, 400, '非法备份 400');

      const resetNoAuth = await req('POST', '/api/data/reset', { token: member0 });
      eq(resetNoAuth.status, 403, '队员重置 403');
      const reset = await req('POST', '/api/data/reset', { token: admin, body: {} });
      eq(reset.status, 200, '重置数据 200');
      eq(reset.data.message, '数据已全部重置', '重置提示');
      const afterReset = await req('GET', '/api/personnel?page=1&pageSize=10', { token: admin });
      eq(afterReset.data.total, 0, '重置后人员为空');
      const usersAfter = await req('GET', '/api/users?page=1&pageSize=10', { token: admin });
      eq(usersAfter.data.total, 1, '重置后仅保留管理员');
      eq(usersAfter.data.items[0].username, 'admin', '保留初始管理员');
      const meOld = await req('GET', '/api/auth/me', { token: member0 });
      eq(meOld.status, 401, '重置后旧账号令牌失效');
      const loginAfter = await req('POST', '/api/auth/login', { body: { username: 'admin', password: 'admin123' } });
      eq(loginAfter.status, 201, '重置后管理员可登录');
      const rdAfter = await req('GET', '/api/readiness', { token: admin });
      deepEq([rdAfter.data.level, rdAfter.data.label], ['level3', '三级战备'], '重置后战备等级恢复默认');
      const logsAfter = await req('GET', '/api/logs?page=1&pageSize=10', { token: admin });
      eq(logsAfter.data.total, 1, '重置后仅保留重置日志');
    }
  } finally {
    child.kill();
    await new Promise((r) => setTimeout(r, 300));
    try {
      fs.unlinkSync(TMP_DATA);
    } catch {}
  }

  console.log(`\n========== 测试结果：通过 ${passed}，失败 ${failed} ==========`);
  if (failed > 0) {
    console.log('失败清单：');
    failures.forEach((f) => console.log(' - ' + f));
    if (serverLog) console.log('\n服务端日志片段：\n' + serverLog.slice(-2000));
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('测试执行异常：', err);
  process.exitCode = 1;
});
