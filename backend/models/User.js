const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    verified: { type: Boolean, default: false },
    verificationToken: { type: String },
    twoFAToken: { type: String },
    twoFAExpires: { type: Date },
    createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("User", userSchema);
