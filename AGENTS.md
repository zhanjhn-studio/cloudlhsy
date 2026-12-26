# CloudLHSY 协作说明

- 先阅读 README.md，检查当前分支和工作区。保留其他人的未提交改动。
- 每个任务使用独立分支，例如 feat/map-labels 或 fix/mobile-controls。更新前先 fetch，避免直接写入 main 或强制覆盖其他人的分支。
- 在 cadmodel、lap.js 和 web 的源文件中修改。web/campus-v10.js、web/campus-v9.css 和 web/licenses-v6.txt 由构建生成。
- 首次安装运行 npm ci。提交前运行 npm run build 和 npm test，界面改动还应通过 npm run preview 检查桌面和移动布局。
- 保持楼层和构件编号兼容已发布模型。涉及路线、楼板、楼梯或碰撞时，在 cadmodel/check.mjs 或 check-originals.mjs 增加回归检查。
- 仓库公开。不要提交凭证、原始图纸、私人照片、用户数据或生产配置。
- 获得推送授权后用 git push -u origin HEAD 提交任务分支并创建 PR。报告改动范围、测试结果、未验证项目和 PR 链接。合并与生产发布由维护者负责。
