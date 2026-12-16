import { useCallback, useEffect, useState } from "react";
import { Routes, Route, Navigate, useParams, useNavigate, useMatch, Link } from "react-router-dom";
import { translations, type Language } from "./locales/translations";
import FramePreview from "./components/FramePreview";
import { MAX_CROP, frameCrop, orientFrame } from "./components/frameCompatibility";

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
  frameSpecId?: string;
  frameMaterialId?: string;
  frameSpecName: string;
  imageAspectRatio: number;
  imageAreaWidthCm: number;
  imageAreaHeightCm: number;
  matOpeningWidthCm: number;
  matOpeningHeightCm: number;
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

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/en" replace />} />
      <Route path="/:lang/*" element={<Shop />} />
      <Route path="*" element={<Navigate to="/en" replace />} />
    </Routes>
  );
}

function Shop() {
  const { lang } = useParams();
  const navigate = useNavigate();
  const language = lang === "no" || lang === "sv" ? lang : "en";
  const t = translations[language];
  const productMatch = useMatch("/:lang/animal/:slug");
  const showCart = Boolean(useMatch("/:lang/cart"));
  const galleryMatch = useMatch("/:lang");
  const slug = productMatch?.params.slug;
  const [animalsLoaded, setAnimalsLoaded] = useState(false);
  const [animalsError, setAnimalsError] = useState(false);
  const [animals, setAnimals] = useState<Animal[]>([]);
  const selectedAnimal = animals.find((animal) => animal.slug === slug);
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

  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartTotal, setCartTotal] = useState<CartTotal | null>(null);
  const [isCartBusy, setIsCartBusy] = useState(false);
  const [cartError, setCartError] = useState("");

  // Reset selections when the route changes, before rendering the new page.
  const [previousLanguage, setPreviousLanguage] = useState(language);
  const [previousSlug, setPreviousSlug] = useState(slug);
  if (previousLanguage !== language) {
    setPreviousLanguage(language);
    setSelectedCategory("All");
    setAnimalsLoaded(false);
    setAnimalsError(false);
    setAnimals([]);
  }
  if (previousSlug !== slug) {
    setPreviousSlug(slug);
    setSelectedFrameId("");
    setWithMat(false);
    setCartMessage("");
  }

  const compatibleFrames = selectedAnimal
    ? frameSpecifications.map((frame) => orientFrame(frame, selectedAnimal.imageAspectRatio, withMat)).filter(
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
    document.documentElement.lang = language;
    let active = true;
    fetch(`/api/${language}/animals`)
      .then((response) => response.json())
      .then((data: Animal[]) => {
        if (!Array.isArray(data)) throw new Error("Invalid animal data");
        if (!active) return;
        setAnimals(data);
        setAnimalsLoaded(true);
      })
      .catch((error) => {
        console.error("Error loading animals:", error);
        if (active) setAnimalsError(true);
      });

    fetch(`/api/${language}/frameSpecifications`)
      .then((response) => response.json())
      .then((data: FrameSpecification[]) => {
        if (active) setFrameSpecifications(data);
      })
      .catch((error) => console.error("Error loading frames:", error));

    fetch(`/api/${language}/frameMaterials`)
      .then((response) => response.json())
      .then((data: FrameMaterial[]) => {
        if (!active) return;
        setFrameMaterials(data);
        setSelectedMaterialId((previous) => previous || data[0]?.id || "");
      })
      .catch((error) => console.error("Error loading materials:", error));

    fetch("/api/framePricing")
      .then((response) => response.json())
      .then((data: FramePrice[]) => { if (active) setFramePrices(data); })
      .catch((error) => console.error("Error loading prices:", error));
    return () => { active = false; };
  }, [language]);

  // The API returns item rows and a separate total row.
  const loadCart = useCallback(async () => {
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
  }, []);

  const refreshCart = useCallback(async () => {
    setIsCartBusy(true);
    setCartError("");
    try {
      await loadCart();
    } catch (error) {
      console.error("Error loading cart:", error);
      setCartError(t.cartError);
    } finally {
      setIsCartBusy(false);
    }
  }, [loadCart, t.cartError]);

  useEffect(() => {
    // Schedule the request and cancel it if the route changes first.
    const timer = window.setTimeout(() => {
      if (showCart) {
        void refreshCart();
      } else {
        void loadCart().catch((error) => {
          console.error("Error loading cart:", error);
        });
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [showCart, loadCart, refreshCart]);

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

      setCartMessage(t.added);

      try {
        await loadCart();
      } catch (error) {
        console.error("Error refreshing cart:", error);
        setCartMessage(
          t.addedRefresh
        );
      }
    } catch (error) {
      console.error("Error adding frame to cart:", error);
      setCartMessage(t.addError);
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
        t.updateError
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

  function openCart() {
    navigate(`/${language}/cart`);
  }

  const languageSelector = (
    <label>
      {t.language}{" "}
      <select value={language} disabled={isAddingToCart || isCartBusy} onChange={(event) => {
        const next = event.target.value as Language;
        setCartMessage("");
        setCartError("");
        navigate(`/${next}${showCart ? "/cart" : slug ? `/animal/${slug}` : ""}`);
      }}>
        <option value="en">English</option>
        <option value="no">Norsk</option>
        <option value="sv">Svenska</option>
      </select>
    </label>
  );

  if (lang !== language) return <Navigate to="/en" replace />;

  if (showCart) {
    return (
      <main>{languageSelector}
        <button
          className="back-button"
          disabled={isCartBusy}
          onClick={() => navigate(`/${language}`)}
        >
          ← {t.continueShopping}
        </button>

        <h1>{t.cart}</h1>

        {isCartBusy && (
          <p role="status">{t.updating}</p>
        )}

        {cartError && (
          <div role="alert">
            <p>{cartError}</p>
            <button
              type="button"
              onClick={refreshCart}
              disabled={isCartBusy}
            >
              {t.refresh}
            </button>
          </div>
        )}

        {!isCartBusy &&
          !cartError &&
          cartItems.length === 0 && (
            <p>{t.empty}</p>
          )}

        <section className="cart-items">
          {cartItems.map((item) => {
            const frame = orientFrame(item, item.imageAspectRatio, Boolean(item.withMat));
            return (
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

              <h2>{animals.find((animal) => animal.slug === item.animalSlug)?.name ?? item.animalName}</h2>

              <p>{t.frame}: {frameSpecifications.find((spec) => spec.id === item.frameSpecId)?.name ?? item.frameSpecName}{frame.rotated ? ` (${t.rotated})` : ""}</p>

              <p>
                {t.dimensions}: {frame.frameWidthCm} ×{" "}
                {frame.frameHeightCm} cm
              </p>

              <p>{t.material}: {frameMaterials.find((material) => material.id === item.frameMaterialId)?.name ?? item.materialName}</p>
              <p>{t.mat}: {item.withMat ? t.yes : t.no}</p>
              <p>{t.unitPrice}: {item.unitPrice.toFixed(2)}</p>

              <div className="quantity-controls">
                <button
                  type="button"
                  aria-label={`${t.decrease} ${item.animalName}`}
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

                <span> {t.quantity}: {item.quantity} </span>

                <button
                  type="button"
                  aria-label={`${t.increase} ${item.animalName}`}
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
                  {t.subtotal}: {item.totalPrice.toFixed(2)}
                </strong>
              </p>

              <button
                type="button"
                disabled={isCartBusy || Boolean(cartError)}
                onClick={() => removeItem(item.orderLineId)}
              >
                {t.remove}
              </button>

              <hr />
            </article>
          );
          })}
        </section>

        {cartItems.length > 0 && (
          <section className="cart-summary">
            <h2>{t.summary}</h2>

            <p>{t.totalItems}: {cartTotal?.quantity ?? 0}</p>

            <h3>
              {t.total}:{" "}
              {cartTotal
                ? cartTotal.totalPrice.toFixed(2)
                : t.unavailable}
            </h3>

            <button
              type="button"
              disabled={isCartBusy || Boolean(cartError)}
              onClick={() => {
                if (window.confirm(t.confirmClear)) {
                  clearCart();
                }
              }}
            >
              {t.clear}
            </button>
          </section>
        )}
      </main>
    );
  }

  if (productMatch && !selectedAnimal) {
    return (
      <main>{languageSelector}
        <Link to={`/${language}`}>{t.gallery}</Link>
        <p role="status">{animalsError ? t.loadAnimalsError : animalsLoaded ? t.animalNotFound : t.loadingAnimal}</p>
      </main>
    );
  }

  if (selectedAnimal) {
    return (
      <main>{languageSelector}
        <button
          className="back-button"
          disabled={isAddingToCart}
          onClick={() => {
            navigate(`/${language}`);
            setCartMessage("");
          }}
        >
          ← {t.gallery}
        </button>

        <button
          type="button"
          disabled={isAddingToCart}
          onClick={openCart}
        >
          {t.viewCart} ({cartTotal?.quantity ?? 0})
        </button>

        <h1>{selectedAnimal.name}</h1>

        <FramePreview
          animal={selectedAnimal}
          frame={selectedFrame}
          background={selectedMaterial?.cssBackground}
          withMat={withMat}
        />

        <p>{selectedAnimal.description}</p>
        <p>{t.category}: {selectedAnimal.category}</p>

        <section className="frame-options">
          <h2>{t.customise}</h2>
          <p role="status">
            {frameSpecifications.length === 0
              ? t.framesUnavailable
              : compatibleFrames.length === 0
                ? t.noMatch
                : `${compatibleFrames.length} ${t.compatible}`}
          </p>

          <div>
            <label htmlFor="frame-size">{t.frameSize}: </label>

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
                <option value="">{t.noFrames}</option>
              )}
              {compatibleFrames.map((frame) => (
                <option key={frame.id} value={frame.id}>
                  {frame.name}{frame.rotated ? ` (${t.rotated})` : ""} ({frame.frameWidthCm} ×{" "}
                  {frame.frameHeightCm} cm)
                </option>
              ))}
            </select>
          </div>

          {selectedFrame && (
            <div className="frame-details">
              <p>{selectedFrame.description}</p>
              <p>{t.orientation}: {selectedFrame.frameWidthCm === selectedFrame.frameHeightCm ? t.square : selectedFrame.frameWidthCm > selectedFrame.frameHeightCm ? t.landscape : t.portrait}</p>
              <p>{t.crop}: {(frameCrop(selectedAnimal, selectedFrame, withMat) * 100).toFixed(1)}%</p>

              <p>
                {t.frameDimensions}: {selectedFrame.frameWidthCm} ×{" "}
                {selectedFrame.frameHeightCm} cm
              </p>

              <p>
                {t.imageArea}: {selectedFrame.imageAreaWidthCm} ×{" "}
                {selectedFrame.imageAreaHeightCm} cm
              </p>
            </div>
          )}

          <div>
            <label htmlFor="frame-material">
              {t.frameMaterial}:{" "}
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
              <p>{t.material}: {selectedMaterial.material}</p>
              <p>{t.colour}: {selectedMaterial.color}</p>
              <p>{t.style}: {selectedMaterial.style}</p>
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
              {" "}{t.addMat}
            </label>

            {withMat && selectedFrame && (
              <p>
                {t.matOpening}: {selectedFrame.matOpeningWidthCm} ×{" "}
                {selectedFrame.matOpeningHeightCm} cm
              </p>
            )}
          </div>

          <div className="price-details" aria-live="polite">
            <h2>
              {t.price}:{" "}
              {finalPrice !== null
                ? finalPrice.toFixed(2)
                : t.unavailable}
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
              {isAddingToCart ? t.adding : t.add}
            </button>

            {cartMessage && (
              <p role="status">{cartMessage}</p>
            )}
          </div>
        </section>
      </main>
    );
  }

  if (!galleryMatch) {
    return <main>{languageSelector}<h1>{t.notFound}</h1><Link to={`/${language}`}>{t.gallery}</Link></main>;
  }

  return (
    <main>{languageSelector}
      <h1>Wilde Frames</h1>

      <button type="button" onClick={openCart}>
        {t.viewCart} ({cartTotal?.quantity ?? 0})
      </button>

      <p>{t.intro}</p>

      <div className="category-filter">
        <label htmlFor="category">{t.filter}: </label>

        <select
          id="category"
          value={selectedCategory}
          onChange={(event) => setSelectedCategory(event.target.value)}
        >
          {categories.map((category) => (
            <option key={category} value={category}>
              {category === "All" ? t.all : category}
            </option>
          ))}
        </select>
      </div>

      <p className="results-count">
        {t.showing} {filteredAnimals.length} {t.animals}
      </p>

      <section className="animal-gallery">
        {filteredAnimals.map((animal) => (
          <article
            className="animal-card"
            key={animal.id}
            onClick={() => navigate(`/${language}/animal/${animal.slug}`)}
          >
            <img
              src={`/animal-images/${animal.slug}.webp`}
              alt={animal.name}
            />
            <h2><Link to={`/${language}/animal/${animal.slug}`} onClick={(event) => event.stopPropagation()}>{animal.name}</Link></h2>
            <p>{animal.category}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
