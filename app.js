// ── Constants ──────────────────────────────────────────────

const REGISTRY_URL = './recipes/registry.json';
const RECIPES_DIR  = './recipes/';

// ── State ──────────────────────────────────────────────────

/** @type {RecipeSummary[]} Full list of loaded recipe summaries */
let allRecipes = [];

/** @type {string|null} Currently active tag filter, or null for all */
let activeTag = null;

// ── Types (JSDoc) ──────────────────────────────────────────

/**
 * @typedef {Object} RecipeSummary
 * @property {string}   slug        - URL-safe filename key (e.g. "pasta-carbonara")
 * @property {string}   title       - Display title
 * @property {string}   description - Short description shown on the card
 * @property {string}   prepTime    - Prep time string (e.g. "10 mins")
 * @property {string}   cookTime    - Cook time string (e.g. "20 mins")
 * @property {number}   servings    - Number of servings
 * @property {string[]} tags        - Array of tag strings
 */

/**
 * @typedef {RecipeSummary} Recipe
 * @property {string[]} ingredients  - Array of ingredient strings
 * @property {string[]} instructions - Array of instruction step strings
 * @property {string}   [notes]      - Optional notes or tips
 * @property {string}   [image]      - Optional image filename within /recipes/img/
 */

// ── Data Fetching ──────────────────────────────────────────

/**
 * Fetches the recipe registry manifest.
 * The registry is a JSON array of slug strings.
 *
 * @returns {Promise<string[]>} Array of recipe slugs
 * @throws  Will throw if the network request fails
 */
async function fetchRegistry() {
  const res = await fetch(REGISTRY_URL);
  if (!res.ok) throw new Error(`Could not load registry (${res.status})`);
  return res.json();
}

/**
 * Fetches a single recipe JSON file by slug.
 *
 * @param   {string}          slug - Recipe slug matching the filename (without .json)
 * @returns {Promise<Recipe>}      Full recipe object
 * @throws  Will throw if the network request fails or JSON is malformed
 */
async function fetchRecipe(slug) {
  const res = await fetch(`${RECIPES_DIR}${slug}.json`);
  if (!res.ok) throw new Error(`Could not load recipe "${slug}" (${res.status})`);
  const data = await res.json();
  return { ...data, slug };
}

/**
 * Loads all recipes from the registry in parallel.
 * Recipes that fail to load are skipped with a console warning.
 *
 * @returns {Promise<Recipe[]>} Array of successfully loaded recipes
 */
async function loadAllRecipes() {
  const slugs = await fetchRegistry();
  const results = await Promise.allSettled(slugs.map(fetchRecipe));

  return results
    .filter((r, i) => {
      if (r.status === 'rejected') {
        console.warn(`Skipping recipe "${slugs[i]}": ${r.reason.message}`);
        return false;
      }
      return true;
    })
    .map(r => r.value);
}

// ── Tag Utilities ──────────────────────────────────────────

/**
 * Collects every unique tag across all recipes, sorted alphabetically.
 *
 * @param   {RecipeSummary[]} recipes - Array of recipe objects
 * @returns {string[]}                Sorted unique tag list
 */
function collectAllTags(recipes) {
  const set = new Set(recipes.flatMap(r => r.tags ?? []));
  return [...set].sort();
}

/**
 * Filters a recipe list to those matching the active tag.
 * Returns all recipes if tag is null.
 *
 * @param   {RecipeSummary[]} recipes - Full recipe list
 * @param   {string|null}     tag     - Tag to filter by, or null
 * @returns {RecipeSummary[]}         Filtered list
 */
function filterByTag(recipes, tag) {
  if (!tag) return recipes;
  return recipes.filter(r => r.tags?.includes(tag));
}

// ── Rendering: Index ───────────────────────────────────────

/**
 * Renders a single tag pill element.
 *
 * @param   {string}  tag      - Tag label
 * @param   {boolean} isActive - Whether this tag is currently selected
 * @returns {HTMLElement}       The tag button element
 */
function createTagEl(tag, isActive = false) {
  const btn = document.createElement('button');
  btn.className = `tag${isActive ? ' tag--active' : ''}`;
  btn.textContent = tag;
  btn.dataset.tag = tag;
  return btn;
}

/**
 * Renders a recipe card element for the index listing.
 *
 * @param   {RecipeSummary} recipe - Recipe summary data
 * @returns {HTMLElement}           The card element
 */
function createRecipeCard(recipe) {
  const card = document.createElement('article');
  card.className = 'recipe-card';
  card.setAttribute('role', 'button');
  card.setAttribute('tabindex', '0');
  card.setAttribute('aria-label', `View recipe: ${recipe.title}`);

  const tagsHtml = (recipe.tags ?? [])
    .map(t => `<span class="tag">${t}</span>`)
    .join('');

  card.innerHTML = `
    <h2 class="recipe-card__title">${recipe.title}</h2>
    <p  class="recipe-card__description">${recipe.description}</p>
    ${tagsHtml ? `<div class="recipe-card__tags">${tagsHtml}</div>` : ''}
    <div class="recipe-card__meta">
      <span class="recipe-card__meta-item">
        <span class="recipe-card__meta-icon">⏱</span>
        Prep ${recipe.prepTime}
      </span>
      <span class="recipe-card__meta-item">
        <span class="recipe-card__meta-icon">🍳</span>
        Cook ${recipe.cookTime}
      </span>
      <span class="recipe-card__meta-item">
        <span class="recipe-card__meta-icon">👤</span>
        Serves ${recipe.servings}
      </span>
    </div>
  `;

  const navigate = () => { window.location.hash = `recipe/${recipe.slug}`; };
  card.addEventListener('click', navigate);
  card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') navigate(); });

  return card;
}

/**
 * Renders the full index page (header, tag filter bar, recipe grid) into #app.
 *
 * @param   {Recipe[]} recipes - All recipes
 * @returns {void}
 */
function renderIndex(recipes) {
  const app   = document.getElementById('app');
  const tags  = collectAllTags(recipes);
  const shown = filterByTag(recipes, activeTag);

  const wrapper = document.createElement('div');
  wrapper.className = 'container';

  // ── Header
  const header = document.createElement('header');
  header.className = 'index-header';
  header.innerHTML = `
    <h1>Recipes</h1>
    <p>${recipes.length} recipe${recipes.length !== 1 ? 's' : ''} and counting.</p>
  `;
  wrapper.appendChild(header);

  // ── Tag filter bar (only if tags exist)
  if (tags.length > 0) {
    const filterBar = document.createElement('div');
    filterBar.className = 'tag-filter';
    filterBar.setAttribute('role', 'group');
    filterBar.setAttribute('aria-label', 'Filter by tag');

    const label = document.createElement('span');
    label.className = 'tag-filter__label';
    label.textContent = 'Filter:';
    filterBar.appendChild(label);

    // "All" pill
    const allPill = createTagEl('All', activeTag === null);
    allPill.addEventListener('click', () => {
      activeTag = null;
      renderIndex(recipes);
    });
    filterBar.appendChild(allPill);

    tags.forEach(tag => {
      const pill = createTagEl(tag, tag === activeTag);
      pill.addEventListener('click', () => {
        activeTag = activeTag === tag ? null : tag;
        renderIndex(recipes);
      });
      filterBar.appendChild(pill);
    });

    wrapper.appendChild(filterBar);
  }

  // ── Count line
  const countEl = document.createElement('p');
  countEl.className = 'recipe-count';
  countEl.textContent = activeTag
    ? `Showing ${shown.length} recipe${shown.length !== 1 ? 's' : ''} tagged "${activeTag}"`
    : `Showing all ${shown.length} recipe${shown.length !== 1 ? 's' : ''}`;
  wrapper.appendChild(countEl);

  // ── Grid
  const grid = document.createElement('div');
  grid.className = 'recipe-grid';
  grid.setAttribute('role', 'list');

  if (shown.length === 0) {
    grid.innerHTML = `<p class="no-results">No recipes found for tag "${activeTag}".</p>`;
  } else {
    shown.forEach(recipe => grid.appendChild(createRecipeCard(recipe)));
  }

  wrapper.appendChild(grid);

  app.innerHTML = '';
  app.appendChild(wrapper);
}

// ── Rendering: Detail ──────────────────────────────────────

/**
 * Renders the full recipe detail page into #app.
 *
 * @param   {Recipe} recipe - Full recipe object
 * @returns {void}
 */
function renderRecipe(recipe) {
  const app = document.getElementById('app');

  const wrapper = document.createElement('div');
  wrapper.className = 'container';

  const detail = document.createElement('div');
  detail.className = 'recipe-detail';

  // ── Back button
  const back = document.createElement('button');
  back.className = 'recipe-detail__back';
  back.innerHTML = '← Back to recipes';
  back.addEventListener('click', () => {
    window.location.hash = '';
  });
  detail.appendChild(back);

  // ── Header block
  const tagsHtml = (recipe.tags ?? [])
    .map(t => `<span class="tag">${t}</span>`)
    .join('');

  const headerEl = document.createElement('header');
  headerEl.className = 'recipe-detail__header';
  headerEl.innerHTML = `
    <h1 class="recipe-detail__title">${recipe.title}</h1>
    <p  class="recipe-detail__description">${recipe.description}</p>
    <div class="recipe-detail__stats">
      <div class="recipe-detail__stat">
        <span class="recipe-detail__stat-label">Prep time</span>
        <span class="recipe-detail__stat-value">${recipe.prepTime}</span>
      </div>
      <div class="recipe-detail__stat">
        <span class="recipe-detail__stat-label">Cook time</span>
        <span class="recipe-detail__stat-value">${recipe.cookTime}</span>
      </div>
      <div class="recipe-detail__stat">
        <span class="recipe-detail__stat-label">Servings</span>
        <span class="recipe-detail__stat-value">${recipe.servings}</span>
      </div>
    </div>
    ${tagsHtml ? `<div class="recipe-detail__tags">${tagsHtml}</div>` : ''}
  `;
  detail.appendChild(headerEl);

  // ── Ingredients
  const ingredientsSection = document.createElement('section');
  ingredientsSection.className = 'recipe-section';
  const ingredientsHtml = recipe.ingredients
    .map(i => `<li class="ingredients-list__item">${i}</li>`)
    .join('');
  ingredientsSection.innerHTML = `
    <h2 class="recipe-section__title">Ingredients</h2>
    <ul class="ingredients-list">${ingredientsHtml}</ul>
  `;
  detail.appendChild(ingredientsSection);

  // ── Instructions
  const instructionsSection = document.createElement('section');
  instructionsSection.className = 'recipe-section';
  const stepsHtml = recipe.instructions
    .map(step => `<li class="instructions-list__item"><p>${step}</p></li>`)
    .join('');
  instructionsSection.innerHTML = `
    <h2 class="recipe-section__title">Instructions</h2>
    <ol class="instructions-list">${stepsHtml}</ol>
  `;
  detail.appendChild(instructionsSection);

  // ── Notes (optional)
  if (recipe.notes) {
    const notes = document.createElement('aside');
    notes.className = 'recipe-notes';
    notes.innerHTML = `
      <p class="recipe-notes__title">Notes</p>
      <p class="recipe-notes__body">${recipe.notes}</p>
    `;
    detail.appendChild(notes);
  }

  wrapper.appendChild(detail);
  app.innerHTML = '';
  app.appendChild(wrapper);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ── Routing ────────────────────────────────────────────────

/**
 * Reads the current URL hash and renders the appropriate view.
 * Routes:
 *   #              → index
 *   #recipe/<slug> → recipe detail
 *
 * @returns {Promise<void>}
 */
async function router() {
  const hash = window.location.hash.replace('#', '').trim();

  if (hash.startsWith('recipe/')) {
    const slug = hash.slice('recipe/'.length);
    showLoading();
    try {
      const recipe = await fetchRecipe(slug);
      renderRecipe(recipe);
    } catch (err) {
      renderError(`Could not load recipe "${slug}". It may have been removed.`);
    }
  } else {
    renderIndex(allRecipes);
  }
}

// ── UI Helpers ─────────────────────────────────────────────

/**
 * Shows the loading indicator in #app.
 *
 * @returns {void}
 */
function showLoading() {
  const app = document.getElementById('app');
  app.innerHTML = `<div class="loading"><span>Loading…</span></div>`;
}

/**
 * Renders a user-facing error message into #app.
 *
 * @param   {string} message - Human-readable error description
 * @returns {void}
 */
function renderError(message) {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="container">
      <div class="error-message">
        <h2>Oops</h2>
        <p>${message}</p>
      </div>
    </div>
  `;
}

// ── Theme ──────────────────────────────────────────────────

/**
 * Initialises the light/dark theme toggle.
 * Persists preference to localStorage.
 *
 * @returns {void}
 */
function initTheme() {
  const root    = document.documentElement;
  const toggle  = document.getElementById('theme-toggle');
  const stored  = localStorage.getItem('theme');
  const initial = stored ?? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

  root.setAttribute('data-theme', initial);

  toggle.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
  });
}

// ── Bootstrap ──────────────────────────────────────────────

/**
 * Entry point. Loads all recipe data, sets up routing, and renders the first view.
 *
 * @returns {Promise<void>}
 */
async function init() {
  initTheme();

  document.getElementById('home-link').addEventListener('click', () => {
    activeTag = null;
    window.location.hash = '';
  });

  window.addEventListener('hashchange', router);

  showLoading();

  try {
    allRecipes = await loadAllRecipes();
  } catch (err) {
    renderError('Could not load the recipe registry. Make sure you are running the site through a local server.');
    return;
  }

  await router();
}

init();
