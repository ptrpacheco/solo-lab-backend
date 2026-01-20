import express from "express";
import Reading from "../models/Reading.js";
import protectRoute from "../middlewares/auth.middleware.js";

// Debug: verificar se o modelo foi importado corretamente
console.log('Reading model imported:', Reading);
console.log('Reading.find:', typeof Reading.find);

const router = express.Router();

router.post("/", protectRoute, async (req, res) => {
  try {
    const { sensorId, statistics } = req.body;

    if (
      !sensorId ||
      !statistics?.temperature ||
      !statistics?.humidity ||
      !statistics?.acidity ||
      !statistics?.nitrogen ||
      !statistics?.phosphorus ||
      !statistics?.potassium
    ) {
      return res.status(400).json({ error: "Campos obrigatórios ausentes" });
    }

    const newReading = new Reading({
      user: req.user._id,
      sensor: sensorId,
      statistics,
    });

    await newReading.save();

    res.status(201).json({
      message: "Leitura criada com sucesso",
      reading: newReading,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /me/:sensorId (com ou sem filtro de data)
router.get("/me/:sensorId", protectRoute, async (req, res) => {
  try {
    const { sensorId } = req.params;
    const { date } = req.query;

    const filter = { user: req.user._id, sensor: sensorId };

    if (date) {
      // Validar formato da data
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return res
          .status(400)
          .json({ error: "Data inválida, use formato YYYY-MM-DD" });
      }

      // Criar range de data considerando o fuso horário local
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
      return res
        .status(404)
        .json({ message: "Nenhuma leitura encontrada para este sensor" });
    }

    res.json({
      message: "Leituras encontradas com sucesso",
      readings: readings,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// GET /me (com ou sem filtro de data)
router.get("/me", protectRoute, async (req, res) => {
  try {
    const { date } = req.query;
    const filter = { user: req.user._id };

    if (date) {
      // Validar formato da data
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return res
          .status(400)
          .json({ error: "Data inválida, use formato YYYY-MM-DD" });
      }

      // Criar range de data considerando o fuso horário local
      const [year, month, day] = date.split('-').map(Number);
      
      const startOfDay = new Date(year, month - 1, day, 0, 0, 0, 0);
      const endOfDay = new Date(year, month - 1, day, 23, 59, 59, 999);

      console.log(`Buscando leituras entre: ${startOfDay} e ${endOfDay}`);

      filter.onCreated = { $gte: startOfDay, $lte: endOfDay };
    }

    const readings = await Reading.find(filter).sort({ onCreated: -1, hour: -1 });

    if (!readings.length) {
      return res.status(404).json({ message: "Nenhuma leitura encontrada" });
    }

    res.json(readings);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;