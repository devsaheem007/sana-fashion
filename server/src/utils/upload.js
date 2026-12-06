import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { v2 as cloudinary } from 'cloudinary';
import { AppError } from './helpers.js';

const ALLOWED = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
export const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');

// Files stay in memory, are validated, then go to Cloudinary (or the local folder).
export const uploader = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 8 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED[file.mimetype]) return cb(new AppError('Only JPG, PNG or WebP images up to 5MB are allowed'));
    cb(null, true);
  },
});

// Check the real file signature, not just the mimetype the browser claims.
function looksLikeImage(buf) {
  const hex = buf.subarray(0, 12).toString('hex');
  return hex.startsWith('ffd8ff') || hex.startsWith('89504e47') || (hex.startsWith('52494646') && hex.slice(16, 24) === '57454250');
}

const cloudOn = () => !!(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

export async function storeImage(file, folder = 'sana-fashion') {
  if (!looksLikeImage(file.buffer)) throw new AppError('That file is not a valid image');
  if (cloudOn()) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
    const r = await new Promise((resolve, reject) => {
      cloudinary.uploader.upload_stream({ folder, resource_type: 'image' }, (e, out) => (e ? reject(e) : resolve(out))).end(file.buffer);
    });
    return { url: r.secure_url, publicId: r.public_id };
  }
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const name = `${crypto.randomBytes(12).toString('hex')}${ALLOWED[file.mimetype]}`; // random name, extension from allow-list
  fs.writeFileSync(path.join(UPLOAD_DIR, name), file.buffer);
  return { url: `/uploads/${name}`, publicId: `local:${name}` };
}

export async function removeImage(publicId) {
  if (!publicId) return;
  try {
    if (publicId.startsWith('local:')) {
      fs.rmSync(path.join(UPLOAD_DIR, path.basename(publicId.slice(6))), { force: true });
    } else if (cloudOn()) {
      await cloudinary.uploader.destroy(publicId);
    }
  } catch { /* best effort */ }
}
