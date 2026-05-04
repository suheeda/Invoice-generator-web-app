const mongoose = require("mongoose");

const variantSchema = new mongoose.Schema({
  label: { type: String, required: true, trim: true },
  value: { type: String, required: true, trim: true },
});

const itemSchema = new mongoose.Schema(
  {
    name:        { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: "" },
    variants:    [variantSchema],
    basePrice:   { type: Number, required: true, min: 0 },
    calories:    { type: Number, default: 0 },
    protein:     { type: Number, default: 0 },
    isVeg:       { type: Boolean, default: true },
    dietType: {
      type: String,
      enum: ["General", "Weight Loss", "High Protein", "Diabetic", "Vegan", "Keto"],
      default: "General",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Item", itemSchema);
