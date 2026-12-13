export type FrameDimensions = {
  frameWidthCm: number;
  frameHeightCm: number;
  imageAreaWidthCm: number;
  imageAreaHeightCm: number;
  matOpeningWidthCm: number;
  matOpeningHeightCm: number;
};

export const MAX_CROP = 0.2;

// Fraction of the original image lost when filling the opening.
export function cropFraction(imageRatio: number, openingRatio: number) {
  if (!Number.isFinite(imageRatio) || !Number.isFinite(openingRatio) ||
      imageRatio <= 0 || openingRatio <= 0) {
    return 1;
  }
  return 1 - Math.min(imageRatio, openingRatio) /
    Math.max(imageRatio, openingRatio);
}

export function frameCrop(animal: { imageAspectRatio: number }, frame: FrameDimensions, withMat: boolean) {
  const width = withMat ? frame.matOpeningWidthCm : frame.imageAreaWidthCm;
  const height = withMat ? frame.matOpeningHeightCm : frame.imageAreaHeightCm;
  return cropFraction(animal.imageAspectRatio, width / height);
}

// Choose the orientation with the least crop; keep the original on ties.
export function orientFrame<T extends FrameDimensions>(frame: T, imageAspectRatio: number, withMat: boolean) {
  const rotated = {
    ...frame,
    frameWidthCm: frame.frameHeightCm,
    frameHeightCm: frame.frameWidthCm,
    imageAreaWidthCm: frame.imageAreaHeightCm,
    imageAreaHeightCm: frame.imageAreaWidthCm,
    matOpeningWidthCm: frame.matOpeningHeightCm,
    matOpeningHeightCm: frame.matOpeningWidthCm,
  };
  const animal = { imageAspectRatio };
  return frameCrop(animal, rotated, withMat) + 1e-9 < frameCrop(animal, frame, withMat)
    ? { ...rotated, rotated: true }
    : { ...frame, rotated: false };
}
