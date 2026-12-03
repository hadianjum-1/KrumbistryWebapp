import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { uploadImageToCloudinary } from "@/lib/cloudinary";
import { db } from "@/lib/db";

const MAX_FILE_SIZE = 8 * 1024 * 1024; // 8MB
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const ALLOWED_FOLDERS = new Set([
  "krumbistry/products",
  "krumbistry/categories",
  "krumbistry/custom-orders",
  "krumbistry/general",
]);
const DATA_URI_IMAGE_REGEX = /^data:image\/(jpeg|jpg|png|webp|gif);base64,([A-Za-z0-9+/=]+)$/;

function sanitizeFolder(requested?: string | null): string {
  if (!requested) return "krumbistry/products";
  const cleaned = requested.trim();
  return ALLOWED_FOLDERS.has(cleaned) ? cleaned : "krumbistry/products";
}

export async function POST(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const contentType = request.headers.get("content-type") || "";

    let fileDataUri = "";
    let folder = "krumbistry/products";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file") as File | null;
      const customFolder = formData.get("folder") as string | null;
      folder = sanitizeFolder(customFolder);

      if (!file) {
        return NextResponse.json({ success: false, error: "No image file provided" }, { status: 400 });
      }

      if (file.size > MAX_FILE_SIZE) {
        return NextResponse.json({ success: false, error: "File exceeds 8MB maximum size limit" }, { status: 400 });
      }

      if (!ALLOWED_MIME_TYPES.includes(file.type)) {
        return NextResponse.json(
          { success: false, error: "Unsupported image format. Please upload JPG, PNG, or WEBP." },
          { status: 400 }
        );
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      fileDataUri = `data:${file.type};base64,${buffer.toString("base64")}`;
    } else {
      const json = await request.json();
      if (typeof json.file !== "string" || !DATA_URI_IMAGE_REGEX.test(json.file)) {
        return NextResponse.json(
          { success: false, error: "Unsupported image data format." },
          { status: 400 }
        );
      }
      const base64Body = json.file.split(",")[1] || "";
      const decodedBytes = Math.floor((base64Body.length * 3) / 4);
      if (decodedBytes > MAX_FILE_SIZE) {
        return NextResponse.json(
          { success: false, error: "File exceeds 8MB maximum size limit" },
          { status: 400 }
        );
      }
      fileDataUri = json.file;
      folder = sanitizeFolder(typeof json.folder === "string" ? json.folder : null);
    }

    const upload = await uploadImageToCloudinary(fileDataUri, folder);

    // Save index in UploadedAsset asynchronously (does not block client upload response)
    db.uploadedAsset
      .create({
        data: {
          publicId: upload.publicId,
          secureUrl: upload.secureUrl,
          format: upload.format,
          width: upload.width,
          height: upload.height,
          bytes: upload.bytes,
          folder,
        },
      })
      .catch((e) => {
        console.warn("UploadedAsset record creation fallback:", e);
      });

    return NextResponse.json({
      success: true,
      url: upload.secureUrl,
      publicId: upload.publicId,
    });
  } catch (error: unknown) {
    console.error("POST /api/admin/upload error:", error);
    const message = error instanceof Error ? error.message : "Image upload failed";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

