// receipt-image.ts — gets any photo a phone gives us ready to upload as a
// bank transfer receipt. The server takes JPEG, PNG or WebP up to 5 MB, but
// phones often give HEIC (iPhone) or very large camera photos. Those are
// redrawn here as a JPEG of at most 2400 px, which keeps a receipt readable.

export const RECEIPT_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const RECEIPT_MAX_BYTES = 5 * 1024 * 1024;
const MAX_SIDE = 2400;

async function decode(file: File): Promise<{ source: CanvasImageSource; width: number; height: number; close: () => void }> {
  if ("createImageBitmap" in window) {
    try {
      const bitmap = await createImageBitmap(file);
      return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
    } catch {
      // Fall back to an <img>, which some browsers decode more formats with (e.g. HEIC on iPhone).
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return { source: image, width: image.naturalWidth, height: image.naturalHeight, close: () => URL.revokeObjectURL(url) };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

/**
 * Returns the file itself when it's already fine, or a JPEG copy. Throws an
 * Error with a message to show the customer when the photo can't be used.
 */
export async function prepareReceiptImage(file: File): Promise<File> {
  if (RECEIPT_TYPES.includes(file.type) && file.size <= RECEIPT_MAX_BYTES) return file;
  if (file.type && !file.type.startsWith("image/") && !/\.(heic|heif)$/i.test(file.name)) {
    throw new Error("Choose a photo or screenshot of the receipt.");
  }
  let picture;
  try {
    picture = await decode(file);
  } catch {
    throw new Error("This photo can't be opened here. Take a screenshot of the receipt and upload that instead.");
  }
  try {
    const scale = Math.min(1, MAX_SIDE / Math.max(picture.width, picture.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(picture.width * scale));
    canvas.height = Math.max(1, Math.round(picture.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("no canvas");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(picture.source, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob || blob.size > RECEIPT_MAX_BYTES) throw new Error("too big");
    const name = `${file.name.replace(/\.[^.]+$/, "") || "receipt"}.jpg`;
    return new File([blob], name, { type: "image/jpeg" });
  } catch {
    throw new Error("This photo couldn't be prepared. Take a screenshot of the receipt and upload that instead.");
  } finally {
    picture.close();
  }
}
