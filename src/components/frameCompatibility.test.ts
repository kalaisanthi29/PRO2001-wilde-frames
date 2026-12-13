import { describe, expect, it } from "vitest";
import {
  cropFraction,
  frameCrop,
  orientFrame,
  MAX_CROP,
} from "./frameCompatibility";

const portraitFrame = {
  frameWidthCm: 52,
  frameHeightCm: 72,
  imageAreaWidthCm: 50,
  imageAreaHeightCm: 70,
  matOpeningWidthCm: 39,
  matOpeningHeightCm: 49,
};

const squareFrame = {
  frameWidthCm: 27,
  frameHeightCm: 27,
  imageAreaWidthCm: 25,
  imageAreaHeightCm: 25,
  matOpeningWidthCm: 12,
  matOpeningHeightCm: 12,
};

describe("Image cropping", () => {
  it("returns zero crop for matching aspect ratios", () => {
    expect(cropFraction(1, 1)).toBe(0);
  });

  it("rejects invalid aspect ratios", () => {
    expect(cropFraction(0, 1)).toBe(1);
    expect(cropFraction(-1, 1)).toBe(1);
    expect(cropFraction(1, 0)).toBe(1);
    expect(cropFraction(NaN, 1)).toBe(1);
  });

  it("calculates the correct cropping percentage", () => {
    expect(cropFraction(1.25, 1)).toBeCloseTo(0.2);
  });

  it("accepts cropping within the maximum limit", () => {
    expect(cropFraction(1.25, 1))
      .toBeLessThanOrEqual(MAX_CROP + 1e-9);
  });

  it("identifies images exceeding the cropping limit", () => {
    expect(cropFraction(2, 1)).toBeGreaterThan(MAX_CROP);
  });
});

describe("Frame orientation", () => {
  it("keeps portrait orientation for portrait images", () => {
    const result = orientFrame(portraitFrame, 0.7, false);

    expect(result.rotated).toBe(false);
    expect(result.frameWidthCm).toBe(52);
    expect(result.frameHeightCm).toBe(72);
  });

  it("rotates portrait frames for landscape images", () => {
    const result = orientFrame(portraitFrame, 1.44, false);

    expect(result.rotated).toBe(true);
    expect(result.frameWidthCm).toBe(72);
    expect(result.frameHeightCm).toBe(52);
  });

  it("swaps image area and mat opening dimensions", () => {
    const result = orientFrame(portraitFrame, 1.44, true);

    expect(result.imageAreaWidthCm).toBe(70);
    expect(result.imageAreaHeightCm).toBe(50);
    expect(result.matOpeningWidthCm).toBe(49);
    expect(result.matOpeningHeightCm).toBe(39);
  });

  it("does not rotate square frames", () => {
    const result = orientFrame(squareFrame, 1, false);

    expect(result.rotated).toBe(false);
  });

  it("does not modify the original frame", () => {
    orientFrame(portraitFrame, 1.44, false);

    expect(portraitFrame.frameWidthCm).toBe(52);
    expect(portraitFrame.frameHeightCm).toBe(72);
  });
});

describe("Mat compatibility", () => {
  it("uses image area dimensions without a mat", () => {
    const animal = { imageAspectRatio: 50 / 70 };

    expect(frameCrop(animal, portraitFrame, false))
      .toBeCloseTo(0);
  });

  it("uses mat opening dimensions when enabled", () => {
    const animal = { imageAspectRatio: 39 / 49 };

    expect(frameCrop(animal, portraitFrame, true))
      .toBeCloseTo(0);
  });
});