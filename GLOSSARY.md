# 家庭菜谱（Family Cook）

一个供家庭成员共同沉淀、检索与在厨房查阅自家菜谱的共享空间，解决各视频平台收藏夹分散难找的问题。

## Language

### 家庭与协作

**Household（家庭）**:
共享同一份菜谱库的最小协作空间，拥有唯一的加入凭证（邀请码）。
_Avoid_: Team, Group, Space, 群组, 房间

**Member（家庭成员）**:
归属于某个 Household 的已登录用户，对家庭内的所有菜谱拥有平等的查看与编辑权。
_Avoid_: User, Account, Admin, 账号

### 菜谱核心

**Recipe（菜谱）**:
一道菜的某一种具体做法记录，是菜谱库中的独立条目（例如《王刚版红烧肉》与《电饭煲红烧肉》为两条独立 Recipe）。
_Avoid_: Dish, Post, Video, 菜品, 笔记, 收藏

**Ingredient（食材）**:
Recipe 所需的一条结构化原料项，包含名称、用量以及所属分组（主料、配料或调料）。
_Avoid_: Material, Item, 用料文本

**Step（步骤）**:
制作 Recipe 时的单个有序操作节点，可附带文字说明与过程图。
_Avoid_: Instruction, Paragraph, 流程

**Source（原视频来源）**:
Recipe 对应的外部灵感出处，记录来源平台（如抖音、B站、小红书、下厨房）及可供一键复制跳转的原始链接或分享口令。
_Avoid_: Link, Bookmark, Reference, 链接, 网址

**Family Note（自家备注）**:
家人在实际做过某道 Recipe 后沉淀下来的本地化微调记录（如少糖、加蒜、火候修正或家人偏好）。
_Avoid_: Comment, Review, Tip, 评论, 心得

**Appliance（主厨具）**:
制作 Recipe 所依赖的主要厨房设备（如炒锅、汤锅、烤箱、空气炸锅、电饭煲、高压锅、蒸锅），用于按设备筛选与展示火候参数。
_Avoid_: Tool, Device, Machine, 工具, 电器

**Cooking Params（火候/设备参数）**:
面向烤箱、空气炸锅、高压锅等设备的结构化关键参数（如温度、时长、层位/模式、是否预热），在厨房详情页置顶高亮。
_Avoid_: Settings, Config, OvenInfo, 配置

**Capture（待整理素材）**:
家人或本人在小程序端 1 秒随手丢进来的未结构化原始素材（分享口令、文字笔记或菜谱截图），暂存于收件箱（`inbox`）等待 CLI 端 AI 整理成正式 Recipe。
_Avoid_: Draft, Temp, RawPost, 草稿, 临时记录

### 组织与状态

**Category（分类）**:
Recipe 的单选主类目，用于粗粒度归档（如家常炒菜、炖煮煲汤、烘焙烤制、凉拌小菜、主食面点、早餐快手、甜品饮品）。
_Avoid_: Type, Folder, 分组, 频道

**Tag（标签）**:
Recipe 的多选自由标记，用于跨分类检索（如「下饭」「15分钟」「空气炸锅」「孩子爱吃」）。
_Avoid_: Label, Keyword, 关键词

**Recipe Status（菜谱状态）**:
标识一道 Recipe 在本家庭中的实战熟练度，取值为「待试做」「常做」或「拿手菜」。
_Avoid_: State, Progress, 收藏状态, 进度

### 请客与朋友点菜

**Meal Session（饭局）**:
一次独立的聚餐或请客点菜活动，包含主厨开放给朋友点的菜谱清单、建议菜数上限、状态（`点菜中` / `已拍板` / `已归档`）以及大家的点菜结果。
_Avoid_: Party, Event, Room, 活动, 菜单房间

**Guest（访客）**:
通过微信分享卡片进入某场 Meal Session 的外部朋友，仅拥有该场饭局的浏览与点菜权限，不归属 Household，也不能编辑或查看家庭私密菜谱库。
_Avoid_: Visitor, Friend, TempUser, 外部用户

**Order Item（点菜项）**:
某道 Recipe 在一场 Meal Session 中的聚合点单状态，记录所有想吃该菜的点菜人（避免同菜重复）、是否为主厨加菜，以及是否被主厨在审单时移出并附带微调说明。
_Avoid_: Vote, CartItem, Selection, 投票, 购物车

**Guest Note（忌口备注）**:
访客在某场 Meal Session 中留下的口味偏好或忌口说明（如「微辣」「不吃香菜」），在主厨审单与备菜视图中统一汇总展示。
_Avoid_: Comment, Message, 留言, 评论
