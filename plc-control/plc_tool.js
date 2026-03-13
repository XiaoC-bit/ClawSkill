const net = require("net");

// 固定配置
const HOST = "10.10.11.40";
const PORT = 20022;

// 命令行参数：action address type [value]
const action = process.argv[2];  // read 或 write
const address = process.argv[3]; // 地址，如 300
const addrType = process.argv[4] || "VB"; // 地址类型，默认 VB
const value = process.argv[5];   // 写入值，仅 write 时需要

function sendToPLC(payload) {
  return new Promise((resolve, reject) => {
    const client = new net.Socket();

    client.setTimeout(3000);

    client.connect(PORT, HOST, () => {
      client.write(JSON.stringify(payload));
    });

    client.on("data", (data) => {
      try {
        const response = JSON.parse(data.toString());
        resolve(response);
      } catch (e) {
        reject(new Error("Invalid JSON response from PLC"));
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
  let payload;

  if (action === "read") {
    payload = {
      Addr: address,
      AddrType: "VB",
      Bit: "0",
      Command: "ReadPlc",
      DeviceName: "Main_PLC",
      DeviceType: "Plc",
      Size: 1,
      Timeout: "5"
    };
  } else if (action === "write") {
    payload = {
      Addr: address,
      AddrType: addrType,
      Bit: "0",
      Command: "WritePlc",
      DeviceName: "Main_PLC",
      DeviceType: "Plc",
      Size: 1,
      Timeout: "5",
      Value: value
    };
  } else {
    console.log(JSON.stringify({ success: false, error: `Unknown action: ${action}` }));
    process.exit(1);
  }

  try {
    const result = await sendToPLC(payload);
    // 统一输出格式，方便 LLM 解析
    if (result.ReadPlc_Ret !== undefined) {
      console.log(JSON.stringify({
        success: result.ReadPlc_Ret === "0",
        value: result.Value,
        raw: result
      }));
    } else {
      console.log(JSON.stringify({ success: true, raw: result }));
    }
  } catch (e) {
    console.log(JSON.stringify({ success: false, error: e.message }));
  }
}

main();