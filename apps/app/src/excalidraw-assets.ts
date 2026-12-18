/**
 * Canvas engine assets stay on our origin.
 *
 * The engine registers font faces that reference its CDN fallback
 * (esm.sh/@excalidraw/.../dist/prod/fonts/...). Under a strict font-src CSP
 * those fetches are blocked, and even when blocked the request would leak which
 * glyph ranges a room uses. We rewrite the CDN sources to our copy in
 * public/excalidraw-assets/ before the engine constructs any font face.
 *
 * Import this module first; it must evaluate before @excalidraw/excalidraw.
 */
declare global {
  interface Window {
    EXCALIDRAW_ASSET_PATH?: string;
  }
}

export const ASSET_PATH = `${import.meta.env.BASE_URL}excalidraw-assets/`;
const CDN_FONT_PREFIX = /https:\/\/esm\.sh\/@excalidraw\/[^/]+\/dist\/prod\//g;

window.EXCALIDRAW_ASSET_PATH = ASSET_PATH;

const NativeFontFace = window.FontFace;

window.FontFace = class SelfHostedFontFace extends NativeFontFace {
  constructor(family: string, source: string | BufferSource, descriptors?: FontFaceDescriptors) {
    super(
      family,
      typeof source === "string" ? source.replace(CDN_FONT_PREFIX, ASSET_PATH) : source,
      descriptors,
    );
  }
};
