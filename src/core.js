'use strict';
/**
 * 核心工具：常量、错误、鉴权、存储、日期与校验。
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const DATA_FILE = process.env.DATA_FILE || path.join(ROOT, 'data', 'app.json');

/* ------------------------------- 常量 ------------------------------- */
const ROLES = ['super_admin', 'sub_admin', 'member'];
const ROLE_LABELS = { super_admin: '总管理员', sub_admin: '子管理员', member: '队员' };
const ACCOUNT_STATUSES = ['pending', 'active', 'rejected'];
const PERMISSIONS = [
  { key: 'personnel:view', label: '人员查看' },
  { key: 'personnel:manage', label: '人员增删改' },
  { key: 'assessment:create', label: '考核录入' },
  { key: 'assessment:manage', label: '考核编辑删除' },
  { key: 'data:import', label: '数据导入' },
  { key: 'data:export', label: '数据导出' },
  { key: 'analysis:view', label: '数据分析' },
  { key: 'combat:snapshot', label: '季度快照' },
  { key: 'dispatch:manage', label: '调兵遣将' },
  { key: 'data:view_all', label: '查看全员数据' },
  { key: 'users:manage', label: '账号管理' },
];
const PERMISSION_KEYS = PERMISSIONS.map((p) => p.key);
const PERMISSION_LABELS = Object.fromEntries(PERMISSIONS.map((p) => [p.key, p.label]));

const LEVELS = ['level1', 'level2', 'level3', 'normal'];
const LEVEL_LABELS = { level1: '一级战备', level2: '二级战备', level3: '三级战备', normal: '常规备勤' };
const LEVEL_DISPLAY = {
  level1: '一级战备',
  level2: '二级战备',
  level3: '三级战备 · 常规备勤',
  normal: '常规备勤',
};
const DEFAULT_LEVEL = 'level3';

const REGIONS = ['东部协作区', '中部协作区（市本级）', '西部协作区', '市局部门'];
const REGION_SCOPE_MAP = {
  city_inner: ['中部协作区（市本级）'],
  city_outer: ['东部协作区', '西部协作区'],
  city_department: ['市局部门'],
  all: REGIONS.slice(),
};
const AREA_GROUPS = [
  { key: 'east', region: '东部协作区' },
  { key: 'central', region: '中部协作区（市本级）' },
  { key: 'west', region: '西部协作区' },
  { key: 'city', region: '市局部门' },
];

const POSITIONS = ['指挥员', '突击手', '狙击手', '排爆手', '破拆手', '无人机操作', '支援手'];
const GENDERS = ['男', '女'];
const DUTY_STATUSES = ['在岗', '出差', '培训', '借调', '休息', '请假'];
const LOCATION_SCOPES = ['inside', 'outside'];
const LOCATION_LABELS = { inside: '嘉兴市内', outside: '嘉兴市外' };
const LOCATION_SHORT = { inside: '市内', outside: '市外' };

const DIMENSIONS = ['射击能力', '速耐能力', '核心力量', '专业能力'];
const DIM_KEYS = { 射击能力: 'shooting', 速耐能力: 'endurance', 核心力量: 'core', 专业能力: 'professional' };
const DIM_LABEL_BY_KEY = { shooting: '射击能力', endurance: '速耐能力', core: '核心力量', professional: '专业能力' };
const BASE_FIELDS = {
  射击能力: 'shootingBase',
  速耐能力: 'enduranceBase',
  核心力量: 'coreBase',
  专业能力: 'professionalBase',
};
const ASSESSMENT_TYPES = ['日常训练', '专项集训', '比武竞赛', '资质考核', '复训'];

const EVENT_TYPES = ['暴力极端事件', '劫持人质', '车辆冲撞', '特定目标抓捕'];
const SPECIAL_CONDITIONS = ['破拆', '涉爆', '无人机', '水域', '攀登速降'];
const SLOTS = [
  { key: 'commander', label: '指挥员' },
  { key: 'assaulter', label: '突击手' },
  { key: 'breacher', label: '破拆手' },
  { key: 'sniper', label: '狙击手' },
  { key: 'support', label: '支援手' },
];
const SLOT_KEYS = SLOTS.map((s) => s.key);
const SLOT_LABEL_BY_KEY = Object.fromEntries(SLOTS.map((s) => [s.key, s.label]));
const SLOT_KEY_BY_LABEL = Object.fromEntries(SLOTS.map((s) => [s.label, s.key]));
const DEFAULT_REQUIREMENTS = {
  暴力极端事件: { commander: 1, assaulter: 4, breacher: 1, sniper: 1, support: 2 },
  劫持人质: { commander: 1, assaulter: 3, breacher: 1, sniper: 2, support: 2 },
  车辆冲撞: { commander: 1, assaulter: 4, breacher: 0, sniper: 0, support: 2 },
  特定目标抓捕: { commander: 1, assaulter: 4, breacher: 1, sniper: 2, support: 1 },
};

const EXPORT_PERSONNEL_HEADERS = [
  '姓名', '编号', '性别', '所属区域', '单位', '联系电话', '岗位', '特长', '在岗状态', '入队时间', '备注',
  '射击能力建档分', '速耐能力建档分', '核心力量建档分', '专业能力建档分', '最近报备日期', '在嘉情况',
];
const EXPORT_ASSESSMENT_HEADERS = [
  '人员姓名', '考核名称', '考核类型', '能力维度', '开始日期', '结束日期', '地点', '教官', '考核科目',
  '成绩', '等级', '评语', '参训时间（天）',
];
const EXPORT_PLAN_HEADERS = [
  '调兵遣将方案ID', '方案名称', '备注', '事件类型', '特殊条件', '警力需求', '各岗人选', '生成方式',
  '计入出差人员', '降低要求', '创建人', '创建时间',
];

const PERSONNEL_TEMPLATE = {
  name: '人员数据导入模板',
  fields: [
    { field: 'name', label: '姓名', required: true, description: '人员姓名' },
    { field: 'policeNumber', label: '编号', required: false, description: '唯一标识，用于去重更新' },
    { field: 'gender', label: '性别', required: true, description: '可选值：男、女' },
    {
      field: 'region', label: '所属区域', required: true,
      description: '可选值：东部协作区、中部协作区（市本级）、西部协作区、市局部门；旧文案“市局支队”按“市局部门”导入',
    },
    { field: 'unit', label: '单位', required: false, description: '所属单位' },
    { field: 'phone', label: '联系电话', required: false, description: '手机号码' },
    {
      field: 'position', label: '岗位', required: true,
      description: '可选值：指挥员、突击手、狙击手、排爆手、破拆手、无人机操作、支援手',
    },
    { field: 'specialty', label: '特长', required: false, description: '个人特长' },
    {
      field: 'onDutyStatus', label: '在岗状态', required: false,
      description: '可选值：在岗、出差、培训、借调、休息、请假，历史公差兼容为出差，默认在岗',
    },
    {
      field: 'lastLocationScope', label: '在嘉情况', required: false,
      description: '可选值：嘉兴市内、嘉兴市外、市内、市外，默认嘉兴市内',
    },
    { field: 'joinDate', label: '入队时间', required: false, description: '格式：YYYY-MM-DD' },
    { field: 'remark', label: '备注', required: false, description: '其他说明' },
    { field: 'shootingBase', label: '射击能力建档分', required: false, description: '0-100，默认60' },
    { field: 'enduranceBase', label: '速耐能力建档分', required: false, description: '0-100，默认60' },
    { field: 'coreBase', label: '核心力量建档分', required: false, description: '0-100，默认60' },
    { field: 'professionalBase', label: '专业能力建档分', required: false, description: '0-100，默认60' },
  ],
  example: {
    姓名: '张三', 编号: 'JD001', 性别: '男', 所属区域: '中部协作区（市本级）', 单位: '特警支队',
    联系电话: '13800138000', 岗位: '突击手', 特长: '近距离搏击', 在岗状态: '在岗', 在嘉情况: '嘉兴市内',
    入队时间: '2020-01-15', 备注: '骨干队员', 射击能力建档分: '75', 速耐能力建档分: '80',
    核心力量建档分: '65', 专业能力建档分: '72',
  },
};
const ASSESSMENT_TEMPLATE = {
  name: '考核数据导入模板',
  fields: [
    { field: 'personnelName', label: '人员姓名', required: true, description: '必须是系统中已存在的人员姓名' },
    { field: 'name', label: '考核名称', required: true, description: '考核的名称' },
    {
      field: 'assessmentType', label: '考核类型', required: false,
      description: '可选值：日常训练、专项集训、比武竞赛、资质考核、复训，默认日常训练',
    },
    { field: 'dimension', label: '能力维度', required: true, description: '可选值：射击能力、速耐能力、核心力量、专业能力' },
    { field: 'startDate', label: '开始日期', required: false, description: '格式：YYYY-MM-DD' },
    { field: 'endDate', label: '结束日期', required: false, description: '格式：YYYY-MM-DD' },
    { field: 'location', label: '地点', required: false, description: '考核地点' },
    { field: 'instructor', label: '教官', required: false, description: '考核教官姓名' },
    { field: 'subjects', label: '考核科目', required: false, description: '具体考核科目' },
    { field: 'score', label: '成绩', required: true, description: '0-100的数字' },
    { field: 'comment', label: '评语', required: false, description: '考核评语' },
    { field: 'trainingDays', label: '参训时间（天）', required: false, description: '如 0.5，最多两位小数' },
  ],
  example: {
    人员姓名: '张三', 考核名称: '季度射击考核', 考核类型: '日常训练', 能力维度: '射击能力', 开始日期: '2024-03-15',
    结束日期: '2024-03-15', 地点: '训练基地', 教官: '李教官', 考核科目: '精度射击', 成绩: '85',
    评语: '表现良好，继续保持', '参训时间（天）': '0.5',
  },
};

/* ------------------------------- 错误 ------------------------------- */
const HTTP_TEXT = {
  400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed',
  409: 'Conflict', 413: 'Payload Too Large', 415: 'Unsupported Media Type', 429: 'Too Many Requests',
  500: 'Internal Server Error',
};

class ApiError extends Error {
  constructor(status, code, message, extraDetails) {
    super(message);
    this.status = status;
    this.code = code;
    this.extraDetails = extraDetails;
  }
}

function badRequest(message, details) {
  return new ApiError(400, 'BAD_REQUEST', message || '请求参数有误', details);
}
function unauthorized(message) {
  return new ApiError(401, 'UNAUTHORIZED', message || '请先登录');
}
function forbidden(message, code) {
  return new ApiError(403, code || 'FORBIDDEN', message || '无权执行此操作');
}
function notFound(message) {
  return new ApiError(404, 'NOT_FOUND', message || '资源不存在');
}
function conflict(message, code) {
  return new ApiError(409, code || 'CONFLICT', message || '数据冲突');
}

/* ------------------------------- 工具 ------------------------------- */
function round1(x) {
  return Math.round((Number(x) + Number.EPSILON) * 10) / 10;
}
function round2(x) {
  return Math.round((Number(x) + Number.EPSILON) * 100) / 100;
}
function uuid() {
  return crypto.randomUUID();
}
function normText(v) {
  if (v === null || v === undefined) return '';
  return String(v).trim();
}
function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}
function cmpStr(a, b) {
  const x = String(a === null || a === undefined ? '' : a);
  const y = String(b === null || b === undefined ? '' : b);
  return x < y ? -1 : x > y ? 1 : 0;
}
function cmpTimeDesc(a, b) {
  const ta = Date.parse(a) || 0;
  const tb = Date.parse(b) || 0;
  return tb - ta;
}

const SHANGHAI_OFFSET = 8 * 3600 * 1000;
function shToday(d) {
  const t = d ? new Date(d).getTime() : Date.now();
  return new Date(t + SHANGHAI_OFFSET).toISOString().slice(0, 10);
}
function shDateOf(iso) {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  return new Date(t + SHANGHAI_OFFSET).toISOString().slice(0, 10);
}
function shDateTime(iso) {
  if (!iso) return '';
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return '';
  return new Date(t + SHANGHAI_OFFSET).toISOString().slice(0, 19).replace('T', ' ');
}
/** 上海时区某自然日 00:00 对应的 UTC 时刻（毫秒） */
function shDayStartMs(dateStr) {
  return Date.parse(`${dateStr}T00:00:00Z`) - SHANGHAI_OFFSET;
}
function isValidDateStr(s) {
  if (typeof s !== 'string') return false;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}
function addDaysStr(dateStr, days) {
  const t = Date.parse(`${dateStr}T00:00:00Z`) + days * 86400000;
  return new Date(t).toISOString().slice(0, 10);
}
function diffDays(a, b) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
}
/** 入队日期 + 2 年（遇 2 月末做钳制） */
function addYearsClamped(dateStr, years) {
  if (!isValidDateStr(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const ny = y + years;
  const lastDay = new Date(Date.UTC(ny, m, 0)).getUTCDate();
  const dd = Math.min(d, lastDay);
  return `${ny}-${String(m).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
}
function escapeCsvCell(v) {
  if (v === null || v === undefined) return '';
  const s = String(v);
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}
function toCsv(headers, rows) {
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const r of rows) lines.push(r.map(escapeCsvCell).join(','));
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

/* --------------------------- 密码与令牌 --------------------------- */
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 32).toString('hex');
  return `scrypt$${salt}$${hash}`;
}
function verifyPassword(password, stored) {
  if (typeof stored !== 'string') return false;
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const salt = parts[1];
  const expect = Buffer.from(parts[2], 'hex');
  let actual;
  try {
    actual = crypto.scryptSync(String(password), salt, expect.length);
  } catch {
    return false;
  }
  if (actual.length !== expect.length) return false;
  return crypto.timingSafeEqual(actual, expect);
}
function b64url(buf) {
  return Buffer.from(buf).toString('base64').replace(/=+$/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}
function b64urlDecode(s) {
  const p = String(s).replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(p, 'base64').toString('utf8');
}
function signToken(secret, payload, ttlSeconds) {
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const body = b64url(JSON.stringify({ ...payload, iat: now, exp: now + ttlSeconds }));
  const sig = b64url(crypto.createHmac('sha256', secret).update(`${header}.${body}`).digest());
  return `${header}.${body}.${sig}`;
}
function verifyToken(secret, token) {
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [h, b, s] = parts;
  const expect = b64url(crypto.createHmac('sha256', secret).update(`${h}.${b}`).digest());
  const a = Buffer.from(s);
  const e = Buffer.from(expect);
  if (a.length !== e.length || !crypto.timingSafeEqual(a, e)) return null;
  let payload;
  try {
    payload = JSON.parse(b64urlDecode(b));
  } catch {
    return null;
  }
  if (!payload || typeof payload !== 'object') return null;
  if (typeof payload.exp === 'number' && payload.exp < Math.floor(Date.now() / 1000)) return null;
  return payload;
}

/* ------------------------------- 存储 ------------------------------- */
class Store {
  constructor(file) {
    this.file = file;
    this.data = null;
    this.lastSavedAt = 0;
  }
  seed() {
    const now = new Date().toISOString();
    return {
      meta: { version: 2, createdAt: now, updatedAt: now, tokenSecret: crypto.randomBytes(32).toString('hex') },
      users: [{
        id: uuid(),
        username: 'admin',
        role: 'super_admin',
        status: 'active',
        permissions: PERMISSION_KEYS.slice(),
        realName: '系统管理员',
        personnelId: null,
        phone: null,
        unit: null,
        remark: null,
        rejectReason: null,
        lastLoginAt: null,
        createdAt: now,
        updatedAt: now,
        passwordHash: hashPassword(process.env.ADMIN_INIT_PASSWORD || 'admin123'),
        passwordVersion: 1,
      }],
      personnel: [],
      assessments: [],
      statusChanges: [],
      dailyDutyReports: [],
      dispatchPlans: [],
      operationLogs: [],
      combatSnapshots: [],
      readiness: { id: uuid(), level: DEFAULT_LEVEL, updatedAt: now, updatedByName: '系统' },
    };
  }
  load() {
    let parsed;
    if (!fs.existsSync(this.file)) {
      parsed = this.seed();
      fs.mkdirSync(path.dirname(this.file), { recursive: true });
      fs.writeFileSync(this.file, JSON.stringify(parsed));
    } else {
      parsed = JSON.parse(fs.readFileSync(this.file, 'utf8'));
    }
    this.data = parsed;
    this.data.meta = this.data.meta || {};
    if (!this.data.meta.tokenSecret) this.data.meta.tokenSecret = crypto.randomBytes(32).toString('hex');
    if (!this.data.readiness) {
      this.data.readiness = { level: DEFAULT_LEVEL, updatedAt: new Date().toISOString(), updatedByName: '系统' };
    }
    if (!this.data.readiness.id) this.data.readiness.id = uuid();
    for (const k of ['users', 'personnel', 'assessments', 'statusChanges', 'dailyDutyReports', 'dispatchPlans', 'operationLogs', 'combatSnapshots']) {
      if (!Array.isArray(this.data[k])) this.data[k] = [];
    }
    return this.data;
  }
  save() {
    this.data.meta = this.data.meta || {};
    this.data.meta.updatedAt = new Date().toISOString();
    const tmp = `${this.file}.${process.pid}.tmp`;
    const json = JSON.stringify(this.data);
    fs.writeFileSync(tmp, json);
    fs.renameSync(tmp, this.file);
    this.lastSavedAt = Date.now();
  }
}

/* ------------------------- 用户与权限辅助 ------------------------- */
function isAdminRole(user) {
  return !!user && (user.role === 'super_admin' || user.role === 'sub_admin');
}
function hasPerm(user, perm) {
  if (!user) return false;
  if (user.role === 'super_admin') return true;
  return Array.isArray(user.permissions) && user.permissions.includes(perm);
}
function hasAnyPerm(user, perms) {
  if (!user) return false;
  return perms.some((p) => hasPerm(user, p));
}
function publicUser(user) {
  const perms = user.role === 'super_admin' ? PERMISSION_KEYS.slice() : Array.isArray(user.permissions) ? user.permissions.slice() : [];
  return {
    id: user.id,
    username: user.username,
    role: user.role,
    permissions: perms,
    realName: user.realName ?? null,
    personnelId: user.personnelId ?? null,
  };
}
function displayName(user) {
  return user.realName || user.username;
}

/* -------------------------- 请求体安全校验 -------------------------- */
function containsDangerousKeys(value, depth = 0) {
  if (depth > 20 || value === null || typeof value !== 'object') return false;
  if (Array.isArray(value)) return value.some((v) => containsDangerousKeys(v, depth + 1));
  for (const k of Object.keys(value)) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') return true;
    if (containsDangerousKeys(value[k], depth + 1)) return true;
  }
  return false;
}

module.exports = {
  ROOT, PUBLIC_DIR, DATA_FILE,
  ROLES, ROLE_LABELS, ACCOUNT_STATUSES, PERMISSIONS, PERMISSION_KEYS, PERMISSION_LABELS,
  LEVELS, LEVEL_LABELS, LEVEL_DISPLAY, DEFAULT_LEVEL,
  REGIONS, REGION_SCOPE_MAP, AREA_GROUPS, POSITIONS, GENDERS, DUTY_STATUSES,
  LOCATION_SCOPES, LOCATION_LABELS, LOCATION_SHORT,
  DIMENSIONS, DIM_KEYS, DIM_LABEL_BY_KEY, BASE_FIELDS, ASSESSMENT_TYPES,
  EVENT_TYPES, SPECIAL_CONDITIONS, SLOTS, SLOT_KEYS, SLOT_LABEL_BY_KEY, SLOT_KEY_BY_LABEL, DEFAULT_REQUIREMENTS,
  EXPORT_PERSONNEL_HEADERS, EXPORT_ASSESSMENT_HEADERS, EXPORT_PLAN_HEADERS,
  PERSONNEL_TEMPLATE, ASSESSMENT_TEMPLATE,
  HTTP_TEXT, ApiError, badRequest, unauthorized, forbidden, notFound, conflict,
  round1, round2, uuid, normText, isPlainObject, cmpStr, cmpTimeDesc,
  SHANGHAI_OFFSET, shToday, shDateOf, shDateTime, shDayStartMs, isValidDateStr, addDaysStr, diffDays, addYearsClamped,
  escapeCsvCell, toCsv,
  hashPassword, verifyPassword, signToken, verifyToken,
  Store, isAdminRole, hasPerm, hasAnyPerm, publicUser, displayName, containsDangerousKeys,
};
