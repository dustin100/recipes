# The Recipe Box

A simple, file-based recipe site built with vanilla HTML, CSS, and JavaScript. No frameworks, no build step — open `index.html` directly in a browser.

---

## Adding a Recipe

1. Create a new `.json` file in `recipes/` following the structure below
2. Add its slug (filename without `.json`) to `recipes/registry.json`

### Recipe file structure

```json
{
  "slug": "my-recipe",
  "title": "My Recipe",
  "description": "One sentence shown on the index card.",
  "servings": 4,
  "prepTime": "10 mins",
  "cookTime": "30 mins",
  "tags": ["dinner", "vegetarian"],
  "ingredients": [
    "200g pasta",
    "2 cloves garlic",
    "Salt and pepper"
  ],
  "instructions": [
    "First step goes here.",
    "Second step goes here.",
    "Each step is a separate string in the array."
  ],
  "notes": "Optional. Any tips or variations — leave this field out if not needed."
}
```

### registry.json

A simple array of slugs matching the filenames in `/recipes/`:

```json
[
  "my-recipe",
  "another-recipe"
]
```

### Field reference

| Field          | Required | Description                                      |
|----------------|----------|--------------------------------------------------|
| `slug`         | ✅       | Unique URL key, e.g. `pasta-carbonara`           |
| `title`        | ✅       | Display name                                     |
| `description`  | ✅       | Short summary shown on the listing card          |
| `servings`     | ✅       | Number                                           |
| `prepTime`     | ✅       | Plain string, e.g. `"15 mins"`                   |
| `cookTime`     | ✅       | Plain string, e.g. `"45 mins"`                   |
| `tags`         | ✅       | Array of strings — used for filtering            |
| `ingredients`  | ✅       | Array of strings, one ingredient per item        |
| `instructions` | ✅       | Array of strings, one step per item              |
| `notes`        | optional | Single string for tips or variations             |