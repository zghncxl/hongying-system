'use strict';
/**
 * 迁移脚本：从旧镜像录制回的全量数据（捕获/全量数据/backup_get.bin）
 * 生成独立系统的种子数据 data/app.json（含账号初始密码哈希）。
 *
 * 用法：node scripts/migrate.js [源备份路径] [目标数据路径]
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const SRC = process.argv[2] || path.join(ROOT, '..', '捕获', '全量数据', 'backup_get.bin');
const OUT = process.argv[3] || path.join(ROOT, 'data', 'app.json');

const ALL_PERMS = [
  'personnel:view',
  'personnel:manage',
  'assessment:create',
  'assessment:manage',
  'data:import',
  'data:export',
  'analysis:view',
  'combat:snapshot',
  'dispatch:manage',
  'data:view_all',
  'users:manage',
];

const ADMIN_PASSWORD = process.env.ADMIN_INIT_PASSWORD || 'admin123';
const DEFAULT_PASSWORD = process.env.DEFAULT_INIT_PASSWORD || 'Hongying@2026';

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 32).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

function permissionSeed(user) {
  if (Array.isArray(user.permissions)) return user.permissions;
  if (user.role === 'super_admin' || user.role === 'sub_admin') return [...ALL_PERMS];
  return [];
}

function main() {
  let buf = fs.readFileSync(SRC);
  if (buf[0] === 0x1f && buf[1] === 0x8b) buf = require('zlib').gunzipSync(buf);
  const backup = JSON.parse(buf.toString('utf8'));

  const users = (backup.appUsers || []).map((u) => ({
    id: u.id,
    username: u.username,
    role: u.role,
    status: u.status,
    permissions: permissionSeed(u),
    personnelId: u.personnelId ?? null,
    realName: u.realName ?? null,
    phone: u.phone ?? null,
    unit: u.unit ?? null,
    remark: u.remark ?? null,
    rejectReason: u.rejectReason ?? null,
    lastLoginAt: u.lastLoginAt ?? null,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
    passwordHash: hashPassword(u.username === 'admin' ? ADMIN_PASSWORD : DEFAULT_PASSWORD),
    passwordVersion: 1,
  }));

  const logs = backup.operationLogs || [];
  const readinessLogs = logs
    .filter((l) => l.action === 'readiness_update')
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  const lastReady = readinessLogs[readinessLogs.length - 1];
  let readinessLevel = 'normal';
  if (lastReady) {
    const m = /->\s*(一级战备|二级战备|三级战备|常规备勤|三级战备\s*·\s*常规备勤)\s*$/.exec(lastReady.description || '');
    if (m) {
      const map = { 一级战备: 'level1', 二级战备: 'level2', 三级战备: 'level3', 常规备勤: 'normal' };
      readinessLevel = map[m[1].trim()] || 'normal';
    }
  }

  const now = new Date().toISOString();
  const data = {
    meta: {
      version: 1,
      createdAt: now,
      updatedAt: now,
      tokenSecret: crypto.randomBytes(32).toString('hex'),
      migratedFrom: '镜像录制数据 backup_get.bin',
    },
    readiness: {
      level: readinessLevel,
      updatedAt: lastReady ? lastReady.createdAt : now,
      updatedById: lastReady ? lastReady.operatorId : null,
      updatedByName: lastReady ? lastReady.operatorName : '总管理员',
    },
    users,
    personnel: backup.personnel || [],
    assessments: backup.assessments || [],
    statusChanges: backup.statusChanges || [],
    dailyDutyReports: backup.dailyDutyReports || [],
    dispatchPlans: backup.dispatchPlans || [],
    operationLogs: logs,
    combatSnapshots: backup.combatSnapshots || [],
  };

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  const tmp = `${OUT}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data));
  fs.renameSync(tmp, OUT);
  console.log(`已生成 ${OUT}`);
  console.log(
    `人员 ${data.personnel.length} / 考核 ${data.assessments.length} / 账号 ${data.users.length} / 方案 ${data.dispatchPlans.length} / 报备 ${data.dailyDutyReports.length} / 日志 ${data.operationLogs.length}`
  );
  console.log(`战备等级：${data.readiness.level}（${data.readiness.updatedByName} @ ${data.readiness.updatedAt}）`);
}

main();
