const crypto = require("crypto");

const secretKey = crypto
    .createHash("sha256")
    .update(String("encryption_key_123"))
    .digest("base64")
    .substr(0, 32);

const iv = crypto.randomBytes(16);

exports.encrypt = (text) => {
    const cipher = crypto.createCipheriv("aes-256-cbc", Buffer.from(secretKey), iv);
    let encrypted = cipher.update(text, "utf8", "hex");
    encrypted += cipher.final("hex");

    return iv.toString("hex") + ":" + encrypted;
};

exports.decrypt = (data) => {
    const parts = data.split(":");
    const iv_from_data = Buffer.from(parts[0], "hex");
    const encryptedText = parts[1];

    const decipher = crypto.createDecipheriv("aes-256-cbc", Buffer.from(secretKey), iv_from_data);
    let decrypted = decipher.update(encryptedText, "hex", "utf8");
    decrypted += decipher.final("utf8");

    return decrypted;
};
