const { RefundTracking } = require("../models");

exports.getByRefundId = async (req, res) => {
    try {
        const trackings = await RefundTracking.findAll({
            where: { refundId: req.params.refundId, isActive: true },
            order: [["dateTime", "DESC"]]
        });
        res.json(trackings);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

