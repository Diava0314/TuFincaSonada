import { getFincas, addFinca, updateFinca, deleteFinca, toggleSoldStatus, loginAdmin, logoutAdmin, onAuthChange, escapeHtml } from './store.js';

let localFincas = [];

// --- Autenticación con Firebase ---
document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    const logoutBtn = document.getElementById('logout-btn');

    // Escuchar cambios de autenticación
    onAuthChange((user) => {
        if (user) {
            // Usuario autenticado → mostrar panel admin
            document.getElementById('login-screen').style.display = 'none';
            document.getElementById('admin-content').style.display = 'block';
            initAdminPanel();
        } else {
            // No autenticado → mostrar login
            document.getElementById('login-screen').style.display = 'flex';
            document.getElementById('admin-content').style.display = 'none';
        }
    });

    // Formulario de Login
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('login-email').value.trim();
            const password = document.getElementById('login-password').value;
            const errorDiv = document.getElementById('login-error');
            const loginBtn = document.getElementById('login-btn');

            errorDiv.style.display = 'none';
            loginBtn.disabled = true;
            loginBtn.textContent = 'Verificando...';

            try {
                await loginAdmin(email, password);
                // onAuthChange se encargará de mostrar el panel
            } catch (err) {
                console.error('Firebase Auth Error:', err.code, err.message);
                let msg = 'Error al iniciar sesión.';
                if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
                    msg = 'Correo o contraseña incorrectos.';
                } else if (err.code === 'auth/too-many-requests') {
                    msg = 'Demasiados intentos fallidos. Espera unos minutos e intenta de nuevo.';
                } else if (err.code === 'auth/invalid-email') {
                    msg = 'El formato del correo no es válido.';
                } else if (err.code === 'auth/api-key-not-valid.-please-pass-a-valid-api-key.' || err.message?.includes('API key not valid')) {
                    msg = '⚠️ Error de configuración o de Restricción de Dominio: Firebase bloqueó el acceso porque estás ejecutando la web localmente y tu API Key solo acepta peticiones desde Vercel. Entra a Google Cloud Console → Credenciales → Tu API Key → Añade "127.0.0.1" o quita temporalmente la restricción de sitio web, o prueba directamente en tu web subida a Vercel.';
                }
                errorDiv.textContent = msg;
                errorDiv.style.display = 'block';
            } finally {
                loginBtn.disabled = false;
                loginBtn.textContent = 'Ingresar';
            }
        });
    }

    // Botón de Cerrar Sesión
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            if (confirm('¿Deseas cerrar sesión?')) {
                await logoutAdmin();
            }
        });
    }
});

// --- Inicializar Panel Admin ---
function initAdminPanel() {
    // Autocompletado de precio con comas (miles/millones)
    const priceInput = document.getElementById('finca-price');
    if (priceInput && !priceInput._listenerAdded) {
        priceInput._listenerAdded = true;
        priceInput.addEventListener('input', function(e) {
            let value = e.target.value.replace(/\D/g, '');
            if (value !== '') {
                e.target.value = parseInt(value, 10).toLocaleString('en-US'); 
            } else {
                e.target.value = '';
            }
        });
    }
    
    // Configurar listener para el formulario principal
    const form = document.getElementById('add-finca-form');
    if (form && !form._listenerAdded) {
        form._listenerAdded = true;
        form.addEventListener('submit', handleAddFinca);
    }

    // Configurar botón cancelar edición
    const cancelBtn = document.getElementById('cancel-edit-btn');
    if (cancelBtn && !cancelBtn._listenerAdded) {
        cancelBtn._listenerAdded = true;
        cancelBtn.addEventListener('click', resetFormState);
    }

    // Configurar visualizador de archivos de imágenes
    const fileInput = document.getElementById('finca-images-file');
    if (fileInput && !fileInput._listenerAdded) {
        fileInput._listenerAdded = true;
        fileInput.addEventListener('change', handleImagePreview);
    }

    // Cargar tabla de fincas
    renderAdminTableAsync();
}

let processedImagesBase64 = [];

// Máximo tamaño total permitido para las imágenes en base64 (~900KB)
const MAX_TOTAL_IMAGES_SIZE = 900 * 1024;

function getImagesSize() {
    return processedImagesBase64.reduce((sum, str) => sum + str.length, 0);
}

function updateSizeWarning() {
    const warning = document.getElementById('image-size-warning');
    if (!warning) return;
    const totalSize = getImagesSize();
    if (totalSize > MAX_TOTAL_IMAGES_SIZE) {
        warning.style.display = 'block';
        warning.textContent = `⚠️ Las imágenes pesan ${(totalSize / 1024).toFixed(0)}KB en total. Máximo recomendado: ${(MAX_TOTAL_IMAGES_SIZE / 1024).toFixed(0)}KB. Reduce la cantidad de fotos o usa imágenes más pequeñas.`;
    } else {
        warning.style.display = 'none';
    }
}

// Renderiza visualmente las fotos cargadas permitiendo borrarlas u ordenarlas
function renderImagePreviews() {
    const previewContainer = document.getElementById('image-preview');
    previewContainer.innerHTML = '';
    
    processedImagesBase64.forEach((base64Str, index) => {
        const wrapper = document.createElement('div');
        wrapper.style.position = 'relative';
        wrapper.style.display = 'inline-block';
        wrapper.style.margin = '5px';
        
        const imgEl = document.createElement('img');
        imgEl.src = base64Str;
        imgEl.style.width = '100px';
        imgEl.style.height = '75px';
        imgEl.style.objectFit = 'cover';
        imgEl.style.borderRadius = '6px';
        imgEl.style.border = '2px solid #ddd';
        
        wrapper.appendChild(imgEl);
        
        // Controles de Orden (Izquierda / Derecha)
        if (processedImagesBase64.length > 1) {
            const controls = document.createElement('div');
            controls.style.position = 'absolute';
            controls.style.bottom = '0';
            controls.style.left = '0';
            controls.style.width = '100%';
            controls.style.display = 'flex';
            controls.style.justifyContent = 'space-between';
            controls.style.background = 'rgba(0,0,0,0.6)';
            controls.style.borderBottomLeftRadius = '6px';
            controls.style.borderBottomRightRadius = '6px';
            
            if (index > 0) {
                const btnLeft = document.createElement('button');
                btnLeft.innerHTML = '&#9664;'; 
                btnLeft.style.cssText = 'background:none; border:none; color:white; cursor:pointer; font-size:14px; padding:2px 6px;';
                btnLeft.onclick = (e) => { e.preventDefault(); swapImages(index, index - 1); };
                controls.appendChild(btnLeft);
            } else {
                controls.appendChild(document.createElement('div'));
            }
            
            if (index < processedImagesBase64.length - 1) {
                const btnRight = document.createElement('button');
                btnRight.innerHTML = '&#9654;'; 
                btnRight.style.cssText = 'background:none; border:none; color:white; cursor:pointer; font-size:14px; padding:2px 6px;';
                btnRight.onclick = (e) => { e.preventDefault(); swapImages(index, index + 1); };
                controls.appendChild(btnRight);
            }
            
            wrapper.appendChild(controls);
        }
        
        // Botón Eliminar Foto (X)
        const btnDelete = document.createElement('button');
        btnDelete.innerHTML = '&times;';
        btnDelete.style.cssText = 'position:absolute; top:-6px; right:-6px; background:#dc3545; color:white; border:none; border-radius:50%; width:22px; height:22px; font-size:14px; cursor:pointer; line-height:1; padding:0; box-shadow: 0 2px 4px rgba(0,0,0,0.2)';
        btnDelete.onclick = (e) => { e.preventDefault(); removeImage(index); };
        wrapper.appendChild(btnDelete);
        
        // Etiqueta para la foto Principal (La que se ve en la portada)
        if (index === 0) {
            const badge = document.createElement('span');
            badge.innerText = 'PORTADA';
            badge.style.cssText = 'position:absolute; top:4px; left:4px; background:var(--color-primary); color:white; font-size:9px; padding:2px 4px; border-radius:3px; font-weight:bold; letter-spacing:0.5px;';
            wrapper.appendChild(badge);
        }

        previewContainer.appendChild(wrapper);
    });
    
    updateSizeWarning();
}

function swapImages(idx1, idx2) {
    const temp = processedImagesBase64[idx1];
    processedImagesBase64[idx1] = processedImagesBase64[idx2];
    processedImagesBase64[idx2] = temp;
    renderImagePreviews();
}

function removeImage(idx) {
    processedImagesBase64.splice(idx, 1);
    renderImagePreviews();
}

async function handleImagePreview(e) {
    const previewContainer = document.getElementById('image-preview');
    
    const files = Array.from(e.target.files);
    if (!files.length) return;
    
    // Añadimos indicador de carga temporal
    const loadingMsg = document.createElement('span');
    loadingMsg.style.color = '#666';
    loadingMsg.innerText = 'Optimizando imágenes...';
    previewContainer.appendChild(loadingMsg);

    try {
        for (const file of files) {
            if (!file.type.startsWith('image/')) continue;
            
            // Comprime a un ancho maximo de 800px para almacenamiento eficiente
            const base64Str = await compressImage(file, 800); 
            processedImagesBase64.push(base64Str);
        }
    } catch (err) {
        console.error("Error validando la imagen", err);
        alert("Hubo un error cargando algunas fotos. Asegurate de que son imágenes válidas.");
    } finally {
        // Limpiamos el input para permitir subir más fotos después 
        e.target.value = '';
        renderImagePreviews();
    }
}

// Comprime la imagen en un Canvas HTML5 antes de guardarla para garantizar persistencia
function compressImage(file, maxWidth) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = event => {
            const img = new Image();
            img.src = event.target.result;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;

                if (width > maxWidth) {
                    height = Math.round((height * maxWidth) / width);
                    width = maxWidth;
                }

                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                // Exporta como JPEG con calidad 0.7 para reducir aún más el peso
                resolve(canvas.toDataURL('image/jpeg', 0.7)); 
            };
            img.onerror = reject;
        };
        reader.onerror = reject;
    });
}

async function renderAdminTableAsync() {
    const tbody = document.getElementById('admin-table-body');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="4" style="text-align: center; color: #666; padding: 20px;">Cargando inventario desde la base de datos...</td></tr>';
    
    localFincas = await getFincas();
    renderAdminTable();
}

function renderAdminTable() {
    const tbody = document.getElementById('admin-table-body');
    tbody.innerHTML = '';

    if (localFincas.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align: center; color: #666; padding: 20px;">No hay propiedades publicadas. Usa el formulario para crear una.</td></tr>';
        return;
    }

    localFincas.forEach(finca => {
        const tr = document.createElement('tr');
        const firstImg = (finca.images && finca.images.length > 0) ? finca.images[0] : (finca.image || '');
        const safeTitle = escapeHtml(finca.title);
        const safeLocation = escapeHtml(finca.location);
        
        tr.innerHTML = `
            <td>${firstImg ? `<img src="${firstImg}" alt="${safeTitle}" class="thumbnail" onerror="this.style.display='none'">` : '<span style="color:#ccc;">Sin img</span>'}</td>
            <td><strong>${safeTitle}</strong><br><small style="color:#666">${safeLocation}</small></td>
            <td>
                <span style="display:inline-block; padding:4px 10px; border-radius:12px; font-size:0.8rem; font-weight: 500; background:${finca.sold ? '#f8d7da' : '#d4edda'}; color:${finca.sold ? '#721c24' : '#155724'};">
                    ${finca.sold ? 'Vendida' : 'Disponible'}
                </span>
            </td>
            <td style="display:flex; gap: 8px; align-items: center; justify-content: center; flex-wrap: wrap;">
                <button class="action-btn btn-toggle ${finca.sold ? 'is-sold' : ''}" onclick="window.reToggleSold('${finca.id}', ${finca.sold})">
                    ${finca.sold ? '✓ Disponible' : '✗ Vendida'}
                </button>
                <button class="action-btn" onclick="window.reEdit('${finca.id}')" style="background:#fff3e0; color:#e65100; border:1.5px solid #ffcc80; border-radius:6px; padding:7px 14px; font-size:0.8rem; cursor:pointer; font-weight:600;">✏️ Editar</button>
                <button class="action-btn btn-delete danger" onclick="window.reDelete('${finca.id}')">🗑️ Eliminar</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

window.reToggleSold = async function(id, isSold) {
    try {
        await toggleSoldStatus(id, isSold);
        await renderAdminTableAsync(); 
    } catch (e) {
        alert("Hubo un error al cambiar el estado.");
    }
};

window.reDelete = async function(id) {
    if(confirm('¿Estás seguro de que deseas eliminar esta finca permanentemente? Esta acción no se puede deshacer.')) {
        try {
            await deleteFinca(id);
            await renderAdminTableAsync();
            
            // Si elimina la que estaba editando, resetear
            if(document.getElementById('edit-finca-id').value === id) {
                resetFormState();
            }
        } catch(e) {
            alert("Hubo un error al eliminar.");
        }
    }
};

window.reEdit = function(id) {
    const finca = localFincas.find(f => f.id === id);
    if (!finca) return;

    document.getElementById('edit-finca-id').value = finca.id;
    document.getElementById('finca-title').value = finca.title;
    document.getElementById('finca-price').value = finca.price;
    document.getElementById('finca-location').value = finca.location;
    document.getElementById('finca-area').value = finca.area;
    document.getElementById('finca-bedrooms').value = finca.bedrooms || '';
    document.getElementById('finca-desc').value = finca.description;

    document.getElementById('submit-finca-btn').innerText = 'Guardar Cambios Editados';
    document.getElementById('cancel-edit-btn').style.display = 'block';
    
    // Llenar el arreglo con fotos existentes para reordenar
    processedImagesBase64 = finca.images && finca.images.length > 0 ? [...finca.images] : (finca.image ? [finca.image] : []);
    renderImagePreviews();

    document.getElementById('img-required-asterisk').style.display = 'none';
    document.getElementById('img-help-text').innerText = 'Opcional en Edición: Agrega más fotos o elimina/reordena las existentes pulsando en las flechas y en la (X).';
    
    document.getElementById('finca-images-file').value = '';
    
    // Suaviza navegación automática hasta el formulario arriba al presionar
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

function resetFormState() {
    document.getElementById('add-finca-form').reset();
    document.getElementById('edit-finca-id').value = '';
    document.getElementById('submit-finca-btn').innerText = 'Publicar Finca';
    document.getElementById('cancel-edit-btn').style.display = 'none';
    document.getElementById('img-required-asterisk').style.display = 'inline';
    document.getElementById('img-help-text').innerText = 'Selecciona una o varias fotos. El sistema las optimizará automáticamente para no agotar la memoria.';
    document.getElementById('image-preview').innerHTML = '';
    const warning = document.getElementById('image-size-warning');
    if (warning) warning.style.display = 'none';
    processedImagesBase64 = [];
}

async function handleAddFinca(e) {
    e.preventDefault();
    
    const editId = document.getElementById('edit-finca-id').value;
    
    // Validar fotos requeridas
    if (processedImagesBase64.length === 0) {
        alert("Por favor, selecciona o mantén al menos una imagen en la publicación.");
        return;
    }

    // Validar tamaño total de imágenes
    const totalSize = getImagesSize();
    if (totalSize > MAX_TOTAL_IMAGES_SIZE) {
        const proceed = confirm(`⚠️ Las imágenes pesan ${(totalSize / 1024).toFixed(0)}KB. Esto puede causar errores al guardar en Firestore (límite 1MB por documento).\n\n¿Deseas intentar guardar de todos modos?`);
        if (!proceed) return;
    }

    const dataObj = {
        title: document.getElementById('finca-title').value,
        price: document.getElementById('finca-price').value,
        location: document.getElementById('finca-location').value,
        area: document.getElementById('finca-area').value,
        bedrooms: document.getElementById('finca-bedrooms').value || null,
        description: document.getElementById('finca-desc').value,
        images: [...processedImagesBase64] // Guardamos las imagenes reordenadas / actualizadas
    };

    try {
        const btn = document.getElementById('submit-finca-btn');
        btn.innerText = 'Guardando en la Nube...';
        btn.disabled = true;

        if (editId) {
            await updateFinca(editId, dataObj);
            alert('¡Cambios guardados con éxito!');
        } else {
            await addFinca(dataObj);
            alert('¡Finca publicada con éxito! Ya puedes verla en la página principal y en detalle.');
        }
        
        // Limpiando
        resetFormState();
        await renderAdminTableAsync();

        btn.disabled = false;
        btn.innerText = 'Publicar Finca';
    } catch (err) {
        console.error(err);
        let errorMsg = 'Hubo un error al conectar con Firebase.';
        if (err.message && err.message.includes('Document too large')) {
            errorMsg = 'Error: El documento es demasiado grande. Reduce la cantidad de fotos o usa imágenes más pequeñas.';
        }
        alert(errorMsg + ' Revisa tu consola (F12) para más detalles.');
        const btn = document.getElementById('submit-finca-btn');
        btn.disabled = false;
        btn.innerText = editId ? 'Guardar Cambios Editados' : 'Publicar Finca';
    }
}
