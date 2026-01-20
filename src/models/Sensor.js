import mongoose from "mongoose";

const sensorSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    name: {
      type: String,
      required: true,
    },
    location: {
      latitude: {
        type: Number,
        required: true,
      },
      longitude: {
        type: Number,
        required: true,
      },
    },
    plantationType: {
      type: String,
      required: true,
    },
    icon: {
      color: {
        type: String,
        default: "#317A1A",
      },
      type: {
        type: String,
        default: "lettuce",
      },
    },
    isConnected: {
      type: Boolean,
      required: true
    }
  },
  { timestamps: true }
);

const Sensor = mongoose.model("Sensor", sensorSchema);

export default Sensor;
