import express from "express";
import Reading from "../models/Reading.js";
import Sensor from "../models/Sensor.js";
import protectRoute from "../middlewares/auth.middleware.js";

const router = express.Router();

router.get("/me/:sensorId", protectRoute, async (req, res) => {
  try {
    const { sensorId } = req.params;
    const { date } = req.query;

    const sensor = await Sensor.findOne({ 
      _id: sensorId, 
      user: req.user._id 
    });

    if (!sensor) {
      return res.status(404).json({ 
        error: "Sensor não encontrado ou não pertence ao usuário" 
      });
    }

    const filter = { user: req.user._id, sensor: sensorId };

    if (date) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return res
          .status(400)
          .json({ error: "Data inválida, use formato YYYY-MM-DD" });
      }

      const [year, month, day] = date.split('-').map(Number);
      
      const startOfDay = new Date(year, month - 1, day, 0, 0, 0, 0);
      const endOfDay = new Date(year, month - 1, day, 23, 59, 59, 999);

      console.log(`Buscando leituras entre: ${startOfDay} e ${endOfDay}`);
      
      filter.onCreated = { $gte: startOfDay, $lte: endOfDay };
    }

    const readings = await Reading.find(filter).sort({
      onCreated: -1,
      hour: -1,
    });

    if (!readings.length) {
      return res.status(404).json({ 
        message: "Nenhuma leitura encontrada para este sensor",
        sensor: {
          id: sensor._id,
          name: sensor.name,
          location: sensor.location,
          plantationType: sensor.plantationType,
          icon: sensor.icon
        }
      });
    }

    res.json({
      message: "Relatório gerado com sucesso",
      sensor: {
        id: sensor._id,
        name: sensor.name,
        location: sensor.location,
        plantationType: sensor.plantationType,
        icon: sensor.icon,
        createdAt: sensor.createdAt,
        updatedAt: sensor.updatedAt
      },
      readings: readings,
      totalReadings: readings.length
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/me", protectRoute, async (req, res) => {
  try {
    const { date } = req.query;

    const sensors = await Sensor.find({ user: req.user._id });

    if (!sensors.length) {
      return res.status(404).json({ 
        message: "Nenhum sensor encontrado para este usuário" 
      });
    }

    const filter = { user: req.user._id };

    if (date) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return res
          .status(400)
          .json({ error: "Data inválida, use formato YYYY-MM-DD" });
      }

      const [year, month, day] = date.split('-').map(Number);
      
      const startOfDay = new Date(year, month - 1, day, 0, 0, 0, 0);
      const endOfDay = new Date(year, month - 1, day, 23, 59, 59, 999);

      console.log(`Buscando leituras entre: ${startOfDay} e ${endOfDay}`);

      filter.onCreated = { $gte: startOfDay, $lte: endOfDay };
    }

    const reportsData = await Promise.all(
      sensors.map(async (sensor) => {
        const sensorReadings = await Reading.find({
          ...filter,
          sensor: sensor._id
        }).sort({ onCreated: -1, hour: -1 });

        return {
          sensor: {
            id: sensor._id,
            name: sensor.name,
            location: sensor.location,
            plantationType: sensor.plantationType,
            icon: sensor.icon,
            createdAt: sensor.createdAt,
            updatedAt: sensor.updatedAt
          },
          readings: sensorReadings,
          totalReadings: sensorReadings.length,
          lastReading: sensorReadings.length > 0 ? sensorReadings[0] : null
        };
      })
    );

    const totalReadings = reportsData.reduce((sum, report) => sum + report.totalReadings, 0);
    const sensorsWithReadings = reportsData.filter(report => report.totalReadings > 0).length;

    res.json({
      message: "Relatório geral gerado com sucesso",
      summary: {
        totalSensors: sensors.length,
        sensorsWithReadings: sensorsWithReadings,
        totalReadings: totalReadings,
        date: date || "Todas as datas"
      },
      reports: reportsData
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/summary/me", protectRoute, async (req, res) => {
  try {
    const { date } = req.query;

    const filter = { user: req.user._id };

    if (date) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return res
          .status(400)
          .json({ error: "Data inválida, use formato YYYY-MM-DD" });
      }

      const [year, month, day] = date.split('-').map(Number);
      
      const startOfDay = new Date(year, month - 1, day, 0, 0, 0, 0);
      const endOfDay = new Date(year, month - 1, day, 23, 59, 59, 999);

      filter.onCreated = { $gte: startOfDay, $lte: endOfDay };
    }

    const sensorStats = await Reading.aggregate([
      { $match: filter },
      {
        $lookup: {
          from: "sensors",
          localField: "sensor",
          foreignField: "_id",
          as: "sensorInfo"
        }
      },
      { $unwind: "$sensorInfo" },
      {
        $group: {
          _id: "$sensor",
          sensorName: { $first: "$sensorInfo.name" },
          plantationType: { $first: "$sensorInfo.plantationType" },
          location: { $first: "$sensorInfo.location" },
          icon: { $first: "$sensorInfo.icon" },
          totalReadings: { $sum: 1 },
          avgTemperature: { $avg: "$statistics.temperature" },
          avgHumidity: { $avg: "$statistics.humidity" },
          avgAcidity: { $avg: "$statistics.acidity" },
          avgNitrogen: { $avg: "$statistics.nitrogen" },
          avgPhosphorus: { $avg: "$statistics.phosphorus" },
          avgPotassium: { $avg: "$statistics.potassium" },
          maxTemperature: { $max: "$statistics.temperature" },
          minTemperature: { $min: "$statistics.temperature" },
          maxHumidity: { $max: "$statistics.humidity" },
          minHumidity: { $min: "$statistics.humidity" },
          lastReading: { $max: "$onCreated" },
          firstReading: { $min: "$onCreated" }
        }
      },
      { $sort: { totalReadings: -1 } }
    ]);

    if (!sensorStats.length) {
      return res.status(404).json({ 
        message: "Nenhum dado encontrado para gerar o resumo" 
      });
    }

    res.json({
      message: "Resumo estatístico gerado com sucesso",
      period: date || "Todo o período",
      totalSensors: sensorStats.length,
      sensorStatistics: sensorStats.map(stat => ({
        sensor: {
          id: stat._id,
          name: stat.sensorName,
          plantationType: stat.plantationType,
          location: stat.location,
          icon: stat.icon
        },
        statistics: {
          totalReadings: stat.totalReadings,
          averages: {
            temperature: Math.round(stat.avgTemperature * 100) / 100,
            humidity: Math.round(stat.avgHumidity * 100) / 100,
            acidity: Math.round(stat.avgAcidity * 100) / 100,
            nitrogen: Math.round(stat.avgNitrogen * 100) / 100,
            phosphorus: Math.round(stat.avgPhosphorus * 100) / 100,
            potassium: Math.round(stat.avgPotassium * 100) / 100
          },
          ranges: {
            temperature: {
              min: stat.minTemperature,
              max: stat.maxTemperature
            },
            humidity: {
              min: stat.minHumidity,
              max: stat.maxHumidity
            }
          },
          period: {
            firstReading: stat.firstReading,
            lastReading: stat.lastReading
          }
        }
      }))
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;