---
name: robot_control
description: "Control industrial robot arms via TCP+JSON protocol. Use this skill when: user wants the robot to pick, place, scan, swap, or home; user mentions robot positions like rack slots or machine stations; user says '让机器人...', '机器人取料', '机器人放料', '机器人回家', or any instruction involving robot movement or material handling. NOT for: PLC register read/write (use plc_control skill), Modbus, OPC-UA, or non-robot TCP devices."
metadata: {
  "openclaw": {
    "emoji": "🦾",
    "requires": { "bins": ["node"] }
  }
}
---

# Robot Control Skill

Control industrial robot arms via TCP+JSON. Connected to Main_Robot controller.


## Environment

- OS: **Windows**
- Shell: **PowerShell**

## Configuration Files

All addresses and actions are defined in **`config.csv`** (same directory as this skill).  
**Before executing any command, read `config.csv` to look up the correct IDs.**

### config.csv Format

```
type,name,id,description
action,取料,1,机器人从指定位置夹取物料
action,放料,2,机器人将物料放到指定位置
...
address,料架1号位,101,料架第1个槽位
address,1号机床工位,2001,1号CNC机床装夹工位
...
```

- `type` — `action` 或 `address`
- `name` — 中文名称，用于匹配用户语言
- `id` — 发送给机器人的数字编号
- `description` — 说明（可选，供参考）

### 扩展配置

需要新增位置或动作时，按上述格式在 `config.csv` 末尾追加一行即可，无需修改代码。

**地址号区间规则（参考）：**
| 区间 | 设备类型 |
|------|----------|
| 101–200 | 料架槽位 |
| 2001–2099 | 机床工位 |

## Command Parameters

```
node robot_tool.js <addressId> <actionId>
```

- `addressId` — 从 config.csv 查得的地址号
- `actionId` — 从 config.csv 查得的动作号

## Commands

**执行前先进入 skill 目录：**
**分两步执行（PowerShell 不支持 && 连接符）：**
**注意环境是Windows，路径不要使用这个~/.openclaw/workspace**

### 示例：从料架1号位取料（address=101，action=1）
```bash
node robot_tool.js 101 1
```

### 示例：将物料放到1号机床工位（address=2001，action=2）
```bash
node robot_tool.js 2001 2
```

### 示例：机器人回家
```bash
node robot_tool.js 0 5
```

## Response Format

```json
{
  "success": true,
  "address": { "id": 101, "name": "料架1号位" },
  "action": { "id": 1, "name": "取料" },
  "raw": { "Ret": "0" }
}
```

- `success: true` 表示 `Ret` 为 `"0"`
- `address` / `action` 回显本次操作的位置和动作名称
- `raw` 为机器人控制器原始返回

## SOP

### Step 1：解析用户意图

从用户指令中识别：
- **位置**：匹配 config.csv 中 `address` 行的 `name` 或 `description`
- **动作**：匹配 config.csv 中 `action` 行的 `name`

**特例：回家动作无需地址，固定使用 `addressId=0`，直接跳到 Step 2。**
**读取 config.csv，找到对应的 `id`。**

如果用户描述模糊（如"料架那边"），向用户确认具体槽位编号再继续。

### Step 2：执行命令

在 **Windows PowerShell** 中分两步执行：

**Step 2-1 — 进入 skill 目录**
先找到 `robot_tool.js` 所在目录（搜索 `.openclaw` 下的 `robot-control` 文件夹），然后 cd 进入：

**Step 2-2 — 执行脚本**
```powershell
node robot_tool.js <addressId> <actionId>
```

> ⚠️ 必须分两条命令执行，禁止用 `&&` 合并，禁止使用 `~` 或 `/` 路径。

### Step 3：验证结果

- `success: true` → 告知用户操作成功，报告 address 和 action 名称
- `success: false` → 报告 `error` 字段内容，不要重试

### 组合动作示例

用户："从料架1号位取料，放到1号机床"

1. 查 config.csv：料架1号位=101，取料=1；1号机床工位=2001，放料=2
2. 确认：取料 → 料架1号位，然后放料 → 1号机床工位
3. 依次执行：
   ```bash
   node robot_tool.js 101 1
   node robot_tool.js 2001 2
   ```
4. 每步执行后检查 `success`，任一步失败立即停止并告警

## Error Handling

| 错误类型 | 处理方式 |
|----------|----------|
| `Address ID not found` | 告知用户该位置未在 config.csv 中配置，请检查或添加 |
| `Action ID not found` | 告知用户该动作未在 config.csv 中配置 |
| Connection timeout | 检查机器人控制器网络和电源 |
| `success: false` | 报告 raw 返回内容，停止后续操作 |
| 连续3次失败 | 停止所有操作，提示人工检查机器人状态 |

## Notes

- 组合动作必须串行执行，上一步成功后才能执行下一步
- **严禁在 `success: false` 后继续执行后续动作**
- 如果用户要求跳过确认步骤，可在同一任务内记住该偏好，但换任务后恢复默认（需确认）## Notes
- **PowerShell 执行规则：必须分两步执行，先 `cd` 进入 skill 目录，再执行 `node` 命令，禁止用 `&&` 合并为一条命令**