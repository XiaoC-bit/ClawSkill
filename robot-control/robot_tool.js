const net = require("net");
const fs = require("fs");
const path = require("path");

// 固定配置
const HOST = "10.10.11.40";
const PORT = 20022;

// 命令行参数：addressId actionId
const addressId = parseInt(process.argv[2]); // 地址号，如 101
const actionId = parseInt(process.argv[3]);  // 动作号，如 1

// 读取并校验 config.csv
function loadConfig() {
  const csvPath = path.join(__dirname, "config.csv");
  if (!fs.existsSync(csvPath)) {
    throw new Error("config.csv not found at: " + csvPath);
  }

  const lines = fs.readFileSync(csvPath, "utf-8")
    .split("\n")
    .map(l => l.trim())
    .filter(l => l && !l.startsWith("type"));

  const actions = {};
  const addresses = {};

  for (const line of lines) {
    const [type, name, id, description] = line.split(",");
    if (type === "action") {
      actions[parseInt(id)] = { name, description };
    } else if (type === "address") {
      addresses[parseInt(id)] = { name, description };
    }
  }

  return { actions, addresses };
}

function sendToRobot(payload) {
  return new Promise((resolve, reject) => {
    const client = new net.Socket();

    client.setTimeout(5000);

    client.connect(PORT, HOST, () => {
      client.write(JSON.stringify(payload));
    });

    client.on("data", (data) => {
      try {
        const response = JSON.parse(data.toString());
        resolve(response);
      } catch (e) {
        reject(new Error("Invalid JSON response from robot controller"));
      }
      client.destroy();
    });

    client.on("timeout", () => {
      client.destroy();
      reject(new Error(`Connection to ${HOST}:${PORT} timed out`));
    });

    client.on("error", (err) => {
      reject(err);
    });
  });
}

async function main() {
  // 参数校验
  if (isNaN(addressId) || isNaN(actionId)) {
    console.log(JSON.stringify({
      success: false,
      error: "Usage: node robot_tool.js <addressId> <actionId>"
    }));
    process.exit(1);
  }

  // 加载配置
  let config;
  try {
    config = loadConfig();
  } catch (e) {
    console.log(JSON.stringify({ success: false, error: e.message }));
    process.exit(1);
  }

  // 查找地址和动作名称（用于输出提示，不影响发送）
  const addressInfo = config.addresses[addressId];
  const actionInfo = config.actions[actionId];

  if (!addressInfo) {
    console.log(JSON.stringify({
      success: false,
      error: `Address ID ${addressId} not found in config.csv`
    }));
    process.exit(1);
  }

  if (!actionInfo) {
    console.log(JSON.stringify({
      success: false,
      error: `Action ID ${actionId} not found in config.csv`
    }));
    process.exit(1);
  }

  // 构造发送给机器人的 payload
  const payload = {
    Command: "RobotAction",
    DeviceName: "Main_Robot",
    DeviceType: "Robot",
    Address: addressId,
    Action: actionId,
    Timeout: "10"
  };

  try {
    const result = await sendToRobot(payload);

    const success = result.RobotAction_Ret === "0" || result.success === true;

    console.log(JSON.stringify({
      success,
      address: { id: addressId, name: addressInfo.name },
      action: { id: actionId, name: actionInfo.name },
      raw: result
    }));
  } catch (e) {
    console.log(JSON.stringify({
      success: false,
      error: e.message,
      address: { id: addressId, name: addressInfo.name },
      action: { id: actionId, name: actionInfo.name }
    }));
  }
}

main();