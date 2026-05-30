import QRCode from 'qrcode';
import { QRCodeConfig } from '../types';

/**
 * Renders a QR Code to a canvas, overlaying a logo in the center if provided.
 * Standardizes drawing to handle modules custom shapes (Square, Rounded, Dot).
 */
export async function drawQRCodeOnCanvas(
  canvas: HTMLCanvasElement,
  config: QRCodeConfig
): Promise<void> {
  const {
    text,
    fgColor,
    bgColor,
    errorCorrectionLevel,
    margin,
    size,
    logoDataUrl,
    logoSize,
    logoMargin,
    moduleShape,
  } = config;

  // Set dimensions strictly
  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not acquire 2D Canvas context.');

  // Clear and paint background color canvas frame
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, size, size);

  try {
    // Generate QR matrix structure through the core library
    const qrOptions: QRCode.QRCodeOptions = {
      errorCorrectionLevel: logoDataUrl ? 'H' : errorCorrectionLevel,
    };
    const qr = QRCode.create(text || 'https://ai.studio/build', qrOptions);
    const count = qr.modules.size;
    const totalModules = count + margin * 2;
    const moduleSize = size / totalModules;

    // Paint Foreground customized modules
    ctx.fillStyle = fgColor;

    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count; col++) {
        const isDark = qr.modules.get(row, col);
        if (!isDark) continue;

        const x = (margin + col) * moduleSize;
        const y = (margin + row) * moduleSize;

        // Filter out positioning detection pattern cubes to keep them perfectly readable to cameras
        const isFinder = 
          (row < 7 && col < 7) || // Top-Left eye
          (row < 7 && col >= count - 7) || // Top-Right eye
          (row >= count - 7 && col < 7); // Bottom-Left eye

        if (moduleShape === 'dot' && !isFinder) {
          ctx.beginPath();
          const r = (moduleSize / 2) * 0.82;
          ctx.arc(
            x + moduleSize / 2,
            y + moduleSize / 2,
            r,
            0,
            Math.PI * 2
          );
          ctx.fill();
        } else if (moduleShape === 'rounded' && !isFinder) {
          ctx.beginPath();
          const r = moduleSize * 0.3;
          const pad = 0.4;
          const dim = moduleSize - pad * 2;
          ctx.roundRect
            ? ctx.roundRect(x + pad, y + pad, dim, dim, r)
            : ctx.rect(x + pad, y + pad, dim, dim);
          ctx.fill();
        } else {
          // Square or Finder Pattern eye matrix - draw overlapping tiny scale to avoid hairline alignment borders
          ctx.fillRect(x - 0.1, y - 0.1, moduleSize + 0.2, moduleSize + 0.2);
        }
      }
    }

    // 2. If a logo is provided, draw it in the center with an isolation shield
    if (logoDataUrl) {
      await new Promise<void>((resolve, reject) => {
        const img = new Image();
        img.src = logoDataUrl;
        img.crossOrigin = 'anonymous'; // Avoid tainted canvas problems
        img.onload = () => {
          // Calculate logo dimensions
          const pct = Math.min(Math.max(logoSize, 10), 30) / 100;
          const logoWidth = size * pct;
          const logoHeight = (img.naturalHeight / img.naturalWidth) * logoWidth;

          // Align centered
          const xl = (size - logoWidth) / 2;
          const yl = (size - logoHeight) / 2;

          ctx.save();

          // Isolation shield cushion background
          const pad = logoMargin;
          ctx.fillStyle = bgColor;
          
          ctx.beginPath();
          ctx.roundRect 
            ? ctx.roundRect(xl - pad, yl - pad, logoWidth + pad * 2, logoHeight + pad * 2, 4)
            : ctx.rect(xl - pad, yl - pad, logoWidth + pad * 2, logoHeight + pad * 2);
          ctx.fill();

          // Brand Logo image overlay
          ctx.drawImage(img, xl, yl, logoWidth, logoHeight);

          ctx.restore();
          resolve();
        };

        img.onerror = (e) => {
          console.error('Failed to load center logo image overlay.', e);
          reject(e);
        };
      });
    }
  } catch (err) {
    console.error('Error drawing customizable QR code:', err);
    throw err;
  }
}

/**
 * Downloads the current canvas assembly as a PNG image file.
 */
export function downloadCanvasAsPNG(canvas: HTMLCanvasElement, filename: string = 'qrcode.png'): void {
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Generates an SVG representation of the QR code using raw paths.
 */
export async function getQRCodeAsSVG(config: QRCodeConfig): Promise<string> {
  const { text, fgColor, bgColor, errorCorrectionLevel, margin, size, moduleShape, logoDataUrl } = config;

  const qrOptions: QRCode.QRCodeOptions = {
    errorCorrectionLevel: logoDataUrl ? 'H' : errorCorrectionLevel,
  };
  const qr = QRCode.create(text || 'https://ai.studio/build', qrOptions);
  const count = qr.modules.size;
  const totalModules = count + margin * 2;
  const moduleSize = size / totalModules;

  let svgPaths = '';

  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.modules.get(row, col)) {
        const x = (margin + col) * moduleSize;
        const y = (margin + row) * moduleSize;

        const isFinder = 
          (row < 7 && col < 7) || 
          (row < 7 && col >= count - 7) || 
          (row >= count - 7 && col < 7);

        if (moduleShape === 'dot' && !isFinder) {
          const cx = (x + moduleSize / 2).toFixed(2);
          const cy = (y + moduleSize / 2).toFixed(2);
          const r = ((moduleSize / 2) * 0.82).toFixed(2);
          svgPaths += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fgColor}" />\n`;
        } else if (moduleShape === 'rounded' && !isFinder) {
          const r = (moduleSize * 0.3).toFixed(2);
          const w = (moduleSize - 0.8).toFixed(2);
          svgPaths += `<rect x="${(x + 0.4).toFixed(2)}" y="${(y + 0.4).toFixed(2)}" width="${w}" height="${w}" rx="${r}" fill="${fgColor}" />\n`;
        } else {
          // Square block / Finder Pattern modules
          const w = (moduleSize + 0.1).toFixed(2);
          svgPaths += `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w}" height="${w}" fill="${fgColor}" />\n`;
        }
      }
    }
  }

  let logoSvg = '';
  if (logoDataUrl) {
    const pct = Math.min(Math.max(config.logoSize, 10), 30) / 100;
    const logoWidth = size * pct;
    const logoHeight = logoWidth; 
    const xl = (size - logoWidth) / 2;
    const yl = (size - logoHeight) / 2;
    const pad = config.logoMargin;

    logoSvg += `<rect x="${(xl - pad).toFixed(2)}" y="${(yl - pad).toFixed(2)}" width="${(logoWidth + pad * 2).toFixed(2)}" height="${(logoHeight + pad * 2).toFixed(2)}" rx="4" fill="${bgColor}" />\n`;
    logoSvg += `<image href="${logoDataUrl}" x="${xl.toFixed(2)}" y="${yl.toFixed(2)}" width="${logoWidth.toFixed(2)}" height="${logoHeight.toFixed(2)}" />\n`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
  <rect width="100%" height="100%" fill="${bgColor}" />
  <g>
    ${svgPaths}
  </g>
  ${logoSvg}
</svg>`;
}

/**
 * Triggers browser download of custom SVG file content.
 */
export function downloadSVG(svgContent: string, filename: string = 'qrcode.svg'): void {
  const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
