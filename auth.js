// Gestión de acceso neural local para Snake IA
class AuthManager {
    constructor() {
        this.currentUser = null;
        this.init();
    }

    async init() {
        // Al cargar la página, verificamos si hay un usuario guardado
        const user = await getCurrentUser();
        
        // Solo iniciamos sesión automáticamente si marcó "Recordarme"
        if (user && user.remembered) {
            this.currentUser = user;
            this.showGameScreen();
        } else if (user) {
            // Si el usuario existe pero NO marcó "Recordarme", borramos la sesión para pedir login de nuevo
            // (Comportamiento estándar de recordar sesión)
            localStorage.removeItem('snake_ia_user');
        }
        
        this.setupEventListeners();
    }

    setupEventListeners() {
        const accessForm = document.getElementById('access-form');
        if (accessForm) {
            accessForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                
                const username = document.getElementById('username').value.trim();
                const email = document.getElementById('email').value.trim();
                const rememberMe = document.getElementById('remember-me').checked;
                
                // Validación básica de email (debe tener @ y .)
                if (!email.includes('@') || !email.includes('.')) {
                    this.showMessage('login-message', '⚠️ Introduce un correo válido (con @ y .)', 'error');
                    return;
                }

                if (!username) {
                    this.showMessage('login-message', '⚠️ Por favor, introduce tu nombre', 'error');
                    return;
                }
                
                this.showMessage('login-message', '🧠 Conexión neural en curso...', 'success');
                
                // Procesar acceso local
                const result = await agileAccess(email, username, rememberMe);
                
                if (result.success) {
                    this.currentUser = result.user;
                    this.showMessage('login-message', '✅ Acceso exitoso. Calibrando sensores...', 'success');
                    
                    // Pequeña pausa para efecto visual antes de entrar
                    setTimeout(() => this.showGameScreen(), 1000);
                } else {
                    this.showMessage('login-message', '❌ Error: ' + (result.error || 'Error desconocido'), 'error');
                }
            });
        }
        
        // Botón Salir / Cambiar Jugador
        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', async () => {
                await signOut(); // Borra de localStorage
                this.currentUser = null;
                this.showScreen('login-screen');
                if (window.gameInstance) {
                    window.gameInstance.stop();
                }
            });
        }
        
        // Volver al juego desde ranking
        const backBtn = document.getElementById('back-to-game');
        if (backBtn) {
            backBtn.addEventListener('click', () => {
                this.showScreen('game-screen');
            });
        }
    }
    
    showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });
        const target = document.getElementById(screenId);
        if (target) target.classList.add('active');
    }
    
    showGameScreen() {
        if (!this.currentUser) return;
        
        this.showScreen('game-screen');
        
        // Obtener metadatos del usuario
        const username = this.currentUser.user_metadata?.username || 'Piloto';
        const email = this.currentUser.email;
        const userId = this.currentUser.id; // En nuestro mock, el id es el email
        
        document.getElementById('player-name').textContent = username;
        
        // Inicializar o restablecer la instancia del juego
        if (!window.gameInstance) {
            window.gameInstance = new SnakeGame(userId, username, email);
        } else {
            window.gameInstance.userId = userId;
            window.gameInstance.username = username;
            window.gameInstance.email = email;
            window.gameInstance.reset();
        }
        
        // Iniciar bucle de juego
        window.gameInstance.start();
    }
    
    showMessage(elementId, message, type) {
        const element = document.getElementById(elementId);
        if (!element) return;
        
        element.textContent = message;
        element.style.color = type === 'error' ? '#ff6b6b' : '#00ff9d';
        element.classList.add('visible');
        
        // Borrar el mensaje después de 5 segundos
        setTimeout(() => { 
            element.textContent = '';
            element.classList.remove('visible');
        }, 5000);
    }
}

// Inicializar la aplicación cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    window.authManager = new AuthManager();
});