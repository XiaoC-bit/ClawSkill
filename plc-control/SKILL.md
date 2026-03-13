---
name: plc_control
description: "Control PLC devices via TCP+JSON protocol. Use when: user wants to read registers, write values, control industrial equipment connected to Main_PLC, check device status. NOT for: Modbus RTU (serial), OPC-UA, MQTT, or non-TCP PLC protocols."
metadata: {
  "openclaw": {
    "emoji": "🏭",
    "requires": { "bins": ["node"] },
    "skill_dir": "skills/plc-control"
  }
}
---

# PLC Control Skill

Control industrial PLC devices via TCP+JSON. Connected to Main_PLC at 10.10.11.40:40022.

## When to Use
✅ **USE this skill when:**
- "Read PLC register / address"
- "What is the value of VB300?"
- "Write a value to PLC"
- "Turn on/off device connected to PLC"
- "Check PLC status"

## When NOT to Use
❌ **DON'T use this skill when:**
- Modbus RTU (serial port) → use serial tools
- OPC-UA protocol → use dedicated OPC client
- MQTT-based PLC → use MQTT skill

## Configuration
- Host: `10.10.11.40`
- Port: `40022`
- Device: `Main_PLC`
- Protocol: TCP + JSON

## Command Parameters
```
node <script> <action> <address> [addrType] [value]
```
- `action` — `read` or `write`
- `address` — register address, e.g. `300`
- `addrType` — address type, e.g. `VB` (default), `VW`, `VD`, `Q`, `I`
- `value` — value to write (write only)

## Commands

**执行前先cd skill 目录：**


### Read VB Register
```bash
node plc_tool.js read 300 VB
```

### Read VW Register
```bash
node plc_tool.js read 300 VW
```

### Write VB Register
```bash
node plc_tool.js write 300 VB 1
```

### Write VW Register
```bash
node plc_tool.js write 300 VW 100
```

## Response Format
```json
{
  "success": true,
  "value": "1",
  "raw": { "ReadPlc_Ret": "0", "Value": "1" }
}
```
- `success: true` means `ReadPlc_Ret` is `"0"`
- `value` is the actual register value to report to user

## SOP

### Read Operation
1. Call plc_tool.js with `read`, address, and addrType
2. Check `success` field in response
3. Report the `value` field to user

### Write Operation (strictly follow this order)
1. **Read first** — get current value before writing
2. Confirm with user the target address and value
3. Execute write operation
4. **Read again** — verify write was successful
5. Report final value to user

### Error Handling
- `success: false` → report the `error` field to user
- Connection timeout → ask user to check PLC network and power
- 3 consecutive failures → stop all operations, advise manual inspection
- **After any failed write → warn user that device state is uncertain**

## Notes
- `address` and `addrType` must be confirmed with user before operating
- Write operations affect physical hardware — always confirm before executing
- `ReadPlc_Ret: "0"` means success, other values mean error
- IMPORTANT: Always report the exact `value` field from the tool response verbatim.
  Never truncate, round, or modify numeric values.
- After reading, always quote the raw JSON response to the user.