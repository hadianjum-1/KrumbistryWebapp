import { NextRequest, NextResponse } from "next/server";
import { uploadImageToCloudinary } from "@/lib/cloudinary";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic"];
const DATA_URI_IMAGE_REGEX = /^data:image\/(jpeg|jpg|png|webp|heic);base64,([A-Za-z0-9+/=]+)$/;

export async function POST(request: NextRequest) {
  try {
    const clientIp = getClientIp(request);
    const rateLimit = checkRateLimit(`public_upload:${clientIp}`, {
      maxAttempts: 15,
      windowMs: 10 * 60 * 1000,
    });

    if (!rateLimit.allowed) {
      return NextResponse.json(
        { success: false, error: "Too many uploads. Please wait a few minutes and try again." },
        { status: 429, headers: { "Retry-After": String(rateLimit.retryAfterSeconds) } }
      );
    }

    const contentType = request.headers.get("content-type") || "";

    let fileDataUri = "";
    const folder = "krumbistry/custom-orders";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file") as File | null;

      if (!file) {
        return NextResponse.json(
          { success: false, error: "No image file provided" },
          { status: 400 }
        );
      }

      if (file.size > MAX_FILE_SIZE) {
        return NextResponse.json(
          { success: false, error: "File exceeds 5MB size limit" },
          { status: 400 }
        );
      }

      if (!ALLOWED_MIME_TYPES.includes(file.type)) {
        return NextResponse.json(
          { success: false, error: "Please upload a JPG, PNG, or WEBP image." },
          { status: 400 }
        );
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      fileDataUri = `data:${file.type};base64,${buffer.toString("base64")}`;
    } else {
      const json = await request.json();
      if (typeof json.file !== "string" || !DATA_URI_IMAGE_REGEX.test(json.file)) {
        return NextResponse.json(
          { success: false, error: "Invalid image data. Please upload a JPG, PNG, or WEBP image." },
          { status: 400 }
        );
      }
      const base64Body = json.file.split(",")[1] || "";
      const decodedBytes = Math.floor((base64Body.length * 3) / 4);
      if (decodedBytes > MAX_FILE_SIZE) {
        return NextResponse.json(
          { success: false, error: "File exceeds 5MB size limit" },
          { status: 400 }
        );
      }
      fileDataUri = json.file;
    }

    const upload = await uploadImageToCloudinary(fileDataUri, folder);

    return NextResponse.json({
      success: true,
      url: upload.secureUrl,
      publicId: upload.publicId,
    });
  } catch (error: unknown) {
    console.error("POST /api/upload error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to upload reference photo." },
      { status: 500 }
    );
  }
}

