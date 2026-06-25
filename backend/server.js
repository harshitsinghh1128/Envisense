import express from "express";
import cors from "cors";
import { exec } from "child_process";

import sensorData from "./serialReader.js";

const app = express();
let environmentalData = {
    temperature: 0,
    humidity: 0,
    pollution: 0,
    raining: false,
    rainPrediction: 0
};

app.use(cors());
app.use(express.json());

const PORT = 8000;

// Root route
app.get("/", (req, res) => {
    res.send("Environmental Backend Running");
});

// LIVE SENSOR API
app.get("/api/environment", (req, res) => {

    const temperature = sensorData.temperature;
    const humidity = sensorData.humidity;
    const pollution = sensorData.aqi;

    exec(
        `cd ../ai-model && source venv/bin/activate && python3 predict.py ${temperature} ${humidity} ${pollution}`,
        (error, stdout, stderr) => {

            if (error) {
                console.log("AI ERROR:", error);

                return res.status(500).json({
                    error: "Prediction failed",
                });
            }

            const output = stdout.trim();

            const [prediction, probability] = output.trim().split(",");

            environmentalData.rainPrediction =
                Math.round(Number(probability));

            environmentalData.raining =
                prediction === "1";

            res.json({
                temperature,
                humidity,

                pollution,

                raining:
                    sensorData.rain === "YES",

                rainPrediction:
                    Number(probability),
            });
        }
    );
});

// RAW LIVE DATA
app.get("/api/live-data", (req, res) => {

    res.json({
        temperature: sensorData.temperature,

        humidity: sensorData.humidity,

        pollution: sensorData.aqi,

        raining:
            sensorData.rain === "YES",

        rainPrediction: 0,
    });
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});