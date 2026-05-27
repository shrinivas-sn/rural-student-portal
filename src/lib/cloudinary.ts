// Cloudinary unsigned upload — preserved from app-code/js/storage.js.
// Uploads are disabled in recruiter mode to prevent binary file accumulation.
const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || "dvkyuijdp";
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || "student_uploads";

export async function uploadFileToCloudinary(file: Blob | File): Promise<string | null> {
  // Block uploads in recruiter sandbox — no binary storage for sandbox sessions.
  if (typeof window !== "undefined" && sessionStorage.getItem("recruiter_mode") === "1") {
    return null;
  }
  const resourceType = (file as File).type?.startsWith("image/") ? "image" : "raw";
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", UPLOAD_PRESET);

  try {
    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${resourceType}/upload`,
      { method: "POST", body: formData },
    );
    if (!res.ok) throw new Error("Cloudinary error");
    const data = await res.json();
    return data.secure_url as string;
  } catch (e) {
    console.error("Upload to Cloudinary failed:", e);
    return null;
  }
}

// Client-side image compression (mirrors compressImage in storage.js)
export function compressImage(file: File, maxWidth = 300, quality = 0.6): Promise<Blob> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      resolve(file);
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas unsupported"));
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (!blob) return reject(new Error("Compression failed"));
            resolve(blob);
          },
          "image/jpeg",
          quality,
        );
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

// Cloudinary download URL (force attachment)
export function toDownloadUrl(url: string): string {
  const parts = url.split("/upload/");
  if (parts.length === 2) return `${parts[0]}/upload/fl_attachment/${parts[1]}`;
  return url;
}
