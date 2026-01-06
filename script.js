// ===== CONFIGURACIÓN GLOBAL =====
const CONFIG = {
    carouselSpeed: 20, // segundos para rotación completa
    apiEndpoints: {
        search: '/api/search',
        products: '/api/products'
    }
};

// ===== CARRUSEL 3D =====
class Carousel3D {
    constructor(container) {
        this.container = container;
        this.carousel = container.querySelector('.carousel');
        this.items = container.querySelectorAll('.item');
        this.prevBtn = container.querySelector('.prev');
        this.nextBtn = container.querySelector('.next');
        
        this.currentRotation = 0;
        this.rotationStep = 60; // grados por paso
        this.totalItems = this.items.length;
        this.currentIndex = 0;
        this.isAnimating = false;
        
        this.init();
    }
    
    init() {
        // Hacer items enfocables para navegación por teclado
        this.items.forEach((item, index) => {
            item.setAttribute('tabindex', '0');
            item.setAttribute('role', 'tabpanel');
            item.setAttribute('aria-label', `Producto ${index + 1} de ${this.totalItems}`);
            
            // Evento para seleccionar producto al hacer clic
            item.addEventListener('click', () => this.selectItem(index));
            item.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    this.selectItem(index);
                }
            });
        });
        
        // Controles del carrusel
        if (this.prevBtn) {
            this.prevBtn.addEventListener('click', () => this.rotatePrev());
            this.prevBtn.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    this.rotatePrev();
                }
            });
        }
        
        if (this.nextBtn) {
            this.nextBtn.addEventListener('click', () => this.rotateNext());
            this.nextBtn.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    this.rotateNext();
                }
            });
        }
        
        // Navegación por teclado
        this.container.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowLeft') {
                e.preventDefault();
                this.rotatePrev();
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                this.rotateNext();
            }
        });
        
        // Inicializar rotación
        this.updateCarousel();
        
        // Pausar animación al enfocar
        this.carousel.addEventListener('focusin', () => {
            this.pauseAnimation();
        });
        
        this.carousel.addEventListener('focusout', () => {
            this.resumeAnimation();
        });
    }
    
    rotatePrev() {
        if (this.isAnimating) return;
        
        this.isAnimating = true;
        this.currentRotation += this.rotationStep;
        this.currentIndex = (this.currentIndex - 1 + this.totalItems) % this.totalItems;
        
        this.updateCarousel();
        this.announceCurrentItem();
        
        setTimeout(() => {
            this.isAnimating = false;
        }, 300);
    }
    
    rotateNext() {
        if (this.isAnimating) return;
        
        this.isAnimating = true;
        this.currentRotation -= this.rotationStep;
        this.currentIndex = (this.currentIndex + 1) % this.totalItems;
        
        this.updateCarousel();
        this.announceCurrentItem();
        
        setTimeout(() => {
            this.isAnimating = false;
        }, 300);
    }
    
    updateCarousel() {
        this.carousel.style.transform = `rotateY(${this.currentRotation}deg)`;
        
        // Actualizar aria-labels para items visibles
        this.items.forEach((item, index) => {
            const isCurrent = index === this.currentIndex;
            item.setAttribute('aria-hidden', !isCurrent);
            if (isCurrent) {
                item.focus();
            }
        });
    }
    
    selectItem(index) {
        const rotationNeeded = (this.currentIndex - index) * this.rotationStep;
        this.currentRotation += rotationNeeded;
        this.currentIndex = index;
        
        this.updateCarousel();
        this.announceCurrentItem();
        
        console.log(`Producto seleccionado: ${index + 1}`);
        // Aquí podrías abrir un modal o redirigir al producto
    }
    
    announceCurrentItem() {
        const currentItem = this.items[this.currentIndex];
        const productName = currentItem.querySelector('img')?.alt || currentItem.querySelector('video')?.ariaLabel || 'Producto';
        
        // Anunciar para screen readers
        const announcement = document.createElement('div');
        announcement.setAttribute('aria-live', 'polite');
        announcement.setAttribute('aria-atomic', 'true');
        announcement.className = 'sr-only';
        announcement.textContent = `Producto ${this.currentIndex + 1} de ${this.totalItems}: ${productName}`;
        
        document.body.appendChild(announcement);
        setTimeout(() => announcement.remove(), 1000);
    }
    
    pauseAnimation() {
        this.carousel.style.animationPlayState = 'paused';
    }
    
    resumeAnimation() {
        this.carousel.style.animationPlayState = 'running';
    }
}

// ===== MODO LUZ CÁLIDA / PROTECCIÓN OCULAR =====
class WarmLightMode {
    constructor() {
        this.btn = document.getElementById('warmLightBtn');
        this.isActive = false;
        this.eyeRestTimer = null;
        this.sessionStartTime = Date.now();
        this.eyeRestNotification = null;
        this.indicator = null;
        
        this.init();
    }
    
    init() {
        // Verificar preferencia guardada
        const savedPreference = localStorage.getItem('warmLightMode');
        if (savedPreference === 'true') {
            this.activate();
        }
        
        // Configurar botón
        if (this.btn) {
            this.btn.addEventListener('click', () => this.toggle());
            
            // Atajo de teclado: Ctrl+Shift+L
            document.addEventListener('keydown', (e) => {
                if (e.ctrlKey && e.shiftKey && e.key === 'L') {
                    e.preventDefault();
                    this.toggle();
                    this.showShortcutFeedback();
                }
            });
        }
        
        // Crear indicador visual
        this.createIndicator();
        
        // Iniciar monitoreo de tiempo de uso
        this.startUsageMonitoring();
        
        // Configurar temporizador de descanso (cada 20 minutos)
        this.setupEyeRestTimer();
        
        // Verificar preferencias del sistema
        this.checkSystemPreferences();
    }
    
    toggle() {
        this.isActive = !this.isActive;
        
        if (this.isActive) {
            this.activate();
        } else {
            this.deactivate();
        }
        
        // Guardar preferencia
        localStorage.setItem('warmLightMode', this.isActive);
        
        // Anunciar cambio para screen readers
        this.announceModeChange();
        
        // Registrar métrica
        this.logUsage();
    }
    
    activate() {
        document.body.classList.add('warm-light-mode');
        this.btn.classList.add('active');
        this.btn.setAttribute('aria-label', 'Desactivar modo lectura cálida');
        this.btn.querySelector('.warm-light-text').textContent = 'Modo Activo';
        this.isActive = true;
        
        // Mostrar indicador
        this.showIndicator();
        
        // Ajustar contraste dinámicamente
        this.adjustContrast();
        
        console.log('Modo luz cálida activado - Protección ocular activa');
    }
    
    deactivate() {
        document.body.classList.remove('warm-light-mode');
        this.btn.classList.remove('active');
        this.btn.setAttribute('aria-label', 'Activar modo lectura cálida para ojos cansados');
        this.btn.querySelector('.warm-light-text').textContent = 'Luz Cálida';
        this.isActive = false;
        
        // Ocultar indicador
        this.hideIndicator();
        
        console.log('Modo luz cálida desactivado');
    }
    
    createIndicator() {
        const indicator = document.createElement('div');
        indicator.className = 'warm-light-indicator';
        indicator.innerHTML = `
            <span class="indicator-icon" aria-hidden="true">👁️</span>
            <span class="indicator-text">Modo lectura activo</span>
            <button class="close-indicator" aria-label="Cerrar notificación">×</button>
        `;
        document.body.appendChild(indicator);
        
        // Botón para cerrar
        indicator.querySelector('.close-indicator').addEventListener('click', () => {
            this.hideIndicator();
        });
        
        this.indicator = indicator;
    }
    
    showIndicator() {
        if (this.indicator) {
            this.indicator.style.display = 'flex';
            
            // Auto-ocultar después de 5 segundos
            setTimeout(() => {
                this.hideIndicator();
            }, 5000);
        }
    }
    
    hideIndicator() {
        if (this.indicator) {
            this.indicator.style.display = 'none';
        }
    }
    
    showShortcutFeedback() {
        // Mostrar feedback del atajo de teclado
        const feedback = document.createElement('div');
        feedback.className = 'notification success';
        feedback.innerHTML = `
            <span class="notification-icon" aria-hidden="true">⌨️</span>
            <span class="notification-text">
                Atajo de teclado: Modo lectura ${this.isActive ? 'desactivado' : 'activado'}
            </span>
            <button class="notification-close" aria-label="Cerrar notificación">×</button>
        `;
        
        const notificationArea = document.querySelector('.notification-area');
        if (notificationArea) {
            notificationArea.appendChild(feedback);
        }
        
        // Auto-remover después de 3 segundos
        setTimeout(() => {
            feedback.remove();
        }, 3000);
        
        // Botón para cerrar
        feedback.querySelector('.notification-close').addEventListener('click', () => {
            feedback.remove();
        });
    }
    
    announceModeChange() {
        // Para screen readers
        const announcement = document.createElement('div');
        announcement.setAttribute('aria-live', 'polite');
        announcement.setAttribute('aria-atomic', 'true');
        announcement.className = 'sr-only';
        announcement.textContent = `Modo lectura ${this.isActive ? 'activado' : 'desactivado'}`;
        
        document.body.appendChild(announcement);
        
        setTimeout(() => {
            announcement.remove();
        }, 1000);
    }
    
    adjustContrast() {
        // Ajustar dinámicamente el contraste basado en la hora del día
        const hour = new Date().getHours();
        const isNight = hour >= 18 || hour <= 6;
        
        if (isNight && this.isActive) {
            // Reducir aún más el contraste durante la noche
            document.documentElement.style.setProperty('--text-primary', '#6b4f2a');
            document.documentElement.style.setProperty('--background-light', '#fff0e0');
        } else {
            // Valores por defecto para modo cálido diurno
            document.documentElement.style.setProperty('--text-primary', '#5a3714');
            document.documentElement.style.setProperty('--background-light', '#fff8f0');
        }
    }
    
    startUsageMonitoring() {
        // Monitorear tiempo de uso para sugerir descansos
        setInterval(() => {
            const currentTime = Date.now();
            const usageMinutes = Math.floor((currentTime - this.sessionStartTime) / 60000);
            
            // Sugerir descanso cada 45 minutos
            if (usageMinutes > 0 && usageMinutes % 45 === 0 && this.isActive) {
                this.suggestEyeRest();
            }
        }, 60000); // Verificar cada minuto
    }
    
    setupEyeRestTimer() {
        // Temporizador para sugerir descansos visuales (cada 20 minutos)
        this.eyeRestTimer = setInterval(() => {
            if (this.isActive) {
                this.showEyeRestReminder();
            }
        }, 20 * 60 * 1000); // 20 minutos
    }
    
    showEyeRestReminder() {
        // Crear notificación de descanso visual
        if (!this.eyeRestNotification) {
            this.eyeRestNotification = document.createElement('div');
            this.eyeRestNotification.className = 'eye-rest-notification';
            this.eyeRestNotification.style.cssText = `
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: rgba(255, 248, 240, 0.95);
                padding: 30px;
                border-radius: 15px;
                text-align: center;
                z-index: 9999;
                box-shadow: 0 10px 30px rgba(0,0,0,0.3);
                display: none;
                color: #5a3714;
                border: 3px solid #d2691e;
                max-width: 90%;
                width: 400px;
            `;
            
            this.eyeRestNotification.innerHTML = `
                <h3 style="color: #8b4513; margin-bottom: 15px;">💤 Descanso Visual Recomendado</h3>
                <p>Llevas 20 minutos leyendo. Descansa tus ojos por 20 segundos.</p>
                <div class="eye-rest-timer" style="font-size: 2.5em; font-weight: bold; color: #d2691e; margin: 20px 0;">20</div>
                <p>Mira a un punto lejano y parpadea lentamente.</p>
                <div class="notification-buttons" style="margin-top: 20px;">
                    <button class="start-rest-btn" style="background:#d2691e;color:white;padding:10px 20px;border:none;border-radius:5px;cursor:pointer;margin:5px;font-weight:bold;">
                        Iniciar Descanso
                    </button>
                    <button class="skip-rest-btn" style="background:#ccc;color:#333;padding:10px 20px;border:none;border-radius:5px;cursor:pointer;margin:5px;">
                        Omitir
                    </button>
                </div>
            `;
            
            document.body.appendChild(this.eyeRestNotification);
            
            // Mostrar
            this.eyeRestNotification.style.display = 'block';
            
            // Botón para iniciar descanso
            this.eyeRestNotification.querySelector('.start-rest-btn').addEventListener('click', () => {
                this.startEyeRestExercise();
            });
            
            // Botón para omitir
            this.eyeRestNotification.querySelector('.skip-rest-btn').addEventListener('click', () => {
                this.eyeRestNotification.style.display = 'none';
                this.eyeRestNotification = null;
            });
        }
    }
    
    startEyeRestExercise() {
        const timerElement = this.eyeRestNotification.querySelector('.eye-rest-timer');
        let seconds = 20;
        
        timerElement.textContent = seconds;
        
        const countdown = setInterval(() => {
            seconds--;
            timerElement.textContent = seconds;
            
            if (seconds <= 0) {
                clearInterval(countdown);
                this.eyeRestNotification.innerHTML = `
                    <h3 style="color: #2e7d32; margin-bottom: 15px;">✅ Descanso Completo</h3>
                    <p>Tus ojos te lo agradecen. Puedes continuar.</p>
                    <button class="close-rest-btn" style="background:#2e7d32;color:white;padding:10px 20px;border:none;border-radius:5px;cursor:pointer;margin-top:15px;">
                        Cerrar
                    </button>
                `;
                
                this.eyeRestNotification.querySelector('.close-rest-btn').addEventListener('click', () => {
                    this.eyeRestNotification.style.display = 'none';
                    this.eyeRestNotification = null;
                });
                
                // Auto-cerrar después de 5 segundos
                setTimeout(() => {
                    if (this.eyeRestNotification) {
                        this.eyeRestNotification.style.display = 'none';
                        this.eyeRestNotification = null;
                    }
                }, 5000);
            }
        }, 1000);
    }
    
    suggestEyeRest() {
        // Notificación más sutil para descansos prolongados
        if (this.isActive) {
            const suggestion = document.createElement('div');
            suggestion.className = 'notification info';
            suggestion.innerHTML = `
                <span class="notification-icon" aria-hidden="true">👁️</span>
                <span class="notification-text">
                    <strong>Sugerencia:</strong> Llevas más de 45 minutos leyendo. 
                    Considera un descanso más prolongado.
                </span>
                <button class="notification-close" aria-label="Cerrar notificación">×</button>
            `;
            
            const notificationArea = document.querySelector('.notification-area');
            if (notificationArea) {
                notificationArea.appendChild(suggestion);
                
                setTimeout(() => {
                    suggestion.remove();
                }, 8000);
                
                suggestion.querySelector('.notification-close').addEventListener('click', () => {
                    suggestion.remove();
                });
            }
        }
    }
    
    logUsage() {
        // Registrar uso para análisis
        const log = {
            timestamp: new Date().toISOString(),
            mode: this.isActive ? 'warm_light_on' : 'warm_light_off',
            duration: Math.floor((Date.now() - this.sessionStartTime) / 60000),
            userPreference: localStorage.getItem('warmLightMode')
        };
        
        console.log('Modo lectura:', log);
    }
    
    checkSystemPreferences() {
        // Verificar si el usuario prefiere modo oscuro en el sistema
        const prefersDarkScheme = window.matchMedia('(prefers-color-scheme: dark)');
        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        
        // Si el sistema está en modo oscuro, ajustar el modo cálido
        if (prefersDarkScheme.matches && this.isActive) {
            this.enhanceForDarkMode();
        }
        
        // Si el usuario prefiere movimiento reducido
        if (prefersReducedMotion.matches) {
            this.reduceAnimations();
        }
        
        // Escuchar cambios en las preferencias
        prefersDarkScheme.addEventListener('change', (e) => {
            if (e.matches && this.isActive) {
                this.enhanceForDarkMode();
            }
        });
    }
    
    enhanceForDarkMode() {
        // Ajustes adicionales cuando el sistema está en modo oscuro
        if (this.isActive) {
            document.documentElement.style.setProperty('--background-light', '#2a2118');
            document.documentElement.style.setProperty('--text-primary', '#e0c9a6');
        }
    }
    
    reduceAnimations() {
        // Reducir animaciones si el usuario lo prefiere
        if (this.isActive) {
            document.body.classList.add('reduced-motion');
        }
    }
}

// ===== MENÚ LATERAL =====
class SidebarMenu {
    constructor() {
        this.menuItems = document.querySelectorAll('.menu-item');
        this.init();
    }
    
    init() {
        this.menuItems.forEach(item => {
            // Configurar ARIA attributes
            const submenu = item.querySelector('.submenu');
            if (submenu) {
                item.setAttribute('aria-expanded', 'false');
                item.setAttribute('aria-controls', submenu.id);
                
                // Crear botón para el item
                const button = document.createElement('button');
                button.className = 'menu-item-button';
                button.style.cssText = `
                    background: none;
                    border: none;
                    color: inherit;
                    font: inherit;
                    text-align: left;
                    width: 100%;
                    padding: 0;
                    cursor: pointer;
                `;
                
                // Mover contenido al botón
                const textNode = item.childNodes[0];
                if (textNode && textNode.nodeType === 3) {
                    button.textContent = textNode.textContent.trim();
                    textNode.remove();
                }
                
                // Insertar botón al inicio
                item.insertBefore(button, item.firstChild);
                
                // Evento click
                button.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.toggleSubmenu(item, submenu);
                });
                
                // Evento teclado
                button.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        this.toggleSubmenu(item, submenu);
                    }
                });
            }
        });
    }
    
    toggleSubmenu(item, submenu) {
        const isExpanded = item.getAttribute('aria-expanded') === 'true';
        
        // Cerrar todos los submenús abiertos
        document.querySelectorAll('.submenu').forEach(sub => {
            if (sub !== submenu && sub.classList.contains('open')) {
                sub.classList.remove('open');
                sub.parentElement.setAttribute('aria-expanded', 'false');
            }
        });
        
        // Alternar el actual
        if (isExpanded) {
            submenu.classList.remove('open');
            item.setAttribute('aria-expanded', 'false');
        } else {
            submenu.classList.add('open');
            item.setAttribute('aria-expanded', 'true');
        }
    }
}

// ===== DROPDOWN DE CATEGORÍAS =====
class CategoriesDropdown {
    constructor() {
        this.btn = document.getElementById('categoriasBtn');
        this.dropdown = document.getElementById('categoriasDropdown');
        this.init();
    }
    
    init() {
        if (this.btn && this.dropdown) {
            this.btn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.toggle();
            });
            
            // Cerrar al hacer clic fuera
            document.addEventListener('click', () => {
                this.close();
            });
            
            // Prevenir que el clic en el dropdown lo cierre
            this.dropdown.addEventListener('click', (e) => {
                e.stopPropagation();
            });
            
            // Cerrar con Escape
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && this.isOpen()) {
                    this.close();
                }
            });
        }
    }
    
    toggle() {
        if (this.isOpen()) {
            this.close();
        } else {
            this.open();
        }
    }
    
    open() {
        if (this.dropdown) {
            this.dropdown.style.display = 'block';
            this.btn.setAttribute('aria-expanded', 'true');
        }
    }
    
    close() {
        if (this.dropdown) {
            this.dropdown.style.display = 'none';
            this.btn.setAttribute('aria-expanded', 'false');
        }
    }
    
    isOpen() {
        return this.dropdown && this.dropdown.style.display === 'block';
    }
}

// ===== BARRA DE BÚSQUEDA =====
class SearchBar {
    constructor() {
        this.form = document.getElementById('search-form');
        this.input = document.getElementById('search-input');
        this.init();
    }
    
    init() {
        if (this.form) {
            this.form.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleSearch();
            });
            
            // Búsqueda en tiempo real (debounced)
            if (this.input) {
                this.input.addEventListener('input', this.debounce(() => {
                    this.handleRealTimeSearch();
                }, 300));
            }
        }
    }
    
    handleSearch() {
        const query = this.input?.value.trim();
        if (query && query.length >= 2) {
            console.log('Buscando:', query);
            // Aquí iría la lógica real de búsqueda
            this.showSearchResults(query);
        } else {
            this.showError('Por favor, escribe al menos 2 caracteres');
        }
    }
    
    handleRealTimeSearch() {
        const query = this.input?.value.trim();
        if (query && query.length >= 3) {
            // Lógica de búsqueda en tiempo real
            console.log('Búsqueda en tiempo real:', query);
        }
    }
    
    showSearchResults(query) {
        const notification = document.createElement('div');
        notification.className = 'notification info';
        notification.innerHTML = `
            <span class="notification-icon" aria-hidden="true">🔍</span>
            <span class="notification-text">
                Buscando: "<strong>${this.escapeHtml(query)}</strong>"
            </span>
            <button class="notification-close" aria-label="Cerrar notificación">×</button>
        `;
        
        const notificationArea = document.querySelector('.notification-area');
        if (notificationArea) {
            notificationArea.appendChild(notification);
            
            setTimeout(() => {
                notification.remove();
            }, 3000);
            
            notification.querySelector('.notification-close').addEventListener('click', () => {
                notification.remove();
            });
        }
    }
    
    showError(message) {
        const error = document.createElement('div');
        error.className = 'notification error';
        error.innerHTML = `
            <span class="notification-icon" aria-hidden="true">⚠️</span>
            <span class="notification-text">${message}</span>
            <button class="notification-close" aria-label="Cerrar notificación">×</button>
        `;
        
        const notificationArea = document.querySelector('.notification-area');
        if (notificationArea) {
            notificationArea.appendChild(error);
            
            setTimeout(() => {
                error.remove();
            }, 3000);
            
            error.querySelector('.notification-close').addEventListener('click', () => {
                error.remove();
            });
        }
    }
    
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// ===== INICIALIZACIÓN PRINCIPAL =====
document.addEventListener('DOMContentLoaded', function() {
    console.log('Inicializando sistema El Tesoro...');
    
    // Inicializar carrusel
    const carouselContainer = document.querySelector('.carousel-container');
    if (carouselContainer) {
        window.carousel = new Carousel3D(carouselContainer);
    }
    
    // Inicializar modo luz cálida
    window.warmLightMode = new WarmLightMode();
    
    // Inicializar menú lateral
    new SidebarMenu();
    
    // Inicializar dropdown de categorías
    new CategoriesDropdown();
    
    // Inicializar barra de búsqueda
    new SearchBar();
    
    // Configurar notificación de carga completa
    const loadNotification = document.createElement('div');
    loadNotification.className = 'notification success';
    loadNotification.innerHTML = `
        <span class="notification-icon" aria-hidden="true">✅</span>
        <span class="notification-text">Sistema El Tesoro cargado correctamente</span>
        <button class="notification-close" aria-label="Cerrar notificación">×</button>
    `;
    
    const notificationArea = document.querySelector('.notification-area');
    if (notificationArea) {
        notificationArea.appendChild(loadNotification);
        
        setTimeout(() => {
            loadNotification.remove();
        }, 2000);
        
        loadNotification.querySelector('.notification-close').addEventListener('click', () => {
            loadNotification.remove();
        });
    }
    
    console.log('Sistema El Tesoro inicializado exitosamente');
});

// ===== FUNCIONES GLOBALES UTILES =====
function showNotification(message, type = 'info') {
    const icon = {
        'success': '✅',
        'error': '❌',
        'warning': '⚠️',
        'info': 'ℹ️'
    }[type];
    
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.setAttribute('role', 'alert');
    notification.setAttribute('aria-live', 'polite');
    
    notification.innerHTML = `
        <span class="notification-icon" aria-hidden="true">${icon}</span>
        <span class="notification-text">${message}</span>
        <button class="notification-close" aria-label="Cerrar notificación">×</button>
    `;
    
    const notificationArea = document.querySelector('.notification-area');
    if (notificationArea) {
        notificationArea.appendChild(notification);
        
        // Auto-remover después de 5 segundos
        setTimeout(() => {
            notification.remove();
        }, 5000);
        
        // Botón para cerrar
        notification.querySelector('.notification-close').addEventListener('click', () => {
            notification.remove();
        });
    }
}

// Exportar para uso global
window.showNotification = showNotification;