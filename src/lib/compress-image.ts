/**
 * Client-side image compression before uploading to /api/admin/upload.
 * Keeps phone camera photos well under Vercel's 4.5 MB serverless body limit
 * while preserving crisp gallery quality (up to 1800px) and fast page loads.
 */
export async function compressImageFile(
  file: File,
  opts: { maxSide?: number; quality?: number; preservePng?: boolean } = {},
): Promise<File> {
  const maxSide = opts.maxSide ?? 1800
  const quality = opts.quality ?? 0.86
  const preservePng = opts.preservePng ?? false

  if (!file.type.startsWith("image/")) return file
  // Small files don't need re-encoding unless they are huge megapixel images
  if (preservePng && file.type === "image/png" && file.size <= 1.5 * 1024 * 1024) return file

  try {
    const img = await loadImage(file)
    const scale = Math.min(1, maxSide / Math.max(img.width, img.height, 1))
    const width = Math.max(1, Math.round(img.width * scale))
    const height = Math.max(1, Math.round(img.height * scale))

    const canvas = document.createElement("canvas")
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext("2d")
    if (!ctx) return file
    ctx.drawImage(img, 0, 0, width, height)

    const outType = preservePng ? "image/png" : "image/webp"
    let blob = await toBlob(canvas, outType, quality)
    // Fallback to JPEG if browser cannot encode WebP (or if output somehow grew)
    if (!blob || (!preservePng && blob.type !== "image/webp")) {
      blob = await toBlob(canvas, "image/jpeg", quality)
    }
    if (!blob) return file
    if (blob.size >= file.size && file.size <= 3.5 * 1024 * 1024) return file

    const ext = blob.type === "image/png" ? "png" : blob.type === "image/webp" ? "webp" : "jpg"
    const base = file.name.replace(/\.[^.]+$/, "") || "image"
    return new File([blob], `${base}.${ext}`, { type: blob.type })
  } catch {
    return file
  }
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = (e) => {
      URL.revokeObjectURL(url)
      reject(e)
    }
    img.src = url
  })
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality))
}
