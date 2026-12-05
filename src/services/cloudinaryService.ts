import { v2 as cloudinary } from "cloudinary";
import { env } from "../config/env";

let configured = false;

function ensure(): void {
  if (configured) return;
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
  });
  configured = true;
}

export async function uploadAuthenticated(
  buffer: Buffer,
  resourceType: "image" | "video",
  filename: string
): Promise<{ publicId: string }> {
  ensure();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        type: "authenticated",
        resource_type: resourceType,
        folder: "lanchi",
        filename_override: filename,
        use_filename: true,
        unique_filename: true,
      },
      (error, result) => {
        if (error || !result?.public_id) {
          reject(error ?? new Error("Cloudinary upload failed"));
          return;
        }
        resolve({ publicId: result.public_id });
      }
    );
    stream.end(buffer);
  });
}

export function signedUrl(
  publicId: string,
  resourceType: "image" | "video",
  ttlSeconds = 300
): string {
  ensure();
  const expiresAt = Math.floor(Date.now() / 1000) + ttlSeconds;
  return cloudinary.url(publicId, {
    type: "authenticated",
    resource_type: resourceType,
    sign_url: true,
    secure: true,
    expires_at: expiresAt,
  });
}

export async function destroyAsset(
  publicId: string,
  resourceType: "image" | "video"
): Promise<void> {
  ensure();
  await cloudinary.uploader.destroy(publicId, {
    type: "authenticated",
    resource_type: resourceType,
  });
}
