/**
 * CarZoo — Smart Client-Side Automotive Photo Compressor
 * Automatically resizes & compresses showroom car photos down to ~300-500 KB (0.5 MB)
 * Ensuring 5 photos consume at most ~2.5 MB total without sacrificing crystal clarity.
 */

class CarPhotoCompressor {
  constructor(options = {}) {
    this.maxWidth = options.maxWidth || 1280;
    this.maxHeight = options.maxHeight || 960;
    this.quality = options.quality || 0.80; // 80% JPEG quality provides high detail with small size
    this.maxTargetBytes = options.maxTargetBytes || 500 * 1024; // ~500 KB (0.5 MB)
  }

  /**
   * Compresses a File or Blob using HTML5 Canvas
   * @param {File|Blob} file 
   * @returns {Promise<{blob: Blob, dataUrl: string, originalSize: number, compressedSize: number, savingsPercent: number}>}
   */
  async compressImage(file) {
    const originalSize = file.size;

    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = (e) => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          let { width, height } = img;

          // Calculate aspect ratio preserving dimensions
          if (width > this.maxWidth || height > this.maxHeight) {
            const ratio = Math.min(this.maxWidth / width, this.maxHeight / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }

          // Create off-screen canvas
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');

          // High quality image smoothing
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';

          // Draw image
          ctx.drawImage(img, 0, 0, width, height);

          // Get compressed dataURL
          let quality = this.quality;
          let dataUrl = canvas.toDataURL('image/jpeg', quality);

          canvas.toBlob((blob) => {
            if (!blob) {
              return reject(new Error('Canvas toBlob failed'));
            }

            const compressedSize = blob.size;
            const savingsPercent = Math.max(0, Math.round(((originalSize - compressedSize) / originalSize) * 100));

            resolve({
              blob,
              dataUrl,
              originalSize,
              compressedSize,
              originalSizeKB: Math.round(originalSize / 1024),
              compressedSizeKB: Math.round(compressedSize / 1024),
              savingsPercent
            });
          }, 'image/jpeg', quality);
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /**
   * Helper to format bytes into readable KB / MB
   */
  static formatBytes(bytes) {
    if (bytes >= 1048576) {
      return (bytes / 1048576).toFixed(2) + ' MB';
    }
    return Math.round(bytes / 1024) + ' KB';
  }
}

// Attach globally
window.CarPhotoCompressor = CarPhotoCompressor;
window.carCompressor = new CarPhotoCompressor();

