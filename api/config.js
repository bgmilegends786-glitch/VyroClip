export default function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  res.setHeader("Cache-Control", "no-store");

  return res.status(200).json({
    novagateMerchantId: process.env.NOVAGATE_MERCHANT_ID || "",
    novagateApiKey: process.env.NOVAGATE_API_KEY || "",
    imgbbApiKey: process.env.IMGBB_API_KEY || "",
    hasResendConfigured: Boolean(process.env.RESEND_API_KEY && process.env.FROM_EMAIL)
  });
}
