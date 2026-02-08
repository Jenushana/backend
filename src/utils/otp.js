exports.generateOtp = () =>
  Math.floor(100000 + Math.random() * 900000).toString();

exports.getExpiryTime = (minutes = 10) =>
  new Date(Date.now() + minutes * 60 * 1000);
