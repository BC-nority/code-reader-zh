# 译读 · Code Reader ZH

**一边做项目，一边学编程。**

你让 Codex 给小店加上「满 99 元免运费」。打开译读，对照原文、中文代码和逐行解释，就能看出 `if (total >= 99)` 在判断订单是否达标，`return 0` 让运费变成零。下次想把门槛改成 79 元，你已经知道该看哪一行。

**用自己的项目当教材。** 直接导入 Codex 正在编辑的本地项目。开启「实时同步」后，Codex 保存修改，你就能跟着读最新的代码。

**读懂一个词，就少看一点翻译。** 悬停查词，点绿色 ✓ 让熟悉的词在中文栏保留原文。下次它出现在同一项目的另一段代码里，你就能在新的语境中认出它。

[下载译读 v0.1.0](https://github.com/BC-nority/code-reader-zh/releases/download/v0.1.0/code-reader-zh-v0.1.0.html) · [全部发布文件](https://github.com/BC-nority/code-reader-zh/releases/tag/v0.1.0) · [非商业许可](LICENSE)

单文件离线运行，无需注册译读账号或配置 API 密钥。

![译读桌面版，运费计算示例的三栏对照与悬停查词](docs/reader.png)

## 和 Codex 一起做项目

1. **直接导入项目**　点「打开代码 → 选择文件夹」，选中 Codex 正在编辑的本地项目目录。只想读一个文件，也可以点「选择文件」。
2. **跟读每次保存的改动**　浏览器支持持续读取且你已授权时，顶部会显示「实时同步」。保持页面可见，译读会自动读取保存后的内容。它只读文件，不会改动项目。
3. **带着具体问题回到 Codex**　收藏看不懂的行，写下疑问，在「收藏」里点「复制清单」。检查内容后粘贴给 Codex，文件名、行号、原文和备注都能一起带过去。

译读通过你选择的本地文件配合 Codex 工作，不会读取 Codex 聊天记录或自动发送代码。对话里的片段可以直接粘贴试读。粘贴内容和「本地副本」不会自动更新。

## 从看懂功能到读懂源码

回到「计算运费」示例。你已经在免运费判断里见过 `if`，第 7 行又碰到了它。这次它判断的是顾客是不是会员。先点 ✓ 标记 `if`，再标记 `isMember`，看看同一行的变化。

| 初次阅读 | 学会 `if` | 再学会 `isMember` |
| --- | --- | --- |
| `如果 (是否为会员) {` | `if (是否为会员) {` | `if (isMember) {` |

试着先猜一下，会员买 98 元和 99 元的东西，运费分别是多少？再用「复制原文」把示例发给 Codex，核对自己的推理。

> 同样是会员，订单总额分别为 98 元和 99 元时，各会执行哪一条 `return`？请带我逐行走一遍，先别改代码。

## 开始阅读

下载发布附件中的 `code-reader-zh-v0.1.0.html`，或者解压源码包后双击根目录的 [index.html](index.html)。使用较新的桌面浏览器打开，无需安装开发工具。

1. 在「计算运费」示例里，找到第 7 行的 `isMember`。悬停查看「是否为会员」，点击绿色 ✓ 让第二栏显示 `isMember`。在「已掌握」里可以撤销。
2. 点「打开代码」，选择文件、文件夹或粘贴文本。粘贴 Python 代码时把文件名改成 `example.py`，阅读器根据后缀区分注释与运算符。
3. 按 Ctrl / ⌘ + K 搜索文件名、函数、原文或中文词。点击结果跳到相应位置。点第三栏的书签可以收藏代码行，在「收藏」中添加备注、保存分组、回到原行或复制清单。

桌面同时显示三栏。手机可点按词语查词，在三栏之间切换时尽量保留当前行。[查看手机界面](docs/mobile.png)

## 数据留在哪里

阅读器按文本读取源码，不执行导入的程序。打开离线文件后，分词、释义和搜索均由浏览器在本机完成。点击许可链接会打开外部网站。

- 默认在当前浏览器记住新导入的源码副本、阅读位置、词表和收藏。不同来源分别保存。共用电脑上处理临时代码时，先取消「在此浏览器记住新导入的代码和阅读进度」。临时来源会在关闭或刷新页面后消失。
- 点击顶部来源名可切换、重新授权或移除副本。移除会清除该来源在阅读器内的本地数据，磁盘原文件不受影响。移动网页、清理站点数据、更换浏览器或使用无痕模式都可能导致记录无法恢复。
- 浏览器支持并授权持续读取时，保持页面可见，文件保存后可自动更新。粘贴的文本和静态副本需重新导入。内置示例不需要文件权限。
- 分享截图、导出的词表和收藏清单前，请检查其中的文件名、标识符、源码及备注。建议用下载到本机的独立文件阅读私有代码。

## 适用范围

以 JavaScript、Python、C# 的常见写法为主要示例。也可浏览 TypeScript、Java、Go、Rust 等文本源码。文件可读不代表这些语言的所有语法都能识别。

词义来自本地词表和名称拆分，逐行解释按文本规则生成。内置示例另有手写注解。复杂类型、嵌套函数、多行注释和字符串、运算符重载及业务术语可能产生误判。请同时核对原文。页面会统一显示缩进，复制原文保留源码内容和缩进，换行统一为 LF。

| 项目 | 当前范围 |
| --- | --- |
| 文件 | UTF-8，单个最多 4 MB，合计最多 32 MB，最多 1,200 个文件 |
| 长代码 | 每页 240 行。每个文件限制 60,000 行，每行不超过 12,000 个字符 |
| 目录 | 跳过隐藏目录、常见依赖和构建目录。完整规则见 [library.js](src/library.js) |
| 词义 | 单词、运算符、常见驼峰和下划线名称。未识别的部分保留原文 |

## 开发与验证

修改 [src](src) 中的源文件，在根目录使用 Node.js 20 或更高版本重新构建。构建和核心测试只使用 Node.js 内置模块。

```sh
node scripts/build.cjs
node scripts/build.cjs --check
node --test tests/core.test.cjs
```

使用 Python 3.10 或更高版本运行 `python3 scripts/release.py` 可生成单文件、源码 ZIP 和 SHA-256 校验清单。Windows 可使用本机 Python 命令。打包只收录脚本明确列出的文件。浏览器测试、贡献方式和第三方工具说明见 [CONTRIBUTING.md](CONTRIBUTING.md)。[版本记录](CHANGELOG.md)

## 许可

本项目以 [PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0) 公开源码。允许为非商业目的使用、修改、分享改进版。分发时请保留 [LICENSE](LICENSE) 中的必要声明，并提供许可条款或指定网址。商业销售、收费托管等超出许可范围的用途须另获授权。许可对教育等机构另有规定，以条款原文为准。导入阅读器的代码仍适用它自身的授权。

---

**English** · Learn to code as you build your own projects. Open a local project you’re working on with Codex and follow saved changes alongside Chinese glosses and line-by-line notes. Live updates require browser support and read permission. Mark familiar terms to see the original code as you learn. Open `index.html` directly to try it offline. Source available under the [PolyForm Noncommercial License 1.0.0](LICENSE).
