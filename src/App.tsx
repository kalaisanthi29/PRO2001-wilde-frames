
import { useEffect, useState } from "react";

type Animal = {
  id: number;
  name: string;
  slug: string;
  category: string;
  description: string;
  imageAspectRatio: number;
};

type FrameSpecification = {
  id: string;
  name: string;
  slug: string;
  frameWidthCm: number;
  frameHeightCm: number;
  imageAreaWidthCm: number;
  imageAreaHeightCm: number;
  matOpeningWidthCm: number;
  matOpeningHeightCm: number;
  description: string;
};

type FrameMaterial = {
  id: string;
  name: string;
  material: string;
  color: string;
  style: string;
  slug: string;
  priceMultiplier: number;
  cssBackground: string;
};

type FramePrice = {
  frameSpecId: string;
  basePrice: number;
};

export default function App() {
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [selectedAnimal, setSelectedAnimal] = useState<Animal | null>(null);
  const [selectedCategory, setSelectedCategory] = useState("All");

  const [frameSpecifications, setFrameSpecifications] =
    useState<FrameSpecification[]>([]);

  const [frameMaterials, setFrameMaterials] =
    useState<FrameMaterial[]>([]);

  const [framePrices, setFramePrices] =
    useState<FramePrice[]>([]);

  const [selectedFrameId, setSelectedFrameId] = useState("");
  const [selectedMaterialId, setSelectedMaterialId] = useState("");
  const [withMat, setWithMat] = useState(false);

  const [cartMessage, setCartMessage] = useState("");
  const [isAddingToCart, setIsAddingToCart] = useState(false);

  const selectedFrame = frameSpecifications.find(
    (frame) => frame.id === selectedFrameId
  );

  const selectedMaterial = frameMaterials.find(
    (material) => material.id === selectedMaterialId
  );

  const selectedPrice = framePrices.find(
    (price) => price.frameSpecId === selectedFrameId
  );

  // Adding a mat increases the frame price by 20%.
  const finalPrice =
    selectedPrice && selectedMaterial
      ? selectedPrice.basePrice *
        selectedMaterial.priceMultiplier *
        (withMat ? 1.2 : 1)
      : null;

  const categories = [
    "All",
    ...new Set(animals.map((animal) => animal.category)),
  ];

  const filteredAnimals =
    selectedCategory === "All"
      ? animals
      : animals.filter(
          (animal) => animal.category === selectedCategory
        );

  useEffect(() => {
    fetch("/api/en/animals")
      .then((response) => response.json())
      .then((data: Animal[]) => setAnimals(data))
      .catch((error) => console.error("Error loading animals:", error));

    fetch("/api/en/frameSpecifications")
      .then((response) => response.json())
      .then((data: FrameSpecification[]) => {
        setFrameSpecifications(data);
        setSelectedFrameId(data[0]?.id ?? "");
      })
      .catch((error) => console.error("Error loading frames:", error));

    fetch("/api/en/frameMaterials")
      .then((response) => response.json())
      .then((data: FrameMaterial[]) => {
        setFrameMaterials(data);
        setSelectedMaterialId(data[0]?.id ?? "");
      })
      .catch((error) => console.error("Error loading materials:", error));

    fetch("/api/framePricing")
      .then((response) => response.json())
      .then((data: FramePrice[]) => setFramePrices(data))
      .catch((error) => console.error("Error loading prices:", error));
  }, []);

  async function addToCart() {
    if (
      !selectedAnimal ||
      !selectedFrame ||
      !selectedMaterial ||
      isAddingToCart
    ) {
      return;
    }

    setIsAddingToCart(true);
    setCartMessage("");

    try {
      const response = await fetch("/api/add-frame-to-cart", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          animalId: selectedAnimal.id,
          frameSpecId: selectedFrame.id,
          frameMaterialId: selectedMaterial.id,
          withMat: withMat,
          quantity: 1,
        }),
      });

      if (!response.ok) {
        throw new Error("Could not add frame to cart");
      }

      setCartMessage("Frame added to cart!");
    } catch (error) {
      console.error("Error adding frame to cart:", error);
      setCartMessage("Could not add frame. Please try again.");
    } finally {
      setIsAddingToCart(false);
    }
  }

  if (selectedAnimal) {
    return (
      <main>
        <button
          className="back-button"
          disabled={isAddingToCart}
          onClick={() => {
            setSelectedAnimal(null);
            setCartMessage("");
          }}
        >
          ← Back to gallery
        </button>

        <h1>{selectedAnimal.name}</h1>

        <div
          className="frame-preview"
          style={{
            width: selectedFrame
              ? `${selectedFrame.frameWidthCm * 6}px`
              : "300px",
            maxWidth: "100%",
            aspectRatio: selectedFrame
              ? selectedFrame.frameWidthCm /
                selectedFrame.frameHeightCm
              : selectedAnimal.imageAspectRatio,
            boxSizing: "border-box",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background:
              selectedMaterial?.cssBackground ?? "#222",
            boxShadow: "0 4px 12px rgba(0, 0, 0, 0.2)",
          }}
        >
          <div
            style={{
              width: selectedFrame
                ? `${(selectedFrame.imageAreaWidthCm /
                    selectedFrame.frameWidthCm) * 100}%`
                : "92%",
              aspectRatio: selectedFrame
                ? selectedFrame.imageAreaWidthCm /
                  selectedFrame.imageAreaHeightCm
                : selectedAnimal.imageAspectRatio,
              backgroundColor: withMat ? "#f8f8f4" : "#222",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
            }}
          >
            <img
              src={`/animal-images/${selectedAnimal.slug}.webp`}
              alt={selectedAnimal.name}
              style={{
                display: "block",
                width: withMat && selectedFrame
                  ? `${(selectedFrame.matOpeningWidthCm /
                      selectedFrame.imageAreaWidthCm) * 100}%`
                  : "100%",
                height: withMat && selectedFrame
                  ? `${(selectedFrame.matOpeningHeightCm /
                      selectedFrame.imageAreaHeightCm) * 100}%`
                  : "100%",
                objectFit: "cover",
              }}
            />
          </div>
        </div>

        <p>{selectedAnimal.description}</p>
        <p>Category: {selectedAnimal.category}</p>

        <section className="frame-options">
          <h2>Customise your frame</h2>

          <div>
            <label htmlFor="frame-size">Frame size: </label>

            <select
              id="frame-size"
              value={selectedFrameId}
              disabled={isAddingToCart}
              onChange={(event) => {
                setSelectedFrameId(event.target.value);
                setCartMessage("");
              }}
            >
              {frameSpecifications.map((frame) => (
                <option key={frame.id} value={frame.id}>
                  {frame.name} ({frame.frameWidthCm} ×{" "}
                  {frame.frameHeightCm} cm)
                </option>
              ))}
            </select>
          </div>

          {selectedFrame && (
            <div className="frame-details">
              <p>{selectedFrame.description}</p>

              <p>
                Frame dimensions: {selectedFrame.frameWidthCm} ×{" "}
                {selectedFrame.frameHeightCm} cm
              </p>

              <p>
                Image area: {selectedFrame.imageAreaWidthCm} ×{" "}
                {selectedFrame.imageAreaHeightCm} cm
              </p>
            </div>
          )}

          <div>
            <label htmlFor="frame-material">
              Frame material:{" "}
            </label>

            <select
              id="frame-material"
              value={selectedMaterialId}
              disabled={isAddingToCart}
              onChange={(event) => {
                setSelectedMaterialId(event.target.value);
                setCartMessage("");
              }}
            >
              {frameMaterials.map((material) => (
                <option key={material.id} value={material.id}>
                  {material.name}
                </option>
              ))}
            </select>
          </div>

          {selectedMaterial && (
            <div className="material-details">
              <p>Material: {selectedMaterial.material}</p>
              <p>Colour: {selectedMaterial.color}</p>
              <p>Style: {selectedMaterial.style}</p>
            </div>
          )}

          <div className="mat-options">
            <label htmlFor="with-mat">
              <input
                id="with-mat"
                type="checkbox"
                checked={withMat}
                disabled={isAddingToCart}
                onChange={(event) => {
                  setWithMat(event.target.checked);
                  setCartMessage("");
                }}
              />
              {" "}Add mat (+20%)
            </label>

            {withMat && selectedFrame && (
              <p>
                Mat opening: {selectedFrame.matOpeningWidthCm} ×{" "}
                {selectedFrame.matOpeningHeightCm} cm
              </p>
            )}
          </div>

          <div className="price-details" aria-live="polite">
            <h2>
              Price:{" "}
              {finalPrice !== null
                ? finalPrice.toFixed(2)
                : "Unavailable"}
            </h2>

            <button
              type="button"
              onClick={addToCart}
              disabled={
                isAddingToCart ||
                !selectedFrame ||
                !selectedMaterial ||
                finalPrice === null
              }
            >
              {isAddingToCart ? "Adding..." : "Add to cart"}
            </button>

            {cartMessage && (
              <p role="status">{cartMessage}</p>
            )}
          </div>
        </section>
      </main>
    );
  }

  return (
    <main>
      <h1>Wilde Frames</h1>
      <p>Discover beautiful animal photography for your home.</p>

      <div className="category-filter">
        <label htmlFor="category">Filter by category: </label>

        <select
          id="category"
          value={selectedCategory}
          onChange={(event) => setSelectedCategory(event.target.value)}
        >
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </div>

      <p className="results-count">
        Showing {filteredAnimals.length} animals
      </p>

      <section className="animal-gallery">
        {filteredAnimals.map((animal) => (
          <article
            className="animal-card"
            key={animal.id}
            onClick={() => {
              setSelectedAnimal(animal);
              setWithMat(false);
              setCartMessage("");
            }}
          >
            <img
              src={`/animal-images/${animal.slug}.webp`}
              alt={animal.name}
            />
            <h2>{animal.name}</h2>
            <p>{animal.category}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
