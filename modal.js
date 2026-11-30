function createModal(id, contentHTML) {
    if (document.getElementById(id)) return null;

    const overlay = document.createElement('div');
    overlay.id = id;
    overlay.className = 'modal-overlay';

    overlay.innerHTML = `
        <div class="modal-card">
            <button class="modal-close" aria-label="Закрыть">&times;</button>
            ${contentHTML}
        </div>
    `;

    document.body.appendChild(overlay);

    const closeModal = () => {
        overlay.remove();
        document.removeEventListener('keydown', handleKeyDown);
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Escape') closeModal();
    };

    overlay.addEventListener('click', (e) => {
        if (e.target === overlay || e.target.closest('.modal-close')) {
            closeModal();
        }
    });

    document.addEventListener('keydown', handleKeyDown);

    return { overlay, closeModal };
}

function openAboutModal() {
    createModal('about-overlay', `
        <img src="ila.jpg" alt="Обо мне" class="modal-img">
        <h3 class="modal-title">Обо мне</h3>
        <p class="modal-text">
            Я Илья Мамонтов. Здесь я публикую пошаговые рецепты разных блюд, а видео с готовкой можно найти во ВКонтакте.
        </p>
        <div class="modal-links">
            <a href="https://vk.ru" target="_blank" rel="noopener noreferrer" class="modal-link modal-link-vk">ВКонтакте</a>
        </div>
    `);
}

function escapeHTML(str) {
    return str.replace(/[&<>"']/g, (char) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[char]));
}
