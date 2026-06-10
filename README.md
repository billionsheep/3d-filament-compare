# 3d-filament-compare

3D 打印耗材对比助手。项目是纯静态 Web 工具，数据文件随代码提交，不依赖后端、数据库、登录或外部 API。用户 clone 后可以直接打开页面，根据用途和打印机能力筛选 PLA、PETG、ASA、TPU、尼龙、PC、碳纤填充材料等耗材。

## 功能

- 按用途筛选：新手、功能件、户外、耐热、柔性、高强度、低气味。
- 按设备条件筛选：是否无封箱、喷嘴最高温度、热床最高温度。
- 展示材料推荐理由和不推荐原因。
- 选择 2-4 种材料横向对比温度、封箱、强度、韧性、耐热、价格区间和使用场景。
- 数据文件可审阅、可扩展，适合后续接入 OSH 平台工具页。

## 快速开始

直接打开：

```bash
open index.html
```

或启动本地静态服务：

```bash
npm run serve
```

然后访问：

```text
http://localhost:5174
```

验证数据和核心规则：

```bash
npm run verify
```

## 数据字段

核心数据位于 `data/filaments.json`。为了支持直接用 `file://` 打开页面，`src/filaments.js` 保留同一份浏览器可读数据；修改数据后需要保持两处同步，并运行 `npm run verify`。

主要字段：

| 字段 | 含义 |
| --- | --- |
| `id` | 稳定标识 |
| `name` | 材料名称 |
| `aliases` | 常见别名 |
| `nozzleTempC` | 喷嘴温度范围 |
| `bedTempC` | 热床温度范围 |
| `requiresEnclosure` | 是否建议封箱 |
| `abrasive` | 是否磨蚀喷嘴 |
| `difficulty` | 打印难度，1-5 |
| `strength` | 强度，1-5 |
| `toughness` | 韧性，1-5 |
| `heatResistance` | 耐热，1-5 |
| `uvResistance` | 户外/UV 表现，1-5 |
| `flexibility` | 柔性，1-5 |
| `odorLevel` | 气味等级，1-5 |
| `moistureSensitivity` | 吸湿敏感度，1-5 |
| `priceBandCnyPerKg` | 人工维护的人民币/kg 价格区间 |
| `bestFor` | 推荐用途 |
| `avoidFor` | 不推荐场景 |
| `notes` | 说明 |
| `sources` | 数据参考来源 |

## 数据来源说明

第一版数据人工整理自厂商和材料指南，并结合常见 FDM 打印经验做了等级化表达。价格区间是人工维护的参考范围，不做实时电商比价，不构成购买承诺。

参考资料：

- [Prusa Filament Material Guide](https://help.prusa3d.com/filament-material-guide)
- [UltiMaker Filament Guide](https://ultimaker.com/learn/3d-printer-filament-types-and-uses-a-comprehensive-guide/)
- [Bambu Lab Filament Guide](https://bambulab.com/en/filament-guide)

## 后续接入 OSH 平台

独立项目稳定后，可在 `osh-frontend` 新增站内工具组件：

- 组件路径：`components/Tool/runtime/filament/compare.vue`
- 路由 key：`/filament/compare`
- 工具名：`3D 打印耗材对比助手`
- GitHub：`https://github.com/billionsheep/3d-filament-compare`
- 类型：`FREE`
- 标签：`3D打印`、`耗材`、`选型工具`

## 持续推进方向

- 补充更多品牌材料和工程材料，例如 PCTG、HIPS、PP、PPS、PEEK。
- 将数据同步过程自动化，避免 `data/filaments.json` 与 `src/filaments.js` 手工同步。
- 增加导出 CSV、收藏对比方案、喷嘴/热床能力预设。
- 接入 OSH 平台工具页，作为在线计算器并列工具。
