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
