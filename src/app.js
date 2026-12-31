'use strict';
/**
 * 红鹰突击队实战应用管理系统 —— 独立后端应用（零依赖）
 */
const fs = require('fs');
const path = require('path');
const C = require('./core');
const D = require('./domain');
const H = require('./http');

const { Router, parseJsonBody, setSecurityHeaders, sendJson, sendText, sendError, serveStatic } = H;

const TOKEN_TTL = 7 * 24 * 3600; // 7 天
const DEFAULT_PASSWORD = process.env.DEFAULT_INIT_PASSWORD || 'Hongying@2026';

/* ============================== 通用辅助 ============================== */
function qs(query, key) {
  const v = query.get(key);
  if (v === null) return undefined;
  const t = String(v).trim();
  return t === '' ? undefined : t;
}
function pageParams(query, maxSize = 100) {
  let page = parseInt(qs(query, 'page') || '1', 10);
  if (!Number.isFinite(page) || page < 1) page = 1;
  let pageSize = parseInt(qs(query, 'pageSize') || '20', 10);
  if (!Number.isFinite(pageSize) || pageSize < 1) pageSize = 20;
  if (pageSize > maxSize) throw C.badRequest(`pageSize must not be greater than ${maxSize}`);
  return { page, pageSize };
}
function paginate(list, page, pageSize) {
  const total = list.length;
  const start = (page - 1) * pageSize;
  return { items: list.slice(start, start + pageSize), total, page, pageSize };
}
function hasOwn(obj, key) {
  return Object.prototype.hasOwnProperty.call(obj, key) && obj[key] !== undefined;
}
function toNullableText(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'string') {
    const t = v.trim();
    return t === '' ? null : t;
  }
  if (typeof v === 'number') return String(v);
  throw C.badRequest('字段格式不正确');
}
function optionalText(v, max, label) {
  const t = toNullableText(v);
  if (t !== null && t.length > max) throw C.badRequest(`${label}不能超过${max}个字符`);
  return t;
}
function containsKeyword(haystack, kw) {
  return String(haystack === null || haystack === undefined ? '' : haystack).toLowerCase().includes(kw);
}
function addLog(data, operator, { action, targetType, targetId = null, description }) {
  const rec = {
    id: C.uuid(),
    operatorId: operator ? operator.id : null,
    operatorName: operator ? C.displayName(operator) : '系统',
    operatorRole: operator ? operator.role : 'system',
    action,
    targetType: targetType ?? null,
    targetId: targetId ?? null,
    description,
    ipAddress: null,
    createdAt: new Date().toISOString(),
  };
  data.operationLogs.push(rec);
  return rec;
}
function requirePerm(user, perm) {
  if (!C.hasPerm(user, perm)) throw C.forbidden('无权执行此操作');
}
function requireAnyPerm(user, perms) {
  if (!C.hasAnyPerm(user, perms)) throw C.forbidden('无权执行此操作');
}

function publicUserForOutput(user) {
  return C.publicUser(user);
}

/* ============================== 人员辅助 ============================== */
function validateAvatarUrl(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v !== 'string') throw C.badRequest('头像格式不正确');
  const s = v.trim();
  if (s === '') return null;
  if (s.length > 3000000) throw C.badRequest('头像数据过大，请更换较小的图片');
  if (!/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i.test(s) && !/^https?:\/\/\S+$/i.test(s)) {
    throw C.badRequest('头像格式不正确');
  }
  return s;
}
function parseBaseScore(v, label, { allowEmptyDefault = 60 } = {}) {
  if (v === undefined || v === null || v === '') return allowEmptyDefault;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0 || n > 100) throw C.badRequest(`${label}应为0-100的数字`);
  return n;
}
function validatePersonnelPayload(data, body, { partial = false, existing = null } = {}) {
  if (!C.isPlainObject(body)) throw C.badRequest('请求参数格式错误');
  const out = {};
  const checkRequiredText = (key, label, max) => {
    if (!partial && !hasOwn(body, key)) throw C.badRequest(`请输入${label}`);
    if (!hasOwn(body, key)) return;
    const t = toNullableText(body[key]);
    if (!t) throw C.badRequest(`请输入${label}`);
    if (t.length > max) throw C.badRequest(`${label}不能超过${max}个字符`);
    out[key] = t;
  };
  checkRequiredText('name', '姓名', 50);

  if (!partial || hasOwn(body, 'policeNumber')) {
    out.policeNumber = optionalText(body.policeNumber, 50, '编号');
    if (out.policeNumber) {
      const dup = data.personnel.find((p) => p.id !== (existing && existing.id) && p.policeNumber === out.policeNumber);
      if (dup) throw C.badRequest(`编号已存在：${out.policeNumber}`);
    }
  }

  const enumField = (key, label, list, { required = false, def = null } = {}) => {
    if (!partial && !hasOwn(body, key) && !required) {
      if (def !== null) out[key] = def;
      return;
    }
    if (!hasOwn(body, key)) {
      if (!partial) {
        if (required) throw C.badRequest(`${label}不能为空`);
        if (def !== null) out[key] = def;
      }
      return;
    }
    const t = toNullableText(body[key]);
    if (!t) {
      if (required) throw C.badRequest(`${label}不能为空`);
      if (def !== null) out[key] = def;
      return;
    }
    if (!list.includes(t)) throw C.badRequest(`${label}无效：${t}`);
    out[key] = t;
  };
  enumField('gender', '性别', C.GENDERS, { required: true });
  enumField('region', '所属区域', C.REGIONS, { required: true });
  enumField('position', '岗位', C.POSITIONS, { required: true });
  enumField('onDutyStatus', '在岗状态', C.DUTY_STATUSES, { required: false, def: '在岗' });
  enumField('lastLocationScope', '在嘉情况', C.LOCATION_SCOPES, { required: false, def: 'inside' });

  if (!partial || hasOwn(body, 'unit')) out.unit = optionalText(body.unit, 100, '单位');
  if (!partial || hasOwn(body, 'phone')) out.phone = optionalText(body.phone, 50, '联系电话');
  if (!partial || hasOwn(body, 'specialty')) out.specialty = optionalText(body.specialty, 500, '特长');
  if (!partial || hasOwn(body, 'remark')) out.remark = optionalText(body.remark, 1000, '备注');

  if (!partial || hasOwn(body, 'joinDate')) {
    const t = toNullableText(body.joinDate);
    if (t && !C.isValidDateStr(t)) throw C.badRequest('入队时间格式应为 YYYY-MM-DD');
    out.joinDate = t || null;
  }
  if (!partial || hasOwn(body, 'avatarUrl')) out.avatarUrl = validateAvatarUrl(body.avatarUrl);

  for (const [dim, field] of Object.entries(C.BASE_FIELDS)) {
    if (!partial || hasOwn(body, field)) {
      out[field] = parseBaseScore(body[field], `${dim}建档分`, { allowEmptyDefault: 60 });
    }
  }
  return out;
}

function makePersonnelRecord(data, fields, user) {
  const now = new Date().toISOString();
  return {
    id: C.uuid(),
    name: fields.name,
    policeNumber: fields.policeNumber ?? null,
    gender: fields.gender,
    region: fields.region,
    unit: fields.unit ?? null,
    phone: fields.phone ?? null,
    position: fields.position,
    specialty: fields.specialty ?? null,
    onDutyStatus: fields.onDutyStatus ?? '在岗',
    joinDate: fields.joinDate ?? null,
    remark: fields.remark ?? null,
    shootingBase: fields.shootingBase ?? 60,
    enduranceBase: fields.enduranceBase ?? 60,
    coreBase: fields.coreBase ?? 60,
    professionalBase: fields.professionalBase ?? 60,
    avatarUrl: fields.avatarUrl ?? null,
    lastReportDate: null,
    lastLocationScope: fields.lastLocationScope ?? 'inside',
    createdAt: now,
    updatedAt: now,
  };
}

function dispatchItem(p, report) {
  return {
    ...p,
    professionalBase: Number(p.professionalBase || 0).toFixed(1),
    contactPhone: p.phone ?? null,
    todayReport: report
      ? {
          reportDate: report.reportDate,
          onDutyStatus: report.onDutyStatus,
          locationScope: report.locationScope,
          remark: report.remark ?? null,
          updatedAt: report.updatedAt,
        }
      : null,
  };
}

function todayReportMap(data) {
  const today = C.shToday();
  const map = new Map();
  for (const r of data.dailyDutyReports) {
    if (r.reportDate !== today) continue;
    const cur = map.get(r.personnelId);
    if (!cur || (Date.parse(r.updatedAt) || 0) >= (Date.parse(cur.updatedAt) || 0)) map.set(r.personnelId, r);
  }
  return map;
}

/* ============================== 考核辅助 ============================== */
function validateAssessmentPayload(data, body, { partial = false } = {}) {
  if (!C.isPlainObject(body)) throw C.badRequest('请求参数格式错误');
  const out = {};
  if (!partial || hasOwn(body, 'personnelId')) {
    const pid = toNullableText(body.personnelId);
    if (!pid) throw C.badRequest('请选择人员');
    const p = data.personnel.find((x) => x.id === pid);
    if (!p) throw C.badRequest('所选人员不存在');
    out.personnelId = pid;
  }
  if (!partial || hasOwn(body, 'name')) {
    const t = toNullableText(body.name);
    if (!t) throw C.badRequest('请输入考核名称');
    if (t.length > 100) throw C.badRequest('考核名称不能超过100个字符');
    out.name = t;
  }
  if (!partial || hasOwn(body, 'assessmentType')) {
    const t = toNullableText(body.assessmentType) || '日常训练';
    if (!C.ASSESSMENT_TYPES.includes(t)) throw C.badRequest(`考核类型无效：${t}`);
    out.assessmentType = t;
  }
  if (!partial || hasOwn(body, 'dimension')) {
    const t = toNullableText(body.dimension);
    if (!t) throw C.badRequest('请选择能力维度');
    if (!C.DIMENSIONS.includes(t)) throw C.badRequest(`能力维度无效：${t}`);
    out.dimension = t;
  }
  if (!partial || hasOwn(body, 'score')) {
    const v = body.score;
    if (v === null || v === undefined || v === '') throw C.badRequest('请输入成绩');
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0 || n > 100) throw C.badRequest('成绩应为0-100的数字');
    out.score = Math.round(n * 100) / 100;
    out.grade = D.gradeOf(out.score);
  }
  if (!partial || hasOwn(body, 'startDate')) {
    const t = toNullableText(body.startDate);
    if (t && !C.isValidDateStr(t)) throw C.badRequest('开始日期格式应为 YYYY-MM-DD');
    out.startDate = t || null;
  }
  if (!partial || hasOwn(body, 'endDate')) {
    const t = toNullableText(body.endDate);
    if (t && !C.isValidDateStr(t)) throw C.badRequest('结束日期格式应为 YYYY-MM-DD');
    out.endDate = t || null;
  }
  if (!partial || hasOwn(body, 'location')) out.location = optionalText(body.location, 200, '地点');
  if (!partial || hasOwn(body, 'instructor')) out.instructor = optionalText(body.instructor, 100, '教官');
  if (!partial || hasOwn(body, 'subjects')) out.subjects = optionalText(body.subjects, 500, '考核科目');
  if (!partial || hasOwn(body, 'comment')) out.comment = optionalText(body.comment, 1000, '评语');
  if (!partial || hasOwn(body, 'trainingDays')) {
    const v = body.trainingDays;
    if (v === null || v === undefined || v === '') out.trainingDays = null;
    else {
      const n = Number(v);
      if (!Number.isFinite(n) || n < 0 || n > 3650) throw C.badRequest('参训时间应为0-3650的数字');
      if (Math.abs(n * 100 - Math.round(n * 100)) > 1e-6) throw C.badRequest('参训时间最多保留两位小数');
      out.trainingDays = Math.round(n * 100) / 100;
    }
  }
  return out;
}

/* ============================== 用户辅助 ============================== */
function userListItems(data, users) {
  const pMap = new Map(data.personnel.map((p) => [p.id, p]));
  const sort = users.slice().sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0) || C.cmpStr(a.id, b.id));
  return sort.map((u) => {
    const p = u.personnelId ? pMap.get(u.personnelId) : null;
    return {
      id: u.id,
      username: u.username,
      role: u.role,
      status: u.status,
      permissions: u.role === 'super_admin' ? C.PERMISSION_KEYS.slice() : Array.isArray(u.permissions) ? u.permissions.slice() : [],
      personnelId: u.personnelId ?? null,
      personnelName: p ? p.name : null,
      personnelPoliceNumber: p ? p.policeNumber ?? null : null,
      personnelPosition: p ? p.position : null,
      personnelUnit: p ? p.unit ?? null : null,
      realName: u.realName ?? null,
      phone: u.phone ?? null,
      unit: u.unit ?? null,
      remark: u.remark ?? null,
      rejectReason: u.rejectReason ?? null,
      lastLoginAt: u.lastLoginAt ?? null,
      createdAt: u.createdAt,
      updatedAt: u.updatedAt,
    };
  });
}

function sanitizePermissions(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const p of list) {
    if (typeof p === 'string' && C.PERMISSION_KEYS.includes(p) && !out.includes(p)) out.push(p);
  }
  return out;
}

/* ============================== 主应用 ============================== */
function createApp(store) {
  const router = new Router();
  const data = () => store.data;

  /* -------------------------------- 公共 -------------------------------- */
  router.get('/api/ping', (ctx) => ctx.json(200, { ok: true, name: '红鹰突击队实战应用管理系统', time: new Date().toISOString() }), { public: true });

  /* -------------------------------- 认证 -------------------------------- */
  router.post(
    '/api/auth/login',
    (ctx) => {
      const body = ctx.body || {};
      const username = C.normText(body.username);
      const password = typeof body.password === 'string' ? body.password : '';
      if (!username || !password) throw C.badRequest('请输入用户名和密码');
      const user = data().users.find((u) => u.username.toLowerCase() === username.toLowerCase());
      if (!user || !C.verifyPassword(password, user.passwordHash)) {
        throw C.unauthorized('用户名或密码错误');
      }
      if (user.status === 'pending') throw C.forbidden('账号正在审核中，请等待管理员审核', 'ACCOUNT_PENDING');
      if (user.status === 'rejected') {
        throw C.forbidden(`账号审核未通过${user.rejectReason ? '：' + user.rejectReason : ''}`, 'ACCOUNT_REJECTED');
      }
      if (user.status !== 'active') throw C.forbidden('账号状态异常，请联系管理员');
      user.lastLoginAt = new Date().toISOString();
      store.save();
      const token = C.signToken(data().meta.tokenSecret, { sub: user.id, username: user.username, role: user.role, pv: user.passwordVersion || 1 }, TOKEN_TTL);
      ctx.json(201, { token, user: publicUserForOutput(user) });
    },
    { public: true, rate: 'login' }
  );

  router.post(
    '/api/auth/register',
    (ctx) => {
      const body = ctx.body || {};
      const username = C.normText(body.username);
      if (!/^[A-Za-z0-9_]{4,20}$/.test(username)) throw C.badRequest('用户名需为4-20位字母、数字或下划线');
      const password = typeof body.password === 'string' ? body.password : '';
      if (password.length < 6 || password.length > 32) throw C.badRequest('密码长度需为6-32位');
      if (body.confirmPassword !== undefined && password !== body.confirmPassword) throw C.badRequest('两次输入的密码不一致');
      const realName = C.normText(body.realName);
      if (!realName) throw C.badRequest('请输入真实姓名');
      if (realName.length > 30) throw C.badRequest('真实姓名不能超过30个字符');
      const phone = optionalText(body.phone, 30, '联系电话');
      const unit = optionalText(body.unit, 100, '所属单位');
      const remark = optionalText(body.remark, 500, '备注');
      if (data().users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
        throw C.conflict('用户名已被占用', 'USERNAME_TAKEN');
      }
      const now = new Date().toISOString();
      const user = {
        id: C.uuid(),
        username,
        role: 'member',
        status: 'pending',
        permissions: [],
        personnelId: null,
        realName,
        phone,
        unit,
        remark,
        rejectReason: null,
        lastLoginAt: null,
        createdAt: now,
        updatedAt: now,
        passwordHash: C.hashPassword(password),
        passwordVersion: 1,
      };
      data().users.push(user);
      addLog(data(), user, { action: 'create', targetType: 'user', targetId: user.id, description: `提交注册申请：${realName}（${username}）` });
      store.save();
      ctx.json(201, { message: '注册申请已提交，请等待管理员审核', user: { id: user.id, username: user.username, status: user.status } });
    },
    { public: true, rate: 'register' }
  );

  router.get('/api/auth/me', (ctx) => ctx.json(200, publicUserForOutput(ctx.user)));

  router.patch('/api/auth/password', (ctx) => {
    const body = ctx.body || {};
    const oldPassword = typeof body.oldPassword === 'string' ? body.oldPassword : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
    if (!oldPassword) throw C.badRequest('请输入当前密码');
    if (!C.verifyPassword(oldPassword, ctx.user.passwordHash)) throw C.badRequest('当前密码不正确');
    if (newPassword.length < 6 || newPassword.length > 32) throw C.badRequest('密码长度需为6-32位');
    if (body.confirmPassword !== undefined && newPassword !== body.confirmPassword) throw C.badRequest('两次输入的新密码不一致');
    ctx.user.passwordHash = C.hashPassword(newPassword);
    ctx.user.passwordVersion = (ctx.user.passwordVersion || 1) + 1;
    ctx.user.updatedAt = new Date().toISOString();
    addLog(data(), ctx.user, { action: 'update', targetType: 'user', targetId: ctx.user.id, description: `账号 ${ctx.user.username} 修改本人登录密码` });
    store.save();
    ctx.json(200, { success: true, message: '密码修改成功' });
  });

  /* -------------------------------- 用户管理 -------------------------------- */
  router.get('/api/users', (ctx) => {
    requirePerm(ctx.user, 'users:manage');
    const status = qs(ctx.query, 'status');
    const role = qs(ctx.query, 'role');
    const keyword = qs(ctx.query, 'keyword');
    const { page, pageSize } = pageParams(ctx.query);
    let users = data().users.slice();
    if (status) users = users.filter((u) => u.status === status);
    if (role) users = users.filter((u) => u.role === role);
    if (keyword) {
      const kw = keyword.toLowerCase();
      const pMap = new Map(data().personnel.map((p) => [p.id, p]));
      users = users.filter((u) => {
        const p = u.personnelId ? pMap.get(u.personnelId) : null;
        return (
          containsKeyword(u.username, kw) ||
          containsKeyword(u.realName, kw) ||
          containsKeyword(u.phone, kw) ||
          containsKeyword(u.unit, kw) ||
          (p && (containsKeyword(p.name, kw) || containsKeyword(p.unit, kw) || containsKeyword(p.policeNumber, kw)))
        );
      });
    }
    const items = userListItems(data(), users);
    ctx.json(200, paginate(items, page, pageSize));
  });

  router.get('/api/users/pending-count', (ctx) => {
    requirePerm(ctx.user, 'users:manage');
    ctx.json(200, { count: data().users.filter((u) => u.status === 'pending').length });
  });

  router.post('/api/users/:id/approve', (ctx) => {
    requirePerm(ctx.user, 'users:manage');
    const body = ctx.body || {};
    const target = data().users.find((u) => u.id === ctx.params.id);
    if (!target) throw C.notFound('账号不存在');
    const action = body.action;
    if (action !== 'approve' && action !== 'reject') throw C.badRequest('审核动作无效');
    if (target.id === ctx.user.id) throw C.badRequest('不能审核当前登录账号');
    const now = new Date().toISOString();

    if (action === 'reject') {
      const reason = optionalText(body.rejectReason, 200, '驳回原因');
      target.status = 'rejected';
      target.rejectReason = reason;
      target.updatedAt = now;
      addLog(data(), ctx.user, {
        action: 'reject',
        targetType: 'user',
        targetId: target.id,
        description: `驳回账号 ${target.username}${reason ? '：' + reason : ''}`,
      });
      store.save();
      ctx.json(200, { success: true, message: '已驳回' });
      return;
    }

    let role = target.role || 'member';
    if (body.role !== undefined) {
      if (!C.ROLES.includes(body.role)) throw C.badRequest('角色无效');
      role = body.role;
    }
    let permissions = [];
    if (role === 'super_admin') permissions = C.PERMISSION_KEYS.slice();
    else if (role === 'sub_admin') permissions = body.permissions !== undefined ? sanitizePermissions(body.permissions) : C.PERMISSION_KEYS.slice();
    else permissions = body.permissions !== undefined ? sanitizePermissions(body.permissions) : [];

    let bindingNotice = '审核已通过';
    let boundPersonId = target.personnelId || null;

    if (hasOwn(body, 'personnelId') && body.personnelId !== null && body.personnelId !== '') {
      const pid = C.normText(body.personnelId);
      const p = data().personnel.find((x) => x.id === pid);
      if (!p) throw C.badRequest('所选人员档案不存在');
      const occupied = data().users.find((u) => u.id !== target.id && u.personnelId === pid && u.status === 'active');
      if (occupied) throw C.conflict(`该人员档案已被账号 ${occupied.username} 绑定`, 'PERSONNEL_BOUND');
      boundPersonId = pid;
      bindingNotice = `审核已通过，已绑定人员档案：${p.name}`;
    } else if (role === 'member' && !boundPersonId && body.autoCreatePersonnel) {
      const name = C.normText(target.realName) || target.username;
      const fields = validatePersonnelPayload(
        data(),
        {
          name,
          gender: '男',
          region: '中部协作区（市本级）',
          unit: target.unit || undefined,
          phone: target.phone || undefined,
          position: '突击手',
          onDutyStatus: '在岗',
          lastLocationScope: 'inside',
        },
        { partial: false }
      );
      const person = makePersonnelRecord(data(), fields, ctx.user);
      data().personnel.push(person);
      boundPersonId = person.id;
      bindingNotice = `审核已通过，已自动新建人员档案：${person.name}`;
      addLog(data(), ctx.user, { action: 'create', targetType: 'personnel', targetId: person.id, description: `新增人员：${person.name}` });
    } else if (boundPersonId) {
      bindingNotice = '审核已通过';
    }

    target.role = role;
    target.permissions = permissions;
    target.personnelId = boundPersonId;
    target.status = 'active';
    target.rejectReason = null;
    target.updatedAt = now;

    let suffix = '';
    if (bindingNotice.includes('自动新建')) suffix = '，自动新建人员档案';
    else if (bindingNotice.includes('绑定人员档案')) suffix = '，绑定人员档案';
    else suffix = `，授权身份：${C.ROLE_LABELS[role]}${permissions.length ? `（已授权 ${permissions.length} 项）` : '（未授权）'}`;
    addLog(data(), ctx.user, { action: 'approve', targetType: 'user', targetId: target.id, description: `审核通过账号 ${target.username}${suffix}` });
    store.save();
    ctx.json(200, { success: true, bindingNotice, user: publicUserForOutput(target) });
  });

  router.patch('/api/users/:id/permissions', (ctx) => {
    requirePerm(ctx.user, 'users:manage');
    const body = ctx.body || {};
    if (!Array.isArray(body.permissions)) throw C.badRequest('权限列表格式不正确');
    const target = data().users.find((u) => u.id === ctx.params.id);
    if (!target) throw C.notFound('账号不存在');
    if (target.role === 'super_admin') throw C.badRequest('总管理员默认拥有全部权限，无需配置');
    const perms = sanitizePermissions(body.permissions);
    target.permissions = perms;
    target.updatedAt = new Date().toISOString();
    addLog(data(), ctx.user, {
      action: 'update',
      targetType: 'user',
      targetId: target.id,
      description: `配置账号 ${target.username} 权限：${perms.map((p) => C.PERMISSION_LABELS[p] || p).join('、') || '无'}`,
    });
    store.save();
    ctx.json(200, { success: true, permissions: perms });
  });

  router.patch('/api/users/:id/personnel-binding', (ctx) => {
    requirePerm(ctx.user, 'users:manage');
    const body = ctx.body || {};
    if (!hasOwn(body, 'personnelId')) throw C.badRequest('缺少人员档案参数');
    const target = data().users.find((u) => u.id === ctx.params.id);
    if (!target) throw C.notFound('账号不存在');
    const pid = body.personnelId === null || body.personnelId === '' ? null : C.normText(body.personnelId);
    let desc = '';
    if (pid) {
      const p = data().personnel.find((x) => x.id === pid);
      if (!p) throw C.badRequest('所选人员档案不存在');
      const occupied = data().users.find((u) => u.id !== target.id && u.personnelId === pid && u.status === 'active');
      if (occupied) throw C.conflict(`该人员档案已被账号 ${occupied.username} 绑定`, 'PERSONNEL_BOUND');
      target.personnelId = pid;
      desc = `账号 ${target.username} 绑定人员档案：${p.name}`;
    } else {
      target.personnelId = null;
      desc = `账号 ${target.username} 解除人员档案绑定`;
    }
    target.updatedAt = new Date().toISOString();
    addLog(data(), ctx.user, { action: 'update', targetType: 'user', targetId: target.id, description: desc });
    store.save();
    ctx.json(200, { success: true, personnelId: target.personnelId });
  });

  router.patch('/api/users/:id/password', (ctx) => {
    requirePerm(ctx.user, 'users:manage');
    const body = ctx.body || {};
    const target = data().users.find((u) => u.id === ctx.params.id);
    if (!target) throw C.notFound('账号不存在');
    const pwd = typeof body.newPassword === 'string' ? body.newPassword : '';
    if (pwd.length < 6 || pwd.length > 32) throw C.badRequest('密码长度需为6-32位');
    if (body.confirmPassword !== undefined && pwd !== body.confirmPassword) throw C.badRequest('两次输入的密码不一致');
    target.passwordHash = C.hashPassword(pwd);
    target.passwordVersion = (target.passwordVersion || 1) + 1;
    target.updatedAt = new Date().toISOString();
    addLog(data(), ctx.user, { action: 'update', targetType: 'user', targetId: target.id, description: `重置账号 ${target.username} 的登录密码` });
    store.save();
    ctx.json(200, { success: true, message: '密码已重置' });
  });

  router.delete('/api/users/:id', (ctx) => {
    requirePerm(ctx.user, 'users:manage');
    const target = data().users.find((u) => u.id === ctx.params.id);
    if (!target) throw C.notFound('账号不存在');
    if (target.id === ctx.user.id) throw C.badRequest('不能删除当前登录账号');
    if (target.role === 'super_admin' && data().users.filter((u) => u.role === 'super_admin' && u.status === 'active').length <= 1) {
      throw C.badRequest('系统至少需要保留一个可用的总管理员账号');
    }
    data().users = data().users.filter((u) => u.id !== target.id);
    addLog(data(), ctx.user, { action: 'delete', targetType: 'user', targetId: target.id, description: `删除账号 ${target.username}` });
    store.save();
    ctx.json(200, { success: true });
  });

  /* -------------------------------- 人员档案 -------------------------------- */
  router.get('/api/personnel', (ctx) => {
    requirePerm(ctx.user, 'personnel:view');
    const keyword = qs(ctx.query, 'keyword');
    const region = qs(ctx.query, 'region');
    const position = qs(ctx.query, 'position');
    const onDutyStatus = qs(ctx.query, 'onDutyStatus');
    const lastLocationScope = qs(ctx.query, 'lastLocationScope');
    const { page, pageSize } = pageParams(ctx.query);
    let list = data().personnel.slice();
    if (region) list = list.filter((p) => p.region === region);
    if (position) list = list.filter((p) => p.position === position);
    if (onDutyStatus) list = list.filter((p) => p.onDutyStatus === onDutyStatus);
    if (lastLocationScope) list = list.filter((p) => (p.lastLocationScope || 'inside') === lastLocationScope);
    if (keyword) {
      const kw = keyword.toLowerCase();
      list = list.filter((p) =>
        [p.name, p.policeNumber, p.unit, p.phone, p.specialty, p.position, p.region, p.remark].some((v) => containsKeyword(v, kw))
      );
    }
    list.sort((a, b) => (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0) || (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0) || C.cmpStr(a.id, b.id));
    ctx.json(200, paginate(list, page, pageSize));
  });

  router.get('/api/personnel/available', (ctx) => {
    requireAnyPerm(ctx.user, ['personnel:view', 'users:manage']);
    const bound = new Set(data().users.filter((u) => u.personnelId).map((u) => u.personnelId));
    const list = data().personnel.filter((p) => !bound.has(p.id)).sort((a, b) => C.cmpStr(a.name, b.name));
    ctx.json(200, list);
  });

  router.get('/api/personnel/me/profile', (ctx) => {
    const pid = ctx.user.personnelId;
    const p = pid ? data().personnel.find((x) => x.id === pid) : null;
    if (!p) throw C.forbidden('您尚未绑定人员档案');
    ctx.json(200, p);
  });

  router.patch('/api/personnel/me/profile', (ctx) => {
    const pid = ctx.user.personnelId;
    const p = pid ? data().personnel.find((x) => x.id === pid) : null;
    if (!p) throw C.forbidden('您尚未绑定人员档案');
    const fields = validatePersonnelPayload(data(), ctx.body || {}, { partial: true, existing: p });
    Object.assign(p, fields);
    p.updatedAt = new Date().toISOString();
    addLog(data(), ctx.user, { action: 'update', targetType: 'personnel', targetId: p.id, description: `修改人员：${p.name}` });
    store.save();
    ctx.json(200, p);
  });

  router.post('/api/personnel', (ctx) => {
    requirePerm(ctx.user, 'personnel:manage');
    const fields = validatePersonnelPayload(data(), ctx.body || {}, { partial: false });
    const person = makePersonnelRecord(data(), fields, ctx.user);
    data().personnel.push(person);
    addLog(data(), ctx.user, { action: 'create', targetType: 'personnel', targetId: person.id, description: `新增人员：${person.name}` });
    store.save();
    ctx.json(201, person);
  });

  router.get('/api/personnel/:id', (ctx) => {
    requirePerm(ctx.user, 'personnel:view');
    const p = data().personnel.find((x) => x.id === ctx.params.id);
    if (!p) throw C.notFound('人员不存在');
    ctx.json(200, p);
  });

  router.patch('/api/personnel/:id', (ctx) => {
    requirePerm(ctx.user, 'personnel:manage');
    const p = data().personnel.find((x) => x.id === ctx.params.id);
    if (!p) throw C.notFound('人员不存在');
    const fields = validatePersonnelPayload(data(), ctx.body || {}, { partial: true, existing: p });
    Object.assign(p, fields);
    p.updatedAt = new Date().toISOString();
    addLog(data(), ctx.user, { action: 'update', targetType: 'personnel', targetId: p.id, description: `修改人员：${p.name}` });
    store.save();
    ctx.json(200, p);
  });

  router.delete('/api/personnel/:id', (ctx) => {
    requirePerm(ctx.user, 'personnel:manage');
    const p = data().personnel.find((x) => x.id === ctx.params.id);
    if (!p) throw C.notFound('人员不存在');
    const d = data();
    d.personnel = d.personnel.filter((x) => x.id !== p.id);
    d.assessments = d.assessments.filter((a) => a.personnelId !== p.id);
    d.statusChanges = d.statusChanges.filter((s) => s.personnelId !== p.id);
    d.dailyDutyReports = d.dailyDutyReports.filter((r) => r.personnelId !== p.id);
    for (const u of d.users) {
      if (u.personnelId === p.id) u.personnelId = null;
    }
    addLog(d, ctx.user, { action: 'delete', targetType: 'personnel', targetId: p.id, description: `删除人员：${p.name}` });
    store.save();
    ctx.json(200, { success: true });
  });

  /* -------------------------------- 考核记录 -------------------------------- */
  router.get('/api/assessments', (ctx) => {
    requirePerm(ctx.user, 'personnel:view');
    const keyword = qs(ctx.query, 'keyword');
    const personnelId = qs(ctx.query, 'personnelId');
    const dimension = qs(ctx.query, 'dimension');
    const assessmentType = qs(ctx.query, 'assessmentType');
    const startDateFrom = qs(ctx.query, 'startDateFrom');
    const startDateTo = qs(ctx.query, 'startDateTo');
    const { page, pageSize } = pageParams(ctx.query, 200);
    const pName = new Map(data().personnel.map((p) => [p.id, p.name]));
    let list = data().assessments.map((a) => ({ ...a, personnelName: pName.get(a.personnelId) || null }));
    if (personnelId) list = list.filter((a) => a.personnelId === personnelId);
    if (dimension) list = list.filter((a) => a.dimension === dimension);
    if (assessmentType) list = list.filter((a) => a.assessmentType === assessmentType);
    if (startDateFrom) list = list.filter((a) => a.startDate && a.startDate >= startDateFrom);
    if (startDateTo) list = list.filter((a) => a.startDate && a.startDate <= startDateTo);
    if (keyword) {
      const kw = keyword.toLowerCase();
      list = list.filter((a) =>
        [a.personnelName, a.name, a.subjects, a.location, a.instructor, a.comment, a.assessmentType, a.dimension].some((v) => containsKeyword(v, kw))
      );
    }
    list.sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0) || C.cmpStr(b.id, a.id));
    ctx.json(200, paginate(list, page, pageSize));
  });

  router.get('/api/assessments/mine', (ctx) => {
    const pid = ctx.user.personnelId;
    if (!pid) throw C.forbidden('您尚未绑定人员档案');
    const dimension = qs(ctx.query, 'dimension');
    const assessmentType = qs(ctx.query, 'assessmentType');
    const { page, pageSize } = pageParams(ctx.query, 200);
    const p = data().personnel.find((x) => x.id === pid);
    let list = data().assessments
      .filter((a) => a.personnelId === pid)
      .map((a) => ({ ...a, personnelName: p ? p.name : null }));
    if (dimension) list = list.filter((a) => a.dimension === dimension);
    if (assessmentType) list = list.filter((a) => a.assessmentType === assessmentType);
    list.sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0) || C.cmpStr(b.id, a.id));
    ctx.json(200, paginate(list, page, pageSize));
  });

  router.post('/api/assessments', (ctx) => {
    requirePerm(ctx.user, 'assessment:create');
    const fields = validateAssessmentPayload(data(), ctx.body || {}, { partial: false });
    const now = new Date().toISOString();
    const rec = {
      id: C.uuid(),
      personnelId: fields.personnelId,
      name: fields.name,
      assessmentType: fields.assessmentType,
      dimension: fields.dimension,
      startDate: fields.startDate ?? null,
      endDate: fields.endDate ?? null,
      location: fields.location ?? null,
      instructor: fields.instructor ?? null,
      subjects: fields.subjects ?? null,
      score: fields.score,
      grade: fields.grade,
      comment: fields.comment ?? null,
      trainingDays: fields.trainingDays ?? null,
      createdAt: now,
      updatedAt: now,
    };
    if (rec.startDate && rec.endDate && rec.endDate < rec.startDate) throw C.badRequest('结束日期不能早于开始日期');
    data().assessments.push(rec);
    addLog(data(), ctx.user, {
      action: 'create',
      targetType: 'assessment',
      targetId: rec.id,
      description: `新增考核记录：${rec.name}（${rec.dimension}，${rec.score}分）`,
    });
    store.save();
    const p = data().personnel.find((x) => x.id === rec.personnelId);
    ctx.json(201, { ...rec, personnelName: p ? p.name : null });
  });

  router.patch('/api/assessments/:id', (ctx) => {
    requirePerm(ctx.user, 'assessment:manage');
    const rec = data().assessments.find((a) => a.id === ctx.params.id);
    if (!rec) throw C.notFound('考核记录不存在');
    const fields = validateAssessmentPayload(data(), ctx.body || {}, { partial: true });
    Object.assign(rec, fields);
    if (rec.startDate && rec.endDate && rec.endDate < rec.startDate) throw C.badRequest('结束日期不能早于开始日期');
    rec.updatedAt = new Date().toISOString();
    addLog(data(), ctx.user, {
      action: 'update',
      targetType: 'assessment',
      targetId: rec.id,
      description: `修改考核记录：${rec.name}（${rec.dimension}，${rec.score}分）`,
    });
    store.save();
    const p = data().personnel.find((x) => x.id === rec.personnelId);
    ctx.json(200, { ...rec, personnelName: p ? p.name : null });
  });

  router.delete('/api/assessments/:id', (ctx) => {
    requirePerm(ctx.user, 'assessment:manage');
    const rec = data().assessments.find((a) => a.id === ctx.params.id);
    if (!rec) throw C.notFound('考核记录不存在');
    data().assessments = data().assessments.filter((a) => a.id !== rec.id);
    addLog(data(), ctx.user, {
      action: 'delete',
      targetType: 'assessment',
      targetId: rec.id,
      description: `删除考核记录：${rec.name}（${rec.dimension}，${rec.score}分）`,
    });
    store.save();
    ctx.json(200, { success: true });
  });

  /* -------------------------------- 战力评估 -------------------------------- */
  function scoresOrThrow() {
    return D.computeScores(data());
  }
  // 战力概览/排行榜/个人战力明细：所有已登录账号均可只读查看（与页面说明一致），
  // 写操作（生成快照）仍需要 combat:snapshot 权限。
  function viewAllOrPersonnelView(_ctx) {}

  router.get('/api/combat/overview', (ctx) => {
    viewAllOrPersonnelView(ctx);
    const { list } = scoresOrThrow();
    const items = D.buildRanking(list);
    ctx.json(200, { items, total: items.length });
  });

  router.get('/api/combat/ranking', (ctx) => {
    viewAllOrPersonnelView(ctx);
    const region = qs(ctx.query, 'region');
    const position = qs(ctx.query, 'position');
    const { page, pageSize } = pageParams(ctx.query);
    let items = D.buildRanking(scoresOrThrow().list);
    if (region) items = items.filter((r) => r.region === region);
    if (position) items = items.filter((r) => r.position === position);
    ctx.json(200, paginate(items, page, pageSize));
  });

  router.get('/api/combat/ranking/grouped', (ctx) => {
    viewAllOrPersonnelView(ctx);
    const region = qs(ctx.query, 'region');
    const position = qs(ctx.query, 'position');
    let items = D.buildRanking(scoresOrThrow().list);
    if (region) items = items.filter((r) => r.region === region);
    if (position) items = items.filter((r) => r.position === position);
    const groups = C.POSITIONS.filter((pos) => items.some((r) => r.position === pos)).map((pos) => {
      const list = items
        .filter((r) => r.position === pos)
        .map((r, i) => ({ ...r, rank: i + 1 }));
      return { position: pos, total: list.length, items: list };
    });
    ctx.json(200, { groups, total: items.length });
  });

  router.get('/api/combat/ranking/:id/around', (ctx) => {
    const id = ctx.params.id;
    if (ctx.user.personnelId !== id) viewAllOrPersonnelView(ctx);
    const items = D.buildRanking(scoresOrThrow().list);
    const idx = items.findIndex((r) => r.personnelId === id);
    if (idx < 0) throw C.notFound('人员不存在');
    const from = Math.max(0, idx - 2);
    const to = Math.min(items.length, idx + 3);
    const cur = items[idx];
    ctx.json(200, {
      currentRank: cur.rank,
      total: items.length,
      positionRank: cur.positionRank,
      positionTotal: cur.positionTotal,
      items: items.slice(from, to),
    });
  });

  router.get('/api/combat/personnel/:id', (ctx) => {
    const id = ctx.params.id;
    if (ctx.user.personnelId !== id) viewAllOrPersonnelView(ctx);
    const entry = scoresOrThrow().byId.get(id);
    if (!entry) throw C.notFound('人员不存在');
    ctx.json(200, D.combatDetail(entry));
  });

  router.post('/api/combat/snapshot', (ctx) => {
    requirePerm(ctx.user, 'combat:snapshot');
    const { list } = scoresOrThrow();
    const ranking = D.buildRanking(list);
    const today = C.shToday();
    const [y, m] = today.split('-').map(Number);
    const q = Math.floor((m - 1) / 3) + 1;
    const quarter = `${y}-Q${q}`;
    const now = new Date().toISOString();
    let latestAssessmentDate = null;
    for (const a of data().assessments) {
      const d = C.shDateOf(a.createdAt);
      if (d && (!latestAssessmentDate || d > latestAssessmentDate)) latestAssessmentDate = d;
    }
    const snapshot = {
      id: C.uuid(),
      quarter,
      label: `${y}年第${q}季度`,
      createdAt: now,
      createdBy: ctx.user.id,
      createdByName: C.displayName(ctx.user),
      assessmentDate: latestAssessmentDate,
      count: ranking.length,
      items: ranking.map((r) => ({ personnelId: r.personnelId, name: r.name, comprehensiveScore: r.comprehensiveScore, rank: r.rank })),
    };
    data().combatSnapshots.push(snapshot);
    addLog(data(), ctx.user, { action: 'create', targetType: 'combat_snapshot', targetId: snapshot.id, description: `生成 ${quarter} 战力快照（共 ${snapshot.count} 人）` });
    store.save();
    ctx.json(201, { id: snapshot.id, quarter, label: snapshot.label, count: snapshot.count, createdAt: now, createdByName: snapshot.createdByName });
  });

  /* -------------------------------- 数据分析 -------------------------------- */
  router.get('/api/analysis/overview', (ctx) => {
    requirePerm(ctx.user, 'analysis:view');
    const { list } = scoresOrThrow();
    const ranking = D.buildRanking(list);
    ctx.json(200, D.buildOverview(data(), list, ranking, ctx.user));
  });

  router.get('/api/analysis/situation', (ctx) => {
    requirePerm(ctx.user, 'analysis:view');
    const { list } = scoresOrThrow();
    const ranking = D.buildRanking(list);
    ctx.json(200, D.buildSituation(data(), list, ranking, ctx.user));
  });

  router.get('/api/analysis/areas', (ctx) => {
    requirePerm(ctx.user, 'analysis:view');
    const { list } = scoresOrThrow();
    ctx.json(200, D.buildAreas(list));
  });

  router.get('/api/analysis/by-region', (ctx) => {
    requirePerm(ctx.user, 'analysis:view');
    const { list } = scoresOrThrow();
    ctx.json(200, D.buildByRegion(list));
  });

  router.get('/api/analysis/by-position', (ctx) => {
    requirePerm(ctx.user, 'analysis:view');
    const { list } = scoresOrThrow();
    ctx.json(200, D.buildByPosition(list));
  });

  router.get('/api/analysis/review-due', (ctx) => {
    const daysRaw = qs(ctx.query, 'days') ?? qs(ctx.query, 'windowDays');
    let windowDays = 60;
    if (daysRaw !== undefined) {
      const n = Number(daysRaw);
      if (!Number.isFinite(n) || n < 1 || n > 3650 || Math.floor(n) !== n) throw C.badRequest('复评预警天数无效');
      windowDays = n;
    }
    const scopeRaw = qs(ctx.query, 'scope');
    let scope = 'self';
    if (scopeRaw !== undefined) {
      if (scopeRaw !== 'self' && scopeRaw !== 'all') throw C.badRequest('查询范围无效');
      scope = scopeRaw;
    }
    if (scope === 'all') requirePerm(ctx.user, 'data:view_all');
    const { list } = scoresOrThrow();
    ctx.json(200, D.reviewDue(list, { windowDays, scope, personnelId: ctx.user.personnelId, asOf: C.shToday() }));
  });

  router.get('/api/analysis/weak-personnel', (ctx) => {
    requirePerm(ctx.user, 'analysis:view');
    const dimension = qs(ctx.query, 'dimension');
    if (dimension && !C.DIM_LABEL_BY_KEY[dimension]) {
      throw C.badRequest('dimension must be one of the following values: shooting, endurance, core, professional');
    }
    const { list } = scoresOrThrow();
    ctx.json(200, D.weakList(list, dimension));
  });

  /* -------------------------------- 调兵遣将 -------------------------------- */
  function regionScopeFilter(query) {
    const scope = qs(query, 'regionScope');
    if (!scope || scope === 'all') return { scope: 'all', regions: null };
    const regions = C.REGION_SCOPE_MAP[scope];
    if (!regions) throw C.badRequest('区域范围无效');
    return { scope, regions };
  }
  function inRegions(p, regions) {
    return !regions || regions.includes(p.region);
  }

  router.get('/api/dispatch/summary', (ctx) => {
    requireAnyPerm(ctx.user, ['dispatch:manage', 'personnel:view', 'analysis:view']);
    const { regions } = regionScopeFilter(ctx.query);
    const pool = data().personnel.filter((p) => inRegions(p, regions));
    const items = C.DUTY_STATUSES.map((status) => {
      const count = pool.filter((p) => p.onDutyStatus === status).length;
      return { status, count, percentage: pool.length ? C.round1((count / pool.length) * 100) : 0 };
    });
    ctx.json(200, { total: pool.length, items });
  });

  router.get('/api/dispatch/by-unit', (ctx) => {
    requireAnyPerm(ctx.user, ['dispatch:manage', 'personnel:view', 'analysis:view']);
    const { regions } = regionScopeFilter(ctx.query);
    const pool = data().personnel.filter((p) => inRegions(p, regions));
    const map = new Map();
    for (const p of pool) {
      const unit = p.unit || '未填写单位';
      if (!map.has(unit)) map.set(unit, { unit, total: 0, onDuty: 0, offDuty: 0 });
      const g = map.get(unit);
      g.total += 1;
      if (p.onDutyStatus === '在岗') g.onDuty += 1;
      else g.offDuty += 1;
    }
    const items = Array.from(map.values()).sort((a, b) => C.cmpStr(a.unit, b.unit));
    ctx.json(200, items);
  });

  router.get('/api/dispatch/personnel', (ctx) => {
    requireAnyPerm(ctx.user, ['dispatch:manage', 'personnel:view', 'analysis:view']);
    const status = qs(ctx.query, 'status');
    const keyword = qs(ctx.query, 'keyword');
    const unit = qs(ctx.query, 'unit');
    const reportFilter = qs(ctx.query, 'reportFilter');
    const { regions } = regionScopeFilter(ctx.query);
    const { page, pageSize } = pageParams(ctx.query);
    const reports = todayReportMap(data());
    let pool = data().personnel.filter((p) => inRegions(p, regions));
    if (status) pool = pool.filter((p) => p.onDutyStatus === status);
    if (unit) pool = pool.filter((p) => p.unit === unit);
    if (keyword) {
      const kw = keyword.toLowerCase();
      pool = pool.filter((p) => [p.name, p.policeNumber, p.unit, p.phone, p.specialty].some((v) => containsKeyword(v, kw)));
    }
    if (reportFilter && reportFilter !== 'all') {
      if (!['inside', 'outside', 'unreported'].includes(reportFilter)) throw C.badRequest('报备筛选条件无效');
      pool = pool.filter((p) => {
        const r = reports.get(p.id);
        if (reportFilter === 'unreported') return !r;
        if (!r) return false;
        return r.locationScope === reportFilter;
      });
    }
    pool.sort((a, b) => (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0) || C.cmpStr(a.id, b.id));
    const total = pool.length;
    const start = (page - 1) * pageSize;
    const items = pool.slice(start, start + pageSize).map((p) => dispatchItem(p, reports.get(p.id)));
    ctx.json(200, { items, total, page, pageSize });
  });

  router.post('/api/dispatch/personnel/:id/status', (ctx) => {
    requirePerm(ctx.user, 'dispatch:manage');
    const p = data().personnel.find((x) => x.id === ctx.params.id);
    if (!p) throw C.notFound('人员不存在');
    const body = ctx.body || {};
    const status = C.normText(body.status);
    if (!C.DUTY_STATUSES.includes(status)) throw C.badRequest('在岗状态无效');
    let locationScope = p.lastLocationScope || 'inside';
    if (body.locationScope !== undefined && body.locationScope !== null && body.locationScope !== '') {
      if (!C.LOCATION_SCOPES.includes(body.locationScope)) throw C.badRequest('市域位置无效');
      locationScope = body.locationScope;
    }
    const reason = optionalText(body.reason, 200, '原因');
    const now = new Date().toISOString();
    const oldStatus = p.onDutyStatus;
    if (oldStatus !== status) {
      data().statusChanges.push({
        id: C.uuid(),
        personnelId: p.id,
        oldStatus,
        newStatus: status,
        reason,
        operatorId: ctx.user.id,
        operatorName: C.displayName(ctx.user),
        source: null,
        locationScope,
        createdAt: now,
      });
    }
    p.onDutyStatus = status;
    p.lastLocationScope = locationScope;
    p.updatedAt = now;
    addLog(data(), ctx.user, {
      action: 'update_status',
      targetType: 'personnel',
      targetId: p.id,
      description: `调整在岗状态：${p.name} 由「${oldStatus}」改为「${status}」`,
    });
    store.save();
    ctx.json(200, { success: true, personnel: p });
  });

  router.get('/api/dispatch/personnel/:id/history', (ctx) => {
    const id = ctx.params.id;
    if (ctx.user.personnelId !== id) requireAnyPerm(ctx.user, ['dispatch:manage', 'personnel:view']);
    const p = data().personnel.find((x) => x.id === id);
    if (!p) throw C.notFound('人员不存在');
    const { page, pageSize } = pageParams(ctx.query);
    const items = data()
      .statusChanges.filter((s) => s.personnelId === id)
      .sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0) || C.cmpStr(b.id, a.id));
    ctx.json(200, paginate(items, page, pageSize));
  });

  router.get('/api/dispatch/me/status-history', (ctx) => {
    const pid = ctx.user.personnelId;
    if (!pid) throw C.forbidden('您尚未绑定人员档案');
    const { page, pageSize } = pageParams(ctx.query);
    const items = data()
      .statusChanges.filter((s) => s.personnelId === pid)
      .sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0) || C.cmpStr(b.id, a.id));
    ctx.json(200, paginate(items, page, pageSize));
  });

  router.get('/api/dispatch/me/duty-calendar', (ctx) => {
    const pid = ctx.user.personnelId;
    if (!pid) throw C.forbidden('您尚未绑定人员档案');
    const today = C.shToday();
    let endDate = qs(ctx.query, 'endDate') || today;
    let startDate = qs(ctx.query, 'startDate') || C.addDaysStr(endDate, -29);
    if (!C.isValidDateStr(startDate) || !C.isValidDateStr(endDate)) throw C.badRequest('日期格式应为 YYYY-MM-DD');
    if (endDate < startDate) throw C.badRequest('结束日期不能早于开始日期');
    if (C.diffDays(startDate, endDate) + 1 > 366) throw C.badRequest('查询区间不能超过366天');
    ctx.json(200, D.buildDutyCalendar(data(), pid, startDate, endDate, today));
  });

  router.post('/api/dispatch/event-response/recommend', (ctx) => {
    requirePerm(ctx.user, 'dispatch:manage');
    ctx.json(200, D.recommend(data(), ctx.body || {}));
  });

  function validatePlanBody(body) {
    if (!C.isPlainObject(body)) throw C.badRequest('请求参数格式错误');
    const name = C.normText(body.name);
    if (!name) throw C.badRequest('请输入方案名称');
    if (name.length > 100) throw C.badRequest('方案名称不能超过100个字符');
    const remark = optionalText(body.remark, 500, '备注');
    const eventType = C.normText(body.eventType);
    if (!C.EVENT_TYPES.includes(eventType)) throw C.badRequest('事件类型无效');
    const rawConds = Array.isArray(body.specialConditions) ? body.specialConditions : [];
    const specialConditions = [];
    for (const c of rawConds) {
      if (typeof c !== 'string' || !C.SPECIAL_CONDITIONS.includes(c)) throw C.badRequest(`特殊条件无效：${c}`);
      if (!specialConditions.includes(c)) specialConditions.push(c);
    }
    const rawReq = C.isPlainObject(body.requirements) ? body.requirements : {};
    const requirements = {};
    for (const k of C.SLOT_KEYS) {
      const v = rawReq[k] === undefined ? 0 : Number(rawReq[k]);
      if (!Number.isFinite(v) || v < 0 || v > 50 || Math.floor(v) !== v) throw C.badRequest(`岗位需求人数无效：${C.SLOT_LABEL_BY_KEY[k]}`);
      requirements[k] = v;
    }
    if (Object.values(requirements).reduce((s, x) => s + x, 0) <= 0) throw C.badRequest('请至少填写一个岗位的需求人数');
    const generationMode = body.generationMode === 'manual' ? 'manual' : 'auto';
    return {
      name,
      remark: remark ?? null,
      eventType,
      specialConditions,
      requirements,
      generationMode,
      includeBusinessTrip: !!body.includeBusinessTrip,
      relaxed: !!body.relaxed,
    };
  }

  function buildPlanMembers(bodyMembers, requirements, specialConditions) {
    if (!Array.isArray(bodyMembers)) throw C.badRequest('方案人员名单格式不正确');
    if (bodyMembers.length > 200) throw C.badRequest('方案人员数量过多');
    const { byId } = D.computeScores(data());
    const out = [];
    const seen = new Set();
    for (const sm of bodyMembers) {
      const pid = typeof sm === 'string' ? sm : sm && sm.personnelId;
      if (!pid || typeof pid !== 'string') throw C.badRequest('方案人员信息不完整');
      const entry = byId.get(pid);
      if (!entry) throw C.badRequest(`人员不存在：${pid}`);
      const slotRaw = sm && typeof sm === 'object' ? sm.slotPosition ?? sm.slotKey : null;
      const slotLabel = (slotRaw && (C.SLOT_LABEL_BY_KEY[slotRaw] || (C.SLOTS.some((s) => s.label === slotRaw) ? slotRaw : null))) || entry.p.position;
      if (seen.has(pid + '|' + slotLabel)) continue;
      seen.add(pid + '|' + slotLabel);
      const matched = D.matchConditions(entry.p, specialConditions);
      let matchReason = sm && typeof sm === 'object' && typeof sm.matchReason === 'string' && sm.matchReason.trim() ? sm.matchReason.trim() : '';
      if (!matchReason) {
        if (matched.length > 0) matchReason = `岗位匹配：${slotLabel}；匹配特殊条件：${matched.join('、')}`;
        else if (entry.p.position === slotLabel) matchReason = `岗位匹配：${slotLabel}；综合战力排序入选`;
        else matchReason = `手动安排：岗位 ${entry.p.position}`;
      }
      out.push({
        personnelId: entry.p.id,
        name: entry.p.name,
        policeNumber: entry.p.policeNumber ?? null,
        position: entry.p.position,
        slotPosition: slotLabel,
        specialty: entry.p.specialty ?? null,
        onDutyStatus: entry.p.onDutyStatus,
        comprehensiveScore: entry.comprehensive,
        matchedConditions: matched,
        matchReason,
      });
    }
    return out;
  }

  router.get('/api/dispatch/plans', (ctx) => {
    const { page, pageSize } = pageParams(ctx.query);
    const items = data()
      .dispatchPlans.slice()
      .sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0) || C.cmpStr(b.id, a.id));
    ctx.json(200, { ...paginate(items, page, pageSize), canManage: C.hasPerm(ctx.user, 'dispatch:manage') });
  });

  router.post('/api/dispatch/plans', (ctx) => {
    requirePerm(ctx.user, 'dispatch:manage');
    const fields = validatePlanBody(ctx.body || {});
    const selectedMembers = buildPlanMembers(ctx.body.selectedMembers, fields.requirements, fields.specialConditions);
    const now = new Date().toISOString();
    const plan = {
      id: C.uuid(),
      ...fields,
      selectedMembers,
      creatorId: ctx.user.id,
      creatorName: C.displayName(ctx.user),
      createdAt: now,
      updatedAt: now,
    };
    data().dispatchPlans.push(plan);
    addLog(data(), ctx.user, { action: 'create', targetType: 'dispatch_plan', targetId: plan.id, description: `新增调警方案：${plan.name}` });
    store.save();
    ctx.json(201, plan);
  });

  router.put('/api/dispatch/plans/:id', (ctx) => {
    requirePerm(ctx.user, 'dispatch:manage');
    const plan = data().dispatchPlans.find((p) => p.id === ctx.params.id);
    if (!plan) throw C.notFound('调警方案不存在');
    const fields = validatePlanBody(ctx.body || {});
    const selectedMembers = buildPlanMembers(ctx.body.selectedMembers, fields.requirements, fields.specialConditions);
    Object.assign(plan, fields, { selectedMembers, updatedAt: new Date().toISOString() });
    addLog(data(), ctx.user, { action: 'update', targetType: 'dispatch_plan', targetId: plan.id, description: `修改调警方案：${plan.name}` });
    store.save();
    ctx.json(200, plan);
  });

  router.delete('/api/dispatch/plans/:id', (ctx) => {
    requirePerm(ctx.user, 'dispatch:manage');
    const plan = data().dispatchPlans.find((p) => p.id === ctx.params.id);
    if (!plan) throw C.notFound('调警方案不存在');
    data().dispatchPlans = data().dispatchPlans.filter((p) => p.id !== plan.id);
    addLog(data(), ctx.user, { action: 'delete', targetType: 'dispatch_plan', targetId: plan.id, description: `删除调警方案：${plan.name}` });
    store.save();
    ctx.json(200, { success: true });
  });

  router.get('/api/dispatch/plans/export', (ctx) => {
    requirePerm(ctx.user, 'dispatch:manage');
    const id = qs(ctx.query, 'id');
    let plans = data().dispatchPlans.slice();
    if (id) {
      plans = plans.filter((p) => p.id === id);
      if (plans.length === 0) throw C.notFound('调警方案不存在');
    }
    plans.sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0) || C.cmpStr(b.id, a.id));
    const rows = plans.map((p) => {
      const reqText = C.SLOTS.filter((s) => Number(p.requirements && p.requirements[s.key]) > 0)
        .map((s) => `${s.label}${p.requirements[s.key]}`)
        .join('、');
      const slotOrder = C.SLOTS.map((s) => s.label);
      const members = Array.isArray(p.selectedMembers) ? p.selectedMembers : [];
      const bySlot = new Map();
      for (const m of members) {
        const slot = m.slotPosition || m.position || '其他';
        if (!bySlot.has(slot)) bySlot.set(slot, []);
        bySlot.get(slot).push(m);
      }
      const slots = Array.from(bySlot.keys()).sort((a, b) => {
        const ia = slotOrder.indexOf(a);
        const ib = slotOrder.indexOf(b);
        return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || C.cmpStr(a, b);
      });
      const memberText = slots
        .map((slot) => {
          const names = bySlot
            .get(slot)
            .map((m) => (m.policeNumber ? `${m.name}(${m.policeNumber})` : m.name))
            .join('、');
          return `${slot}：${names}`;
        })
        .join('；');
      return [
        p.id,
        p.name,
        p.remark || '',
        p.eventType,
        (p.specialConditions || []).join('、'),
        reqText,
        memberText,
        p.generationMode === 'manual' ? '手动' : '自动',
        p.includeBusinessTrip ? '是' : '否',
        p.relaxed ? '是' : '否',
        p.creatorName || '',
        C.shDateTime(p.createdAt),
      ];
    });
    const csv = C.toCsv(C.EXPORT_PLAN_HEADERS, rows);
    addLog(data(), ctx.user, {
      action: 'export',
      targetType: 'dispatch_plan',
      targetId: id || null,
      description: id ? '调兵遣将：导出调警方案详情' : '调兵遣将：导出调警方案列表',
    });
    store.save();
    const filename = id ? `调警方案-${plans[0].name}.csv` : '调警方案列表.csv';
    ctx.sendText(200, csv, 'text/csv; charset=utf-8', {
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
    });
  });

  /* -------------------------------- 每日报备 -------------------------------- */
  router.get('/api/duty-reports/today', (ctx) => {
    const pid = ctx.user.personnelId;
    if (!pid) throw C.forbidden('您尚未绑定人员档案');
    const today = C.shToday();
    const report = data().dailyDutyReports.find((r) => r.personnelId === pid && r.reportDate === today) || null;
    ctx.json(200, {
      reported: !!report,
      report: report
        ? {
            id: report.id,
            personnelId: report.personnelId,
            reportDate: report.reportDate,
            onDutyStatus: report.onDutyStatus,
            locationScope: report.locationScope,
            remark: report.remark ?? null,
            updatedAt: report.updatedAt,
          }
        : null,
      items: [],
    });
  });

  router.put('/api/duty-reports/today', (ctx) => {
    const body = ctx.body || {};
    const pid = hasOwn(body, 'personnelId') && body.personnelId ? C.normText(body.personnelId) : ctx.user.personnelId;
    if (!pid) throw C.forbidden('您尚未绑定人员档案');
    if (pid !== ctx.user.personnelId) {
      requirePerm(ctx.user, 'dispatch:manage');
    } else if (!ctx.user.personnelId) {
      throw C.forbidden('您尚未绑定人员档案');
    }
    const p = data().personnel.find((x) => x.id === pid);
    if (!p) throw C.notFound('人员不存在');
    const onDutyStatus = C.normText(body.onDutyStatus);
    if (!C.DUTY_STATUSES.includes(onDutyStatus)) throw C.badRequest('在岗状态无效');
    const locationScope = C.normText(body.locationScope);
    if (!C.LOCATION_SCOPES.includes(locationScope)) throw C.badRequest('请选择市域位置');
    const remark = optionalText(body.remark, 200, '备注');
    const now = new Date().toISOString();
    const today = C.shToday();
    const oldStatus = p.onDutyStatus;
    let report = data().dailyDutyReports.find((r) => r.personnelId === pid && r.reportDate === today);
    if (!report) {
      report = {
        id: C.uuid(),
        personnelId: pid,
        reportDate: today,
        onDutyStatus,
        locationScope,
        remark,
        firstSubmittedBy: ctx.user.id,
        firstSubmittedByName: C.displayName(ctx.user),
        lastUpdatedBy: ctx.user.id,
        lastUpdatedByName: C.displayName(ctx.user),
        createdAt: now,
        updatedAt: now,
      };
      data().dailyDutyReports.push(report);
    } else {
      report.onDutyStatus = onDutyStatus;
      report.locationScope = locationScope;
      if (body.remark !== undefined) report.remark = remark;
      report.lastUpdatedBy = ctx.user.id;
      report.lastUpdatedByName = C.displayName(ctx.user);
      report.updatedAt = now;
    }
    const changed = oldStatus !== onDutyStatus;
    if (changed) {
      data().statusChanges.push({
        id: C.uuid(),
        personnelId: pid,
        oldStatus,
        newStatus: onDutyStatus,
        reason: null,
        operatorId: ctx.user.id,
        operatorName: C.displayName(ctx.user),
        source: '每日报备',
        locationScope,
        createdAt: now,
      });
    }
    p.onDutyStatus = onDutyStatus;
    p.lastLocationScope = locationScope;
    p.lastReportDate = today;
    p.updatedAt = now;
    const locLabel = C.LOCATION_LABELS[locationScope];
    addLog(data(), ctx.user, {
      action: 'daily_report',
      targetType: 'daily_duty_report',
      targetId: report.id,
      description: changed
        ? `提交每日报备：${p.name} · ${onDutyStatus} · ${locLabel}（状态由「${oldStatus}」变为「${onDutyStatus}」，来源：每日报备）`
        : `提交每日报备：${p.name} · ${onDutyStatus} · ${locLabel}（状态未变化）`,
    });
    store.save();
    ctx.json(200, {
      id: report.id,
      personnelId: report.personnelId,
      reportDate: report.reportDate,
      onDutyStatus: report.onDutyStatus,
      locationScope: report.locationScope,
      remark: report.remark ?? null,
      updatedAt: report.updatedAt,
    });
  });

  /* -------------------------------- 操作日志 -------------------------------- */
  router.get('/api/logs', (ctx) => {
    requirePerm(ctx.user, 'data:view_all');
    const operatorName = qs(ctx.query, 'operatorName');
    const action = qs(ctx.query, 'action');
    const targetType = qs(ctx.query, 'targetType');
    const startDate = qs(ctx.query, 'startDate');
    const endDate = qs(ctx.query, 'endDate');
    const { page, pageSize } = pageParams(ctx.query, 200);
    let items = data().operationLogs.slice();
    if (operatorName) {
      const kw = operatorName.toLowerCase();
      items = items.filter((l) => containsKeyword(l.operatorName, kw));
    }
    if (action) items = items.filter((l) => l.action === action);
    if (targetType) items = items.filter((l) => l.targetType === targetType);
    if (startDate) items = items.filter((l) => (C.shDateOf(l.createdAt) || '') >= startDate);
    if (endDate) items = items.filter((l) => (C.shDateOf(l.createdAt) || '') <= endDate);
    items.sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0) || C.cmpStr(b.id, a.id));
    ctx.json(200, paginate(items, page, pageSize));
  });

  /* -------------------------------- 数据管理 -------------------------------- */
  function requireSuperAdmin(user) {
    if (user.role !== 'super_admin') throw C.forbidden('此功能仅总管理员可使用');
  }

  router.get('/api/data/export/personnel', (ctx) => {
    requirePerm(ctx.user, 'data:export');
    const rows = data()
      .personnel.slice()
      .sort((a, b) => C.cmpStr(a.name, b.name) || C.cmpStr(a.id, b.id))
      .map((p) => {
        const loc = p.lastLocationScope === 'outside' ? '嘉兴市外' : p.lastLocationScope === 'inside' ? '嘉兴市内' : '';
        return [
          p.name,
          p.policeNumber || '',
          p.gender,
          p.region,
          p.unit || '',
          p.phone || '',
          p.position,
          p.specialty || '',
          p.onDutyStatus,
          p.joinDate || '',
          p.remark || '',
          p.shootingBase ?? '',
          p.enduranceBase ?? '',
          p.coreBase ?? '',
          Number(p.professionalBase || 0).toFixed(1),
          p.lastReportDate || '',
          loc,
        ];
      });
    addLog(data(), ctx.user, { action: 'export', targetType: 'personnel', targetId: null, description: '导出人员数据' });
    store.save();
    ctx.sendText(200, C.toCsv(C.EXPORT_PERSONNEL_HEADERS, rows), 'text/csv; charset=utf-8', {
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent('人员数据.csv')}`,
    });
  });

  router.get('/api/data/export/assessments', (ctx) => {
    requirePerm(ctx.user, 'data:export');
    const pName = new Map(data().personnel.map((p) => [p.id, p.name]));
    const rows = data()
      .assessments.slice()
      .sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0) || C.cmpStr(b.id, a.id))
      .map((a) => [
        pName.get(a.personnelId) || '',
        a.name || '',
        a.assessmentType || '',
        a.dimension || '',
        a.startDate || '',
        a.endDate || '',
        a.location || '',
        a.instructor || '',
        a.subjects || '',
        a.score ?? '',
        a.grade || '',
        a.comment || '',
        a.trainingDays ?? '',
      ]);
    addLog(data(), ctx.user, { action: 'export', targetType: 'assessments', targetId: null, description: '导出考核数据' });
    store.save();
    ctx.sendText(200, C.toCsv(C.EXPORT_ASSESSMENT_HEADERS, rows), 'text/csv; charset=utf-8', {
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent('考核数据.csv')}`,
    });
  });

  router.get('/api/data/template/:type', (ctx) => {
    requireAnyPerm(ctx.user, ['data:import', 'data:export']);
    const type = ctx.params.type;
    if (type === 'personnel') ctx.json(200, C.PERSONNEL_TEMPLATE);
    else if (type === 'assessments') ctx.json(200, C.ASSESSMENT_TEMPLATE);
    else throw C.notFound('模板不存在');
  });

  const PERSONNEL_IMPORT_KEYS = {
    姓名: 'name', 编号: 'policeNumber', 性别: 'gender', 所属区域: 'region', 单位: 'unit', 联系电话: 'phone',
    岗位: 'position', 特长: 'specialty', 在岗状态: 'onDutyStatus', 在嘉情况: 'lastLocationScope', 入队时间: 'joinDate',
    备注: 'remark', 射击能力建档分: 'shootingBase', 速耐能力建档分: 'enduranceBase', 核心力量建档分: 'coreBase', 专业能力建档分: 'professionalBase',
    name: 'name', policeNumber: 'policeNumber', gender: 'gender', region: 'region', unit: 'unit', phone: 'phone',
    position: 'position', specialty: 'specialty', onDutyStatus: 'onDutyStatus', lastLocationScope: 'lastLocationScope',
    joinDate: 'joinDate', remark: 'remark', shootingBase: 'shootingBase', enduranceBase: 'enduranceBase', coreBase: 'coreBase', professionalBase: 'professionalBase',
  };
  const ASSESSMENT_IMPORT_KEYS = {
    人员姓名: 'personnelName', 考核名称: 'name', 考核类型: 'assessmentType', 能力维度: 'dimension', 开始日期: 'startDate',
    结束日期: 'endDate', 地点: 'location', 教官: 'instructor', 考核科目: 'subjects', 成绩: 'score', 评语: 'comment', '参训时间（天）': 'trainingDays',
    personnelName: 'personnelName', name: 'name', assessmentType: 'assessmentType', dimension: 'dimension', startDate: 'startDate',
    endDate: 'endDate', location: 'location', instructor: 'instructor', subjects: 'subjects', score: 'score', comment: 'comment', trainingDays: 'trainingDays',
  };
  function normalizeImportRow(raw, keyMap) {
    const out = {};
    if (!C.isPlainObject(raw)) return out;
    for (const [k, v] of Object.entries(raw)) {
      const key = keyMap[k];
      if (!key) continue;
      if (v === null || v === undefined) continue;
      out[key] = typeof v === 'string' ? v.trim() : v;
    }
    return out;
  }
  function importText(v) {
    if (v === null || v === undefined) return '';
    return String(v).trim();
  }
  function importBase(v, label) {
    if (v === '' || v === null || v === undefined) return 60;
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0 || n > 100) throw new Error(`${label}应为0-100的数字`);
    return n;
  }

  router.post('/api/data/import/personnel', (ctx) => {
    requirePerm(ctx.user, 'data:import');
    const body = ctx.body || {};
    if (!Array.isArray(body.data)) throw C.badRequest('导入数据格式不正确');
    const d = data();
    const now = new Date().toISOString();
    let success = 0;
    let failed = 0;
    const errors = [];
    body.data.forEach((raw, idx) => {
      const rowNo = idx + 2;
      try {
        const r = normalizeImportRow(raw, PERSONNEL_IMPORT_KEYS);
        const name = importText(r.name);
        if (!name) throw new Error('姓名不能为空');
        if (name.length > 50) throw new Error('姓名不能超过50个字符');
        const gender = importText(r.gender);
        if (!gender) throw new Error('性别不能为空');
        if (!C.GENDERS.includes(gender)) throw new Error(`性别无效：${gender}`);
        let region = importText(r.region);
        if (region === '市局支队') region = '市局部门';
        if (!region) throw new Error('所属区域不能为空');
        if (!C.REGIONS.includes(region)) throw new Error(`所属区域无效：${region}`);
        const position = importText(r.position);
        if (!position) throw new Error('岗位不能为空');
        if (!C.POSITIONS.includes(position)) throw new Error(`岗位无效：${position}`);
        let onDutyStatus = importText(r.onDutyStatus);
        if (onDutyStatus === '公差') onDutyStatus = '出差';
        if (!onDutyStatus) onDutyStatus = '在岗';
        if (!C.DUTY_STATUSES.includes(onDutyStatus)) throw new Error(`在岗状态无效：${onDutyStatus}`);
        let scopeRaw = importText(r.lastLocationScope);
        const scopeMap = { 嘉兴市内: 'inside', 市内: 'inside', inside: 'inside', 嘉兴市外: 'outside', 市外: 'outside', outside: 'outside' };
        let lastLocationScope = 'inside';
        if (scopeRaw) {
          if (!scopeMap[scopeRaw]) throw new Error(`在嘉情况无效：${scopeRaw}`);
          lastLocationScope = scopeMap[scopeRaw];
        }
        const joinDate = importText(r.joinDate) || null;
        if (joinDate && !C.isValidDateStr(joinDate)) throw new Error('入队时间格式应为 YYYY-MM-DD');
        const fields = {
          name,
          policeNumber: importText(r.policeNumber) || null,
          gender,
          region,
          unit: importText(r.unit) || null,
          phone: importText(r.phone) || null,
          position,
          specialty: importText(r.specialty) || null,
          onDutyStatus,
          joinDate,
          remark: importText(r.remark) || null,
          shootingBase: importBase(r.shootingBase, '射击能力建档分'),
          enduranceBase: importBase(r.enduranceBase, '速耐能力建档分'),
          coreBase: importBase(r.coreBase, '核心力量建档分'),
          professionalBase: importBase(r.professionalBase, '专业能力建档分'),
          lastLocationScope,
        };
        if (fields.policeNumber) {
          const existing = d.personnel.find((p) => p.policeNumber === fields.policeNumber);
          if (existing) {
            Object.assign(existing, fields, { updatedAt: now });
            success += 1;
            return;
          }
        }
        const person = makePersonnelRecord(d, { ...fields, avatarUrl: null }, ctx.user);
        d.personnel.push(person);
        success += 1;
      } catch (err) {
        failed += 1;
        errors.push(`第${rowNo}行：${err.message || '数据格式错误'}`);
      }
    });
    addLog(d, ctx.user, {
      action: 'import',
      targetType: 'personnel',
      targetId: null,
      description: `导入人员数据：成功${success}条，失败${failed}条`,
    });
    store.save();
    ctx.json(200, { success, failed, errors });
  });

  router.post('/api/data/import/assessments', (ctx) => {
    requirePerm(ctx.user, 'data:import');
    const body = ctx.body || {};
    if (!Array.isArray(body.data)) throw C.badRequest('导入数据格式不正确');
    const d = data();
    const now = new Date().toISOString();
    let success = 0;
    let failed = 0;
    const errors = [];
    body.data.forEach((raw, idx) => {
      const rowNo = idx + 2;
      try {
        const r = normalizeImportRow(raw, ASSESSMENT_IMPORT_KEYS);
        const pname = importText(r.personnelName);
        if (!pname) throw new Error('人员姓名不能为空');
        const candidates = d.personnel.filter((p) => p.name === pname);
        if (candidates.length === 0) throw new Error(`人员不存在：${pname}`);
        const p = candidates[0];
        const name = importText(r.name);
        if (!name) throw new Error('考核名称不能为空');
        if (name.length > 100) throw new Error('考核名称不能超过100个字符');
        const assessmentType = importText(r.assessmentType) || '日常训练';
        if (!C.ASSESSMENT_TYPES.includes(assessmentType)) throw new Error(`考核类型无效：${assessmentType}`);
        const dimension = importText(r.dimension);
        if (!dimension) throw new Error('能力维度不能为空');
        if (!C.DIMENSIONS.includes(dimension)) throw new Error(`能力维度无效：${dimension}`);
        if (r.score === '' || r.score === undefined || r.score === null) throw new Error('成绩不能为空');
        const score = Number(r.score);
        if (!Number.isFinite(score) || score < 0 || score > 100) throw new Error('成绩应为0-100的数字');
        const startDate = importText(r.startDate) || null;
        if (startDate && !C.isValidDateStr(startDate)) throw new Error('开始日期格式应为 YYYY-MM-DD');
        const endDate = importText(r.endDate) || null;
        if (endDate && !C.isValidDateStr(endDate)) throw new Error('结束日期格式应为 YYYY-MM-DD');
        if (startDate && endDate && endDate < startDate) throw new Error('结束日期不能早于开始日期');
        let trainingDays = null;
        if (r.trainingDays !== '' && r.trainingDays !== undefined && r.trainingDays !== null) {
          const n = Number(r.trainingDays);
          if (!Number.isFinite(n) || n < 0 || n > 3650) throw new Error('参训时间应为0-3650的数字');
          if (Math.abs(n * 100 - Math.round(n * 100)) > 1e-6) throw new Error('参训时间最多保留两位小数');
          trainingDays = Math.round(n * 100) / 100;
        }
        const rec = {
          id: C.uuid(),
          personnelId: p.id,
          name,
          assessmentType,
          dimension,
          startDate,
          endDate,
          location: importText(r.location) || null,
          instructor: importText(r.instructor) || null,
          subjects: importText(r.subjects) || null,
          score: Math.round(score * 100) / 100,
          grade: D.gradeOf(score),
          comment: importText(r.comment) || null,
          trainingDays,
          createdAt: now,
          updatedAt: now,
        };
        d.assessments.push(rec);
        success += 1;
      } catch (err) {
        failed += 1;
        errors.push(`第${rowNo}行：${err.message || '数据格式错误'}`);
      }
    });
    addLog(d, ctx.user, {
      action: 'import',
      targetType: 'assessments',
      targetId: null,
      description: `导入考核数据：成功${success}条，失败${failed}条`,
    });
    store.save();
    ctx.json(200, { success, failed, errors });
  });

  function backupPayload(d) {
    return {
      personnel: d.personnel,
      assessments: d.assessments,
      appUsers: d.users.map((u) => ({
        id: u.id,
        username: u.username,
        role: u.role,
        status: u.status,
        permissions: u.role === 'super_admin' ? C.PERMISSION_KEYS.slice() : Array.isArray(u.permissions) ? u.permissions.slice() : [],
        personnelId: u.personnelId ?? null,
        realName: u.realName ?? null,
        phone: u.phone ?? null,
        unit: u.unit ?? null,
        remark: u.remark ?? null,
        rejectReason: u.rejectReason ?? null,
        lastLoginAt: u.lastLoginAt ?? null,
        createdAt: u.createdAt,
        updatedAt: u.updatedAt,
      })),
      combatSnapshots: d.combatSnapshots,
      operationLogs: d.operationLogs,
      statusChanges: d.statusChanges,
      dispatchPlans: d.dispatchPlans,
      dailyDutyReports: d.dailyDutyReports,
    };
  }

  router.get('/api/data/backup', (ctx) => {
    requirePerm(ctx.user, 'data:export');
    addLog(data(), ctx.user, { action: 'backup', targetType: 'system', targetId: null, description: '执行全库备份' });
    store.save();
    ctx.json(200, backupPayload(data()));
  });

  router.post('/api/data/restore', (ctx) => {
    requireSuperAdmin(ctx.user);
    const body = ctx.body;
    if (!C.isPlainObject(body) || !Array.isArray(body.personnel) || !Array.isArray(body.assessments) || !Array.isArray(body.appUsers)) {
      throw C.badRequest('备份文件格式不正确');
    }
    const d = data();
    const now = new Date().toISOString();
    const cleanPersonnel = body.personnel.filter((p) => C.isPlainObject(p) && typeof p.id === 'string' && typeof p.name === 'string');
    const cleanAssessments = body.assessments.filter((a) => C.isPlainObject(a) && typeof a.id === 'string' && typeof a.personnelId === 'string');
    const existingById = new Map(d.users.map((u) => [u.id, u]));
    const existingByName = new Map(d.users.map((u) => [u.username.toLowerCase(), u]));
    const newUsers = [];
    for (const bu of body.appUsers) {
      if (!C.isPlainObject(bu) || typeof bu.username !== 'string' || !bu.username.trim()) continue;
      const username = bu.username.trim();
      const prev = existingById.get(bu.id) || existingByName.get(username.toLowerCase());
      const role = C.ROLES.includes(bu.role) ? bu.role : 'member';
      const status = C.ACCOUNT_STATUSES.includes(bu.status) ? bu.status : 'active';
      const permissions = Array.isArray(bu.permissions)
        ? sanitizePermissions(bu.permissions)
        : role === 'super_admin' || role === 'sub_admin'
          ? C.PERMISSION_KEYS.slice()
          : [];
      const createdAt = typeof bu.createdAt === 'string' ? bu.createdAt : now;
      newUsers.push({
        id: typeof bu.id === 'string' && bu.id ? bu.id : C.uuid(),
        username,
        role,
        status,
        permissions: role === 'super_admin' ? C.PERMISSION_KEYS.slice() : permissions,
        personnelId: typeof bu.personnelId === 'string' && bu.personnelId ? bu.personnelId : null,
        realName: bu.realName ?? null,
        phone: bu.phone ?? null,
        unit: bu.unit ?? null,
        remark: bu.remark ?? null,
        rejectReason: bu.rejectReason ?? null,
        lastLoginAt: bu.lastLoginAt ?? null,
        createdAt,
        updatedAt: typeof bu.updatedAt === 'string' ? bu.updatedAt : now,
        passwordHash: prev ? prev.passwordHash : C.hashPassword(DEFAULT_PASSWORD),
        passwordVersion: prev ? prev.passwordVersion || 1 : 1,
      });
    }
    if (!newUsers.some((u) => u.role === 'super_admin' && u.status === 'active')) {
      const operator = existingById.get(ctx.user.id) || ctx.user;
      newUsers.push({ ...operator });
    }
    d.personnel = cleanPersonnel;
    d.assessments = cleanAssessments;
    d.users = newUsers;
    d.statusChanges = Array.isArray(body.statusChanges) ? body.statusChanges.filter(C.isPlainObject) : [];
    d.dispatchPlans = Array.isArray(body.dispatchPlans) ? body.dispatchPlans.filter(C.isPlainObject) : [];
    d.dailyDutyReports = Array.isArray(body.dailyDutyReports) ? body.dailyDutyReports.filter(C.isPlainObject) : [];
    d.combatSnapshots = Array.isArray(body.combatSnapshots) ? body.combatSnapshots.filter(C.isPlainObject) : [];
    d.operationLogs = Array.isArray(body.operationLogs) ? body.operationLogs.filter(C.isPlainObject) : [];
    if (C.isPlainObject(body.readiness) && C.LEVELS.includes(body.readiness.level)) {
      d.readiness = {
        id: d.readiness.id || C.uuid(),
        level: body.readiness.level,
        updatedAt: body.readiness.updatedAt || now,
        updatedById: body.readiness.updatedById || null,
        updatedByName: body.readiness.updatedByName || null,
      };
    }
    addLog(d, ctx.user, {
      action: 'update',
      targetType: 'system',
      targetId: null,
      description: `从备份恢复数据：人员${d.personnel.length}人、考核${d.assessments.length}条、账号${d.users.length}个`,
    });
    store.save();
    ctx.json(200, { success: true, message: '数据恢复成功' });
  });

  router.post('/api/data/reset', (ctx) => {
    requireSuperAdmin(ctx.user);
    const d = data();
    const now = new Date().toISOString();
    let keep = d.users.find((u) => u.username === 'admin' && u.role === 'super_admin');
    if (!keep) keep = d.users.find((u) => u.id === ctx.user.id) || d.users.find((u) => u.role === 'super_admin');
    const admin = keep ? { ...keep } : { ...ctx.user };
    admin.role = 'super_admin';
    admin.status = 'active';
    admin.permissions = C.PERMISSION_KEYS.slice();
    admin.personnelId = null;
    admin.updatedAt = now;
    d.users = [admin];
    d.personnel = [];
    d.assessments = [];
    d.statusChanges = [];
    d.dailyDutyReports = [];
    d.dispatchPlans = [];
    d.combatSnapshots = [];
    d.operationLogs = [];
    d.readiness = { id: C.uuid(), level: C.DEFAULT_LEVEL, updatedAt: now, updatedById: admin.id, updatedByName: C.displayName(admin) };
    addLog(d, admin, { action: 'delete', targetType: 'system', targetId: null, description: '重置全部业务数据（仅保留初始管理员账号）' });
    store.save();
    ctx.json(200, { success: true, message: '数据已全部重置' });
  });

  /* -------------------------------- 战备等级 -------------------------------- */
  function readinessOut(r) {
    return {
      level: r.level,
      label: C.LEVEL_LABELS[r.level] || r.level,
      updatedAt: r.updatedAt,
      updatedByName: r.updatedByName || null,
    };
  }

  router.get('/api/readiness', (ctx) => {
    ctx.json(200, readinessOut(data().readiness));
  });

  router.put('/api/readiness', (ctx) => {
    if (!(C.isAdminRole(ctx.user) || C.hasPerm(ctx.user, 'dispatch:manage') || C.hasPerm(ctx.user, 'combat:snapshot'))) {
      throw C.forbidden('无权切换战备等级');
    }
    const body = ctx.body || {};
    const level = C.normText(body.level);
    if (!C.LEVELS.includes(level)) throw C.badRequest('战备等级无效');
    const r = data().readiness;
    const oldLevel = r.level || C.DEFAULT_LEVEL;
    const now = new Date().toISOString();
    r.level = level;
    r.updatedAt = now;
    r.updatedById = ctx.user.id;
    r.updatedByName = C.displayName(ctx.user);
    addLog(data(), ctx.user, {
      action: 'readiness_update',
      targetType: 'readiness',
      targetId: r.id,
      description: `切换战备等级：${C.LEVEL_DISPLAY[oldLevel] || oldLevel} -> ${C.LEVEL_DISPLAY[level] || level}`,
    });
    store.save();
    ctx.json(200, readinessOut(r));
  });

  /* ============================== 请求处理入口 ============================== */
  const rateBuckets = new Map();
  function checkRate(kind, ip) {
    const now = Date.now();
    const windows = { login: [20, 5 * 60 * 1000], register: [10, 60 * 60 * 1000], global: [600, 60 * 1000] };
    const [limit, span] = windows[kind] || windows.global;
    const key = `${kind}:${ip}`;
    let arr = rateBuckets.get(key);
    if (!arr) {
      arr = [];
      rateBuckets.set(key, arr);
    }
    while (arr.length && now - arr[0] > span) arr.shift();
    if (arr.length >= limit) throw new C.ApiError(429, 'TOO_MANY_REQUESTS', '操作过于频繁，请稍后再试');
    arr.push(now);
    if (rateBuckets.size > 5000) {
      for (const [k, v] of rateBuckets) {
        if (v.length === 0 || now - v[v.length - 1] > 3600000) rateBuckets.delete(k);
      }
    }
  }

  function clientIp(req) {
    return req.socket && req.socket.remoteAddress ? String(req.socket.remoteAddress) : 'unknown';
  }

  function resolveUser(req) {
    let token = '';
    const h = req.headers['x-app-auth-token'];
    if (h) token = String(h);
    else if (req.headers.authorization) token = String(req.headers.authorization);
    token = token.replace(/^Bearer\s+/i, '').trim();
    if (!token) return null;
    const payload = C.verifyToken(data().meta.tokenSecret, token);
    if (!payload || !payload.sub) return null;
    const user = data().users.find((u) => u.id === payload.sub);
    if (!user || user.status !== 'active') return null;
    if ((user.passwordVersion || 1) !== (payload.pv || 1)) return null;
    return user;
  }

  return async function handler(req, res) {
    setSecurityHeaders(res);
    let url;
    try {
      url = new URL(req.url, 'http://localhost');
    } catch {
      sendJson(req, res, 400, { error: { code: 'BAD_REQUEST', message: '请求地址无效', details: '{}', timestamp: Date.now() } });
      return;
    }
    const pathname = url.pathname;
    const method = (req.method || 'GET').toUpperCase();

    if (method === 'OPTIONS') {
      res.writeHead(204, { Allow: 'GET,HEAD,POST,PUT,PATCH,DELETE,OPTIONS' });
      res.end();
      return;
    }

    // 根路径跳转到登录页
    if ((method === 'GET' || method === 'HEAD') && pathname === '/') {
      res.writeHead(302, { Location: '/login', 'Cache-Control': 'no-store' });
      res.end();
      return;
    }

    // 一键清除当前站点在浏览器中的旧缓存与离线存储（用于清理历史 immutable 缓存）
    if (pathname === '/clear-cache' && (method === 'GET' || method === 'HEAD')) {
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'Clear-Site-Data': '"cache", "storage"',
      });
      res.end('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>清理缓存</title><body style="font:16px/1.8 sans-serif;padding:40px;background:#0a1120;color:#e2e8f0"><h2>已通知浏览器清理本网站缓存</h2><p>请点击下方按钮重新进入系统：</p><a href="/login" style="display:inline-block;padding:10px 20px;background:#3b82f6;color:#fff;border-radius:6px;text-decoration:none">重新进入系统</a></body></html>');
      return;
    }

    // 自毁式 Service Worker：清掉历史版本可能残留的 SW 与缓存，避免浏览器长期使用旧页面脚本
    if (pathname === '/sw.js' && (method === 'GET' || method === 'HEAD')) {
      res.writeHead(200, {
        'Content-Type': 'application/javascript; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end("self.addEventListener('install',e=>self.skipWaiting());self.addEventListener('activate',e=>{e.waitUntil((async()=>{try{const ks=await caches.keys();await Promise.all(ks.map(k=>caches.delete(k)));}catch(_){}try{await self.registration.unregister();}catch(_){}})());});");
      return;
    }

    // 兼容前端打包产物中的运行时探测请求（不再访问任何外部服务）：统一返回空 JSON
    if (/^\/(spark|app|__runtime__)(\/|$)/.test(pathname)) {
      if (pathname.endsWith('/current_server_timestamp')) {
        sendJson(req, res, 200, { code: 0, data: { timestampNs: String(Date.now() * 1000000) } });
      } else {
        sendJson(req, res, 200, { code: 0, data: {} });
      }
      return;
    }

    // 静态资源与页面
    if (!pathname.startsWith('/api/') && pathname !== '/api' && (method === 'GET' || method === 'HEAD')) {
      if (/\.[a-zA-Z0-9]+$/.test(pathname) && pathname.startsWith('/assets/')) {
        // 明确资源路径
        const ok = serveStatic(req, res, pathname, C.PUBLIC_DIR);
        if (!ok) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
          res.end('Not Found');
        }
        return;
      }
      // 其余无扩展名路径（包括 /、/login、/admin/*、/member/*）以及根目录静态文件
      let fileExists = false;
      try {
        const rel = path.posix.normalize(decodeURIComponent(pathname));
        if (!rel.includes('..')) {
          const fp = path.join(C.PUBLIC_DIR, rel === '/' ? 'index.html' : rel);
          if (fp.startsWith(C.PUBLIC_DIR) && fs.existsSync(fp) && fs.statSync(fp).isFile()) fileExists = true;
        }
      } catch {}
      if (fileExists) {
        const ok = serveStatic(req, res, pathname, C.PUBLIC_DIR);
        if (ok) return;
      }
      const looksLikeAsset = /\.[a-zA-Z0-9]+$/.test(pathname);
      if (looksLikeAsset) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end('Not Found');
        return;
      }
      const ok = serveStatic(req, res, '/index.html', C.PUBLIC_DIR);
      if (!ok) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
      }
      return;
    }

    try {
      checkRate('global', clientIp(req));

      // 同源校验（写操作）：云端反代可能改写 Host，需同时接受转发头与配置的公网域名
      if (!['GET', 'HEAD'].includes(method)) {
        const origin = req.headers.origin;
        if (origin) {
          let originHost = '';
          try {
            originHost = new URL(origin).host.toLowerCase();
          } catch {}
          const allowedHosts = new Set();
          const addHost = h => {
            if (!h) return;
            for (const part of String(h).split(',')) {
              const v = part.trim().toLowerCase();
              if (v) allowedHosts.add(v);
            }
          };
          addHost(req.headers.host);
          addHost(req.headers['x-forwarded-host']);
          addHost(req.headers['x-original-host']);
          addHost(process.env.PUBLIC_HOST);
          addHost('hongying-command-system.app.workbuddy.host');
          if (originHost && allowedHosts.size && !allowedHosts.has(originHost)) throw C.forbidden('跨站请求已被拒绝');
        }
        const sfs = String(req.headers['sec-fetch-site'] || '').toLowerCase();
        if (sfs === 'cross-site') throw C.forbidden('跨站请求已被拒绝');
      }

      const matched = router.match(method, pathname);
      if (!matched.route) {
        if (matched.methodMismatch) {
          throw new C.ApiError(405, 'METHOD_NOT_ALLOWED', '请求方法不被支持');
        }
        throw C.notFound('接口不存在');
      }
      const route = matched.route;
      let body;
      if (!['GET', 'HEAD'].includes(method)) {
        body = await parseJsonBody(req);
      }

      if (route.opts.rate) checkRate(route.opts.rate, clientIp(req));

      let user = null;
      if (!route.opts.public) {
        user = resolveUser(req);
        if (!user) throw C.unauthorized('请先登录');
      }

      const ctx = {
        req,
        res,
        method,
        pathname,
        query: url.searchParams,
        params: matched.params,
        body,
        user,
        store,
        data: data(),
        ip: clientIp(req),
        json(status, obj) {
          sendJson(req, res, status, obj);
        },
        sendText(status, text, contentType, extra) {
          sendText(req, res, status, text, contentType, extra);
        },
      };
      const result = route.handler(ctx);
      if (result && typeof result.then === 'function') {
        result.catch((err) => handleError(err));
      }
    } catch (err) {
      handleError(err);
    }

    function handleError(err) {
      if (err instanceof C.ApiError) {
        sendError(req, res, err);
        return;
      }
      console.error(`[ERROR] ${method} ${pathname}`, err && err.stack ? err.stack : err);
      sendError(req, res, new C.ApiError(500, 'INTERNAL_ERROR', '服务器内部错误，请稍后重试'));
    }
  };
}

module.exports = { createApp };
