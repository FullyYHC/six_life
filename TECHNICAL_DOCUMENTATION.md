# 六味人生（SixHealth）技术文档

> 前端：微信小程序原生框架｜后端：微信云开发（云函数 + 云托管）｜数据库：微信云开发数据库｜管理端：Windows（Electron/TypeScript 或 .NET/WPF）

## 一、项目概述
- 六味人生是一体化的定制服务与商品交易平台，涵盖四大模块：
  - 零食定售（SNACKS）：面向定制大师与购买者的需求与定制交易
  - 银发定制服务（SILVER）：陪护、就诊陪同、健康问询、基础知识分享等
  - 美食定制（KITCHEN/家庭共享厨房）：宴席能力上架与定制需求发布
  - 载具保养（VEHICLE）：汽车洗护、单车保养、音响定制、车衣车膜等
- 交易遵循平台审核与托管支付：买家先将款项托管至平台，履约完成且通过平台质检后放款；纠纷进入平台调解。
- 管理端用于实名/资质认证、信息变更确认、交易审核、纠纷处理（可接入子代理辅助）。

## 二、系统架构图（Mermaid）
```mermaid
flowchart TD
  subgraph Client[微信小程序]
    PAGES[主页面与各模块页面]
    CHAT[聊天/会话]
  end

  subgraph Cloud[微信云开发]
    CF[云函数(鉴权/业务/支付/调解)]
    DB[(云开发数据库)]
    COS[云存储(图册/证据)]
  end

  subgraph Hosting[云托管 REST]
    API[Node/Express 微服务]
  end

  AdminWin[Windows 管理端(Electron/.NET)]
  Pay[微信支付平台(托管/退款)]

  PAGES -- wx.cloud.callFunction --> CF
  CHAT -- 消息写入/读取 --> CF
  CF -- CRUD --> DB
  CF -- 文件上传/签名 --> COS
  CF -- 托管下单/退款 --> Pay
  PAGES -. 长事务/管理功能 .-> API
  AdminWin --> API
  API --> DB
  API --> CF
```

## 三、前后端目录结构（建议）
```
Six_Life/
├─ miniprogram/                  # 微信小程序
│  ├─ app.(json|js|wxss|wxml)
│  ├─ pages/
│  │  ├─ index/                 # 主页面入口
│  │  ├─ snacks/                # 零食定售
│  │  ├─ silver/                # 银发定制服务
│  │  ├─ kitchen/               # 美食定制/共享厨房
│  │  ├─ vehicle/               # 载具保养
│  │  ├─ chat/                  # 聊天与会话
│  │  ├─ checkout/              # 下单与支付
│  │  └─ profile/               # 个人资料与认证
│  ├─ components/
│  ├─ services/                 # 统一封装 wx.cloud 调用
│  ├─ utils/
│  └─ config/
├─ cloudfunctions/               # 云函数（Node.js）
│  ├─ auth/
│  ├─ profiles/
│  ├─ listings/
│  ├─ requests/
│  ├─ proposals/
│  ├─ orders/
│  ├─ payments/
│  ├─ messages/
│  ├─ disputes/
│  └─ admin/
├─ server/                       # 云托管（Node/Express）
│  ├─ src/
│  │  ├─ routes/
│  │  ├─ controllers/
│  │  ├─ middlewares/
│  │  ├─ services/
│  │  └─ utils/
│  └─ package.json
└─ admin-app/                    # Windows 管理端
   ├─ (Electron) src/
   │  ├─ screens/
   │  ├─ services/
   │  └─ store/
   └─ 或（.NET/WPF）项目结构
```

## 四、核心数据结构（云开发集合与关键字段）
> 命名采用统一模型 + 类目枚举，满足四模块横向复用与纵向定制拓展。

- `users`
  - `openid`、`roles: [buyer|master|admin]`、`createdAt`、`status`
- `profiles`
  - `userId`、`realName`、`idNo`、`skills`、`bio`、`albums: [url]`、`certs: [...]`、`verified: boolean`
- `listings`（上架项）
  - `providerId`、`category: SNACKS|SILVER|KITCHEN|VEHICLE`
  - `title`、`desc`、`priceRange: {min,max}`、`images: [url]`、`availability`、`tags: []`
  - 类目定制字段：
    - SNACKS：`era`、`region`、`flavors`、`craft`、`ingredients`
    - SILVER：`serviceType`、`qualifications`、`serviceArea`
    - KITCHEN：`cuisineStyle`、`menuHighlights`、`heritage`
    - VEHICLE：`vehicleType`、`serviceItems`、`notes`
- `requests`（需求单）
  - `requesterId`、`category`、`details`、`budgetRange`、`timePlace`、`contact`
  - SNACKS：`era`、`region`、`taste`、`craft`、`ingredients`
  - SILVER：`serviceType`、`contactOnly: boolean`
  - KITCHEN：`peopleCount`、`dateTime`、`location`、`foodMaterials`
  - VEHICLE：`vehicleModel`、`serviceItems`
- `proposals`（报价/应标）
  - `requestId`、`providerId`、`price`、`message`、`expireAt`、`status: pending|accepted|rejected`
- `orders`（合同/订单）
  - `proposalId`、`buyerId`、`sellerId`、`terms`、`due`、`status: created|in_progress|delivered|reviewing|completed|cancelled|disputed`
- `payments`（支付/托管）
  - `orderId`、`amount`、`tradeNo`、`status: escrowed|released|refunded`、`channel: wechat`
- `messages`（会话/消息）
  - `conversationId`、`senderId`、`content`、`attachments`、`createdAt`
- `reviews`（服务质量评价）
  - `orderId`、`raterId`、`rating`、`comment`
- `disputes`（纠纷）
  - `orderId`、`openedBy`、`reason`、`evidence: [url]`、`state`、`result`
- `verifications`（认证）
  - `userId`、`materials: [...]`、`status: pending|approved|rejected`
- `auditLogs`（审计）
  - `actorId`、`action`、`target`、`meta`、`createdAt`

## 五、API 设计（云函数 + 云托管 REST）
> 小程序侧统一封装 `services/*` 调用 `wx.cloud.callFunction({ name, data })`；管理端/长事务经云托管 REST。

### 云函数（名称/输入/输出）
- `auth.register(data)`：注册与角色绑定；返回 `user`
- `auth.login()`：会话验证；返回 `user`
- `auth.bindPhone({ code })`：手机号绑定
- `profiles.upsert(profile)` / `profiles.get({ userId })`
- `listings.create(listing)` / `listings.update({ id, patch })` / `listings.list({ category, filter, page })` / `listings.get({ id })`
- `requests.create(req)` / `requests.update({ id, patch })` / `requests.list({ category, page })` / `requests.get({ id })`
- `proposals.submit({ requestId, price, message })` / `proposals.list({ requestId })` / `proposals.accept({ id })` / `proposals.reject({ id })`
- `orders.create({ proposalId })` / `orders.get({ id })` / `orders.list({ userId, role })` / `orders.cancel({ id, reason })`
- `payments.prepay({ orderId })`：生成托管支付单；返回支付参数
- `payments.confirm({ orderId, payResult })`：支付成功回写
- `payments.release({ orderId })`：平台审核通过后放款
- `payments.refund({ orderId, reason })`：裁决退款
- `messages.send({ to, content, attachments })` / `messages.history({ conversationId, page })`
- `admin.verifyProvider({ userId, materials })` / `admin.reviewOrder({ orderId })` / `admin.moderateContent({ targetId })`
- `disputes.open({ orderId, reason })` / `disputes.intake({ id, info })` / `disputes.decide({ id, decision })` / `disputes.close({ id })`

### 云托管 REST（示例）
- `POST /admin/verify`、`POST /admin/orders/review`
- `GET /orders/:id`、`POST /disputes/:id/decision`
- 设计要点：JWT/会话校验、签名校验、幂等键（`Idempotency-Key`）、分页/筛选、错误码规范

## 六、调解流程状态机（Mermaid）
```mermaid
stateDiagram-v2
  [*] --> Opened
  Opened --> Intake: 用户提交纠纷
  Intake --> Negotiation: 双方协商中
  Negotiation --> EvidenceReview: 上传/收集证据
  EvidenceReview --> Decision: 管理端裁决
  Decision --> Payout: 放款或退款
  Payout --> Closed
  Negotiation --> Closed: 达成一致并履行
  Opened --> Closed: 撤回
  Closed --> [*]
```
- 放款路径：`Decision=支持卖家` → `Payout=release` → `Closed`
- 退款路径：`Decision=支持买家` → `Payout=refund` → `Closed`

## 七、四子模块设计（分别规划）

### 7.1 零食定售（优先）
- 页面：`snacks/home`（橱窗与推荐）、`snacks/detail`、`snacks/request-create`、`chat`、`checkout`
- 数据：`listings`（风味/工艺/原料/价格区间）、`requests`（时代/地域/口感/工艺/原料）
- API：上架、需求发布、报价提交与协商、下单、托管支付、平台审核、放款/退款
- 流程：报价 → 协商 → 下单 → 履约 → 质检 → 放款/退款

### 7.2 银发定制服务
- 数据：服务项（陪护/就诊/问询/讲座）、资质与服务区、简化需求（仅联系方式）
- API：服务上架与接取、沟通联络、订单执行与回访
- 流程：接单 → 服务 → 确认 → 评价/纠纷

### 7.3 美食定制（家庭共享厨房）
- 数据：健康证明、宴席能力、菜谱/品牌/传承、人数/时间/地点、食材与辅料要求
- API：定制发布、接单、食材协商、履约、验收
- 流程：方案 → 备料 → 制作 → 验收 → 结算

### 7.4 载具保养
- 数据：车型、项目（普洗/精洗/保养/音响/车衣膜）
- API：预约、项目说明、价格区间、检修记录
- 流程：预约 → 施工 → 质检 → 交付 → 结算

## 八、优先实现与调试计划（主页面 + 零食定售）
- 主页面：聚合四类入口、推荐列表、快捷发布入口、通知与消息入口
- 云函数清单：`listings.list`、`requests.create`、`proposals.submit`、`orders.create`、`payments.prepay`
- 测试数据：示例上架项与需求单、模拟报价与支付结果、审核/放款/退款分支
- 验收标准：完成“发布需求→报价→下单→托管支付→平台审核→放款/退款”全链路

## 九、合规与安全
- 实名与资质校验（定制大师/服务者），隐私合规（手机号/地址脱敏）
- 内容安全（图文审核/敏感词）
- 风控策略（高额订单/频繁退款/异常活动）
- 审计日志与权限分层（用户/大师/管理员），速率限制与防刷

## 十、里程碑
- M1：提交 `TECHNICAL_DOCUMENTATION.md` 完整版本
- M2：数据库集合与索引清单（含性能与唯一性约束建议）
- M3：主页面与零食定售原型跑通（云函数/页面/托管支付）
- M4：引入其余三模块并联调，完善调解与风控

---

> 附：与《项目实现需求.md》一致的原则：模块划分、平台审核与托管支付、优先落地主页面与零食定售、管理端处理注册认证与纠纷；其余功能按里程碑逐步完善。
