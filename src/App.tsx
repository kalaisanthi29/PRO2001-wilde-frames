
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

type CartItem = {
  itemType: "ITEM";
  orderLineId: number;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  withMat: number;
  animalName: string;
  animalSlug: string;
  frameSpecName: string;
  materialName: string;
  frameWidthCm: number;
  frameHeightCm: number;
};

type CartTotal = {
  itemType: "TOTAL";
  orderId: number;
  quantity: number;
  totalPrice: number;
};

type CartResponse = CartItem | CartTotal;

const MAX_CROP = 0.2;

// Fraction of the original image lost when filling the opening.
function cropFraction(imageRatio: number, openingRatio: number) {
  if (!Number.isFinite(imageRatio) || !Number.isFinite(openingRatio) ||
      imageRatio <= 0 || openingRatio <= 0) {
    return 1;
  }
  return 1 - Math.min(imageRatio, openingRatio) /
    Math.max(imageRatio, openingRatio);
}

function frameCrop(animal: Animal, frame: FrameSpecification, withMat: boolean) {
  const width = withMat ? frame.matOpeningWidthCm : frame.imageAreaWidthCm;
  const height = withMat ? frame.matOpeningHeightCm : frame.imageAreaHeightCm;
  return cropFraction(animal.imageAspectRatio, width / height);
}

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

  const [showCart, setShowCart] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartTotal, setCartTotal] = useState<CartTotal | null>(null);
  const [isCartBusy, setIsCartBusy] = useState(false);
  const [cartError, setCartError] = useState("");

  const compatibleFrames = selectedAnimal
    ? frameSpecifications.filter(
        (frame) => frameCrop(selectedAnimal, frame, withMat) <= MAX_CROP + 1e-9
      )
    : [];

  // Keep the selection if it still fits, otherwise use the closest match.
  const selectedFrame = compatibleFrames.find(
    (frame) => frame.id === selectedFrameId
  ) ?? (selectedAnimal
    ? [...compatibleFrames].sort(
        (a, b) => frameCrop(selectedAnimal, a, withMat) -
          frameCrop(selectedAnimal, b, withMat)
      )[0]
    : undefined);

  const selectedMaterial = frameMaterials.find(
    (material) => material.id === selectedMaterialId
  );

  const selectedPrice = framePrices.find(
    (price) => price.frameSpecId === selectedFrame?.id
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

  // The API returns item rows and a separate total row.
  async function loadCart() {
    const response = await fetch("/api/frame-cart", {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error("Could not load cart");
    }

    const data = await response.json();

    if (Array.isArray(data)) {
      const rows: CartResponse[] = data;

      setCartItems(
        rows.filter(
          (row): row is CartItem => row.itemType === "ITEM"
        )
      );

      setCartTotal(
        rows.find(
          (row): row is CartTotal => row.itemType === "TOTAL"
        ) ?? null
      );
    } else if (data?.status === "The cart is empty.") {
      setCartItems([]);
      setCartTotal(null);
    } else {
      throw new Error("Unexpected cart response");
    }
  }

  useEffect(() => {
    loadCart().catch((error) => {
      console.error("Error loading cart:", error);
    });
  }, []);

  async function openCart() {
    setShowCart(true);
    setIsCartBusy(true);
    setCartError("");

    try {
      await loadCart();
    } catch (error) {
      console.error("Error loading cart:", error);
      setCartError("Could not load the cart. Please try again.");
    } finally {
      setIsCartBusy(false);
    }
  }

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

      try {
        await loadCart();
      } catch (error) {
        console.error("Error refreshing cart:", error);
        setCartMessage(
          "Frame added. Open the cart to refresh its contents."
        );
      }
    } catch (error) {
      console.error("Error adding frame to cart:", error);
      setCartMessage("Could not add frame. Please try again.");
    } finally {
      setIsAddingToCart(false);
    }
  }

  // Refresh the cart after each change to use the backend totals.
  async function changeCart(
    url: string,
    method: "PUT" | "DELETE",
    body?: { orderLineId: number; quantity: number }
  ) {
    if (isCartBusy) {
      return;
    }

    setIsCartBusy(true);
    setCartError("");

    try {
      const response = await fetch(url, {
        method,
        ...(body
          ? {
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify(body),
            }
          : {}),
      });

      if (!response.ok) {
        throw new Error("Could not update cart");
      }

      await loadCart();
    } catch (error) {
      console.error("Error updating cart:", error);
      setCartError(
        "Could not confirm the cart update. Please refresh the cart."
      );
    } finally {
      setIsCartBusy(false);
    }
  }

  function updateQuantity(orderLineId: number, quantity: number) {
    if (quantity < 1 || !Number.isInteger(quantity)) {
      return;
    }

    return changeCart("/api/update-frame-in-cart", "PUT", {
      orderLineId,
      quantity,
    });
  }

  function removeItem(orderLineId: number) {
    return changeCart(
      `/api/remove-frame-from-cart/${orderLineId}`,
      "DELETE"
    );
  }

  function clearCart() {
    return changeCart("/api/frame-cart", "DELETE");
  }

  if (showCart) {
    return (
      <main>
        <button
          className="back-button"
          disabled={isCartBusy}
          onClick={() => setShowCart(false)}
        >
          ← Continue shopping
        </button>

        <h1>Shopping cart</h1>

        {isCartBusy && (
          <p role="status">Updating cart...</p>
        )}

        {cartError && (
          <div role="alert">
            <p>{cartError}</p>
            <button
              type="button"
              onClick={openCart}
              disabled={isCartBusy}
            >
              Refresh cart
            </button>
          </div>
        )}

        {!isCartBusy &&
          !cartError &&
          cartItems.length === 0 && (
            <p>Your shopping cart is empty.</p>
          )}

        <section className="cart-items">
          {cartItems.map((item) => (
            <article
              className="cart-item"
              key={item.orderLineId}
            >
              <img
                src={`/animal-images/${item.animalSlug}.webp`}
                alt={item.animalName}
                style={{
                  width: "120px",
                  maxWidth: "100%",
                  height: "auto",
                }}
              />

              <h2>{item.animalName}</h2>

              <p>Frame: {item.frameSpecName}</p>

              <p>
                Dimensions: {item.frameWidthCm} ×{" "}
                {item.frameHeightCm} cm
              </p>

              <p>Material: {item.materialName}</p>
              <p>Mat: {item.withMat ? "Yes" : "No"}</p>
              <p>Unit price: {item.unitPrice.toFixed(2)}</p>

              <div className="quantity-controls">
                <button
                  type="button"
                  aria-label={`Decrease quantity of ${item.animalName}`}
                  disabled={
                    isCartBusy ||
                    Boolean(cartError) ||
                    item.quantity <= 1
                  }
                  onClick={() =>
                    updateQuantity(
                      item.orderLineId,
                      item.quantity - 1
                    )
                  }
                >
                  −
                </button>

                <span> Quantity: {item.quantity} </span>

                <button
                  type="button"
                  aria-label={`Increase quantity of ${item.animalName}`}
                  disabled={isCartBusy || Boolean(cartError)}
                  onClick={() =>
                    updateQuantity(
                      item.orderLineId,
                      item.quantity + 1
                    )
                  }
                >
                  +
                </button>
              </div>

              <p>
                <strong>
                  Subtotal: {item.totalPrice.toFixed(2)}
                </strong>
              </p>

              <button
                type="button"
                disabled={isCartBusy || Boolean(cartError)}
                onClick={() => removeItem(item.orderLineId)}
              >
                Remove item
              </button>

              <hr />
            </article>
          ))}
        </section>

        {cartItems.length > 0 && (
          <section className="cart-summary">
            <h2>Order summary</h2>

            <p>Total items: {cartTotal?.quantity ?? 0}</p>

            <h3>
              Total:{" "}
              {cartTotal
                ? cartTotal.totalPrice.toFixed(2)
                : "Unavailable"}
            </h3>

            <button
              type="button"
              disabled={isCartBusy || Boolean(cartError)}
              onClick={() => {
                if (window.confirm("Empty your shopping cart?")) {
                  clearCart();
                }
              }}
            >
              Clear cart
            </button>
          </section>
        )}
      </main>
    );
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

        <button
          type="button"
          disabled={isAddingToCart}
          onClick={openCart}
        >
          View cart ({cartTotal?.quantity ?? 0})
        </button>

        <h1>{selectedAnimal.name}</h1>

        {selectedFrame ? (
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

        ) : (
          <img
            src={`/animal-images/${selectedAnimal.slug}.webp`}
            alt={selectedAnimal.name}
            style={{ width: "300px", maxWidth: "100%", height: "auto" }}
          />
        )}

        <p>{selectedAnimal.description}</p>
        <p>Category: {selectedAnimal.category}</p>

        <section className="frame-options">
          <h2>Customise your frame</h2>
          <p role="status">
            {frameSpecifications.length === 0
              ? "Frame options are not available yet."
              : compatibleFrames.length === 0
                ? "No compatible frames with this mat setting. Try changing the mat option or choosing another image."
                : `${compatibleFrames.length} compatible frame options (maximum 20% cropping).`}
          </p>

          <div>
            <label htmlFor="frame-size">Frame size: </label>

            <select
              id="frame-size"
              value={selectedFrame?.id ?? ""}
              disabled={isAddingToCart || compatibleFrames.length === 0}
              onChange={(event) => {
                setSelectedFrameId(event.target.value);
                setCartMessage("");
              }}
            >
              {compatibleFrames.length === 0 && (
                <option value="">No compatible frames</option>
              )}
              {compatibleFrames.map((frame) => (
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
              <p>Estimated image crop: {(frameCrop(selectedAnimal, selectedFrame, withMat) * 100).toFixed(1)}%</p>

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

      <button type="button" onClick={openCart}>
        View cart ({cartTotal?.quantity ?? 0})
      </button>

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
              setSelectedFrameId("");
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
