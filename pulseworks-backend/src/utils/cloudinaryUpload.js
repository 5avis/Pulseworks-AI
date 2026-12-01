import cloudinary from '../config/cloudinary.js';

function assertCloudinaryConfigured() {
  if (
    !process.env.CLOUDINARY_CLOUD_NAME ||
    !process.env.CLOUDINARY_API_KEY ||
    !process.env.CLOUDINARY_API_SECRET
  ) {
    const error = new Error('Cloudinary credentials are not configured.');
    error.statusCode = 500;
    throw error;
  }
}

// Upload an in-memory image buffer to Cloudinary using upload_stream
export function uploadImageBuffer(buffer) {
  assertCloudinaryConfigured();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'pulseworks/attachments',
        resource_type: 'image',
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        if (!result?.secure_url || !result?.public_id) {
          return reject(new Error('Cloudinary upload failed to return URL metadata.'));
        }
        return resolve({
          secure_url: result.secure_url,
          public_id: result.public_id,
        });
      }
    );

    stream.end(buffer);
  });
}

// Delete an uploaded image from Cloudinary by its public_id
export async function deleteImageFromCloudinary(publicId) {
  assertCloudinaryConfigured();
  return cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
}
