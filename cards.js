const PAGE_SIZE = 8;
let allIndexRecipes = [];
let currentFiltered = [];
let renderedCount = 0;

const fullRecipesCache = new Map();

const CATEGORY_MAP = {
    'cat-first': 'Первое',
    'cat-second': 'Второе',
    'cat-salads': 'Салаты',
    'cat-desserts': 'Десерты',
    'cat-drinks': 'Напитки',
    'cat-other': 'Остальное'
};

async function initRecipesFeed() {
    const grid = document.getElementById('recipes-grid');
    if (!grid) return;

    grid.innerHTML = `<div class="recipes-status">Загрузка рецептов...</div>`;

    try {
        const res = await fetch('data/index.json');
        if (!res.ok) throw new Error('Файл data/index.json пока не создан');
        allIndexRecipes = await res.json();
        applyFilterAndRender('latest', '');
        checkHashOnLoad();
    } catch (err) {
        grid.innerHTML = `<div class="recipes-status">Пока нет опубликованных рецептов.</div>`;
    }
}

function applyFilterAndRender(catId = 'latest', searchQuery = '') {
    const grid = document.getElementById('recipes-grid');
    if (!grid) return;

    if (searchQuery) {
        const q = searchQuery.toLowerCase();
        currentFiltered = allIndexRecipes.filter((r) => r.title.toLowerCase().includes(q));
    } else if (catId !== 'latest' && CATEGORY_MAP[catId]) {
        currentFiltered = allIndexRecipes.filter((r) => r.category === CATEGORY_MAP[catId]);
    } else {
        currentFiltered = allIndexRecipes;
    }

    grid.innerHTML = '';
    renderedCount = 0;

    if (currentFiltered.length === 0) {
        grid.innerHTML = `<div class="recipes-status">Ничего не найдено.</div>`;
        return;
    }

    renderNextBatch();
}

function renderNextBatch() {
    const grid = document.getElementById('recipes-grid');
    if (!grid) return;

    const oldMoreBtn = document.getElementById('load-more-wrap');
    if (oldMoreBtn) oldMoreBtn.remove();

    const batch = currentFiltered.slice(renderedCount, renderedCount + PAGE_SIZE);
    renderedCount += batch.length;

    const cardsHTML = batch.map((item) => `
        <a href="#recipe-${escapeHTML(String(item.id))}" data-id="${escapeHTML(String(item.id))}" class="recipe-card">
            <div class="recipe-card-img-wrap">
                <img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.title)}" class="recipe-card-img" loading="lazy">
                <span class="recipe-card-badge">${escapeHTML(item.category)}</span>
            </div>
            <div class="recipe-card-body">
                <h2 class="recipe-card-title">${escapeHTML(item.title)}</h2>
                <div class="recipe-card-meta">
                    <span>${item.time ? '⏱ ' + escapeHTML(item.time) : ''}</span>
                    <span>Открыть →</span>
                </div>
            </div>
        </a>
    `).join('');

    grid.insertAdjacentHTML('beforeend', cardsHTML);

    if (renderedCount < currentFiltered.length) {
        const left = currentFiltered.length - renderedCount;
        grid.insertAdjacentHTML('beforeend', `
            <div id="load-more-wrap" style="grid-column: 1 / -1; text-align: center; padding-top: 8px;">
                <button type="button" id="load-more-btn" class="button-categories" style="padding: 0 24px;">
                    Показать ещё (${left})
                </button>
            </div>
        `);
        document.getElementById('load-more-btn').addEventListener('click', renderNextBatch);
    }
}

async function openRecipeDetails(recipeId, pushHistory = true) {
    const page = document.getElementById('recipe-page');
    if (!page) return;

    page.hidden = false;
    page.scrollTop = 0;
    document.body.style.overflow = 'hidden';

    if (pushHistory) {
        history.pushState({ recipeId: String(recipeId) }, '', `#recipe-${recipeId}`);
    }

    page.innerHTML = `
        <div class="recipe-page-topbar">
            <button type="button" class="recipe-back-btn" id="recipe-close-btn">← Назад</button>
        </div>
        <div class="recipes-status">Загрузка рецепта...</div>
    `;

    page.querySelector('#recipe-close-btn').addEventListener('click', closeRecipeDetails);

    try {
        let recipe = fullRecipesCache.get(String(recipeId));
        if (!recipe) {
            const res = await fetch(`data/${encodeURIComponent(recipeId)}.json`);
            if (!res.ok) throw new Error('Рецепт не найден');
            recipe = await res.json();
            fullRecipesCache.set(String(recipeId), recipe);
        }

        const stepsHTML = (recipe.steps || []).map((step) => `
            <div class="recipe-step-card">
                <span class="recipe-step-num">Шаг ${escapeHTML(String(step.num))}</span>
                ${step.text ? `<p class="recipe-step-text">${escapeHTML(step.text)}</p>` : ''}
                ${step.image ? `<img src="${escapeHTML(step.image)}" alt="Шаг ${escapeHTML(String(step.num))}" class="recipe-step-img" loading="lazy">` : ''}
            </div>
        `).join('');

        page.innerHTML = `
            <div class="recipe-page-topbar">
                <button type="button" class="recipe-back-btn" id="recipe-close-btn">← Назад к рецептам</button>
                <button type="button" class="recipe-share-btn" id="recipe-share-btn">Скопировать ссылку</button>
            </div>

            <article class="recipe-article">
                <header class="recipe-hero">
                    <img src="${escapeHTML(recipe.image)}" alt="${escapeHTML(recipe.title)}" class="recipe-hero-img">
                    <div class="recipe-hero-content">
                        <div class="recipe-hero-badges">
                            <span class="recipe-badge-cat">${escapeHTML(recipe.category)}</span>
                            ${recipe.time ? `<span class="recipe-badge-time">⏱ ${escapeHTML(recipe.time)}</span>` : ''}
                        </div>
                        <h1 class="recipe-hero-title">${escapeHTML(recipe.title)}</h1>
                        ${recipe.description ? `<p class="recipe-hero-desc">${escapeHTML(recipe.description)}</p>` : ''}
                    </div>
                </header>

                ${recipe.ingredients && recipe.ingredients.length ? `
                    <section class="recipe-section-box">
                        <h2 class="recipe-section-heading">Ингредиенты</h2>
                        <ul class="recipe-ingredients-list">
                            ${recipe.ingredients.map((ing) => `<li>${escapeHTML(ing)}</li>`).join('')}
                        </ul>
                    </section>
                ` : ''}

                <section class="recipe-section-box">
                    <h2 class="recipe-section-heading">Способ приготовления</h2>
                    <div class="recipe-steps-list">${stepsHTML}</div>
                </section>
            </article>
        `;

        page.querySelector('#recipe-close-btn').addEventListener('click', closeRecipeDetails);

        const shareBtn = page.querySelector('#recipe-share-btn');
        shareBtn.addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText(window.location.href);
                shareBtn.textContent = 'Ссылка скопирована!';
                setTimeout(() => { shareBtn.textContent = 'Скопировать ссылку'; }, 2000);
            } catch {
                shareBtn.textContent = 'Не удалось скопировать';
            }
        });
    } catch (err) {
        page.innerHTML = `
            <div class="recipe-page-topbar">
                <button type="button" class="recipe-back-btn" id="recipe-close-btn">← Назад</button>
            </div>
            <div class="recipes-status">${escapeHTML(err.message)}</div>
        `;
        page.querySelector('#recipe-close-btn').addEventListener('click', closeRecipeDetails);
    }
}

function closeRecipeDetails() {
    const page = document.getElementById('recipe-page');
    if (!page || page.hidden) return;

    page.hidden = true;
    page.innerHTML = '';
    document.body.style.overflow = '';

    if (window.location.hash.startsWith('#recipe-')) {
        history.pushState(null, '', window.location.pathname + window.location.search);
    }
}

function checkHashOnLoad() {
    const match = window.location.hash.match(/^#recipe-(\d+)$/);
    if (match) {
        openRecipeDetails(match.at(1), false);
    }
}

window.addEventListener('popstate', () => {
    const match = window.location.hash.match(/^#recipe-(\d+)$/);
    if (match) {
        openRecipeDetails(match.at(1), false);
    } else {
        closeRecipeDetails();
    }
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        const page = document.getElementById('recipe-page');
        if (page && !page.hidden) {
            closeRecipeDetails();
        }
    }
});
