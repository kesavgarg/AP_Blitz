/** Filming tall like a Reel (9:16), whatever shape the camera gives us. */

/** The biggest 9:16 piece from the middle of a picture. */
export function verticalCrop(width: number, height: number) {
  const w = Math.min(width, (height * 9) / 16);
  const h = Math.min(height, (width * 16) / 9);
  return { x: (width - w) / 2, y: (height - h) / 2, w, h };
}

/** True when the camera is already 9:16, like a phone held upright. */
export function isVertical(width: number, height: number) {
  return width > 0 && Math.abs(width / height - 9 / 16) < 0.01;
}

/**
 * What to record. An upright phone's camera is used as it is. Anything else, like a laptop
 * webcam, is cropped to its middle. `video` has to be playing the camera.
 */
export function verticalStream(video: HTMLVideoElement, camera: MediaStream): { stream: MediaStream; stop: () => void } {
  if (isVertical(video.videoWidth, video.videoHeight)) return { stream: camera, stop: () => undefined };

  const canvas = document.createElement("canvas");
  const big = Math.min(video.videoHeight, video.videoWidth) >= 1000;
  canvas.width = big ? 1080 : 720;
  canvas.height = big ? 1920 : 1280;
  const paint = canvas.getContext("2d", { alpha: false });
  if (!paint || !canvas.captureStream) throw new Error("This browser can't crop video.");
  paint.imageSmoothingQuality = "high";

  let over = false;
  const draw = () => {
    if (over) return;
    // Measured every frame, so turning the phone halfway through doesn't stretch anyone.
    const { x, y, w, h } = verticalCrop(video.videoWidth, video.videoHeight);
    if (w && h) paint.drawImage(video, x, y, w, h, 0, 0, canvas.width, canvas.height);
    if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(draw);
    else requestAnimationFrame(draw);
  };
  draw();

  const picture = canvas.captureStream(30);
  return {
    stream: new MediaStream([...picture.getVideoTracks(), ...camera.getAudioTracks()]),
    stop: () => {
      over = true;
      // Only the cropped picture. The microphone belongs to the camera, which may film again.
      picture.getTracks().forEach((track) => track.stop());
    },
  };
}
