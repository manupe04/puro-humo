"use client";
import { toPng } from "html-to-image";
import { createRoot } from "react-dom/client";
import type { ComponentProps } from "react";
import { SHARE_SIZES, ShareCard } from "./ShareCard";

/** Renders the ShareCard off-screen and downloads it as a PNG (works on static hosting). */
export async function downloadShareImage(props: ComponentProps<typeof ShareCard>, fileName: string) {
  const { width, height } = SHARE_SIZES[props.format];
  const host = document.createElement("div");
  host.style.cssText = `position:fixed;left:-${width + 100}px;top:0;width:${width}px;height:${height}px;pointer-events:none;`;
  document.body.appendChild(host);
  const root = createRoot(host);
  try {
    root.render(<ShareCard {...props} />);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await document.fonts.ready;
    const node = host.firstElementChild as HTMLElement;
    const url = await toPng(node, { width, height, pixelRatio: 1, cacheBust: true });
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
  } finally {
    root.unmount();
    host.remove();
  }
}
