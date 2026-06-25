import { SerialPort } from "serialport";
import { ReadlineParser } from "@serialport/parser-readline";

// Auto detect Arduino port
const ports = await SerialPort.list();

const arduinoPort = ports.find(port =>
  port.path.includes("usbmodem") ||
  port.path.includes("usbserial")
);

if (!arduinoPort) {
  console.log("Arduino not detected");
  process.exit();
}

console.log("Arduino Found At:", arduinoPort.path);

// Connect serial port
const port = new SerialPort({
  path: arduinoPort.path,
  baudRate: 9600,
});

// Read serial line-by-line
const parser = port.pipe(
  new ReadlineParser({
    delimiter: "\n",
  })
);

// Live sensor data object
let sensorData = {
  temperature: 0,
  humidity: 0,
  rain: "NO",
  aqi: 0,
};

// Receive Arduino data
parser.on("data", (line) => {

  try {

    console.log("RAW:", line);

    const values = line.trim().split(",");

    if (values.length === 4) {

      sensorData.temperature =
        parseFloat(values[0]);

      sensorData.humidity =
        parseFloat(values[1]);

      sensorData.rain =
        values[2] === "0"
          ? "YES"
          : "NO";

      sensorData.aqi =
        parseInt(values[3]);

      console.log("LIVE SENSOR DATA:");
      console.log(sensorData);
    }

  } catch (err) {

    console.log("Serial Parse Error:", err);
  }
});

// Connection success
port.on("open", () => {
  console.log("Arduino Serial Connected");
});

// Connection errors
port.on("error", (err) => {
  console.log("Serial Port Error:", err.message);
});

export default sensorData;