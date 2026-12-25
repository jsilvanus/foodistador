# Foodistador recipe renderers

The package provides a renderer-independent `RecipePresentation` model and pure
HTML/SVG presentation helpers:

- `renderNormalRecipeHtml`
- `renderEngineeredRecipeSvg`
- `exportSvgToPng`
- `renderRecipeDocument` with UI-neutral controls

The engineered output is a clearly labelled presentation for supplied structured
recipe fields. It is not a compatibility claim for an external named format.
Quantities and units are formatted only; the package does not mutate recipe
objects or infer missing ingredients, instructions or metadata.
