import { getFincas, escapeHtml } from './store.js';

document.addEventListener('DOMContentLoaded', async () => {
    const urlParams = new URLSearchParams(window.location.search);
    const fincaId = urlParams.get('id');

    if (!fincaId) {
        showError('URL inválida: No se especificó ninguna finca.');
        return;
    }

    const fincas = await getFincas();
    const finca = fincas.find(f => f.id === fincaId);

    if (!finca) {
        showError('Error: La finca solicitada no existe o fue eliminada del sistema.');
        return;
    }

    renderDetalle(finca);
});

function showError(msg) {
    document.getElementById('detail-container').innerHTML = `
        <div style="padding: 100px 20px; text-align: center; background: white; border-radius: 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
            <h2 style="color: var(--color-sold); margin-bottom: 20px;">${escapeHtml(msg)}</h2>
            <a href="index.html" class="btn btn-primary">Volver al Inicio</a>
        </div>
    `;
}

function renderDetalle(finca) {
    const container = document.getElementById('detail-container');
    
    // Sanitizar datos del usuario para prevenir XSS
    const safeTitle = escapeHtml(finca.title);
    const safeLocation = escapeHtml(finca.location);
    const safeDescription = escapeHtml(finca.description);
    const safeArea = escapeHtml(finca.area);
    const safeBedrooms = escapeHtml(finca.bedrooms);
    
    // Convertir de forma segura para dar soporte a fincas antiguas creadas previamente (image vs images arr)
    let images = [];
    if (finca.images && finca.images.length > 0) {
        images = finca.images;
    } else if (finca.image) {
        images = [finca.image];
    } else {
        images = ['data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 800 600%22%3E%3Crect fill=%22%23f0f0f0%22 width=%22800%22 height=%22600%22/%3E%3Ctext x=%22400%22 y=%22310%22 text-anchor=%22middle%22 fill=%22%23999%22 font-size=%2224%22%3ESin Imagen%3C/text%3E%3C/svg%3E'];
    }

    const priceDisplay = finca.price.toString().includes('COP') ? escapeHtml(finca.price) : `$${escapeHtml(finca.price)}`;
    
    // Construir iterativo del HTML para el carrusel de imágenes
    const dotsHtml = images.map((_, idx) => `
        <span class="carousel-dot ${idx === 0 ? 'active' : ''}" onclick="window.goToSlide(${idx})"></span>
    `).join('');

    const slidesHtml = images.map((img, idx) => `
        <div class="carousel-slide ${idx === 0 ? 'active' : ''}" data-idx="${idx}">
            <img src="${img}" alt="Fotografía de ${safeTitle} #${idx + 1}" onerror="this.onerror=null; this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 800 600%22%3E%3Crect fill=%22%23f0f0f0%22 width=%22800%22 height=%22600%22/%3E%3Ctext x=%22400%22 y=%22310%22 text-anchor=%22middle%22 fill=%22%23999%22 font-size=%2224%22%3EError cargando imagen%3C/text%3E%3C/svg%3E'">
        </div>
    `).join('');

    container.innerHTML = `
        <div class="detail-header">
            <h1 class="detail-title">${safeTitle}</h1>
            <div class="detail-location-badge">
                <span class="icon">📍</span> ${safeLocation}
            </div>
            ${finca.sold ? '<div class="badge-status badge-sold" style="position:relative; display:inline-block; margin-left: 15px; top:auto; right:auto;">VENDIDA</div>' : ''}
        </div>

        <div class="detail-grid">
            <!-- Columna Izquierda: Galería Multimedial -->
            <div class="detail-carousel-col">
                <div class="carousel">
                    ${slidesHtml}
                    ${images.length > 1 ? `
                        <button class="carousel-btn prev" onclick="window.moveSlide(-1)">&#10094;</button>
                        <button class="carousel-btn next" onclick="window.moveSlide(1)">&#10095;</button>
                    ` : ''}
                </div>
                ${images.length > 1 ? `<div class="carousel-dots">${dotsHtml}</div>` : ''}
            </div>

            <!-- Columna Derecha: Tarjeta de Despliegue Informativo y Contacto -->
            <div class="detail-info-col sticky-sidebar">
                <div class="detail-price-box">
                    <div style="color: var(--color-text-muted); font-size: 0.95rem; margin-bottom: 5px; text-transform: uppercase; letter-spacing: 1px;">Precio de Venta</div>
                    <div class="detail-price">${priceDisplay}</div>
                </div>

                <div class="detail-specs-box">
                    <div class="spec-row-dotted">
                        <span class="spec-label-dot">Área Total</span>
                        <span class="spec-dots"></span>
                        <span class="spec-value-dot">${safeArea}</span>
                    </div>
                    ${finca.bedrooms ? `
                    <div class="spec-row-dotted">
                        <span class="spec-label-dot">Habitaciones</span>
                        <span class="spec-dots"></span>
                        <span class="spec-value-dot">${safeBedrooms}</span>
                    </div>
                    ` : ''}
                    <div class="spec-row-dotted">
                        <span class="spec-label-dot">Disponibilidad en Mercado</span>
                        <span class="spec-dots"></span>
                        <span class="spec-value-dot" style="color: ${finca.sold ? 'var(--color-sold)' : 'var(--color-primary)'}; font-weight: 700;">
                            ${finca.sold ? 'VENDIDA' : 'DISPONIBLE'}
                        </span>
                    </div>
                </div>

                <div class="detail-description-box">
                    <h3>Descripción de la Propiedad</h3>
                    <p style="white-space: pre-line; line-height: 1.8;">${safeDescription}</p>
                </div>

                <div class="detail-contact-box">
                    <h3>¿Deseas visitar la finca?</h3>
                    <p style="color: var(--color-text-muted); margin-bottom: 20px;">Habla directamente con un asesor por WhatsApp para mayor agilidad.</p>
                    <a href="https://wa.me/573142739197?text=Hola,%20me%20interesa%20la%20finca%20${encodeURIComponent(finca.title)}%20(Ref:%20${encodeURIComponent(finca.id)})" target="_blank" class="btn btn-primary" style="width: 100%; background-color: #25D366; color: white; border: none;">Contactar por WhatsApp</a>
                </div>
            </div>
        </div>
    `;
    
    // Iniciar el estado global del carrusel si hay múltiples imágenes
    if (images.length > 1) {
        window.currentSlide = 0;
        window.totalSlides = images.length;
    }
}

// Variables Globales y Funciones para el Deslizamiento de Fotos
window.moveSlide = function(direction) {
    if(window.totalSlides == null) return;
    window.currentSlide = (window.currentSlide + direction + window.totalSlides) % window.totalSlides;
    updateCarousel();
};

window.goToSlide = function(idx) {
    if(window.totalSlides == null) return;
    window.currentSlide = idx;
    updateCarousel();
};

function updateCarousel() {
    const slides = document.querySelectorAll('.carousel-slide');
    const dots = document.querySelectorAll('.carousel-dot');
    
    slides.forEach((slide, idx) => {
        slide.classList.toggle('active', idx === window.currentSlide);
    });
    
    dots.forEach((dot, idx) => {
        dot.classList.toggle('active', idx === window.currentSlide);
    });
}
