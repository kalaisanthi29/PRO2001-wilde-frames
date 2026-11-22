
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
<section className="animal-gallery">
        {filteredAnimals.map((animal) => (
          <article className="animal-card" key={animal.id}>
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
