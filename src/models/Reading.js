import mongoose from "mongoose";

const readingSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  sensor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Sensor",
    required: true,
    index: true,
  },
  statistics: {
    temperature: {
      type: Number,
      required: true,
    },
    humidity: {
      type: Number,
      required: true,
    },
    acidity: {
      type: Number,
      required: true,
    },
    nitrogen: {
      type: Number,
      required: true,
    },
    phosphorus: {
      type: Number,
      required: true,
    },
    potassium: {
      type: Number,
      required: true,
    },
  },
  onCreated: {
    type: Date,
    default: Date.now
  },
  hour: {
    type: String,
  },
});

readingSchema.pre("save", function (next) {
  const now = this.onCreated || new Date();

  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  this.hour = `${hours}:${minutes}`;

  next();
});

// Verificar se o modelo já existe antes de criar
const Reading = mongoose.models.Reading || mongoose.model("Reading", readingSchema);

export default Reading;