
import { useEffect, useState } from "react";

type Animal = {
  id: number;
  name: string;
  slug: string;
  category: string;
  description: string;
  imageAspectRatio: number;
};

export default function App() {
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [selectedAnimal, setSelectedAnimal] = useState<Animal | null>(null);
  const [selectedCategory, setSelectedCategory] = useState("All");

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
    fetch("/json/animals.json")
      .then((response) => response.json())
      .then((data: Animal[]) => setAnimals(data))
      .catch((error) => console.error("Error loading animals:", error));
  }, []);

  if (selectedAnimal) {
  return (
    <main>
     <button
  className="back-button"
  onClick={() => setSelectedAnimal(null)}
>
  ← Back to gallery
</button>

      <h1>{selectedAnimal.name}</h1>

      <img
        src={`/animal-images/${selectedAnimal.slug}.webp`}
        alt={selectedAnimal.name}
        style={{ width: "100%", maxWidth: "500px" }}
      />

      <p>{selectedAnimal.description}</p>
      <p>Category: {selectedAnimal.category}</p>
    </main>
  );
}return (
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
</p><section className="animal-gallery">
        {filteredAnimals.map((animal) => (
          <article
  className="animal-card"
  key={animal.id}
  onClick={() => setSelectedAnimal(animal)}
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
