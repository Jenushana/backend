const OfferType = require("../models/OfferType");

const seedOfferTypes = async () => {
    const count = await OfferType.count();
    if (count === 0) {
        await OfferType.bulkCreate([
            {
                id: 1,
                name: "Buy 'n' Get 'n' offer",
                description: "Buy a certain quantity and get a certain quantity of the same product.",
            },
            {
                id: 2,
                name: "Percentage discount for specific product",
                description: "Apply a percentage discount on a single product.",
            },
            {
                id: 3,
                name: "Discount in totalAmount",
                description: "Apply a percentage discount when the total order amount exceeds a limit.",
            },
            {
                id: 4,
                name: "Buy one and get another product free",
                description: "Buy one product and get another specific product for free.",
            },
        ]);
        console.log("Offer Types seeded");
    }
};

module.exports = seedOfferTypes;
