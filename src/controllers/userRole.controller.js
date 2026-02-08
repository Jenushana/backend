const UserRole = require("../models/UserRole");

exports.save = async (req, res) => {
  const role = await UserRole.create(req.body);
  res.status(201).json(role);
};

exports.update = async (req, res) => {
  await UserRole.update(req.body, { where: { id: req.params.id } });
  res.json({ message: "Role updated" });
};

exports.getAll = async (req, res) => {
  const roles = await UserRole.findAll();
  res.json(roles);
};

exports.getById = async (req, res) => {
  const role = await UserRole.findByPk(req.params.id);
  res.json(role);
};

exports.delete = async (req, res) => {
  await UserRole.update({ isActive: false }, { where: { id: req.params.id } });
  res.json({ message: "Role disabled" });
};
