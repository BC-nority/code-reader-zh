# 改进译读

欢迎补充词义、提供最小示例、改进单行解释和无障碍交互。请只提交自己有权分享的内容。提交前确认你愿意按本项目的 [非商业许可](LICENSE) 提供贡献。

## 提交问题

附上浏览器及版本、代码语言、最短可复现片段、实际显示和期望结果。用虚构数据替换业务名称、内部链接、令牌及个人信息。涉及数据泄露的问题请通过仓库提供的私下反馈渠道联系维护者，公开问题中不要贴敏感原文。

## 修改代码

| 位置 | 作用 |
| --- | --- |
| [src/page.html](src/page.html) 和 [src/style.css](src/style.css) | 页面结构、颜色和大小屏布局 |
| [src/library.js](src/library.js) | 文件读取、容量限制、函数识别和页索引 |
| [src/language.js](src/language.js) | 词表、分词、常见语句的中文提示 |
| [src/demo.js](src/demo.js) | 三份内置示例和人工注解 |
| [src/reader.js](src/reader.js) | 三栏展示、查词、学习状态和收藏 |
| [src/sources.js](src/sources.js) | 来源切换、会话模式、存储和文件更新 |

先添加能体现问题的用例。运行 `node scripts/build.cjs` 更新单文件入口并提交生成的 `index.html`。执行 `node --test tests/core.test.cjs`，检查词义、文件限制、构建一致性和离线页的脚本声明。

推送代码或提交合并请求后，可在 [译读自动测试](https://github.com/BC-nority/code-reader-zh/actions/workflows/check.yml) 查看构建一致性、核心测试和打包结果。维护者也可以点击 **Run workflow** 手动运行。测试只在临时环境中打包，不会发布新版本。浏览器交互仍需单独测试。

浏览器回归需要额外安装 [Playwright](https://github.com/microsoft/playwright) 和 Chromium。安装在独立的开发环境中即可。也可设置 `BROWSER_PATH` 指向已有的 Chromium 或 Edge 可执行文件。

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tests/browser.cjs
```

测试使用隔离的离线浏览器会话。持续读取测试在浏览器私有目录中模拟文件夹选择器，使用内存中的测试地址，无需运行服务器。可通过 `READER_FILE` 指定已打包的单文件。只有加上 `--screenshots` 才会覆盖文档截图，请在支持中文字体的环境中查看成图。

## 发布核对

1. 更新 `package.json`、README 中的版本和 CHANGELOG，重新构建并执行测试。
2. 核对文档截图只含内置示例。更新 [打包清单](scripts/release.py) 后运行 `python3 scripts/release.py`。
3. 在空目录中解压源码包，再做一次构建一致性检查和离线阅读测试。发布文件位于 `dist/v版本号/`。

## 第三方工具

浏览器入口不内置外部 JavaScript 库、远程字体、图标包或翻译接口。开发时使用 [Node.js](https://github.com/nodejs/node) 和 [Python](https://github.com/python/cpython)。浏览器测试调用 Playwright。[自动测试配置](.github/workflows/check.yml) 引用 GitHub 的 [checkout](https://github.com/actions/checkout/tree/v6.0.2) 和 [setup-node](https://github.com/actions/setup-node/tree/v6.2.0)。这些工具分别适用各自的许可，发布物没有打包它们的程序或源码。
