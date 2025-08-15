export const STYLE_PRESETS = {
  Vintage: "vintage theatre poster style, warm film grain, halftone texture, muted retro palette, bold block typography inspired by 1930s playbills",
  Modern: "clean contemporary poster, minimal layout, strong negative space, bold geometric shapes, editorial design aesthetic",
  Classic: "timeless theatre programme style, elegant balanced composition, subtle texture, refined layout",
  Futuristic: "neon glow accents, cyber aesthetic, holographic textures, dynamic diagonal composition, high contrast lighting",
  Colourful: "vibrant saturated palette, playful shapes, confetti and gradient overlays, energetic composition"
};

export function buildPrompt({showName, keywords, theme, preset, includeLogo}){
  const base = [
    `Create polished poster artwork for a dance show called "${showName}".`,
    preset ? `Design style: ${STYLE_PRESETS[preset]}.` : "",
    theme ? `Theme: ${theme}.` : "",
    keywords ? `Incorporate: ${keywords}.` : "",
    includeLogo ? "Tastefully integrate the provided logo into the composition (as a graphic element, not pasted on top), respecting clear space and contrast." : "Do not display an explicit logo graphic.",
    "Do not include plain text overlays; render any title lettering as part of the artwork's design aesthetic."
  ].filter(Boolean).join(" ");
  return base;
}
