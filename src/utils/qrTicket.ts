import QRCode from 'qrcode';
import { EventItem, GuestItem } from '../types';

export function buildQrPayload(eventId: string, guestId: string): string {
  return JSON.stringify({ event_id: eventId, guest_id: guestId });
}

export async function generateQrDataUrl(
  eventId: string,
  guestId: string,
  darkColor = '#18181B'
): Promise<string> {
  const payload = buildQrPayload(eventId, guestId);
  return QRCode.toDataURL(payload, {
    width: 512,
    margin: 2,
    color: {
      dark: darkColor,
      light: '#FFFFFF',
    },
    errorCorrectionLevel: 'M',
  });
}

export async function downloadTicketPng(
  event: EventItem,
  guest: GuestItem,
  brandName: string
): Promise<void> {
  const qrDataUrl = await generateQrDataUrl(event.eventId, guest.guestId, '#18181B');

  const canvas = document.createElement('canvas');
  const width = 760;
  const height = 1040;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background
  ctx.fillStyle = '#F9F8F6';
  ctx.fillRect(0, 0, width, height);

  // Outer card
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#E4E2DC';
  ctx.lineWidth = 2;
  roundRect(ctx, 40, 40, width - 80, height - 80, 24);
  ctx.fill();
  ctx.stroke();

  // Top accent bar
  ctx.fillStyle = event.warnaTema || '#8C6D46';
  roundRectTop(ctx, 40, 40, width - 80, 18, 24);
  ctx.fill();

  // E-Ticket Kicker
  ctx.fillStyle = '#71717A';
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('E-TICKET UNDANGAN DIGITAL', width / 2, 118);

  // Couple / Event Title
  ctx.fillStyle = '#18181B';
  ctx.font = '600 44px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(`${event.mempelai1} & ${event.mempelai2}`, width / 2, 180);

  ctx.fillStyle = '#52525B';
  ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(event.judulAcara, width / 2, 222);

  // Divider
  ctx.strokeStyle = '#E4E4E7';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(100, 256);
  ctx.lineTo(width - 100, 256);
  ctx.stroke();

  // Guest Name
  ctx.fillStyle = '#71717A';
  ctx.font = '500 17px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('KEPADA YTH.', width / 2, 304);

  ctx.fillStyle = '#18181B';
  ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(guest.namaTamu, width / 2, 348);

  // Category tag
  const isVip = guest.kategori === 'VIP';
  ctx.fillStyle = isVip ? '#FEF3C7' : '#F4F4F5';
  ctx.strokeStyle = isVip ? '#D97706' : '#D4D4D8';
  ctx.lineWidth = 1.5;
  roundRect(ctx, width / 2 - 110, 372, 220, 40, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isVip ? '#92400E' : '#3F3F46';
  ctx.font = '700 17px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    isVip ? `TAMU VIP · ${guest.jumlahOrang} ORANG` : `REGULER · ${guest.jumlahOrang} ORANG`,
    width / 2,
    398
  );

  // QR Image
  const img = new Image();
  img.src = qrDataUrl;
  await new Promise<void>((resolve) => {
    img.onload = () => resolve();
  });

  const qrSize = 330;
  const qrX = (width - qrSize) / 2;
  const qrY = 445;

  ctx.strokeStyle = '#E4E4E7';
  ctx.lineWidth = 1.5;
  roundRect(ctx, qrX - 18, qrY - 18, qrSize + 36, qrSize + 36, 16);
  ctx.stroke();

  ctx.drawImage(img, qrX, qrY, qrSize, qrSize);

  // Guest ID
  ctx.fillStyle = '#52525B';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText(`${event.eventId} · ${guest.guestId}`, width / 2, 838);

  // Date & Venue
  ctx.fillStyle = '#18181B';
  ctx.font = '600 19px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${event.tanggal} · ${event.waktu}`, width / 2, 888);

  ctx.fillStyle = '#71717A';
  ctx.font = '500 17px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(event.namaLokasi, width / 2, 918);

  // Footer
  ctx.fillStyle = '#A1A1AA';
  ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`Powered by ${brandName}`, width / 2, 972);

  const link = document.createElement('a');
  link.download = `E-Ticket-${event.slug}-${guest.guestId}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function roundRectTop(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, 0);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
