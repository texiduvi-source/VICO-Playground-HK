import React, { useEffect, useRef } from 'react';

export interface BlurRegion {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  w: number; // normalized 0..1
  h: number; // normalized 0..1
}

/**
 * Privacy blur zones (normalized 0..1) for uploaded Hong Kong photos so pedestrians/faces
 * are softened automatically in both 3D world textures and 2D photo galleries.
 */
export const PHOTO_PRIVACY_BLUR_MAP: Record<string, BlurRegion[]> = {
  'ppl2_e2851ee4.webp': [
    { x: 0.0, y: 0.1, w: 1.0, h: 0.85 },
  ],
  'Entrance_and_exit_A1_tts_c019210b.jpg': [
    { x: 0.0, y: 0.58, w: 1.0, h: 0.42 },
  ],
  'North_Point_Station_Exit_B1_b0ef06be.jpg': [
    { x: 0.0, y: 0.4, w: 0.34, h: 0.48 },
    { x: 0.56, y: 0.42, w: 0.44, h: 0.46 },
  ],
  '711_cb33e45f.webp': [
    { x: 0.12, y: 0.36, w: 0.18, h: 0.25 },
    { x: 0.9, y: 0.42, w: 0.1, h: 0.35 },
  ],
  'avenidadelaasestrellas_1a541704.jpg': [
    { x: 0.0, y: 0.5, w: 0.36, h: 0.32 },
    { x: 0.56, y: 0.5, w: 0.44, h: 0.28 },
  ],
  'avstars_87a77553.jfif': [
    { x: 0.66, y: 0.58, w: 0.34, h: 0.35 },
  ],
  'brucenoche_b7aebb64.jpg': [
    { x: 0.44, y: 0.54, w: 0.1, h: 0.2 },
    { x: 0.78, y: 0.54, w: 0.2, h: 0.22 },
  ],
  'sturbucks_cae98414.jpg': [
    { x: 0.0, y: 0.55, w: 1.0, h: 0.45 },
  ],
  'hong-kong-observation-wheel_0e8f18a4.webp': [
    { x: 0.0, y: 0.72, w: 1.0, h: 0.28 },
  ],
  'Tsim-Sha-Tsui-Promenade-and-Salisbury-Garden_616600e3.jpg': [
    { x: 0.0, y: 0.64, w: 1.0, h: 0.28 },
  ],
  'Tsim-Sha-Tsui-Promenade-and-Salisbury-Garden-_83d3b3f4.jpg': [
    { x: 0.0, y: 0.58, w: 1.0, h: 0.34 },
  ],
  'promedae_89c6a21d.webp': [
    { x: 0.0, y: 0.62, w: 0.42, h: 0.32 },
  ],
  'promedae_tssuei_d20dd4dc.jpg': [
    { x: 0.0, y: 0.62, w: 1.0, h: 0.34 },
  ],
  'ferry_028c44cd.jfif': [
    { x: 0.68, y: 0.42, w: 0.14, h: 0.28 },
  ],
  'bus_b5c04e25.jpg': [
    { x: 0.08, y: 0.54, w: 0.12, h: 0.24 },
    { x: 0.9, y: 0.58, w: 0.1, h: 0.24 },
  ],
  'taxi1_44503cd9.webp': [
    { x: 0.0, y: 0.45, w: 1.0, h: 0.38 },
  ],
  'mtr3_38867523.jpg': [
    { x: 0.0, y: 0.42, w: 1.0, h: 0.48 },
  ],
  'mtr5_b18d00ad.webp': [
    { x: 0.0, y: 0.45, w: 1.0, h: 0.45 },
  ],
};

export function getPrivacyBlurRegions(url: string): BlurRegion[] {
  const filename = url.split('/').pop()?.split('?')[0] || '';
  return PHOTO_PRIVACY_BLUR_MAP[filename] || [];
}

/**
 * Draws an HTMLImageElement onto a 2D canvas and blurs any pedestrian/face regions cleanly.
 */
export function drawPrivacySanitizedImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
  photoUrl: string
) {
  ctx.save();
  ctx.drawImage(img, 0, 0, width, height);
  const regions = getPrivacyBlurRegions(photoUrl);
  for (const r of regions) {
    const rx = Math.floor(r.x * width);
    const ry = Math.floor(r.y * height);
    const rw = Math.max(8, Math.ceil(r.w * width));
    const rh = Math.max(8, Math.ceil(r.h * height));
    ctx.save();
    ctx.beginPath();
    ctx.rect(rx, ry, rw, rh);
    ctx.clip();
    ctx.filter = 'blur(16px)';
    ctx.drawImage(img, 0, 0, width, height);
    ctx.restore();
  }
  ctx.restore();
}

interface SanitizedPhotoProps {
  src: string;
  alt: string;
  className?: string;
}

export const SanitizedPhoto: React.FC<SanitizedPhotoProps> = ({ src, alt, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let active = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!active || !canvasRef.current) return;
      const canvas = canvasRef.current;
      canvas.width = 640;
      canvas.height = 380;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        drawPrivacySanitizedImage(ctx, img, canvas.width, canvas.height, src);
      }
    };
    img.src = src;
    return () => {
      active = false;
    };
  }, [src]);

  return React.createElement('canvas', {
    ref: canvasRef,
    'aria-label': alt,
    role: 'img',
    className,
  });
};
