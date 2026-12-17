export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({
    novagateMerchantId: process.env.NOVAGATE_MERCHANT_ID || "",
    hasNovaGateApiKey: Boolean(process.env.NOVAGATE_API_KEY),
    imgbbApiKey: process.env.IMGBB_API_KEY || ""
  });
}
