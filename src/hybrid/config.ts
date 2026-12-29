// Fixed GROWTHx channel voice & visual style constants for the hybrid engine
// (mromidev/claude-animated-shorts 3D world/light/ink/DOF/grade + anim-cartoon expressive stickman).

export const GROWTHX_VOICE = Object.freeze({
  provider: "elevenlabs",
  name: "Dan",
  voice_id: "XA3P1cj7XJexe6Zq0ATX",
  model_id: "eleven_multilingual_v2",
  voice_settings: {
    stability: 0.34,
    similarity_boost: 0.78,
    style: 0.42,
    use_speaker_boost: true,
  },
});

export const GROWTHX_SUBTITLE_STYLE = Object.freeze({
  fontFamily: "'Nunito Black', sans-serif",
  yFraction: 0.72,
  fontSizePx: 74, // at 1080x1920
  fill: "#ffffff",
  stroke: "#0b0b0d",
});
