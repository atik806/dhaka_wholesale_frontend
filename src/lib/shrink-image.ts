/** Longest side after shrinking: plenty to judge a product by, small enough for mobile data. */
const MAX_SIDE = 1600;

/**
 * Phone photos are often 5 to 10 MB while the upload allows 2 MB, so scale them
 * down in the browser first. Small files and formats the browser cannot read
 * are passed on untouched.
 */
export async function shrinkImage(file: File, limit = 2 * 1024 * 1024): Promise<File> {
  if (file.size <= limit / 2) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}
