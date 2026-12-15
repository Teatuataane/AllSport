// ─── A chosen photo, made into a small square JPEG on the phone ──────────────
//
// Browser only (canvas). The middle square of the picture, PHOTO_SIZE pixels
// across: a few tens of KB, well under the bucket's 300 KB limit. Drawing it
// through a canvas also drops the file's EXIF (GPS position, camera), which a
// phone photo straight from the camera roll carries.

import { PHOTO_SIZE } from '@/lib/avatar'

export async function squareJpeg(file: File, size = PHOTO_SIZE): Promise<Blob> {
  if (!file.type.startsWith('image/')) throw new Error('Choose a picture.')
  // createImageBitmap applies the EXIF rotation, so a portrait phone photo is upright.
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const side = Math.min(bmp.width, bmp.height)
  const sx = (bmp.width - side) / 2
  // A little above the middle: faces sit in the upper half of most portraits.
  const sy = Math.max(0, (bmp.height - side) / 2 - (bmp.height - side) * 0.2)
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('This browser cannot resize pictures.')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bmp, sx, sy, side, side, 0, 0, size, size)
  bmp.close()
  const blob = await new Promise<Blob | null>(res => canvas.toBlob(res, 'image/jpeg', 0.85))
  if (!blob) throw new Error('Could not read that picture.')
  return blob
}
