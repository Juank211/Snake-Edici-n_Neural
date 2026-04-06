// Mock de persistencia usando localStorage para Snake IA
// Reemplaza la funcionalidad de Supabase con almacenamiento local

const STORAGE_KEYS = {
    USER: 'snake_ia_user',
    SCORES: 'snake_ia_scores',
    RECORDS: 'snake_ia_records'
};

/**
 * Obtener el usuario actual desde localStorage
 */
async function getCurrentUser() {
    const userJson = localStorage.getItem(STORAGE_KEYS.USER);
    if (!userJson) return null;
    return JSON.parse(userJson);
}

/**
 * Simulación de acceso ágil usando localStorage
 */
async function agileAccess(email, username, rememberMe) {
    try {
        // Validación básica
        if (!email.includes('@') || !email.includes('.')) {
            return { success: false, error: 'Email inválido' };
        }
        if (!username.trim()) {
            return { success: false, error: 'Nombre de usuario obligatorio' };
        }

        const user = {
            id: email, // Usamos el email como ID único
            email: email,
            user_metadata: {
                username: username,
                full_name: username
            },
            remembered: rememberMe
        };

        // Guardar en localStorage
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
        
        return { 
            success: true, 
            user: user,
            message: 'Acceso neural exitoso' 
        };
    } catch (e) {
        return { success: false, error: e.message };
    }
}

/**
 * Cerrar sesión (borrar de localStorage si no se marcó "Recordarme")
 */
async function signOut() {
    const user = await getCurrentUser();
    // Si el usuario no marcó "Recordarme", lo borramos al salir
    // En este caso, el botón "Salir" siempre borra la sesión actual
    localStorage.removeItem(STORAGE_KEYS.USER);
    return { success: true };
}

/**
 * Guardar puntuación en el ranking local
 */
async function saveScore(userId, username, score, email) {
    try {
        // 1. Guardar en el historial de puntuaciones
        let scores = JSON.parse(localStorage.getItem(STORAGE_KEYS.SCORES) || '[]');
        scores.push({
            userId: userId,
            username: username,
            score: score,
            email: email,
            date: new Date().toISOString()
        });
        
        // Mantener solo top 100 para no saturar localStorage
        scores.sort((a, b) => b.score - a.score);
        scores = scores.slice(0, 100);
        localStorage.setItem(STORAGE_KEYS.SCORES, JSON.stringify(scores));

        // 2. Actualizar récord personal
        const records = JSON.parse(localStorage.getItem(STORAGE_KEYS.RECORDS) || '{}');
        if (!records[email] || score > records[email]) {
            records[email] = score;
            localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(records));
        }

        return { success: true };
    } catch (e) {
        console.error("Error guardando score:", e);
        return { success: false, error: e.message };
    }
}

/**
 * Obtener el récord personal de un usuario
 */
async function getUserHighScore(email) {
    try {
        const records = JSON.parse(localStorage.getItem(STORAGE_KEYS.RECORDS) || '{}');
        return { success: true, highScore: records[email] || 0 };
    } catch (e) {
        return { success: true, highScore: 0 };
    }
}

/**
 * Obtener el top de puntuaciones globales (locales al dispositivo)
 */
async function getTopScores() {
    try {
        const scores = JSON.parse(localStorage.getItem(STORAGE_KEYS.SCORES) || '[]');
        // Agrupar por usuario para mostrar solo su mejor puntuación
        const topScoresMap = {};
        scores.forEach(s => {
            if (!topScoresMap[s.email] || s.score > topScoresMap[s.email].score) {
                topScoresMap[s.email] = s;
            }
        });
        
        const uniqueTopScores = Object.values(topScoresMap)
            .sort((a, b) => b.score - a.score)
            .slice(0, 10);

        return { success: true, data: uniqueTopScores };
    } catch (e) {
        return { success: false, error: e.message };
    }
}