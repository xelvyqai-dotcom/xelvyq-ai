"use client";

import { useEffect, useState } from "react";

type CardOrder = {
  orderId: string;
  paymentId: string;
  amount: number;
  currency: string;
  status: string;
  createdAt: string;
  product: string;
};

export default function IdentityCardOrdersPage() {
  const [orders, setOrders] = useState<CardOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/identity-card/orders", { cache: "no-store" })
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load your orders.");
        setOrders(Array.isArray(result.orders) ? result.orders : []);
      })
      .catch(reason => setError(reason instanceof Error ? reason.message : "Could not load your orders."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main style={{ minHeight: "100vh", background: "#09090d", color: "#f5f3fa", padding: "48px 20px", fontFamily: "Arial, sans-serif" }}>
      <div style={{ maxWidth: 760, margin: "0 auto" }}>
        <a href="/identity-card" style={{ color: "#b9a4f5", textDecoration: "none" }}>← Back to identity card</a>
        <p style={{ color: "#a993e8", letterSpacing: 2, fontSize: 12, marginTop: 36 }}>XELVYQ AI · MEMBER SERVICES</p>
        <h1 style={{ fontSize: "clamp(30px, 6vw, 48px)", margin: "8px 0" }}>Physical card orders</h1>
        <p style={{ color: "#aaa5b6", lineHeight: 1.6 }}>Track payments for your physical NFC identity card. Dispatch updates will be added by the XELVYQ team after order review.</p>
        {loading ? <p>Loading your orders…</p> : error ? <section style={{ border: "1px solid #493d61", borderRadius: 16, padding: 20, marginTop: 24 }}>{error}</section> : orders.length === 0 ? (
          <section style={{ border: "1px solid #302b3b", borderRadius: 16, padding: 24, marginTop: 24 }}>
            <h2 style={{ marginTop: 0 }}>No paid card orders yet</h2>
            <p style={{ color: "#aaa5b6" }}>Once your ₹199 payment is confirmed, your order will appear here.</p>
            <a href="/identity-card" style={{ color: "#c4afff" }}>View your identity card and order a physical card →</a>
          </section>
        ) : (
          <div style={{ display: "grid", gap: 14, marginTop: 24 }}>
            {orders.map(order => (
              <article key={order.orderId} style={{ border: "1px solid #393247", borderRadius: 16, padding: 20, background: "#111016" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
                  <strong>{order.product || "XELVYQ AI Physical NFC Identity Card"}</strong>
                  <strong style={{ color: "#c4afff" }}>₹{(order.amount / 100).toFixed(0)}</strong>
                </div>
                <p style={{ color: "#bdb6ca", marginBottom: 6 }}>Payment status: <strong style={{ color: "#a9e4c2" }}>{order.status.toUpperCase()}</strong></p>
                <p style={{ color: "#aaa5b6", fontSize: 13, margin: "6px 0" }}>Order reference: {order.orderId}</p>
                <p style={{ color: "#aaa5b6", fontSize: 13, margin: "6px 0" }}>Payment reference: {order.paymentId}</p>
                <p style={{ color: "#aaa5b6", fontSize: 13, margin: "6px 0" }}>Paid: {new Date(order.createdAt).toLocaleString()}</p>
                <p style={{ color: "#aaa5b6", fontSize: 13, marginBottom: 0 }}>Fulfilment: awaiting XELVYQ dispatch review</p>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
