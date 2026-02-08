const { UserPoints } = require("../models");

exports.getByUserId = async (req, res) => {
    try {
        const points = await UserPoints.findOne({ where: { userId: req.params.userId, isActive: true } });
        res.json(points || { totalPoints: 0 });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.updatePoints = async (req, res) => {
    try {
        await UserPoints.upsert({ userId: req.params.userId, totalPoints: req.body.totalPoints });
        res.json({ message: "Points updated" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
