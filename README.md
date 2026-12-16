
# Wilde Frames

Wilde Frames is an interactive web application developed as part of my PRO2001 project assignment at Oslo Nye Fagskole.

The application allows users to browse animal photographs, customise picture frames and add their selected products to a shopping cart.

## Features

- Animal gallery with category filtering.
- Individual animal product pages.
- Frame size and material selection.
- Automatic frame compatibility and orientation calculations.
- Maximum image cropping limit of 20%.
- Interactive frame preview with an optional mat.
- Automatic price calculation.
- Shopping cart with quantity controls and item removal.
- English, Norwegian and Swedish language options.
- Responsive layouts for mobile, tablet and desktop.
- Keyboard navigation and visible focus indicators.

## Technologies

- React
- TypeScript
- Vite
- React Router
- CSS
- React Rapide
- Vitest
- React Testing Library

## Installation

The project was developed and tested using Node.js v24.9.0.

Clone the repository:

```bash
git clone https://github.com/kalaisanthi29/PRO2001-wilde-frames.git
cd PRO2001-wilde-frames
```

Install the dependencies:

```bash
npm ci
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed in the terminal.

## Production build

To create a production build:

```bash
npm run build
```

## Testing

Run the automated tests:

```bash
npm run test:run
```

The project contains 17 automated tests:

- 5 image cropping tests.
- 5 frame orientation tests.
- 2 mat compatibility tests.
- 5 FramePreview component tests.

All 17 tests passed during development.

I also manually tested frame customisation, price calculations, shopping cart functionality, language switching and responsive layouts.

## Responsive design

The gallery adapts to different screen sizes using CSS Grid and media queries.

- Desktop: three columns.
- Tablet: two columns.
- Mobile: one column.

The application was manually tested using Chrome Developer Tools and a desktop browser.

## Accessibility

I included visible keyboard focus indicators, alternative text for animal images and larger interactive controls to improve accessibility.

I tested keyboard navigation through the gallery, product customisation and shopping cart.

The gallery, product page and shopping cart each received an accessibility score of 100 in Chrome Lighthouse during testing.

These results are based on selected automated and manual checks rather than a full accessibility audit.

## Known limitations

An npm security audit identified vulnerabilities in some project dependencies. I updated the available dependencies using npm audit fix, which resolved the reported critical vulnerability.

Eight vulnerabilities remained after the update, including vulnerabilities associated with React Rapide and its dependencies. I avoided forced dependency updates because they could affect the functionality of the project.

All automated tests and the production build passed after the dependency updates. A separate security audit of the production dependencies using npm audit --omit=dev reported no vulnerabilities.

## Author

Kalaisanthi Kalaiselvan

PRO2001, Oslo Nye Fagskole
