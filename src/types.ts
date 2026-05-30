export interface QRCodeConfig {
  text: string;
  fgColor: string;
  bgColor: string;
  errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H'; // Low, Medium, Quartile, High
  margin: number; // Quiet zone in modules
  size: number; // Pixels
  logoDataUrl?: string; // Data URL of the uploaded logo image
  logoSize: number; // Percentage of QR code size, e.g. 20 (meaning 20%)
  logoMargin: number; // Pixel margin around logo
  moduleShape: 'square' | 'rounded' | 'dot'; // Shape of the QR modules
}

export interface HistoryItem {
  id: string;
  text: string;
  timestamp: number;
  config: QRCodeConfig;
}
