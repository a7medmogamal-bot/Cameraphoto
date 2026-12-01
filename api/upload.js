import pkg from "cloudinary";
const { v2: cloudinary } = pkg;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  // الـ Unsigned محتاج الـ Cloud Name بس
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

  // التحقق من المتغيرات
  if (!process.env.CLOUDINARY_CLOUD_NAME) {
    return res.status(500).json({
      error: "Server config error",
      details: "Missing: CLOUDINARY_CLOUD_NAME"
    });
  }

  try {
    const { file } = req.body || {};

    if (!file || typeof file !== "string" || !file.startsWith("data:image/")) {
      return res.status(400).json({ error: "Invalid image data" });
    }

    if (file.length > 7 * 1024 * 1024) {
      return res.status(413).json({ error: "Image too large (max 7MB)" });
    }

    // ✅ الرفع باستخدام Unsigned Upload
    // استبدل "Camera" باسم الـ Preset بتاعك لو مختلف
    const result = await cloudinary.uploader.unsigned_upload(file, "Camera", {
      folder: "simulation-captures"
    });

    return res.status(200).json({
      url: result.secure_url,
      public_id: result.public_id
    });

  } catch (err) {
    console.error("=== CLOUDINARY ERROR ===");
    console.error("Name:", err.name);
    console.error("Message:", err.message);
    console.error("HTTP Code:", err.http_code);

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
