import mongoose, { Schema } from "mongoose";
mongoose.set("runValidators", true);

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
    },
    correctAnswersCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

// ekstra sikkerhed: eksplicit index
userSchema.index({ name: 1 }, { unique: true });

export default mongoose.models.user || mongoose.model("user", userSchema);
