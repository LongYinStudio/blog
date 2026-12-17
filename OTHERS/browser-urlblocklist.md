# 浏览器拦截 bitbrowser:// 等自定义协议请求

> 刷抖音网页版老是触发 `bitbrowser://cc/` 请求？用浏览器策略 `URLBlocklist` 直接从底层拦掉。

## 问题现象

在浏览器里开抖音网页版时，页面经常会去请求 `bitbrowser://cc/`（常见于网页探测本地指纹浏览器或尝试唤起外部协议）。就算本地根本没装比特浏览器，控制台里也老是报错，有的浏览器还会频繁弹外部协议确认框，很烦。

靠普通广告拦截扩展往往拦不住这种自定义协议跳转，最干脆的办法是直接用浏览器自带的策略机制把它拉黑。

## Arch Linux + Edge 的做法

以我在 Arch Linux 上用 Microsoft Edge 为例，策略目录在 `/etc/opt/edge/policies/managed/`（没有就新建一个）：

```bash
sudo mkdir -p /etc/opt/edge/policies/managed
```

在里面新建一个 JSON 文件，文件名随便起（扩展名 `.json` 就行），比如 `blocklist.json`：

```json
{
  "URLBlocklist": [
    "bitbrowser://*"
  ]
}
```

确保文件权限可读（一般默认 `644` 就够了）：

```bash
sudo chmod 644 /etc/opt/edge/policies/managed/blocklist.json
```

写完之后要注意两件事，缺一步都可能以为自己配了但其实没生效：

1. **彻底重启浏览器**：把 Edge 所有窗口和后台进程都关掉再重新打开，不要只关一个标签页。
2. **去 `edge://policy/` 检查**：地址栏打开 `edge://policy/`，确认列表里确实出现了 `URLBlocklist`，值里面包含 `bitbrowser://*`，而且没有报错状态。

如果重启后 `edge://policy/` 里还是空的，点一下页面上的「重新加载策略」，再顺手检查两处：JSON 语法有没有多写尾逗号、文件路径是不是放进了 `managed` 目录里。

::: tip 为什么写成 `bitbrowser://*` 而不是 `bitbrowser://cc/*`
Chromium 系对标准网页协议之外的自定义 scheme 限制比较死，只认 `scheme:*` 或 `scheme://*` 这两种格式。后面带上路径写成 `bitbrowser://cc/*` 反而不生效。如果还想顺手拦掉别的协议，直接往数组里追加就行。
:::

## 不止 Edge：其他浏览器与系统

`URLBlocklist` 是 Chromium 上游自带的企业策略，所以除了 Edge，Chrome、Chromium、Brave 这类浏览器都能直接用，只是各家读的路径不一样。

### 1. Linux（Chromium 系通用）

JSON 文件内容完全不用改，放到对应浏览器的 `managed` 目录下，重启并在对应的 `policy` 页面确认即可：

| 浏览器 | 策略目录 | 检查页面 |
| --- | --- | --- |
| Microsoft Edge | `/etc/opt/edge/policies/managed/` | `edge://policy/` |
| Google Chrome | `/etc/opt/chrome/policies/managed/` | `chrome://policy/` |
| Chromium | `/etc/chromium/policies/managed/` | `chromium://policy/`（或 `chrome://policy/`） |
| Brave | `/etc/brave/policies/managed/` | `brave://policy/` |
| Vivaldi | `/etc/chromium/policies/managed/` | `vivaldi://policy/` |

### 2. Windows

Windows 上不是放 JSON 文件，而是写注册表（管理员权限运行）：

- **Edge**：`HKEY_LOCAL_MACHINE\SOFTWARE\Policies\Microsoft\Edge\URLBlocklist`
- **Chrome**：`HKEY_LOCAL_MACHINE\SOFTWARE\Policies\Google\Chrome\URLBlocklist`
- **Chromium**：`HKEY_LOCAL_MACHINE\SOFTWARE\Policies\Chromium\URLBlocklist`
- **Brave**：`HKEY_LOCAL_MACHINE\SOFTWARE\Policies\BraveSoftware\Brave\URLBlocklist`

在对应的 `URLBlocklist` 项下面新建字符串值（`REG_SZ`），名称依次填 `1`、`2`……，数值数据填 `bitbrowser://*`。配好同样要**重启浏览器**，再到对应的 `edge://policy/` 或 `chrome://policy/` 页面里确认能看到这条规则。

### 3. macOS

macOS 上如果只是用 `defaults write` 写到当前用户配置里，Chromium 系浏览器会把它当成可覆盖的普通偏好，拿来当强制策略容易不认。需要把 `.plist` 放到 `/Library/Managed Preferences/`（比如 `com.microsoft.Edge.plist` 或 `com.google.Chrome.plist`），或者通过描述文件下发：

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>URLBlocklist</key>
  <array>
    <string>bitbrowser://*</string>
  </array>
</dict>
</plist>
```

放好后把文件权限设为 `644`、`root:wheel`，同样重启浏览器去 `edge://policy/` 或 `chrome://policy/` 验证。

### 4. Firefox 怎么办

Firefox 不认 Chromium 的 `URLBlocklist`（它自己的网页过滤策略叫 `WebsiteFilter`，主要管 `http`/`https`/`file`）。如果用 Firefox 也碰上类似外部协议骚扰，最省事的做法是直接在地址栏进 `about:config`：

1. 搜索 `network.protocol-handler.external.bitbrowser`
2. 选 **布尔值（Boolean）** 点加号新建，把值设为 `false`

这样 Firefox 就不会再把 `bitbrowser://` 交给外部程序或弹确认框了。

## 参考

- [Chrome Enterprise Policy - URLBlocklist](https://chromeenterprise.google/policies/#URLBlocklist)
- [Microsoft Edge Browser Policy - URLBlocklist](https://learn.microsoft.com/en-us/deployedge/microsoft-edge-browser-policies/urlblocklist)
