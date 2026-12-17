export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { orderId, customerName, customerEmail, total, items } = req.body || {};
    const userToken = process.env.NOVAGATE_API_KEY;
    const resendKey = process.env.RESEND_API_KEY;
    const fromEmail = process.env.FROM_EMAIL;

    if (!userToken) {
      return res.status(500).json({ error: "NOVAGATE_API_KEY missing in Vercel env" });
    }
    if (!orderId) {
      return res.status(400).json({ error: "orderId is required" });
    }

    const statusRes = await fetch("https://novagate.in/api/check-order-status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_token: userToken,
        order_id: String(orderId)
      })
    });

    const statusData = await statusRes.json();
    const txnStatus =
      statusData?.result?.txnStatus ||
      statusData?.result?.status ||
      statusData?.status ||
      "";

    const isPaid = ["COMPLETED", "SUCCESS", "PAID"].includes(String(txnStatus).toUpperCase());
    if (!isPaid) {
      return res.status(200).json({
        paid: false,
        txnStatus: txnStatus || "PENDING",
        raw: statusData
      });
    }

    if (!resendKey || !fromEmail) {
      return res.status(500).json({ error: "RESEND_API_KEY or FROM_EMAIL missing in Vercel env" });
    }

    const linksHtml = (items || [])
      .map(
        (i) =>
          `<li><strong>${i.name}</strong> (x${i.qty || 1}) — ₹${Number(i.price || 0) * Number(i.qty || 1)}${
            i.gofileUrl ? ` — <a href="${i.gofileUrl}">Download Bundle (Gofile)</a>` : ""
          }</li>`
      )
      .join("");

    const mailRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [customerEmail],
        subject: `VYROCLIP Invoice & Download Link — ${orderId}`,
        html: `
          <h2>Thank you for your order, ${customerName || "Creator"}!</h2>
          <p><strong>Order ID:</strong> ${orderId}</p>
          <p><strong>Amount Paid:</strong> ₹${total}</p>
          <p><strong>Your Reels Bundles:</strong></p>
          <ul>${linksHtml}</ul>
        `
      })
    });

    const mailData = await mailRes.json();
    if (!mailRes.ok) {
      return res.status(400).json({ error: mailData?.message || "Resend email failed" });
    }

    return res.status(200).json({ paid: true, mailed: true, mailId: mailData.id });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Verification error" });
  }
}

