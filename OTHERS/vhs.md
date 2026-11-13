# VHS：用代码录制终端 GIF

> 写文档、做 README 演示总要录终端动图？与其对着屏幕一遍遍重录、裁切、调帧率，不如写一个 `.tape` 脚本，让代码自动把 GIF 生成出来。

## 为什么推荐 VHS

平时给 CLI 工具或博客文章配终端演示图，传统录屏方案有几个很烦的问题：

- **敲错一个字母就得整段重来**：手敲命令一旦卡壳、输错参数，要么硬着头皮继续，要么删掉重录。
- **后期调整成本高**：录完往往还要自己裁窗口边框、压缩体积、调帧率；过两周工具改了个参数，旧 GIF 还得重新走一遍录屏流程。
- **环境容易露馅**：本地 shell 的提示符、临时路径、环境变量一不小心就会一起录进去。

[VHS](https://github.com/charmbracelet/vhs) 是 Charm 团队用 Go 写的终端录制工具，核心思路是 **GIF as Code**：把要执行的命令、等待时间、窗口尺寸、配色主题都写进一份纯文本的 `.tape` 文件，由工具自动在虚拟终端里回放并渲染成 `.gif`、`.mp4` 或 `.webm`。

| 对比项 | 传统屏幕录制 | asciinema (+ agg) | VHS |
| --- | --- | --- | --- |
| 录制方式 | 手动实时操作 | 终端交互录制后转码 | 声明式 `.tape` 脚本生成 |
| 错字 / 改步骤 | 几乎只能重录 | 可手动改 cast 文件，但较繁琐 | 改几行脚本重新跑一次即可 |
| 外观美化 | 靠终端自身或后期剪辑 | 需额外传参调样式 | 原生支持主题、圆角、标题栏、外边距 |
| Git / CI 集成 | 难做文本 Diff，难自动化 | 不适合从零构造 | 纯文本脚本，可直接放进 CI 自动更新 |

如果你需要原汁原味记录一次排障过程，`asciinema` 依然很好用；如果是给项目 README、技术博客做精致且可复现的命令行演示，VHS 要顺手得多。

## 它是怎么工作的

VHS 并不是去录你的桌面窗口，它的底层链路很清晰：

1. 用 **`ttyd`** 在本地拉起一个伪终端 Web 会话（基于 xterm.js）。
2. 用 **`go-rod`** 驱动无头 Chromium 打开这个会话，按照 `.tape` 里的配置渲染字体、主题、圆角和窗口栏并逐帧截图。
3. 最后通过 **`ffmpeg`** 把帧序列编码为 `.gif`、`.mp4` 或 `.webm`。

正因为不依赖桌面环境，所以它既能在本地跑，也能直接塞进 Docker 和 GitHub Actions。

## 安装

VHS 运行依赖 `ttyd` 和 `ffmpeg`（以及无头浏览器环境），用包管理器安装通常会自动带齐：

::: code-group

```bash [Arch Linux]
sudo pacman -S vhs
```

```bash [macOS / Linux (Homebrew)]
brew install vhs
```

```bash [Windows (Scoop)]
scoop install vhs
```

```bash [Go]
# 需自行安装 ttyd 与 ffmpeg 并确保在 PATH 中
go install github.com/charmbracelet/vhs@latest
```

:::

如果不想在宿主机装依赖，也可以直接用官方 Docker 镜像：

```bash
docker run --rm -v $PWD:/vhs ghcr.io/charmbracelet/vhs demo.tape
```

## 快速上手

可以用 `vhs new` 生成一份带完整注释的模板脚本：

```bash
vhs new demo.tape
```

下面是一份可以直接运行的示例 `demo.tape`，顺带展示了主题、圆角、macOS 风格窗口栏以及 `Hide`/`Show` 隐藏前置准备的写法：

```txt
Output "vhs-demo.gif"

Set Shell "bash"
Set FontFamily "Fira Code"
Set FontSize 18
Set Width 960
Set Height 440
Set Padding 22
Set Margin 18
Set MarginFill "#5E5CE6"
Set BorderRadius 10
Set WindowBar "Colorful"
Set Theme "Catppuccin Mocha"
Set CursorBlink false
Set TypingSpeed 45ms

# 隐藏环境初始化过程，避免污染最终画面
Hide
Type "export PS1='\[\e[38;5;114m\]❯ \[\e[0m\]' && clear"
Enter
Sleep 300ms
Show

Type "vhs --version"
Enter
Sleep 800ms

Type "vhs themes 2>&1 | grep -i tokyonight"
Enter
Sleep 1s

Type "vhs validate demo.tape && echo '✓ Tape syntax OK'"
Enter
Sleep 2s
```

执行生成：

```bash
vhs demo.tape
```

上面这段脚本实际渲染出来的效果如下（约 77KB，字体和圆角都非常干净）：

![VHS 录制效果演示](/vhs-demo.gif)

## 常用语法与外观定制

### 1. 输出与窗口设置

| 指令 | 示例 | 说明 |
| --- | --- | --- |
| `Output` | `Output "out/demo.gif"` | 指定输出文件，支持 `.gif`、`.mp4`、`.webm` 等 |
| `Set Shell` | `Set Shell "zsh"` | 指定录制使用的 shell |
| `Set Width` / `Set Height` | `Set Width 1000` | 设置终端画面宽高（像素）；也支持 `Columns` / `Rows` |
| `Set FontFamily` / `Set FontSize` | `Set FontFamily "Fira Code"` | 设置等宽字体与字号 |
| `Set Theme` | `Set Theme "TokyoNight"` | 设置配色主题，支持内置主题名或 JSON 字符串 |
| `Set WindowBar` | `Set WindowBar "Colorful"` | 顶部窗口栏样式：`Colorful`、`ColorfulRight`、`Rings`、`RingsRight` |
| `Set Padding` | `Set Padding 22` | 终端内容区与窗口边缘的内边距（px） |
| `Set Margin` / `Set MarginFill` | `Set Margin 18` | 外围留白与背景色（可填色值如 `#5E5CE6` 或图片路径） |
| `Set BorderRadius` | `Set BorderRadius 10` | 终端窗口圆角（px） |
| `Set TypingSpeed` | `Set TypingSpeed 45ms` | 全局默认打字间隔 |
| `Set Framerate` | `Set Framerate 24` | 录制帧率 |
| `Set PlaybackSpeed` | `Set PlaybackSpeed 1.5` | 整体回放倍速 |
| `Set CursorBlink` | `Set CursorBlink false` | 是否开启光标闪烁（关掉能明显减小静态帧体积） |
| `Set LoopOffset` | `Set LoopOffset 20%` | GIF 循环播放时的起始帧偏移 |

### 2. 输入与按键模拟

- **输入文本**：`Type "git status"`；如果要局部调慢或加快打字速度，可以写成 `Type@120ms "git status"`。
- **常用功能键**：`Enter`、`Space`、`Tab`、`Backspace`、`Delete`、`Escape`。
- **方向与翻页**：`Up`、`Down`、`Left`、`Right`、`PageUp`、`PageDown`、`ScrollUp`、`ScrollDown`，后面都可以跟重复次数，比如 `Down 3`。
- **组合键**：`Ctrl+C`、`Ctrl+R`、`Alt+F` 等。
- **剪贴板**：`Copy "一段很长的文本"` 配合 `Paste`，适合直接贴大段代码而不触发逐字敲击。

### 3. 流程控制与辅助指令

- **`Hide` / `Show`**：录制前置环境准备时非常实用。比如 `cd` 进特定目录、启动测试服务、精简 `PS1` 提示符、`clear` 清屏，全写在 `Hide` 和 `Show` 之间，观众看到的只有干干净净的演示主体。
- **`Wait[+Screen|+Line][@timeout] /正则/`**：等待屏幕上出现匹配内容再往下走。例如 `Wait+Screen@15s /Listening on/`，比死写 `Sleep 5s` 稳得多。
- **`Require <program>`**：运行脚本前检查命令是否在 `$PATH` 中（如 `Require nvim`），缺依赖直接提前报错。
- **`Env KEY "VALUE"`**：给当前录制会话注入环境变量。
- **`Source "base.tape"`**：把多个演示共用的字体、主题、宽高配置抽成公共文件复用。
- **`Screenshot "cover.png"`**：在指定时刻顺手截一张静态 PNG，拿来做文章封面或对比图很方便。

## 几个实用的子命令

除了直接 `vhs xxx.tape`，CLI 还自带几个顺手的小工具：

- **`vhs record`**：不想从零手写 `.tape` 时，可以用 `vhs record > draft.tape`（支持 `-s bash` 指定 shell，录完输入 `exit` 或按 `Ctrl+D` 结束）实时录制一遍操作，再打开生成的 `.tape` 文件删掉失误按键、微调 `Sleep` 即可。
- **`vhs validate *.tape`**：只校验语法不实际渲染，改完脚本先检查一遍，或者放进 CI 做静态检查。
- **`vhs themes`**：列出所有内置主题（v0.12.1 内置了 348 个）。注意它输出在标准错误流，过滤查找时要重定向一下：
  ```bash
  vhs themes 2>&1 | grep -i catppuccin
  ```
- **`vhs -o demo.mp4 demo.tape`**：临时覆盖 `.tape` 里的输出文件名，不用改源文件就能切出 MP4 或其他路径。
- **`vhs publish demo.gif`**：不想把大文件直接塞进仓库时，可以把 GIF 上传到 `vhs.charm.sh` 获取分享链接（录制时加 `-p` 也会提示）。

## 配合 GitHub Actions 自动更新演示图

如果项目命令行参数经常迭代，可以直接用官方 Action [`charmbracelet/vhs-action`](https://github.com/charmbracelet/vhs-action)，在修改 `.tape` 或源码后自动重绘 GIF：

```yaml
name: Update Demo GIF

on:
  push:
    branches: [main]
    paths:
      - "**.tape"

jobs:
  vhs:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: charmbracelet/vhs-action@v2
        with:
          path: "demo.tape"
```

## 常见坑

- **带目录路径的 `Output` / `Screenshot` 要加双引号**。`Output demo.gif` 不加引号能过，但 `Output public/demo.gif` 会把 `/` 当成非法 token 报错，统一写成 `Output "public/demo.gif"` 最省心。
- **用 `Wait` 替代盲目 `Sleep`**。构建或请求耗时受机器负载影响，写死 `Sleep` 要么没等完就敲下一条，要么末尾多出一大段静止空白帧。
- **注意字体是否在本机存在**。`Set FontFamily` 依赖宿主机（或容器）里真实安装好的字体；用到了 Nerd Font 图标的话，记得确认渲染环境也装了对应字体，否则会显示成方块。
- **GIF 体积过大**。如果只需要高清博客/文档配图，可以把 `Width` 控制在 `960~1000`、`Framerate` 设到 `24` 左右，再把 `Set CursorBlink false` 关掉——光标在等待阶段不停闪烁会产生大量差异帧，关掉之后体积通常能瘦一大截。
- **录前先处理好 `PS1`**。默认终端提示符常带着用户名、主机名或很长的工作路径，在 `Hide` 区块里临时简化成 `❯ ` 并清屏，画面可读性会高很多。

## 参考

- [GitHub - charmbracelet/vhs](https://github.com/charmbracelet/vhs)
- [GitHub - charmbracelet/vhs-action](https://github.com/charmbracelet/vhs-action)
