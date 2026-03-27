import { getFincas, escapeHtml } from './store.js';

let localFincas = [];

document.addEventListener('DOMContentLoaded', () => {
    // Solo renderizar si existe el grid de fincas
    if (document.getElementById('property-grid')) {
        renderFincasWrapper();
    }

    // Configurar menú móvil
    const mobileBtn = document.getElementById('mobile-menu-btn');
    const nav = document.getElementById('main-nav');
    const navLinks = document.querySelectorAll('.nav-link');
    
    if (mobileBtn && nav) {
        mobileBtn.addEventListener('click', () => {
            nav.classList.toggle('active');
            mobileBtn.innerHTML = nav.classList.contains('active') ? '&times;' : '&#9776;';
        });
        
        // Cerrar menú al hacer clic en un enlace
        navLinks.forEach(link => {
            link.addEventListener('click', () => {
                nav.classList.remove('active');
                mobileBtn.innerHTML = '&#9776;';
            });
        });
    }
});

async function renderFincasWrapper() {
    const grid = document.getElementById('property-grid');
    grid.innerHTML = '<p style="text-align:center; grid-column: 1/-1; color: var(--color-text-muted);">Cargando propiedades maravillosas...</p>';
    await renderFincas();
}

async function renderFincas() {
    const grid = document.getElementById('property-grid');
    if (!grid) return;

    localFincas = await getFincas();
    grid.innerHTML = '';

    if (localFincas.length === 0) {
        grid.innerHTML = '<p style="text-align:center; grid-column: 1/-1; color: var(--color-text-muted);">No hay fincas publicadas en este momento.</p>';
        return;
    }

    localFincas.forEach(finca => {
        const card = document.createElement('div');
        card.className = `property-card ${finca.sold ? 'sold' : ''}`;
        
        // Sanitizar datos del usuario para prevenir XSS
        const safeTitle = escapeHtml(finca.title);
        const safeLocation = escapeHtml(finca.location);
        const safeDescription = escapeHtml(finca.description);
        const safeArea = escapeHtml(finca.area);
        const safeBedrooms = escapeHtml(finca.bedrooms);
        
        // Formatear precio
        const priceDisplay = finca.price.toString().includes('COP') ? escapeHtml(finca.price) : `$${escapeHtml(finca.price)}`;
        
        const firstImg = (finca.images && finca.images.length > 0) ? finca.images[0] : (finca.image || '');
        const showMagic = finca.images && finca.images.length > 1;
        
        card.innerHTML = `
            <div class="property-img-container">
                ${showMagic ? `
                <button class="magic-hover btn-prev" onclick="window.magicPrev(event, '${finca.id}')">&#10094;</button>
                <button class="magic-hover btn-next" onclick="window.magicNext(event, '${finca.id}')">&#10095;</button>
                ` : ''}
                <div class="badge-status ${finca.sold ? 'badge-sold' : 'badge-available'}">
                    ${finca.sold ? 'Vendida' : 'Disponible'}
                </div>
                ${finca.sold ? '<div class="sold-overlay-text">VENDIDA</div>' : ''}
                <img src="${firstImg || 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 600 400%22%3E%3Crect fill=%22%23f0f0f0%22 width=%22600%22 height=%22400%22/%3E%3Ctext x=%22300%22 y=%22210%22 text-anchor=%22middle%22 fill=%22%23999%22 font-size=%2220%22%3ESin Imagen%3C/text%3E%3C/svg%3E'}" alt="${safeTitle}" class="property-img" id="magic-img-${finca.id}" onerror="this.onerror=null; this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 600 400%22%3E%3Crect fill=%22%23f0f0f0%22 width=%22600%22 height=%22400%22/%3E%3Ctext x=%22300%22 y=%22210%22 text-anchor=%22middle%22 fill=%22%23999%22 font-size=%2220%22%3EImagen No Disponible%3C/text%3E%3C/svg%3E'">
            </div>
            <div class="property-details">
                <h3 class="property-title">${safeTitle}</h3>
                <div class="property-price-inline">${priceDisplay}</div>
                <div class="property-location">
                    <span class="icon">📍</span> ${safeLocation}
                </div>
                <div class="property-specs">
                    <div class="spec-item">
                        <span class="icon">📐</span> ${safeArea}
                    </div>
                    ${finca.bedrooms ? `
                    <div class="spec-item">
                        <span class="icon">🛏️</span> ${safeBedrooms} Hab.
                    </div>` : ''}
                </div>
                <p class="property-desc">${safeDescription}</p>
                <div style="display: flex; gap: 10px; margin-top: auto; width: 100%;">
                    <a href="detalle.html?id=${encodeURIComponent(finca.id)}" class="btn btn-primary" style="flex: 1; padding: 10px 0; font-size: 0.95rem; text-align: center;">Ver Detalles</a>
                    <a href="https://wa.me/573142739197?text=Hola,%20me%20interesa%20la%20finca%20${encodeURIComponent(finca.title)}" target="_blank" class="btn btn-outline ${finca.sold ? 'disabled' : ''}" 
                       style="flex: 1; padding: 10px 0; font-size: 0.95rem; text-align: center; ${finca.sold ? 'pointer-events: none; border-color: #ccc; color: #ccc;' : ''}">
                       ${finca.sold ? 'Vendida' : 'WhatsApp'}
                    </a>
                </div>
            </div>
        `;
        grid.appendChild(card);
    });
}

// Funciones globales para Magic Hover (Mini carrusel inline)
window.magicCurrent = {};

window.magicNext = function(e, id) {
    e.preventDefault(); 
    e.stopPropagation();
    const finca = localFincas.find(f => f.id === id);
    if (!finca || !finca.images || finca.images.length <= 1) return;
    
    if (window.magicCurrent[id] === undefined) window.magicCurrent[id] = 0;
    window.magicCurrent[id] = (window.magicCurrent[id] + 1) % finca.images.length;
    
    document.getElementById(`magic-img-${id}`).src = finca.images[window.magicCurrent[id]];
};

window.magicPrev = function(e, id) {
    e.preventDefault();
    e.stopPropagation();
    const finca = localFincas.find(f => f.id === id);
    if (!finca || !finca.images || finca.images.length <= 1) return;
    
    if (window.magicCurrent[id] === undefined) window.magicCurrent[id] = 0;
    window.magicCurrent[id] = (window.magicCurrent[id] - 1 + finca.images.length) % finca.images.length;
    
    document.getElementById(`magic-img-${id}`).src = finca.images[window.magicCurrent[id]];
};
