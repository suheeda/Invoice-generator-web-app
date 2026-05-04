const express = require("express");
const router  = express.Router();
const Item    = require("../models/Item");

// GET all items
router.get("/", async (req, res) => {
  try {
    const items = await Item.find().sort({ createdAt: -1 });
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET single item
router.get("/:id", async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Item not found" });
    res.json(item);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST create item ✅ FIXED (IMPORTANT)
router.post("/", async (req, res) => {
  try {
    const {
      name,
      description,
      variants,
      basePrice,
      calories,
      protein,
      dietType,
      isVeg,
    } = req.body;

    if (!name || !basePrice) {
      return res.status(400).json({ message: "Name & price required" });
    }

    const item = new Item({
      name,
      description: description || "",
      variants: variants || [],
      basePrice: Number(basePrice),
      calories: Number(calories) || 0,
      protein: Number(protein) || 0,
      dietType: dietType || "General",
      isVeg: isVeg !== false,
    });

    const saved = await item.save();

    // ✅ VERY IMPORTANT — return created item
    res.status(201).json(saved);

  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT update item
router.put("/:id", async (req, res) => {
  try {
    const updated = await Item.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!updated) return res.status(404).json({ message: "Item not found" });

    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE item
router.delete("/:id", async (req, res) => {
  try {
    const deleted = await Item.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Item not found" });

    res.json({ message: "Item deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;