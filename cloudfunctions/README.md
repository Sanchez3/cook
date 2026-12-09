# CloudBase 云函数目录

所有需要微信身份鉴权（`cloud.getWXContext().OPENID`）与 `householdId` 归属校验的服务端操作统一放置于本目录。

规划中的云函数：

- `household`：创建 Household、凭邀请码加入/退出、获取当前 Member 与 Household 信息
- `recipe`：校验家庭归属后的 Recipe 增删改查
