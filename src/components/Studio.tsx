"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import StudioMonster, { PERIKSA } from "./StudioMonster";
import css from "./StudioMonster.module.css";

const memuat = () => <p role="status" className={css.muat}>Memuat Studio…</p>;
const StudioSapta = dynamic(() => import("./StudioSapta"), { ssr: false, loading: memuat });
const StudioTokoh = dynamic(() => import("./StudioTokoh"), { ssr: false, loading: memuat });

export default function Studio() {
  const [tab, setTab] = useState("");
  useEffect(() => {
    const baca = () => setTab(location.hash.slice(1) || "kumbara");
    baca(); window.addEventListener("hashchange", baca);
    return () => window.removeEventListener("hashchange", baca);
  }, []);
  if (!tab) return memuat();
  const [mode, id] = tab.split("/");
  if (mode === "tokoh") return <StudioTokoh key={id} awal={id ?? ""} />;
  if (mode === "sapta") return <StudioSapta />;
  const monster = Object.hasOwn(PERIKSA, mode) ? mode : "kumbara";
  return <StudioMonster key={monster} id={monster} />;
}
