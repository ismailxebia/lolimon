import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return { name: "Lolimon", short_name: "Lolimon", start_url: "/", display: "fullscreen", background_color: "#07060c", theme_color: "#07060c", icons: [{ src: "/favicon.ico", sizes: "any", type: "image/x-icon" }] };
}
