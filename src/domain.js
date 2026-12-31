'use strict';
/**
 * 业务口径：战力评分、排行、复评到期、短板人员、统计分析、在岗日历、事件调警推荐。
 */
const C = require('./core');

/* ------------------------------ 战力评分 ------------------------------ */
function latestAssessments(data) {
  const map = new Map(); // `${personnelId}|${dimension}` -> { a, i }
  for (let i = 0; i < data.assessments.length; i++) {
    const a = data.assessments[i];
    if (!C.DIM_KEYS[a.dimension]) continue;
    const key = `${a.personnelId}|${a.dimension}`;
    const cur = map.get(key);
    if (!cur) {
      map.set(key, { a, i });
      continue;
    }
    const t1 = Date.parse(a.createdAt) || 0;
    const t2 = Date.parse(cur.a.createdAt) || 0;
    // createdAt 相同时，数据中靠后写入（较新入库）的记录视为最新
    if (t1 > t2 || (t1 === t2 && i > cur.i)) map.set(key, { a, i });
  }
  const out = new Map();
  for (const [key, v] of map) out.set(key, v.a);
  return out;
}

function entryFromPerson(p, latest) {
  const dims = {};
  const tested = {};
  for (const dim of C.DIMENSIONS) {
    const key = C.DIM_KEYS[dim];
    const a = latest.get(`${p.id}|${dim}`);
    tested[key] = !!a;
    if (a) {
      dims[key] = Number(a.score);
    } else {
      const base = Number(p[C.BASE_FIELDS[dim]]);
      dims[key] = base > 0 ? base : 60;
    }
  }
  const avg = (dims.shooting + dims.endurance + dims.core + dims.professional) / 4;
  return { p, dims, tested, comprehensive: C.round1(avg) };
}

function computeScores(data) {
  const latest = latestAssessments(data);
  const list = data.personnel.map((p) => entryFromPerson(p, latest));
  const byId = new Map(list.map((e) => [e.p.id, e]));
  return { list, byId };
}

function buildRanking(entries) {
  const rows = entries.map((e) => ({
    personnelId: e.p.id,
    name: e.p.name,
    policeNumber: e.p.policeNumber ?? null,
    region: e.p.region,
    position: e.p.position,
    comprehensiveScore: e.comprehensive,
    _id: e.p.id,
  }));
  rows.sort((a, b) => b.comprehensiveScore - a.comprehensiveScore || C.cmpStr(a._id, b._id));
  const posTotals = {};
  for (const r of rows) posTotals[r.position] = (posTotals[r.position] || 0) + 1;
  const posSeen = {};
  return rows.map((r, i) => {
    posSeen[r.position] = (posSeen[r.position] || 0) + 1;
    return {
      rank: i + 1,
      personnelId: r.personnelId,
      name: r.name,
      policeNumber: r.policeNumber,
      region: r.region,
      position: r.position,
      comprehensiveScore: r.comprehensiveScore,
      positionRank: posSeen[r.position],
      positionTotal: posTotals[r.position],
    };
  });
}

function combatDetail(entry) {
  const comp = entry.comprehensive;
  const five = [entry.dims.shooting, entry.dims.endurance, entry.dims.core, entry.dims.professional, comp];
  const mean = five.reduce((s, x) => s + x, 0) / five.length;
  const variance = five.reduce((s, x) => s + (x - mean) * (x - mean), 0) / five.length;
  const stdDev = C.round1(Math.sqrt(variance));
  const dimLabel = (key) => C.DIM_LABEL_BY_KEY[key];
  const sorted = [
    { key: 'shooting', label: dimLabel('shooting'), score: entry.dims.shooting },
    { key: 'endurance', label: dimLabel('endurance'), score: entry.dims.endurance },
    { key: 'core', label: dimLabel('core'), score: entry.dims.core },
    { key: 'professional', label: dimLabel('professional'), score: entry.dims.professional },
    { key: 'comprehensive', label: '综合能力', score: comp },
  ].sort((a, b) => a.score - b.score);
  return {
    shooting: { score: entry.dims.shooting, label: entry.tested.shooting ? '已测' : '待测' },
    endurance: { score: entry.dims.endurance, label: entry.tested.endurance ? '已测' : '待测' },
    core: { score: entry.dims.core, label: entry.tested.core ? '已测' : '待测' },
    professional: { score: entry.dims.professional, label: entry.tested.professional ? '已测' : '待测' },
    comprehensive: { score: comp, label: '已计算' },
    average: comp,
    stdDev,
    lowestTwo: [sorted[0].label, sorted[1].label],
    warnings: [],
    warningItems: [],
    personnelName: entry.p.name,
  };
}

/* ------------------------------ 复评到期 ------------------------------ */
function reviewDue(entries, opts) {
  const asOf = opts.asOf || C.shToday();
  const windowDays = opts.windowDays;
  let scope = opts.scope === 'all' ? 'all' : 'self';
  const personnelId = opts.personnelId || null;
  const pool = scope === 'all' ? entries : personnelId ? entries.filter((e) => e.p.id === personnelId) : [];
  const items = [];
  let unregistered = 0;
  let future = 0;
  let upcoming = 0;
  let overdue = 0;
  for (const e of pool) {
    const p = e.p;
    const joinDate = p.joinDate;
    if (!joinDate || !C.isValidDateStr(joinDate)) {
      unregistered += 1;
      continue;
    }
    if (C.diffDays(asOf, joinDate) > 0) {
      future += 1;
      continue;
    }
    const dueDate = C.addYearsClamped(joinDate, 2);
    const daysLeft = C.diffDays(asOf, dueDate);
    if (daysLeft > windowDays) continue;
    const status = daysLeft < 0 ? 'overdue' : 'upcoming';
    if (status === 'overdue') overdue += 1;
    else upcoming += 1;
    items.push({
      personnelId: p.id,
      name: p.name,
      position: p.position,
      unit: p.unit ?? null,
      region: p.region,
      joinDate,
      dueDate,
      daysLeft,
      status,
    });
  }
  items.sort((a, b) => a.daysLeft - b.daysLeft || C.cmpStr(a.name, b.name));
  return {
    asOfDate: asOf,
    windowDays,
    scope,
    upcomingCount: upcoming,
    overdueCount: overdue,
    totalWarningCount: upcoming + overdue,
    unregisteredCount: unregistered,
    futureJoinCount: future,
    items,
  };
}

/* ------------------------------ 短板人员 ------------------------------ */
function weakScoreThreshold(entry) {
  return entry.comprehensive < 70;
}
function weakList(entries, dimensionKey) {
  const dims = [
    { key: 'shooting', label: '射击能力', score: (e) => e.dims.shooting },
    { key: 'endurance', label: '速耐能力', score: (e) => e.dims.endurance },
    { key: 'core', label: '核心力量', score: (e) => e.dims.core },
    { key: 'professional', label: '专业能力', score: (e) => e.dims.professional },
  ];
  let pool = entries.filter(weakScoreThreshold);
  if (dimensionKey) {
    const d = dims.find((x) => x.key === dimensionKey);
    if (d) pool = pool.filter((e) => d.score(e) < 70);
  }
  return pool
    .map((e) => ({
      personnelId: e.p.id,
      name: e.p.name,
      region: e.p.region,
      position: e.p.position,
      averageScore: e.comprehensive,
      weakDimensions: dims
        .filter((d) => d.score(e) < 70)
        .sort((a, b) => a.score(e) - b.score(e))
        .map((d) => ({ dimension: d.key, label: d.label, score: d.score(e) })),
    }))
    .sort((a, b) => a.averageScore - b.averageScore || C.cmpStr(a.name, b.name));
}

/* ------------------------------ 统计分析 ------------------------------ */
function avgScoresOf(list) {
  const n = list.length;
  const sum = { shooting: 0, endurance: 0, core: 0, professional: 0, comprehensive: 0 };
  for (const e of list) {
    sum.shooting += e.dims.shooting;
    sum.endurance += e.dims.endurance;
    sum.core += e.dims.core;
    sum.professional += e.dims.professional;
    sum.comprehensive += e.comprehensive;
  }
  const r = (k) => (n ? C.round1(sum[k] / n) : 0);
  return {
    shooting: r('shooting'),
    endurance: r('endurance'),
    core: r('core'),
    professional: r('professional'),
    comprehensive: r('comprehensive'),
  };
}

function statusCountItems(list, total) {
  const counts = {};
  for (const s of C.DUTY_STATUSES) counts[s] = 0;
  for (const e of list) {
    if (counts[e.p.onDutyStatus] !== undefined) counts[e.p.onDutyStatus] += 1;
  }
  return C.DUTY_STATUSES.map((s) => ({
    status: s,
    count: counts[s],
    percentage: total ? C.round1((counts[s] / total) * 100) : 0,
  }));
}

function countBy(list, fn) {
  const m = new Map();
  for (const x of list) {
    const k = fn(x);
    if (k === undefined || k === null) continue;
    m.set(k, (m.get(k) || 0) + 1);
  }
  return m;
}

function buildOverview(data, entries, ranking, user) {
  const total = entries.length;
  const allReview = reviewDue(entries, { windowDays: 60, scope: 'all', asOf: C.shToday() });
  const weakCount = entries.filter(weakScoreThreshold).length;

  const genderMap = countBy(entries, (e) => e.p.gender);
  const genderStats = [
    { gender: '男', count: genderMap.get('男') || 0 },
    { gender: '女', count: genderMap.get('女') || 0 },
  ];

  const regionMap = countBy(entries, (e) => e.p.region);
  const regionStats = C.REGIONS.map((r) => ({ region: r, count: regionMap.get(r) || 0 }));

  const innerRegions = ['中部协作区（市本级）', '市局部门'];
  const inner = entries.filter((e) => innerRegions.includes(e.p.region));
  const outer = entries.filter((e) => !innerRegions.includes(e.p.region));
  const cityStats = (label, list) => ({
    label,
    total: list.length,
    items: C.DUTY_STATUSES.map((s) => ({ status: s, count: list.filter((e) => e.p.onDutyStatus === s).length })),
  });

  const dutyStatusStats = statusCountItems(entries, total);

  const regionPositionStats = C.REGIONS.filter((r) => (regionMap.get(r) || 0) > 0).map((r) => {
    const list = entries.filter((e) => e.p.region === r);
    const pm = countBy(list, (e) => e.p.position);
    return {
      region: r,
      count: list.length,
      positions: C.POSITIONS.filter((pos) => (pm.get(pos) || 0) > 0).map((pos) => ({ position: pos, count: pm.get(pos) })),
    };
  });

  let latestAssessmentDate = null;
  let latestTrainingDays = null;
  for (const a of data.assessments) {
    const d = C.shDateOf(a.createdAt);
    if (d && (!latestAssessmentDate || d > latestAssessmentDate)) latestAssessmentDate = d;
  }
  const byCreatedDesc = data.assessments.slice().sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0));
  for (const a of byCreatedDesc) {
    if (a.trainingDays !== null && a.trainingDays !== undefined) {
      latestTrainingDays = a.trainingDays;
      break;
    }
  }

  const snapshots = data.combatSnapshots || [];
  const latestQuarterAssessmentDate = snapshots.length
    ? (snapshots.slice().sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0))[0].assessmentDate ?? null)
    : null;

  const pendingPersonnel = entries
    .filter((e) => !Object.values(e.tested).some(Boolean))
    .map((e) => ({ personnelId: e.p.id, name: e.p.name, position: e.p.position }));

  return {
    totalPersonnel: total,
    avgScores: avgScoresOf(entries),
    warningCount: allReview.totalWarningCount,
    weakPersonnelCount: weakCount,
    genderStats,
    regionStats,
    latestQuarterAssessmentDate,
    cityInnerStats: cityStats('市内', inner),
    cityOuterStats: cityStats('市外', outer),
    dutyStatusStats,
    regionPositionStats,
    latestAssessmentDate,
    latestTrainingDays,
    warningPersonnel: allReview.items,
    pendingPersonnel,
  };
}

function buildSituation(data, entries, ranking, user) {
  const overview = buildOverview(data, entries, ranking, user);
  const assessments = data.assessments;
  const units = new Set();
  for (const e of entries) if (e.p.unit) units.add(e.p.unit);

  const positionStats = C.POSITIONS.map((pos) => {
    const list = entries.filter((e) => e.p.position === pos);
    const avg = avgScoresOf(list);
    return { position: pos, count: list.length, avgScores: avg, avgTotal: avg.comprehensive };
  });

  const areaSummaries = C.AREA_GROUPS.map((g) => {
    const list = entries.filter((e) => e.p.region === g.region);
    return { key: g.key, total: list.length, onDuty: list.filter((e) => e.p.onDutyStatus === '在岗').length };
  });

  const pName = new Map(data.personnel.map((p) => [p.id, p.name]));
  const recentAssessments = assessments
    .slice()
    .sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0))
    .slice(0, 5)
    .map((a) => ({ ...a, personnelName: pName.get(a.personnelId) || null }));

  const personnelMetrics = entries.map((e) => ({
    personnelId: e.p.id,
    hasAssessment: Object.values(e.tested).some(Boolean),
    comprehensiveScore: e.comprehensive,
  }));

  const reviewWarnings = reviewDue(entries, {
    windowDays: 60,
    scope: 'self',
    asOf: C.shToday(),
    personnelId: user ? user.personnelId : null,
  });

  let inside = 0;
  let outside = 0;
  for (const e of entries) {
    if (e.p.lastLocationScope === 'outside') outside += 1;
    else inside += 1;
  }

  return {
    ...overview,
    totalUnits: units.size,
    assessmentCount: assessments.length,
    positionStats,
    areaSummaries,
    recentAssessments,
    personnelMetrics,
    reviewWarnings,
    todayLocationStats: { inside, outside, total: entries.length },
  };
}

function buildAreas(entries) {
  return {
    totalPersonnel: entries.length,
    groups: C.AREA_GROUPS.map((g) => {
      const list = entries.filter((e) => e.p.region === g.region).sort((a, b) => C.cmpStr(a.p.name, b.p.name));
      const members = list.map((e) => ({
        id: e.p.id,
        name: e.p.name,
        gender: e.p.gender,
        position: e.p.position,
        onDutyStatus: e.p.onDutyStatus,
        region: e.p.region,
        unit: e.p.unit ?? null,
        avatarUrl: e.p.avatarUrl ?? null,
      }));
      return {
        key: g.key,
        scope: 'region',
        region: g.region,
        unit: null,
        total: members.length,
        onDuty: members.filter((m) => m.onDutyStatus === '在岗').length,
        members,
      };
    }),
  };
}

function buildByRegion(entries) {
  return C.REGIONS.map((region) => {
    const list = entries.filter((e) => e.p.region === region);
    const avg = avgScoresOf(list);
    return { region, count: list.length, avgScores: avg, avgTotal: avg.comprehensive };
  });
}

function buildByPosition(entries) {
  return C.POSITIONS.map((position) => {
    const list = entries.filter((e) => e.p.position === position);
    const avg = avgScoresOf(list);
    return { position, count: list.length, avgScores: avg, avgTotal: avg.comprehensive };
  });
}

/* ------------------------------ 在岗日历 ------------------------------ */
function buildDutyCalendar(data, personnelId, startDate, endDate, today) {
  const totalDays = C.diffDays(startDate, endDate) + 1;
  const startMs = C.shDayStartMs(startDate);
  const changes = data.statusChanges
    .filter((c) => c.personnelId === personnelId)
    .map((c) => ({ ...c, _t: Date.parse(c.createdAt) }))
    .filter((c) => !Number.isNaN(c._t))
    .sort((a, b) => a._t - b._t || C.cmpStr(a.id, b.id));

  let carried = null;
  for (const c of changes) {
    if (c._t < startMs) carried = c.newStatus;
    else break;
  }

  const days = [];
  const summaryCount = {};
  for (const s of C.DUTY_STATUSES) summaryCount[s] = 0;
  let unknownDays = 0;

  for (let i = 0; i < totalDays; i += 1) {
    const date = C.addDaysStr(startDate, i);
    const dayStart = C.shDayStartMs(date);
    const dayEnd = dayStart + 86400000;
    const dayChanges = changes.filter((c) => c._t >= dayStart && c._t < dayEnd);
    const segs = [];
    let cursor = dayStart;
    let cur = carried;
    for (const c of dayChanges) {
      if (c._t > cursor) segs.push({ status: cur, from: cursor, to: c._t });
      cursor = c._t;
      cur = c.newStatus;
    }
    if (dayEnd > cursor) segs.push({ status: cur, from: cursor, to: dayEnd });
    if (segs.length === 0) segs.push({ status: cur, from: dayStart, to: dayEnd });

    // 当日主状态：按持续时长最大，平局取较晚出现的状态
    const totals = new Map();
    for (const s of segs) {
      const k = s.status === null || s.status === undefined ? '\u0000null' : s.status;
      totals.set(k, (totals.get(k) || 0) + (s.to - s.from));
    }
    let bestKey = null;
    let bestDur = -1;
    const order = [];
    for (const s of segs) {
      const k = s.status === null || s.status === undefined ? '\u0000null' : s.status;
      if (!order.includes(k)) order.push(k);
    }
    for (const k of order) {
      const d = totals.get(k);
      if (d >= bestDur) {
        bestDur = d;
        bestKey = k;
      }
    }
    const dayStatus = bestKey === '\u0000null' ? null : bestKey;
    if (dayStatus === null) unknownDays += 1;
    else if (summaryCount[dayStatus] !== undefined) summaryCount[dayStatus] += 1;

    days.push({
      date,
      status: dayStatus,
      segments: segs.map((s) => ({
        status: s.status ?? null,
        days: Math.round((s.to - s.from) / 86400000),
        startAt: new Date(s.from).toISOString(),
        endAt: new Date(s.to).toISOString(),
      })),
      changes: dayChanges.map((c) => {
        const { _t, ...rest } = c;
        return rest;
      }),
    });
    carried = cur;
  }

  const summary = C.DUTY_STATUSES.map((s) => ({
    status: s,
    days: summaryCount[s],
    percentage: totalDays ? C.round1((summaryCount[s] / totalDays) * 100) : 0,
  }));

  return {
    personnelId,
    startDate,
    endDate,
    today,
    totalDays,
    days,
    summary,
    unknownDays,
  };
}

/* ------------------------------ 事件调警推荐 ------------------------------ */
function matchConditions(p, conditions) {
  const spec = p.specialty || '';
  const matched = [];
  for (const c of conditions) {
    let ok = false;
    if (c === '破拆') ok = p.position === '破拆手' || spec.includes('破拆') || /破拆|切割|无齿锯|液压/.test(spec);
    else if (c === '涉爆') ok = p.position === '排爆手' || spec.includes('涉爆') || /排爆|爆炸|涉爆/.test(spec);
    else if (c === '无人机') ok = p.position === '无人机操作' || spec.includes('无人机') || /无人机|飞手/.test(spec);
    else if (c === '水域') ok = spec.includes('水域') || /水域|救生|舟艇|潜水|游泳/.test(spec);
    else if (c === '攀登速降') ok = spec.includes('攀登速降') || /攀登|速降|绳索/.test(spec);
    else ok = spec.includes(c);
    if (ok) matched.push(c);
  }
  return matched;
}

function recommend(data, body) {
  const eventType = body.eventType;
  if (!C.EVENT_TYPES.includes(eventType)) throw C.badRequest('事件类型无效');
  const conditions = Array.isArray(body.specialConditions) ? body.specialConditions.filter((c) => typeof c === 'string') : [];
  for (const c of conditions) {
    if (!C.SPECIAL_CONDITIONS.includes(c)) throw C.badRequest(`特殊条件无效：${c}`);
  }
  const includeBusinessTrip = !!body.includeBusinessTrip;
  const relaxed = !!body.relaxed;
  const rawReq = C.isPlainObject(body.requirements) ? body.requirements : C.DEFAULT_REQUIREMENTS[eventType];
  const requirements = {};
  for (const k of C.SLOT_KEYS) {
    const v = rawReq && rawReq[k] !== undefined ? rawReq[k] : 0;
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0 || n > 50 || Math.floor(n) !== n) {
      throw C.badRequest(`岗位需求人数无效：${C.SLOT_LABEL_BY_KEY[k]}`);
    }
    requirements[k] = n;
  }

  const { list } = computeScores(data);
  const candidatesBase = list.map((e) => ({
    personnelId: e.p.id,
    name: e.p.name,
    policeNumber: e.p.policeNumber ?? null,
    position: e.p.position,
    specialty: e.p.specialty ?? null,
    onDutyStatus: e.p.onDutyStatus,
    comprehensiveScore: e.comprehensive,
    scores: {
      shooting: e.dims.shooting,
      endurance: e.dims.endurance,
      core: e.dims.core,
      professional: e.dims.professional,
      comprehensive: e.comprehensive,
    },
    matchedConditions: matchConditions(e.p, conditions),
  }));
  const scoreCmp = (a, b) => b.comprehensiveScore - a.comprehensiveScore || C.cmpStr(a.name, b.name);
  const candidates = candidatesBase.slice().sort((a, b) => {
    const sa = a.onDutyStatus === '在岗' ? 0 : 1;
    const sb = b.onDutyStatus === '在岗' ? 0 : 1;
    return sa - sb || scoreCmp(a, b);
  });

  const eligible = (c) => {
    if (relaxed) return true;
    if (c.onDutyStatus === '在岗') return true;
    if (includeBusinessTrip && c.onDutyStatus === '出差') return true;
    return false;
  };

  const groups = [];
  const gaps = [];
  let totalRequired = 0;
  let totalSelected = 0;
  for (const slot of C.SLOTS) {
    const required = requirements[slot.key];
    if (!required) continue;
    totalRequired += required;
    const pool = candidatesBase
      .filter((c) => c.position === slot.label && eligible(c))
      .sort((a, b) => {
        if (!relaxed) {
          const ma = a.matchedConditions.length;
          const mb = b.matchedConditions.length;
          if (mb !== ma) return mb - ma;
        }
        return scoreCmp(a, b);
      });
    const picked = pool.slice(0, required).map((c) => {
      let reason;
      if (c.matchedConditions.length > 0 && !relaxed) {
        reason = `岗位匹配：${slot.label}；匹配特殊条件：${c.matchedConditions.join('、')}`;
      } else if (c.onDutyStatus !== '在岗') {
        reason = `岗位匹配：${slot.label}；${c.onDutyStatus}人员入选`;
      } else {
        reason = `岗位匹配：${slot.label}；综合战力排序入选`;
      }
      return { ...c, matchReason: reason };
    });
    totalSelected += picked.length;
    groups.push({ position: slot.label, required, selected: picked });
    if (picked.length < required) {
      gaps.push({ position: slot.label, required, selected: picked.length, shortage: required - picked.length });
    }
  }

  return {
    eventType,
    specialConditions: conditions,
    requirements,
    includeBusinessTrip,
    relaxed,
    groups,
    gaps,
    totalRequired,
    totalSelected,
    candidates,
  };
}

/* ------------------------------ 其他辅助 ------------------------------ */
function gradeOf(score) {
  if (score >= 90) return '优秀';
  if (score >= 80) return '良好';
  if (score >= 70) return '合格';
  return '不合格';
}

module.exports = {
  computeScores,
  buildRanking,
  combatDetail,
  reviewDue,
  weakList,
  buildOverview,
  buildSituation,
  buildAreas,
  buildByRegion,
  buildByPosition,
  buildDutyCalendar,
  matchConditions,
  recommend,
  gradeOf,
};
