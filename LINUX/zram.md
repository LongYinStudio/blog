# Swapfile 与 Zram 的选择与配置

> Linux 下扩充可用交换空间主要有两种常见方案：基于磁盘的 `swapfile` 和基于内存压缩的 `zram`。本文对比两者的适用场景、常见误区，并整理主流发行版与服务器环境下的配置方法。

## 一、核心原理与区别

- **Zram**：在物理内存中划出一块经过实时压缩的块设备作为 swap。换出的内存页先压缩再存回内存，压缩比通常在 `2:1` ~ `3:1` 左右（例如 1 GB 数据压缩后大约只占 350 MB ~ 500 MB 物理内存）。
- **Swapfile**：在磁盘文件系统上创建一个交换文件，内存紧张时把不活跃的内存页写入磁盘。

| 对比维度 | Zram（内存压缩交换） | Swapfile（磁盘交换文件） |
| --- | --- | --- |
| 存储介质 | 物理内存（压缩存储） | 磁盘空间 |
| 读写延迟 | 内存级（微秒级，几乎无卡顿） | 磁盘级（远慢于内存，云盘还会受 IOPS 限制） |
| 磁盘写入 / 磨损 | 无额外磁盘写入 | 频繁换页时会产生额外写入 |
| 容量上限 | 受物理内存与压缩比限制 | 受磁盘剩余空间限制 |
| 休眠（Hibernate） | **不支持**（断电后内存数据丢失） | **支持**（需配合内核 `resume` 参数） |
| CPU 开销 | 有轻量加解压计算开销 | 几乎无 CPU 压缩开销 |

### 常见误区

很多人会认为「`zram` 占用物理内存，只适合大内存机器；`swapfile` 占用磁盘，才适合小内存机器」。实际上并非如此：

- **小内存设备 / 低配 VPS（1 GB ~ 8 GB）同样适合 `zram`**：小内存机器最容易频繁触发换页，如果直接写磁盘（尤其是普通 SSD 或限速云盘），系统很容易卡死；`zram` 用少量 CPU 算力换取内存级的读写速度，还能通过压缩变相多出可用内存。
- **大内存机器（16 GB / 32 GB 及以上）用 `zram` 也很合适**：日常几乎不占空间，突发内存吃紧时能无感兜底，也不会磨损磁盘。

## 二、如何抉择

可以根据设备类型和业务场景来选：

1. **只用 Zram**
   - **适用**：绝大多数桌面端、开发机，以及内存有一定余量、不希望频繁读写云盘的服务器。
   - **前提**：不需要系统休眠（Suspend-to-Disk），且工作负载不会长期远超物理内存上限。
2. **使用 Swapfile**
   - **适用**：需要**休眠（Hibernate）**的笔记本；不支持 `zram` 内核模块的容器/精简云主机；或者极小内存（如 512 MB / 1 GB）且运行编译、数据库等重负载任务的服务器（宁可降速也要兜底防 OOM）。
3. **Zram + Swapfile 组合（推荐内存吃紧的服务器）**
   - 给 `zram` 设置更高优先级（例如 `100`），`swapfile` 保持较低优先级（例如 `-2`）。
   - 系统会优先把冷数据压进高速的 `zram`，只有 `zram` 也装不下时才溢出到磁盘 `swapfile`，兼顾响应速度与容错上限。

## 三、配置 Zram（通用方案：systemd-zram-generator）

目前主流 Linux 发行版基本都已支持 `zram-generator`，通过同一份 `/etc/systemd/zram-generator.conf` 配置即可在开机时自动创建 `/dev/zram0`，无需手动写 systemd 服务或改 `/etc/fstab`。

### 1. 检查内核模块（云服务器建议先检查）

部分云厂商的精简内核或非完整虚拟化环境可能未自带 `zram` 模块，配置前可以先确认一下：

```bash
sudo modprobe zram
```

如果提示找不到模块（例如部分 Ubuntu 云镜像），可安装对应内核的扩展模块包（Ubuntu 常见为 `linux-modules-extra-$(uname -r)`）；若宿主机直接禁止加载内核模块（如部分 LXC/OpenVZ 容器），则只能改用 `swapfile` 或由宿主机分配。

### 2. 安装 zram-generator

::: code-group

```bash [Arch Linux]
sudo pacman -S zram-generator
```

```bash [Ubuntu / Debian]
sudo apt update
sudo apt install systemd-zram-generator
```

```bash [Fedora / RHEL / Rocky]
# Fedora 默认已自带 zram-generator 并开箱启用
# RHEL / Rocky / AlmaLinux 需先启用 EPEL 源后安装
sudo dnf install zram-generator
```

:::

::: tip 较老版本 Ubuntu / Debian 的替代方案
如果系统仓库里没有 `systemd-zram-generator`（如较老的 LTS 版本），可以安装 `zram-tools`：

```bash
sudo apt install zram-tools
```

然后编辑 `/etc/default/zramswap`（调整 `ALGO` 和 `PERCENT`），再执行 `sudo systemctl restart zramswap` 即可。
:::

### 3. 编写配置文件

编辑 `/etc/systemd/zram-generator.conf`（Fedora 如需覆盖默认配置也是写这个路径）：

```ini
[zram0]
# 容量设置示例：
# 桌面 / 大内存：取「物理内存一半」与「16 GiB」的较小值
zram-size = min(ram / 2, 16384)

# 低配服务器（如 1G/2G/4G）：也可以直接设成与物理内存等大（ram）或 min(ram, 8192)
# zram-size = min(ram, 8192)

# 压缩算法：zstd 压缩比高；CPU 较弱的老机器或低配单核 VPS 可改用 lz4 / lzo-rle
compression-algorithm = zstd
```

::: tip 关于 zram-size 的说明
`zram-size` 设置的是 zram 虚拟块设备的**未压缩逻辑容量上限**，并不会在开机时立即占满对应大小的物理内存。没有换页发生时，它几乎不占物理内存；有数据换入时才按压缩后的大小动态占用。
:::

### 4. 启动并验证

`systemd-zram-setup@.service` 属于 generator 动态生成的 `static` 单元，配置好后会自动随 `swap.target` 开机启动，不需要执行 `systemctl enable`。首次配置后执行：

```bash
sudo systemctl daemon-reload
sudo systemctl start systemd-zram-setup@zram0.service
```

查看状态：

```bash
swapon --show
zramctl
```

`zramctl` 输出中几个关键字段的含义：

- `DISKSIZE`：zram 设备的未压缩逻辑容量上限。
- `DATA`：当前已换入的原始数据大小。
- `COMPR`：压缩后的数据大小。
- `TOTAL`：实际占用的物理内存总量（包含元数据）。

### 5. 可选：内核参数调优

如果只使用 `zram`（没有磁盘 swap），换页全程在内存中完成，可以适当调高 `swappiness` 并关闭预读（创建 `/etc/sysctl.d/99-vm-zram-parameters.conf`）：

```ini
vm.swappiness = 180
vm.page-cluster = 0
```

使其立即生效：

```bash
sudo sysctl --system
```

::: warning 注意
如果服务器同时启用了 `zram + swapfile`，不建议把 `vm.swappiness` 设得过高（如 `180`），以免 `zram` 满后过于积极地把页刷向磁盘。混用时保持默认值（`60`）或微调至 `100` 左右，并依赖 `zram` 更高的 `PRIO` 即可。
:::

## 四、Swapfile 的创建与清理

### 1. 创建并启用 Swapfile

如果已存在 `/swapfile`，直接执行 `sudo swapon /swapfile` 即可启用；新建流程如下（以 4G 或 8G 为例，按需调整大小）：

```bash
# 1. 创建交换文件
# ext4 可直接用 fallocate（速度极快）；XFS 或对连续块敏感的环境建议改用 dd；Btrfs 请用 btrfs filesystem mkswapfile
sudo fallocate -l 8G /swapfile
# sudo dd if=/dev/zero of=/swapfile bs=1M count=8192 status=progress

# 2. 设置严格权限（仅 root 可读写）
sudo chmod 600 /swapfile

# 3. 格式化为 swap 格式
sudo mkswap /swapfile

# 4. 立即启用（如与 zram 混用，zram 默认优先级为 100，swapfile 默认负优先级，无需额外指定）
sudo swapon /swapfile

# 5. 配置开机自动挂载
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab

# 6. 验证
swapon --show
```

### 2. 停用并删除 Swapfile

如果决定改为纯 `zram` 方案，可以按以下顺序安全移除原有 `/swapfile`：

```bash
# 1. 停用 swapfile（已有数据会迁回内存或 zram，耗时取决于当前已用大小）
sudo swapoff /swapfile

# 2. 从 /etc/fstab 中删除或注释 /swapfile 对应行，避免下次开机报错
# /swapfile none swap sw 0 0

# 3. 删除文件释放磁盘空间
sudo rm /swapfile

# 4. 确认当前生效的 swap 设备
swapon --show
```

## 参考

- [Arch Wiki - Zram](https://wiki.archlinux.org/title/Zram)
- [Arch Wiki - Swap](https://wiki.archlinux.org/title/Swap)
- [Fedora Docs - Swap on ZRAM](https://fedoraproject.org/wiki/Changes/SwapOnZRAM)
