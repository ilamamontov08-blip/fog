const GOOGLE_FORM = {
    formId: '1FAIpQLSeVgBWjTj6E9pSO6Ol1tcP0CyXE2Nv8KlO2U08y3eoqoJ1kHQ',
    categoryEntry: 'entry.2119465772',
    titleEntry: 'entry.2139132494',
    recipeEntry: 'entry.834848283',
    authorEntry: 'entry.680179773'
};

const SPAM_COOLDOWN_MS = 2 * 60 * 1000;
const MIN_FILL_TIME_MS = 3000;

function openRequestModal() {
    const openedAt = Date.now();

    const modal = createModal('request-overlay', `
        <h3 class="modal-title">Предложить рецепт</h3>
        <p class="modal-subtitle">
            Поделитесь классным рецептом — лучшие попадут на сайт и в новые видео.
        </p>
        <form id="request-form" class="modal-form" novalidate>
            <div class="modal-field">
                <span class="modal-label">Категория блюда</span>
                <div class="modal-categories" id="modal-cat-group">
                    <button type="button" class="modal-cat-btn" data-cat="Первое">Первое</button>
                    <button type="button" class="modal-cat-btn" data-cat="Второе">Второе</button>
                    <button type="button" class="modal-cat-btn" data-cat="Салаты">Салаты</button>
                    <button type="button" class="modal-cat-btn" data-cat="Десерты">Десерты</button>
                    <button type="button" class="modal-cat-btn" data-cat="Напитки">Напитки</button>
                    <button type="button" class="modal-cat-btn" data-cat="Остальное">Остальное</button>
                </div>
                <input type="hidden" name="category" id="req-category" required>
            </div>

            <div class="modal-field">
                <label class="modal-label" for="req-title">Название блюда</label>
                <input type="text" id="req-title" name="title" class="modal-input" maxlength="80" placeholder="Например: Солянка сборная мясная" required>
            </div>

            <div class="modal-field">
                <label class="modal-label" for="req-recipe">Ингредиенты и способ приготовления</label>
                <textarea id="req-recipe" name="recipe" class="modal-textarea" maxlength="3000" placeholder="Напишите состав и краткие шаги..." required></textarea>
            </div>

            <div class="modal-field">
                <label class="modal-label" for="req-author">Ваше имя или ник (необязательно)</label>
                <input type="text" id="req-author" name="author" class="modal-input" maxlength="60" placeholder="@username или имя, чтобы указать автора">
            </div>

            <input type="text" name="website" class="modal-hp" tabindex="-1" autocomplete="off">

            <div id="modal-form-error" class="modal-error"></div>
            <button type="submit" class="modal-submit">Отправить рецепт</button>
        </form>
    `);

    if (!modal) return;

    const form = modal.overlay.querySelector('#request-form');
    const catGroup = modal.overlay.querySelector('#modal-cat-group');
    const catInput = modal.overlay.querySelector('#req-category');
    const errorBox = modal.overlay.querySelector('#modal-form-error');

    catGroup.addEventListener('click', (e) => {
        const btn = e.target.closest('.modal-cat-btn');
        if (!btn) return;

        catGroup.querySelectorAll('.modal-cat-btn').forEach((item) => item.classList.remove('active'));
        btn.classList.add('active');
        catInput.value = btn.dataset.cat;
        errorBox.textContent = '';
    });

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        handleRequestSubmit(form, modal, openedAt, errorBox);
    });
}

async function handleRequestSubmit(form, modal, openedAt, errorBox) {
    const formData = new FormData(form);

    if (formData.get('website')) {
        modal.closeModal();
        return;
    }

    if (Date.now() - openedAt < MIN_FILL_TIME_MS) {
        errorBox.textContent = 'Слишком быстрая отправка. Проверьте текст рецепта.';
        return;
    }

    const lastSent = Number(localStorage.getItem('last_recipe_sent') || 0);
    const timePassed = Date.now() - lastSent;
    if (timePassed < SPAM_COOLDOWN_MS) {
        const secondsLeft = Math.ceil((SPAM_COOLDOWN_MS - timePassed) / 1000);
        errorBox.textContent = `Подождите ${secondsLeft} сек. перед следующей отправкой.`;
        return;
    }

    const category = formData.get('category').trim();
    const title = formData.get('title').trim();
    const recipe = formData.get('recipe').trim();
    const author = formData.get('author').trim();

    if (!category) {
        errorBox.textContent = 'Выберите категорию блюда.';
        return;
    }

    if (title.length < 3) {
        errorBox.textContent = 'Укажите название блюда (минимум 3 символа).';
        return;
    }

    if (recipe.length < 20) {
        errorBox.textContent = 'Опишите рецепт подробнее (минимум 20 символов).';
        return;
    }

    const submitBtn = form.querySelector('.modal-submit');
    const originalBtnText = submitBtn.textContent;

    submitBtn.disabled = true;
    submitBtn.textContent = 'Отправка...';
    errorBox.textContent = '';

    try {
        const body = new URLSearchParams();
        body.append(GOOGLE_FORM.categoryEntry, category);
        body.append(GOOGLE_FORM.titleEntry, title);
        body.append(GOOGLE_FORM.recipeEntry, recipe);
        body.append(GOOGLE_FORM.authorEntry, author || 'Аноним');

        const baseDomain = 'https://' + 'docs.' + 'google.com';
        const submitUrl = [
            baseDomain,
            'forms',
            'd',
            'e',
            GOOGLE_FORM.formId,
            'formResponse'
        ].join('/');

        await fetch(submitUrl, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: body.toString()
        });

        localStorage.setItem('last_recipe_sent', String(Date.now()));

        const card = modal.overlay.querySelector('.modal-card');
        card.innerHTML = `
            <button class="modal-close" aria-label="Закрыть">&times;</button>
            <div class="modal-success">
                <h3 class="modal-success-title">Рецепт отправлен!</h3>
                <p class="modal-success-text">
                    Спасибо! Рецепт «${escapeHTML(title)}» (категория: ${escapeHTML(category)}) успешно передан автору.
                </p>
                <button type="button" class="modal-submit" id="success-close-btn" style="width: 100%;">Закрыть</button>
            </div>
        `;

        card.querySelector('#success-close-btn').addEventListener('click', modal.closeModal);
    } catch (err) {
        errorBox.textContent = 'Ошибка сети. Проверьте интернет и попробуйте снова.';
        submitBtn.disabled = false;
        submitBtn.textContent = originalBtnText;
    }
}
