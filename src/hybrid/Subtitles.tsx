// Clean Nunito Black subtitles (anim-cartoon style): white text, crisp dark stroke, subtle shadow,
// ZERO gray translucent box or pill background.
import React from "react";
import { AbsoluteFill, staticFile } from "remotion";
import { GROWTHX_SUBTITLE_STYLE } from "./config";

const fontCss = `
@font-face {
  font-family: 'Nunito Black';
  src: url('${staticFile("fonts/nunito-latin-900-normal.woff2")}') format('woff2');
  font-weight: 900;
  font-style: normal;
  font-display: block;
}
`;

export const Subtitles: React.FC<{ text: string; yFraction?: number; fontSizePx?: number }> = ({
  text,
  yFraction = GROWTHX_SUBTITLE_STYLE.yFraction,
  fontSizePx = GROWTHX_SUBTITLE_STYLE.fontSizePx,
}) => {
  if (!text) return null;
  return (
    <>
      <style>{fontCss}</style>
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <div
          style={{
            position: "absolute",
            left: "7%",
            right: "7%",
            top: `${yFraction * 100}%`,
            transform: "translateY(-50%)",
            textAlign: "center",
            fontFamily: GROWTHX_SUBTITLE_STYLE.fontFamily,
            fontWeight: 900,
            fontSize: fontSizePx,
            lineHeight: 1.06,
            color: GROWTHX_SUBTITLE_STYLE.fill,
            WebkitTextStroke: `${Math.round(fontSizePx * 0.17)}px ${GROWTHX_SUBTITLE_STYLE.stroke}`,
            paintOrder: "stroke fill",
            textShadow: "0 7px 14px rgba(0, 0, 0, 0.45)",
            letterSpacing: 0.4,
          }}
        >
          {text}
        </div>
      </AbsoluteFill>
    </>
  );
};
