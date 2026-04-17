const speakeasy = require("speakeasy");
const QRCode = require("qrcode");

exports.generate2FA = async (user) => {
  const secret = speakeasy.generateSecret({ length: 20 });

  user.twoFactorSecret = secret.base32;
  await user.save();

  const qr = await QRCode.toDataURL(secret.otpauth_url);

  return qr;
};

exports.verify2FA = (token, secret) => {
  return speakeasy.totp({
    secret,
    encoding: "base32",
    token,
    window: 1,
  });
};