const Setting = require("../models/Setting");

const getSettings = async (req, res, next) => {
  try {
    const settings = await Setting.find().sort({ updatedAt: -1 });
    res.json(settings);
  } catch (error) {
    next(error);
  }
};

const upsertSetting = async (req, res, next) => {
  try {
    const { key, value } = req.body;
    if (!key) return res.status(400).json({ message: "key is required" });
    const setting = await Setting.findOneAndUpdate(
      { key },
      { value, updatedBy: req.user._id },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    res.json(setting);
  } catch (error) {
    next(error);
  }
};

module.exports = { getSettings, upsertSetting };
