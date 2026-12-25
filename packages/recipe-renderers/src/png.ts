import sharp from "sharp";

export async function exportSvgToPng(svg: string): Promise<Buffer> {
  return sharp(Buffer.from(svg, "utf8"))
    .png({
      compressionLevel: 9,
      adaptiveFiltering: true,
      palette: false,
    })
    .toBuffer();
}
