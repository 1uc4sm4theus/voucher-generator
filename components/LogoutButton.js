"use client";
export default function LogoutButton() {
  return (
    <button className="btn sec" style={{ minHeight: 36, padding: "0 12px", background: "transparent", color: "#fff", borderColor: "rgba(255,255,255,.6)" }}
      onClick={async () => { await fetch("/api/logout", { method: "POST" }); location.href = "/login"; }}>Sair</button>
  );
}
