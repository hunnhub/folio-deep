import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#211e1a",
          color: "#fbf8f1",
          fontSize: 120,
          fontWeight: 600,
          fontFamily: "serif",
        }}
      >
        d
      </div>
    ),
    { ...size }
  );
}
