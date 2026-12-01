import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true
});

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // 1) التحقق من متغيرات البيئة
  const missing = [];
  if (!process.env.CLOUDINARY_CLOUD_NAME) missing.push("CLOUDINARY_CLOUD_NAME");
  if (!process.env.CLOUDINARY_API_KEY)    missing.push("CLOUDINARY_API_KEY");
  if (!process.env.CLOUDINARY_API_SECRET) missing.push("CLOUDINARY_API_SECRET");

  if (missing.length > 0) {
    console.error("Missing env vars:", missing);
    return res.status(500).json({
      error: "Server config error",
      details: `Missing: ${missing.join(", ")}`
    });
  }

  try {
    // 2) التحقق من البيانات
    const { file } = req.body || {};

    if (!file) {
      return res.status(400).json({ error: "No file provided" });
    }
    if (typeof file !== "string") {
      return res.status(400).json({ error: "File must be a string" });
    }
    if (!file.startsWith("data:image/")) {
      return res.status(400).json({ error: "Invalid image format" });
    }
    if (file.length > 7 * 1024 * 1024) {
      return res.status(413).json({ error: "Image too large (max 7MB)" });
    }

    // 3) الرفع على Cloudinary
    const result = await cloudinary.uploader.upload(file, {
      folder: "simulation-captures",
      resource_type: "image"
    });

    return res.status(200).json({
      url: result.secure_url,
      public_id: result.public_id
    });

  } catch (err) {
    // 4) عرض تفاصيل الخطأ الحقيقية
    console.error("=== CLOUDINARY ERROR ===");
    console.error("Name:", err.name);
    console.error("Message:", err.message);
    console.error("HTTP Code:", err.http_code);
    console.error("Full:", JSON.stringify(err, null, 2));

    return res.status(err.http_code || 500).json({
      error: "Upload failed",
      details: err.message || "Unknown error",
      code: err.http_code || null
    });
  }
}

export const config = {
  api: { bodyParser: { sizeLimit: "10mb" } }
};
