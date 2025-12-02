# TECHNICAL_DOCUMENTATION.md 交付计划

## 文档结构与产物
- 生成 `TECHNICAL_DOCUMENTATION.md`（Markdown），包含：
  - 项目概述（六味人生及四子模块）
  - 系统架构图（Mermaid 流程/组件图）
  - 前后端目录结构（小程序、云函数、云托管、Windows 管理端）
  - 核心数据结构（云开发集合与关键字段）
  - API 设计（云函数命名、参数、返回；云托管 REST 端点）
  - 调解流程状态机（Mermaid 状态图，含事件与转移）
  - 四子模块分别的：项目概述/架构图/目录/数据结构/API/状态机

## 技术栈与环境
- 前端：微信小程序原生框架（`miniprogram`）
- 后端：微信云开发（云函数 Node.js + 云托管服务）
- 数据库：微信云开发数据库（集合式）
- 管理端（Windows）：推荐 Electron + TypeScript（或 .NET/WPF 备选），通过云托管 REST/云函数访问后端

## 系统架构图（文档内提供 Mermaid）
- 用户/定制大师（小程序）→ 云函数（鉴权、业务）→ 云开发数据库
- 小程序直连云托管 REST（部分长事务/管理功能）
- 支付：云函数调用微信支付（平台托管模式，买家先托管，审核后放款）
- 存储：云存储用于图册/证明材料
- 管理端（Windows）：经云托管 REST/云函数进行审核、认证、纠纷处理

## 目录结构约定（文档内详细示例）
- `miniprogram/`
  - `pages/`（`index`、`snacks`、`silver`、`kitchen`、`vehicle`、`chat`、`checkout`、`profile`）
  - `components/`、`utils/`、`services/`
- `cloudfunctions/`（`auth`、`profiles`、`listings`、`requests`、`proposals`、`orders`、`payments`、`admin`、`disputes`、`messages`）
- `server/`（云托管 Node.js/Express，`routes/`、`controllers/`、`middlewares/`）
- `admin-app/`（Electron 或 WPF；`screens/`、`services/`、`store/`）

## 核心数据结构（云开发集合草案）
- `users`（openid、角色：`buyer`/`master`/`admin`）
- `profiles`（实名认证、资历、图册）
- `listings`（上架项：类目、价格区间、图片、可用时段）
- `requests`（需求单：类目、细节、预算、时间地点、联系人）
- `proposals`（报价/应标：关联请求、价格、说明、有效期）
- `orders`（合同/订单：双方、条款、履约期、状态）
- `payments`（支付/托管：金额、流水、状态）
- `messages`（会话与消息：文本/图片/证据）
- `reviews`（服务质量评价）
- `disputes`（纠纷：申诉、证据、裁决、结果）
- `verifications`（定制大师与服务提供者的认证材料）
- `auditLogs`（关键操作审计）
- 类目枚举：`SNACKS`（零食定售）、`SILVER`（银发定制服务）、`KITCHEN`（美食定制/共享厨房）、`VEHICLE`（载具保养）

## API 设计（云函数 + 云托管 REST）
- 云函数（示例名称与职责）：
  - `auth.register`, `auth.login`, `auth.bindPhone`
  - `profiles.upsert`, `profiles.get`
  - `listings.create|update|list|get`
  - `requests.create|update|list|get`
  - `proposals.submit|list|accept|reject`
  - `orders.create|get|list|cancel`
  - `payments.prepay|confirm|refund|release`
  - `messages.send|history`
  - `admin.reviewOrder|verifyProvider|moderateContent`
  - `disputes.open|intake|decide|close`
- 云托管 REST（长事务/管理端）：
  - `POST /admin/verify`, `POST /admin/orders/review`, `POST /disputes/{id}/decision`
- 设计要点：鉴权（openid/会话）、分页与筛选、幂等键、错误码规范、速率限制

## 调解流程状态机（文档内 Mermaid 状态图）
- 状态：`Opened` → `Intake` → `Negotiation` → `EvidenceReview` → `Decision` → `Payout` → `Closed`
- 关键事件：`seller_response`、`evidence_uploaded`、`agreement_reached`、`admin_decision`、`refund_issued`、`payout_released`
- 审核与放款规则：平台质检通过后放款；裁决退款则从托管退回

## 四子模块的专属设计（文档分别展开）
- 零食定售（优先）：
  - 页面：`snacks/home`、`snacks/detail`、`snacks/request-create`、`chat`、`checkout`
  - 数据：`listings`（风味/工艺/原料/价格区间）、`requests`（时代背景/地域特征/口感/工艺/原料）
  - API：上架、需求发布、报价、协商、下单、支付托管、审核、放款/退款
  - 状态机：报价→协商→下单→履约→质检→放款/退款
- 银发定制服务：
  - 数据：陪护/就诊/问询等服务项、简化需求（仅留联系方式）
  - API：服务上架与接取、沟通联络、订单与回访
  - 状态机：接单→服务→确认→评价/纠纷
- 美食定制（家庭共享厨房）：
  - 数据：健康证明、宴席能力、菜谱/品牌/传承、人数/时间/地点
  - API：定制发布、接单、食材要求协商、履约/验收
  - 状态机：方案→备料→制作→验收→结算
- 载具保养：
  - 数据：车型/项目（普洗/精洗/保养/音响/车衣膜）
  - API：预约、项目说明、价格区间、检修记录
  - 状态机：预约→施工→质检→交付→结算

## 优先实现与调试计划（主页面 + 零食定售）
- 主页面：聚合四类入口、推荐列表、快捷发布入口、通知与消息入口
- 云函数清单：`listings.list`, `requests.create`, `proposals.submit`, `orders.create`, `payments.prepay`
- 测试数据：示例上架项与需求单、模拟报价与支付回调
- 验收标准：可完成需求发布→报价→下单→支付托管→平台审核→放款/退款全链路

## 合规与安全
- 实名与资质校验（定制大师/服务者），隐私合规（手机号/地址脱敏）
- 内容安全（图文审核）、风控（高额订单/频繁退款）
- 审计与日志（关键操作入库），权限分层（用户/大师/管理员）

## 里程碑
- M1：提交 `TECHNICAL_DOCUMENTATION.md` 完整版本
- M2：数据库集合与索引清单
- M3：主页面与零食定售原型（链路跑通）
- M4：引入其余三模块并联调

请确认该计划；确认后我将生成 `TECHNICAL_DOCUMENTATION.md` 并按优先级推进主页面与零食定售功能的实现。