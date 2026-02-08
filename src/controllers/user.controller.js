const User = require("../models/User");
const UserRole = require("../models/UserRole");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const OtpVerification = require("../models/OtpVerification");
const { generateOtp, getExpiryTime } = require("../utils/otp");
const { sendOtpEmail } = require("../utils/email");
require("dotenv").config();

exports.register = async (req, res) => {
  try {
    const { fullName, emailAddress, phoneNumber, password, userRoleId } = req.body;

    // Check if email already exists
    const existingUser = await User.findOne({ where: { emailAddress } });
    if (existingUser) {
      return res.status(400).json({ message: "Email address already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Check if creator is admin/manager/developer to skip verification
    let creatorRole = null;
    const authHeader = req.headers['authorization'];
    if (authHeader) {
      const token = authHeader.split(' ')[1];
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || "secret");
        const creator = await User.findByPk(decoded.id, {
          include: [{ model: UserRole, as: 'userRole' }]
        });
        if (creator && creator.userRole) {
          creatorRole = creator.userRole.role;
        }
      } catch (err) {
        // Token invalid, treat as regular registration
      }
    }

    const isAdminCreator = ['ADMIN', 'DEVELOPER', 'MANAGER'].includes(creatorRole);

    const user = await User.create({
      fullName,
      emailAddress,
      phoneNumber,
      password: hashedPassword,
      userRoleId,
      isVerified: isAdminCreator,
      verifiedAt: isAdminCreator ? new Date() : null
    });

    if (isAdminCreator) {
      return res.status(201).json({
        message: "User created and verified successfully by Administrator.",
        user: {
          id: user.id,
          emailAddress: user.emailAddress,
          isVerified: true
        }
      });
    }

    // Regular registration flow: OTP verification
    const otp = generateOtp();

    await OtpVerification.create({
      emailAddress,
      otp,
      type: "EMAIL_VERIFY",
      expiresAt: getExpiryTime()
    });

    await sendOtpEmail(emailAddress, otp, "Email Verification");

    res.status(201).json({
      message: "Registered successfully. OTP sent to email."
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.login = async (req, res) => {
  const { emailAddress, password } = req.body;

  const user = await User.findOne({
    where: { emailAddress, isActive: true },
    include: [{ model: UserRole, as: 'userRole' }]
  });

  if (!user) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  const isMatch = await bcrypt.compare(password, user.password);

  if (!isMatch) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  if (!user.isVerified) {
    return res.status(403).json({ message: "Email not verified" });
  }

  const token = jwt.sign(
    { id: user.id, email: user.emailAddress, roleId: user.userRoleId, role: user.userRole ? user.userRole.role : 'USER' },
    process.env.JWT_SECRET || "secret",
    { expiresIn: "1d" }
  );

  res.json({
    message: "Login successful",
    token,
    user: {
      id: user.id,
      emailAddress: user.emailAddress,
      phoneNumber: user.phoneNumber,
      userRoleId: user.userRoleId,
      role: user.userRole ? user.userRole.role : 'USER',
      isVerified: user.isVerified
    }
  });
};

exports.verifyEmailOtp = async (req, res) => {
  const { emailAddress, otp } = req.body;

  const record = await OtpVerification.findOne({
    where: {
      emailAddress,
      otp,
      type: "EMAIL_VERIFY",
      isUsed: false
    }
  });

  if (!record || record.expiresAt < new Date()) {
    return res.status(400).json({ message: "Invalid or expired OTP" });
  }

  await User.update(
    { isVerified: true, verifiedAt: new Date() },
    { where: { emailAddress } }
  );

  await record.update({ isUsed: true });

  res.json({ message: "Email verified successfully" });
};

exports.forgotPassword = async (req, res) => {
  const { emailAddress } = req.body;

  const otp = generateOtp();

  await OtpVerification.create({
    emailAddress,
    otp,
    type: "FORGOT_PASSWORD",
    expiresAt: getExpiryTime()
  });

  await sendOtpEmail(emailAddress, otp, "Password Reset");

  res.json({ message: "OTP sent to email" });
};

exports.resetPassword = async (req, res) => {
  const { emailAddress, otp, newPassword } = req.body;

  const record = await OtpVerification.findOne({
    where: {
      emailAddress,
      otp,
      type: "FORGOT_PASSWORD",
      isUsed: false
    }
  });

  if (!record || record.expiresAt < new Date()) {
    return res.status(400).json({ message: "Invalid or expired OTP" });
  }

  const hashed = await bcrypt.hash(newPassword, 10);

  await User.update(
    { password: hashed },
    { where: { emailAddress } }
  );

  await record.update({ isUsed: true });

  res.json({ message: "Password reset successful" });
};

exports.updateUser = async (req, res) => {
  await User.update(req.body, { where: { id: req.params.id } });
  res.json({ message: "User updated" });
};

exports.getAll = async (req, res) => {
  const users = await User.findAll({
    include: [{ model: UserRole, as: 'userRole' }]
  });
  res.json(users);
};

exports.getById = async (req, res) => {
  const user = await User.findByPk(req.params.id, {
    include: [{ model: UserRole, as: 'userRole' }]
  });
  res.json(user);
};

exports.getByEmail = async (req, res) => {
  const user = await User.findOne({
    where: { emailAddress: req.params.email }
  });
  res.json(user);
};

exports.deleteUser = async (req, res) => {
  await User.update({ isActive: false }, { where: { id: req.params.id } });
  res.json({ message: "User deactivated" });
};

exports.updateProfileImage = async (req, res) => {
  try {
    const userId = req.params.id;

    if (!req.file || !req.file.path) {
      return res.status(400).json({ message: "Profile image file is required" });
    }

    const imageUrl = req.file.path; // Cloudinary URL

    await User.update(
      { profileImg: imageUrl },
      { where: { id: userId } }
    );

    const updatedUser = await User.findByPk(userId, {
      include: [{ model: UserRole, as: "userRole" }]
    });

    res.json(updatedUser);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
