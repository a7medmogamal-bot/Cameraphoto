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
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const { file } = req.body || {};
    if (!file || typeof file !== "string" || !file.startsWith("data:image/")) {
      return res.status(400).json({ error: "Invalid image data" });
    }
    if (file.length > 7 * 1024 * 1024) {
      return res.status(413).json({ error: "Image too large" });
    }

    const result = await cloudinary.uploader.upload(file, {
      folder: "simulation-captures",
      resource_type: "image",
      transformation: [{ quality: "auto:good", fetch_format: "auto" }]
    });

    return res.status(200).json({
      url: result.secure_url,
      public_id: result.public_id
    });
  } catch (err) {
    console.error("Upload error:", err);
    return res.status(500).json({ error: "Upload failed" });
  }
}

export const config = {
  api: { bodyParser: { sizeLimit: "10mb" } }
};
