const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

exports.sendOtpEmail = async (to, otp, purpose) => {
  await transporter.sendMail({
    from: `"JS-Mart" <${process.env.EMAIL_USER}>`,
    to,
    subject: `JS-Mart ${purpose} OTP`,
    text: `Your OTP is ${otp}. It expires in 10 minutes.`
  });
};
