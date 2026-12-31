# 红鹰突击队实战应用管理系统 · 独立系统

本目录是一套**完全独立**的红鹰突击队管理系统：前端为去镜像化的静态构建（外观与功能保持最新版一致），后端为自写的 Node.js 服务（零依赖，仅用 Node 内置模块），数据全部保存在本地 `data/app.json`，不依赖豆包 / Miaoda 上游，也不会向任何第三方发送数据。

---

## 一、快速开始

前置条件：Node.js 18 及以上（开发验证环境为 Node v22）。

```bash
# 在「红鹰独立系统」目录内
node server.js
```

或直接双击项目根目录下的 `start.bat` / `start-v2.bat` / `启动服务器.cmd`（三者等价，都会进入本目录并运行 `node server.js`）。

启动后：

- 本机访问：<http://127.0.0.1:8080> （`/` 会 302 跳到 `/login`）
- 局域网 / 公网：`http://本机IP:8080`，访问控制与安全说明见项目根目录 `部署说明.md`
- 健康检查：`GET /api/ping`

### 默认账号

| 账号 | 初始密码 | 角色 |
|---|---|---|
| `admin` | `admin123` | 超级管理员（`super_admin`） |
| 其余迁移过来的账号 | `Hongying@2026` | 原角色保持不变（`sub_admin` 管理员 / `member` 队员） |

> 上线前务必在「账号与审核」中修改默认密码。密码以 `scrypt$盐$哈希` 形式存储；修改密码或管理员重置密码后，该账号此前签发的登录令牌立即失效。

### 环境变量

| 变量 | 默认值 | 说明 |
|---|---|---|
| `PORT` | `8080` | 监听端口 |
| `HOST` | `0.0.0.0` | 监听地址 |
| `DATA_FILE` | `data/app.json` | 数据文件路径（相对本目录或绝对路径） |

---

## 二、目录结构

```
红鹰独立系统/
├─ server.js              # 服务入口：加载数据、创建 HTTP 服务、优雅退出时落盘
├─ src/
│  ├─ core.js             # 常量、错误类型、权限、存储(原子写)、JWT、密码哈希、上海时区工具、CSV 工具
│  ├─ domain.js           # 业务口径：战力评分、排行、复评到期、短板、统计分析、在岗日历、调警推荐
│  ├─ http.js             # 路由器、请求体解析、静态文件、gzip、安全响应头、统一错误输出
│  └─ app.js              # 全部业务路由与权限校验（约 50 个接口）
├─ scripts/
│  └─ migrate.js          # 由旧镜像录制数据生成首份 data/app.json（已执行，无需重复运行）
├─ data/
│  ├─ app.json            # 运行数据（唯一数据源）
│  └─ app.json.lastgood   # 上一次成功保存的副本（供人工兜底）
├─ public/                # 去镜像化的前端静态资源（index.html + assets/ 约 8.9MB）
├─ test/e2e.test.js       # 端到端测试（自带临时端口 18091 与数据副本，不碰生产数据）
└─ README.md
```

数据文件 `data/app.json` 结构：

```
meta           版本、创建/更新时间、JWT 签名密钥 tokenSecret、迁移来源
readiness      当前战备等级 { level, updatedAt, updatedById, updatedByName }
users          账号（含 scrypt 密码哈希、passwordVersion、permissions、personnelId）
personnel      人员档案（含四维建档分、在岗状态、在嘉情况）
assessments    考核记录（四维：射击/速耐/核心/专业）
statusChanges  在岗状态变更记录
dailyDutyReports 每日报备
dispatchPlans  调兵遣将方案
operationLogs  操作日志
combatSnapshots 季度战力快照
```

写入采用「先写 `.tmp` 再 rename」的原子替换；`SIGINT/SIGTERM` 时也会先落盘。

---

## 三、功能与接口概览

前端页面全部走本机 `/api/*`，主要模块：

| 模块 | 接口前缀 | 说明 |
|---|---|---|
| 登录 / 注册 | `/api/auth/login`、`/api/auth/register`、`/api/auth/me`、`/api/auth/password` | 自签 HS256 JWT，有效期 7 天；请求头 `X-App-Auth-Token: Bearer <token>`（兼容 `Authorization`） |
| 战训态势 | `/api/analysis/overview`、`/situation`、`/areas`、`/by-region`、`/by-position`、`/review-due`、`/weak-personnel` | 总览、五维均分、协作区、单位/岗位分布、复评预警、短板人员 |
| 战力评估 | `/api/combat/overview`、`/ranking`、`/ranking/grouped`、`/ranking/:id/around`、`/personnel/:id`、`POST /snapshot` | 所有已登录账号可只读查看全员战力；生成快照需 `combat:snapshot` |
| 人员档案 | `/api/personnel`、`/available`、`/me/profile` | 列表筛选、唯一编号校验、个人资料编辑 |
| 考核记录 | `/api/assessments`、`/mine` | 分页、按人员/维度筛选、我的考核 |
| 调兵遣将 | `/api/dispatch/summary`、`/by-unit`、`/personnel`、`/personnel/:id/status`、`/history`、`/me/duty-calendar`、`/me/status-history`、`/event-response/recommend`、`/plans`、`/plans/export` | 在岗状态、每日报备、事件处置推荐、调警方案 CRUD 与 CSV 导出 |
| 每日报备 | `GET/PUT /api/duty-reports/today` | 队员调整本人状态/位置，状态变化写入状态变更记录与操作日志 |
| 账号与审核 | `/api/users`、`/pending-count`、`/:id/approve`、`/permissions`、`/personnel-binding`、`/password`、`DELETE /:id` | 注册待审核、通过/驳回、角色与权限、绑定人员档案、重置密码 |
| 数据管理 | `/api/data/export/*`、`/import/*`、`/template/*`、`/backup`、`/restore`、`/reset` | 人员/考核 CSV 导出导入（兼容中文列名与英文字段）、整库备份恢复、重置 |
| 操作日志 | `/api/logs` | 按操作人/动作/对象类型/日期筛选，倒序 |
| 战备等级 | `GET/PUT /api/readiness` | 等级切换写入日志 |

### 权限模型

- 角色：`super_admin`（总管理员）、`sub_admin`（管理员）、`member`（队员）。
- 权限键：`personnel:view`、`personnel:manage`、`assessment:create`、`assessment:manage`、`data:import`、`data:export`、`analysis:view`、`combat:snapshot`、`dispatch:manage`、`data:view_all`、`users:manage`。
- `super_admin` 恒拥有全部权限；`sub_admin` 审核通过时默认授予全部权限；`member` 迁移后 `permissions` 为 `[]`。
- 队员可只读查看全员战力（页面已注明）、查看/导出调警方案，管理本人档案、报备与在岗日历；其余管理接口按权限拒绝（403）。

### 关键业务口径

- **五维评分**：每个维度取该人员最新一条考核成绩（按 `createdAt`，同毫秒时取数据中靠后的记录）；无考核则取建档分（≤0 兜底 60）。综合能力 = 四维均值四舍五入 1 位；标准差 = 四维 + 综合五个值的总体标准差。
- **排行榜**：综合分降序，同分按人员 ID 字符串升序；`grouped` 各组内名次从 1 开始；`around` 返回当前名次前后各 2 名。
- **复评到期**：入队日期 + 2 年（月末按当月天数截断）为到期日，按上海时区自然日计算剩余天数；超过窗口不计，状态 `overdue` / `upcoming`。
- **短板人员**：`/api/analysis/weak-personnel` 采用近似口径（综合分 < 70 视为短板，可按维度过滤）。该接口上游录制时返回空数组，未做到逐字段复刻，属已知差异。
- **考核等级**：≥90 优秀、≥80 良好、≥70 合格、其余不合格。
- **调警推荐**：按岗位槽位（指挥员/突击手/破拆手/狙击手/支援手）从在岗人员中匹配特殊条件数量降序、综合分降序、姓名升序选取，返回缺口与全部候选；支持 `relaxed`（放宽全员可入选）与 `includeBusinessTrip`（计入出差人员）。
- **方案导出**：CSV 带 BOM、CRLF，时间使用上海时区 `YYYY-MM-DD HH:mm:ss`。
- **数据导入**：人员按编号去重更新，考核按姓名关联人员；性别/所属区域/岗位必填，区域 `市局支队` 归一为 `市局部门`，状态 `公差` 归一为 `出差`；逐行返回失败原因（`第N行：原因`）。
- **备份/恢复/重置**：仅 `super_admin` 可执行；恢复时保留现有账号密码哈希并保证至少一个可用 `super_admin`；重置仅保留 `admin`（或操作人）的 `super_admin` 账号，清空业务数据并重置战备等级，旧令牌失效。

---

## 四、去镜像化（独立化）处理说明

1. 前端入口 `public/index.html` 引用本地构建 `/assets/index-oMCwfPxe.js`、`/assets/index-3ZX1KDgx.css`，脚本基址改为空（原 `/app/app_17k6khzthwx` 已移除）。
2. `public/assets/basename.js` 提供 `window.__BASENAME__`、`window.collectEvent` 桩，并拦截两类请求：
   - 第三方遥测/埋点的外网 `fetch`：直接返回本地空响应，不向外发数据；
   - 运行时遥测上报（`/api/v1/observability/.../collect`）：本地应答，避免控制台报错。
3. `index-oMCwfPxe.js` 中 `__vite__mapDeps` 的资源清单去掉了重复的 `assets/` 前缀，懒加载分包按 `/assets/<name>.js` 正常加载。
4. `utils-C0R940qe.js` 中的豆包/Dola 品牌图片外链已替换为本地 `brand-logo` 图片；页面不再请求外部图片。
5. 后端保留了运行期探测桩路由：`/spark/*`、`/app/*`、`/__runtime__/*` 返回 `{code:0,data:{}}`，`*/current_server_timestamp` 返回 `{code:0,data:{timestampNs}}`。

---

## 五、安全特性

- 自签 JWT（HMAC-SHA256），`passwordVersion` 失效机制；密码 scrypt 加盐哈希。
- 入口 HTML 设置 CSP：`default-src 'self'`，脚本仅允许同源（`script-src 'self'`），并设置 `X-Content-Type-Options: nosniff`、`X-Frame-Options: DENY`、`Referrer-Policy: same-origin`、`Permissions-Policy`。
- 写操作校验 `Origin` 与 `Host` 一致性（跨站 `Sec-Fetch-Site: cross-site` 直接 403）；非 GET 请求必须 `Content-Type: application/json`（否则 415）。
- 请求体上限 40MB（超限 413）；拒绝原型污染键与超深 JSON（400）。
- 限流（按 IP 内存计数）：登录 5 分钟 20 次、注册 1 小时 10 次、全局 1 分钟 600 次，超限 429。
- 响应 >1KB 自动 gzip；静态资源长缓存（HTML 与运行辅助脚本不缓存）；SPA 回退仅限 `/login`、`/register`、`/index.html`、`/admin/*`、`/member/*`。

---

## 六、测试

```bash
cd 红鹰独立系统
node test/e2e.test.js
```

测试会以临时端口 `18091` 和 `data` 副本启动独立进程，覆盖静态资源与安全、只读数据口径、队员端权限、注册审核授权、人员/考核 CRUD、调警推荐与方案、战备/快照/导入、备份恢复重置等，共 305 项断言。当前结果：**通过 305，失败 0**。

浏览器端（无头 Chrome）核验：管理员 11 个页面与队员 5 个页面全部正常渲染，无 4xx/5xx 资源请求、无控制台错误。

---

## 七、运维建议

- **备份**：定期复制 `data/app.json`（或使用系统内「整库备份」导出）；恢复/重置为不可逆操作，执行前先备份。
- **迁移机器**：复制整个 `红鹰独立系统` 目录即可（含 `data/app.json`），在新机器 `node server.js` 启动。
- **改端口**：`set PORT=9000` 后启动（或在 `start.bat` 中加入 `set PORT=...`）。
- **开机自启**：根目录 `红鹰服务器-自启.vbs` 会检测 8080 是否可用，未启动时隐藏窗口运行 `start-v2.bat`。
- **旧镜像服务**：根目录原 `server.js`（豆包镜像代理）、`cloudflared.exe`、`捕获/`、`doubao-clone/` 等已不再被新系统使用，可按需归档或保留作参照。

---

## 八、正式云部署（无分享码固定网址 + 跨电脑改代码）

系统为零依赖 Node.js HTTP 服务，已按标准 PaaS 规范准备好部署配置：

| 文件 | 用途 |
|---|---|
| `render.yaml` | Render Blueprint，导入仓库后可直接创建服务，`/api/ping` 健康检查 |
| `Procfile` | Heroku / Railway / Koyeb 等平台通用启动入口 |
| `Dockerfile` | 任意容器平台（腾讯云容器服务、Fly.io、自建服务器）一键构建 |
| `.dockerignore` / `.gitignore` | 排除日志与临时文件；`.gitignore` 排除 `data/app.json`，避免真实人员信息进入代码仓库 |

### 部署步骤（以 Render 为例）

1. 在代码平台（CNB / GitHub）新建**私有仓库**，上传本目录源码（不含 `data/app.json`、`.tmp/`、日志）。
2. 在 Render 选择「New + → Blueprint」，关联该私有仓库，自动读取 `render.yaml`。
3. 部署完成后得到固定网址 `https://<服务名>.onrender.com`，**无需分享码、无需本机开机**，手机和其他电脑直接打开即可。
4. 首次部署需要初始化数据：将本机 `data/app.json` 通过系统内「整库备份 / 恢复」导入，或在部署时临时加入该文件后删除仓库中的副本。

### 数据持久化注意

- 免费 PaaS 容器重启后本地文件会恢复为镜像内副本，业务数据不会自动保留。
- 正式使用请选以下之一：
  - **付费挂载持久磁盘**，并设置 `DATA_FILE` 指向挂载目录（如 `/var/lib/hongying/app.json`）；
  - 或部署到自有云服务器 / 腾讯云轻量应用服务器，数据文件随磁盘长期保留；
  - 每次改完数据后导出「整库备份」留档，重启后恢复。

### 合规提醒

系统包含姓名、手机号、照片等个人信息。公开互联网部署前须完成单位审批、修改默认密码、启用 HTTPS，并优先采用私有仓库与访问控制。
