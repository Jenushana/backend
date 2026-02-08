const UserRole = require("../models/UserRole");

const defaultRoles = [
  "USER",
  "MANAGER",
  "ADMIN",
  "DEVELOPER"
];

const seedRoles = async () => {
  for (const role of defaultRoles) {
    await UserRole.findOrCreate({
      where: { role },
      defaults: { isActive: true }
    });
  }

  console.log("Default roles checked/created");
};

module.exports = seedRoles;
