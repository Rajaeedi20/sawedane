const User = require("../models/User");
const bcrypt = require("bcryptjs");
const { encrypt } = require("../utils/encrypt");
const { sendMail } = require("../utils/mailer");
const crypto = require("crypto");

const sendVerificationEmail = async (email, userId) => {
  const token = crypto.randomBytes(20).toString("hex");
  
  await User.findByIdAndUpdate(userId, { verificationToken: token });
  
  const verificationLink = `http://localhost:3000/verify-email/${token}`;
  
  await sendMail(
    email,
    "Email Verification",
    `<h2>Verify your email</h2><p><a href="${verificationLink}">Click here to verify</a></p><p>Or paste this token: ${token}</p>`
  );
};

exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ msg: "All fields required" });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ msg: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({ name, email, password: hashedPassword });
    await user.save();

    try {
      await sendVerificationEmail(email, user._id);
    } catch (emailErr) {
      console.error("Email error:", emailErr);
    }

    res.json({ success: true, msg: "Check your email to verify" });
  } catch (err) {
    console.error("Error:", err);
    res.status(500).json({ msg: "Server error" });
  }
};

exports.verifyEmail = async (req, res) => {
  try {
    const user = await User.findOne({ verificationToken: req.params.token });
    if (!user) return res.json({ success: false, msg: "Invalid token" });

    user.verified = true;
    user.verificationToken = "";
    await user.save();

    res.json({ success: true, msg: "Email Verified" });
  } catch (err) {
    res.json({ success: false, msg: err.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.json({ success: false, msg: "Invalid credentials" });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.json({ success: false, msg: "Invalid credentials" });

    if (!user.verified) return res.json({ success: false, msg: "Verify email first" });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    user.twoFAToken = otp;
    user.twoFAExpires = Date.now() + 5 * 60 * 1000;
    await user.save();

    await sendMail(user.email, "2FA OTP", `<h1>Your OTP: ${otp}</h1>`);

    req.session.tempUser = user._id;
    res.json({ success: true, msg: "OTP Sent to Email" });
  } catch (err) {
    res.json({ success: false, msg: err.message });
  }
};

exports.verify2FA = async (req, res) => {
  try {
    const { otp } = req.body;
    const userId = req.session.tempUser;

    if (!userId) return res.status(401).json({ msg: "Not authenticated" });

    const user = await User.findById(userId);
    if (!user || user.twoFAToken !== otp || Date.now() > user.twoFAExpires) {
      return res.status(400).json({ msg: "Invalid or expired OTP" });
    }

    user.twoFAToken = null;
    user.twoFAExpires = null;
    await user.save();

    req.session.user = user._id;
    req.session.tempUser = null;

    res.json({ success: true, msg: "2FA verified successfully!" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server error" });
  }
};

exports.getProfile = async (req, res) => {
    const user = await User.findById(req.session.user);
    res.json({ success: true, user });
};

exports.updateProfile = async (req, res) => {
    const user = await User.findById(req.session.user);

    user.name = req.body.name || user.name;
    user.email = req.body.email || user.email;

    await user.save();

    res.json({ success: true, msg: "Updated" });
};
