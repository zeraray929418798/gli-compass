# GLI COMPASS · 全球流动性日频坐标

保留三张图：

1. **GLI-S / GLI-M**
2. **GLI-S vs TQQQ**
3. **四象限**

日频更新，GitHub Actions 自动部署。

![总览](preview.png)

## 页面

- `site/index.html`
- 三张主图
- 时间选项：1/2/3/5/8/10 年 + 全部
- 鼠标滚轮缩放
- TQQQ 相关性徽标
- 方法与数据边界

## 指数口径

五模块权重：

| 模块 | 权重 | 日频代理 |
| --- | ---: | --- |
| 政策与久期 | 25% | 3M 美债利率（反向）、10Y 美债利率（反向）、TLT |
| 美元流动性 | 25% | 美元指数（反向）、UUP（反向） |
| 银行信用 | 20% | HYG/LQD、KRE/SPY |
| 跨境资金 | 15% | EEM/SPY、美元指数（反向） |
| 融资条件 | 15% | VIX（反向）、MOVE（反向）、HYG |

```text
GLI-S = 50 + 10 × Σ wᵢ·Zᵢ
```

每个代理先做 5 年滚动 Z-Score（±3 截断）。

```text
GLI-M = 0.5×Z(Δ3M GLI-S) + 0.3×Z(Δ1M GLI-S) + 0.2×Z(Δ6M GLI-S)
```

再映射到 0–100。

## TQQQ 对比

- 两条线都做 Z-Score 标准化（均值 0 / 标准差 1）
- 日相关、月相关、当前 60 日相关
- TQQQ = 3 倍做多纳指100

## 四象限

- 横轴 GLI-S，纵轴 GLI-M
- 以 50 为分界
- 近 2 年轨迹 + 当前点
- 当前状态：**低位收缩**

## 时间范围

GLI 和 TQQQ 两张图支持：

- **1年 / 2年 / 3年 / 5年 / 8年 / 10年 / 全部**
- **鼠标滚轮**：向上滚缩短时间窗，向下滚拉长时间窗

## 当前读数（2026-11-24）

| 指标 | 读数 |
| --- | ---: |
| GLI-S | **44.0 / 100** |
| GLI-M | **34.8 / 100** |
| 状态 | **流动性紧缩** |
| 1M 变化 | -2.6 |
| 3M 变化 | -7.4 |
| 四象限 | **低位收缩** |

TQQQ 相关性：

| 相关性 | 读数 |
| --- | ---: |
| 日相关 | **0.39** |
| 月相关 | **0.46** |
| 当前 60 日 | **0.54** |

## 快速开始

```bash
cd gli-compass
pip install -r requirements.txt
python scripts/update_data.py
python serve.py
# http://127.0.0.1:8767
```

如果 Yahoo 在当前网络返回 403：

```bash
python scripts/patch_tqqq.py
```

用 Nasdaq 的 TQQQ 日线补齐对比数据。

## 自动更新

工作流：[.github/workflows/update-and-deploy.yml](.github/workflows/update-and-deploy.yml)

```yaml
cron: "30 23 * * *"
```

- UTC 每天 23:30
- 对应 **北京时间每天 07:30**
- 自动拉取数据
- 重建 GLI-S / GLI-M / TQQQ / 四象限
- 自动部署 GitHub Pages

## GitHub Pages

仓库建议名：`gli-compass`

```text
https://zeraray929418798.github.io/gli-compass/
```

设置：**Settings → Pages → Source = GitHub Actions**，然后手动运行一次 **Actions → Update GLI data and deploy → Run workflow**。

## 目录

```text
gli-compass/
├─ .github/workflows/update-and-deploy.yml
├─ site/
│  ├─ index.html
│  ├─ styles.css
│  ├─ app.js
│  ├─ data/gli.js
│  ├─ data/gli.json
│  └─ assets/chart.umd.min.js
├─ scripts/update_data.py
├─ scripts/patch_tqqq.py
├─ data/raw/
├─ serve.py
└─ README.md
```

## 数据来源

- [Yahoo Finance](https://finance.yahoo.com/)：S&P 500、黄金、DXY、10Y、VIX、MOVE、3M、TLT、HYG、LQD、KRE、SPY、EEM、UUP
- [Nasdaq TQQQ](https://www.nasdaq.com/market-activity/etf/tqqq/historical)：TQQQ 日线
- 日频、共同交易日对齐

## 边界

GLI-Market 是市场代理，不是央行资产负债表完整核算。GLI-S 当前快照从 2015-04 开始，GLI-M 从 2020-11 开始，未覆盖 2008 年金融危机。TQQQ 是 3 倍杠杆 ETF，存在每日再平衡与波动衰减。相关性不是因果，不构成投资建议。
