import Link from "next/link";
import LogoutButton from "./LogoutButton";

export default function Topbar({ s }) {
  return (
    <header className="top">
      <div className="in">
        <Link href="/" style={{ textDecoration: "none", color: "#fff" }}><b>LavaiLavem</b> <span style={{ opacity: .8 }}>Vouchers</span></Link>
        <span className="sp" />
        <span className="who">{s.nome}{s.perfil === "admin" ? " · admin" : ""}</span>
        <LogoutButton />
      </div>
    </header>
  );
}
