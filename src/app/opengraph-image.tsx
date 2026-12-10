import { ImageResponse } from "next/og";
import { BRAND } from "@/config/brand";

export const alt = `${BRAND.name}. ${BRAND.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 76px", background: "#07100b", color: "#eef7e9" }}>
      <div style={{ display: "flex", alignItems: "center" }}>
        <svg width="112" height="82" viewBox="0 0 344 240" fill="#16db18">
          <path d="M0 0h65l66 177 39-114-18-43L137 0h66l68 181L326 0h18l-82 238h-23L180 88l-49 150h-24L26 25Z" />
        </svg>
        <div style={{ display: "flex", flexDirection: "column", marginLeft: 4 }}>
          <span style={{ fontSize: 66, letterSpacing: -3, lineHeight: 1 }}>attsMiner</span>
          <span style={{ fontSize: 25, color: "#16db18", alignSelf: "flex-end" }}>Green Energy</span>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", marginTop: 36 }}>
        <span style={{ fontSize: 67, lineHeight: 1.08 }}>Hazte Minero de</span>
        <span style={{ fontSize: 76, lineHeight: 1.08, color: "#b6f66a" }}>Energía Verde.</span>
        <span style={{ fontSize: 32, color: "#bbcbbd", marginTop: 20 }}>Crea riqueza con tus Watts.</span>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 24, borderTop: "1px solid #304c32", fontSize: 17, color: "#97aa9b" }}>
        <span>ENERGÍA SOLAR · PLANES MENSUALES</span>
        <span>CADA WATT CUENTA</span>
      </div>
    </div>,
    size,
  );
}
