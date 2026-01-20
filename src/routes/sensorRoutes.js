import express from "express";
import Sensor from "../models/Sensor.js";
import protectRoute from "../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/", protectRoute, async (req, res) => {
  try {
    const { name, location, plantationType, icon, isConnected } = req.body;

    if (
      !name ||
      !location?.latitude ||
      !location?.longitude ||
      !plantationType ||
      !isConnected
    ) {
      return res.status(400).json({ error: "Campos obrigatórios ausentes" });
    }

    const newSensor = new Sensor({
      user: req.user._id,
      name,
      location,
      plantationType,
      icon,
      isConnected,
    });

    await newSensor.save();

    res.status(201).json({
      message: "Sensor criado com sucesso",
      sensor: newSensor,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/me", protectRoute, async (req, res) => {
  try {
    const sensors = await Sensor.find({ user: req.user._id });
    res.json(sensors);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/me/:id", protectRoute, async (req, res) => {
  try {
    const sensor = await Sensor.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!sensor) {
      return res.status(404).json({ error: "Sensor não encontrado" });
    }

    res.json(sensor);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/me/:id", protectRoute, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, plantationType, icon } = req.body;

    const updatedSensor = await Sensor.findByIdAndUpdate(
      id,
      { name, plantationType, icon },
      { new: true, runValidators: true }
    );

    if (!updatedSensor) {
      return res.status(404).json({ error: "Sensor não encontrado" });
    }

    res.json(updatedSensor);
  } catch (error) {
    console.error("Erro ao editar sensor:", error);
    res.status(500).json({ error: "Erro ao editar sensor" });
  }
});

router.delete("/:id", protectRoute, async (req, res) => {
  try {
    const sensor = await Sensor.findById(req.params.id);
    if (!sensor)
      return res.status(404).json({ message: "Sensor não encontrado" });

    if (sensor.user.toString() !== req.user._id.toString())
      return res.status(401).json({ message: "Unauthorized" });

    await sensor.deleteOne();

    res.json({ message: "Sensor apagado com sucesso" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
