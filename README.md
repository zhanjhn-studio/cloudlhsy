# 至美校园 · CloudLHSY

[在线漫游](https://cloud.lhsy.online/) · [提交问题](https://github.com/zhanjhn-studio/cloudlhsy/issues) · [构建记录](https://github.com/zhanjhn-studio/cloudlhsy/actions)

这是由 ZHANJHN 工作室维护的至美校园三维漫游前端。项目使用 Babylon.js、Earcut 和 esbuild，在浏览器里提供分层浏览、步行、集章和计时路线。

## 维护与贡献

| 团队与工具 | 在项目中的工作 |
| --- | --- |
| <img src="https://avatars.githubusercontent.com/u/316622745?v=4" width="28" alt=""> [ZHANJHN Studio](https://github.com/zhanjhn-studio) | 维护校园模型与网站，审核代码并发布版本。 |
| <img src="https://avatars.githubusercontent.com/u/14957082?v=4" width="28" alt=""> [OpenAI Codex](https://openai.com/codex/) | 协助开发在线模型的离线加载功能，编写模型版本选择和启动测试。 |

欢迎一起完善校园。发现楼梯走不通或构件位置有误时，请在 [Issue](https://github.com/zhanjhn-studio/cloudlhsy/issues/new) 里附上楼层、附近地标和复现步骤。也可以查看[贡献者名单](https://github.com/zhanjhn-studio/cloudlhsy/graphs/contributors)或阅读[协作指南](#成员与-agent-协作)。

## 本地运行

需要 Node.js 22、npm 和 Python 3。克隆后执行以下命令。

```sh
git clone https://github.com/zhanjhn-studio/cloudlhsy.git
cd cloudlhsy
npm ci
npm run build
npm test
npm run preview
```

打开 http://127.0.0.1:18957/ 。Windows 如果只有 `py` 启动器，可以用 `py -3 -m http.server 18957 -b 127.0.0.1 -d web`。修改源码后重新构建并刷新页面。

模型数据随仓库提供，构建无需原始 CAD 文件或服务器账号。页面会尝试读取账号站已公开的模型修改，接口超时、数据版本落后或本地预览时，使用构建时打包的已发布模型快照。统一登录、在线建模后台和私有部署配置单独维护。

## 在线建模与备份

建模台点击「发布到校园」后，数据库立即更新。后台从第 8 版开始按发布顺序将快照备份到 `cadmodel/published.json`。每版对应一条 Git 提交，草稿和账号信息不会写入仓库。构建时将快照打包进网页。请在建模台修改并重新发布模型，避免手工编辑快照或重排原始构件编号。

## 源码导览

| 位置 | 用途 |
| --- | --- |
| `cadmodel/main.js`、`stage.js` | 页面交互、相机和场景 |
| `cadmodel/world.js`、`structure.js`、`geometry.js` | 建筑和通行逻辑 |
| `cadmodel/sheets.json`、`grid.json`、`curves.json` | 构建使用的几何数据 |
| `lap.js`、`cadmodel/explore.js` | 计时路线和探索 |
| `web/index.html`、`web/style.css`、`cadmodel/study.css` | 访客页面和样式 |

## 成员与 Agent 协作

维护者使用工作室的 `zhanjhn-codex[bot]` 提交 AI 辅助修改时，提交说明会包含 `Assisted-by: OpenAI Codex`。机器人只向开发分支推送，变更仍需通过测试和人工审核。个人提交请保留自己的 Git 署名。

有写入权限的成员从最新主分支创建自己的分支。其他贡献者先 Fork，在自己的仓库推送后向本仓库提 PR。

```sh
git switch main
git pull --ff-only
git switch -c feat/campus-navigation
# 修改代码后执行检查
npm run build
npm test
git add -p
git commit -m "完善楼层导航"
git push -u origin HEAD
gh pr create --base main --fill
```

也可以在 GitHub 网页创建 Pull Request。请在说明里写清改动区域、验证结果和对移动端的影响。Agent 的具体约定见 [AGENTS.md](AGENTS.md)。

## 审核与发布

PR 触发构建和测试。维护者检查变化和测试结果后再合并。主分支构建成功后，在 Actions 中下载对应提交的 `campus-web-提交号` 静态包。发布前核对版本、备份线上文件并由管理员部署。开发分支和 PR 不直接更新正式站点。

项目许可见 [LICENSE](LICENSE)。构建时会将依赖声明写入 `web/licenses-v6.txt`。
