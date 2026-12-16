import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import FramePreview from "./FramePreview";

afterEach(cleanup);

describe("FramePreview", () => {
  const animal = {
    slug: "lion",
    name: "Lion",
  };

  const frame = {
    frameWidthCm: 40,
    frameHeightCm: 50,
    imageAreaWidthCm: 30,
    imageAreaHeightCm: 40,
    matOpeningWidthCm: 20,
    matOpeningHeightCm: 30,
  };

  it("renders the correct animal image", () => {
    render(<FramePreview animal={animal} withMat={false} />);

    const image = screen.getByRole("img", { name: "Lion" });

    expect(image).toBeInTheDocument();
    expect(image).toHaveAttribute("src", "/animal-images/lion.webp");
  });

  it("renders the image without a frame when no frame is selected", () => {
    const { container } = render(
      <FramePreview animal={animal} withMat={false} />
    );

    expect(container.querySelector(".frame-preview")).not.toBeInTheDocument();
  });

  it("renders the selected frame", () => {
    const { container } = render(
      <FramePreview
        animal={animal}
        frame={frame}
        withMat={false}
      />
    );

    const preview = container.querySelector(".frame-preview");

    expect(preview).toBeInTheDocument();
    expect(preview).toHaveStyle({ width: "240px" });
  });

  it("fills the image area when the mat is disabled", () => {
    render(
      <FramePreview
        animal={animal}
        frame={frame}
        withMat={false}
      />
    );

    expect(screen.getByRole("img")).toHaveStyle({
      width: "100%",
      height: "100%",
    });
  });

  it("adjusts the image size when the mat is enabled", () => {
    render(
      <FramePreview
        animal={animal}
        frame={frame}
        withMat={true}
      />
    );

    expect(screen.getByRole("img")).toHaveStyle({
      width: `${20 / 30 * 100}%`,
      height: "75%",
    });
  });
});