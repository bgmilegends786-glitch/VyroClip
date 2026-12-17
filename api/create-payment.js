export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { orderId, amount, customerMobile, customerEmail, customerName, redirectUrl } = req.body || {};
    const userToken = process.env.NOVAGATE_API_KEY;

    if (!userToken) {
      return res.status(500).json({ error: "NOVAGATE_API_KEY is not configured in Vercel Env" });
    }
    if (!orderId || !amount) {
      return res.status(400).json({ error: "orderId and amount are required" });
    }

    const payload = {
      customer_mobile: String(customerMobile || "9999999999").replace(/\D/g, "").slice(-10) || "9999999999",
      user_token: userToken,
      amount: Number(amount).toFixed(2),
      order_id: String(orderId),
      redirect_url: redirectUrl || `${req.headers.origin || "https://vyroclip.vercel.app"}/?order_id=${encodeURIComponent(orderId)}`, remark1: customerName ? `VYROCLIP - ${customerName}` : "VYROCLIP Reels Bundle",
      remark2: customerEmail || ""
    };

    const ngRes = await fetch("https://novagate.in/api/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await ngRes.json();

    if (!ngRes.ok || !data?.status || !data?.result?.payment_url) {
      return res.status(400).json({
        error: data?.message || "Failed to create NovaGate order",
        details: data
      });
    }

    return res.status(200).json({
      success: true,
      orderId: data.result.orderId || orderId,
      paymentUrl: data.result.payment_url
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Internal server error" });
  }
}
