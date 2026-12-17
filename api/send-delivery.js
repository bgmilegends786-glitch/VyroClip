export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const resendKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.FROM_EMAIL;

  if (!resendKey || !fromEmail) {
    return res.status(500).json({ error: "RESEND_API_KEY or FROM_EMAIL missing in Vercel env" });
  }

  const { orderId, customerName, customerEmail, total, items } = req.body || {};
  if (!customerEmail || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Invalid order payload" });
  }

  const rowsHtml = items
    .map(
      (item) => `
      <tr>
        <td style="padding:8px;border-bottom:1px solid #eee;">${item.name} (x${item.qty || 1})</td>
        <td style="padding:8px;border-bottom:1px solid #eee;">₹${item.price}</td>
        <td style="padding:8px;border-bottom:1px solid #eee;">
          ${item.gofileUrl ? `<a href="${item.gofileUrl}">Download ZIP</a>` : "Link pending"}
        </td>
      </tr>`
    )
    .join("");

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;color:#111;">
      <h2>VYROCLIP — Order Invoice & Download Links</h2>
      <p>Hi ${customerName || "Creator"},</p>
      <p>Your payment is confirmed. Here is your invoice and Gofile download link (2–3 GB ZIP bundles):</p>
      <p><strong>Order ID:</strong> ${orderId || "VC-ORDER"}</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;">
        <thead>
          <tr>
            <th style="text-align:left;padding:8px;border-bottom:2px solid #111;">Bundle</th>
            <th style="text-align:left;padding:8px;border-bottom:2px solid #111;">Price</th>
            <th style="text-align:left;padding:8px;border-bottom:2px solid #111;">Gofile ZIP</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <p><strong>Total Paid:</strong> ₹${total || 0}</p>
      <p style="font-size:12px;color:#666;">CREATE. CLIP. POST. — VYROCLIP</p>
    </div>
  `;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [customerEmail],
        subject: `VYROCLIP Invoice & Reels Download — ${orderId || "Order"}`,
        html
      })
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: data.message || "Resend failed" });
    }

    return res.status(200).json({ ok: true, id: data.id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
