export default async function handler(req, res) {
  // إعدادات CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // التحقق من وجود مفتاح ImgBB في Vercel
  if (!process.env.IMGBB_API_KEY) {
    return res.status(500).json({
      error: "Server config error",
      details: "Missing: IMGBB_API_KEY in Vercel Environment Variables"
    });
  }

  try {
    const { file } = req.body || {};

    // التحقق من الصورة
    if (!file || typeof file !== "string" || !file.startsWith("data:image/")) {
      return res.status(400).json({ error: "Invalid image data" });
    }
    if (file.length > 7 * 1024 * 1024) {
      return res.status(413).json({ error: "Image too large (max 7MB)" });
    }

    // ImgBB محتاج الـ Base64 من غير المقدمة
    const pureBase64 = file.replace(/^data:image\/\w+;base64,/, '');

    // تجهيز الطلب لـ ImgBB
    const formData = new FormData();
    formData.append('image', pureBase64);
    formData.append('key', process.env.IMGBB_API_KEY);

    // ✅ إضافة User-Agent عشان Vercel ميتحظرش من ImgBB
    const response = await fetch('https://api.imgbb.com/1/upload', {
      method: 'POST',
      body: formData,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });

    const result = await response.json();

    // لو ImgBB رفض الطلب
    if (!result.success) {
      throw new Error(result.error?.message || 'ImgBB rejected the upload');
    }

    // إرجاع الرابط
    return res.status(200).json({
      url: result.data.url,
      id: result.data.id
    });

  } catch (err) {
    console.error("=== IMGBB ERROR ===");
    console.error("Message:", err.message);

    return res.status(500).json({
      error: "Upload failed",
      details: err.message || "Unknown error"
    });
  }
}

// زيادة حجم الـ Body المسموح بيه
export const config = {
  api: { bodyParser: { sizeLimit: "10mb" } }
};
