document.addEventListener('DOMContentLoaded', () => {
    initRecipesFeed();

    const aboutBtn = document.getElementById('about-btn');
    if (aboutBtn) {
        aboutBtn.addEventListener('click', openAboutModal);
    }

    const requestBtn = document.getElementById('request-btn');
    if (requestBtn) {
        requestBtn.addEventListener('click', openRequestModal);
    }

    const categoriesBox = document.getElementById('box-categories');
    if (categoriesBox) {
        categoriesBox.addEventListener('click', (e) => {
            const btn = e.target.closest('.button-categories');
            if (!btn) return;

            const isAlreadyActive = btn.classList.contains('active');

            categoriesBox.querySelectorAll('.button-categories').forEach((item) => {
                item.classList.remove('active');
            });

            if (!isAlreadyActive) {
                btn.classList.add('active');
                applyFilterAndRender(btn.id, '');
            } else {
                applyFilterAndRender('latest', '');
            }
        });
    }

    const grid = document.getElementById('recipes-grid');
    if (grid) {
        grid.addEventListener('click', (e) => {
            const card = e.target.closest('.recipe-card');
            if (!card) return;
            e.preventDefault();
            openRecipeDetails(card.dataset.id);
        });
    }

    const searchInput = document.getElementById('search-input');
    const searchBtn = document.querySelector('.send-btn');
    if (searchInput && searchBtn) {
        const runSearch = () => {
            const query = searchInput.value.trim();
            document.querySelectorAll('.button-categories').forEach((b) => b.classList.remove('active'));
            applyFilterAndRender('latest', query);
        };

        searchBtn.addEventListener('click', (e) => {
            e.preventDefault();
            runSearch();
        });

        searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                runSearch();
            }
        });
    }
});
