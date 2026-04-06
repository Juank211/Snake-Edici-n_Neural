class SnakeGame {
    constructor(userId, username, email) {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.userId = userId;
        this.username = username;
        this.email = email;
        
        // Configuración del juego
        this.gridSize = 20;
        this.cellSize = 30; // Se ajustará dinámicamente si es necesario
        this.resizeCanvas();
        
        // Estado del juego
        this.snake = [];
        this.food = { x: 0, y: 0 };
        this.direction = 'RIGHT';
        this.nextDirection = 'RIGHT';
        this.score = 0;
        this.level = 1;
        this.isRunning = false;
        this.gameLoop = null;
        this.defaultSpeed = 150;
        this.speed = this.defaultSpeed;
        this.highScore = 0;
        
        // Modo especial
        this.specialMode = false;
        this.specialTimer = null;
        
        // IA
        this.aiModel = null;
        this.webcam = null;
        this.lastPrediction = 'Neutral';
        this.isAIEnabled = false;
        
        this.init();
        
        window.addEventListener('resize', () => this.resizeCanvas());
    }
    
    resizeCanvas() {
        const containerWidth = this.canvas.parentElement.clientWidth;
        const size = Math.min(containerWidth * 0.9, 600);
        this.canvas.width = size;
        this.canvas.height = size;
        this.cellSize = size / this.gridSize;
    }

    async init() {
        // Cargar modelo de Teachable Machine
        await this.loadAIModel();
        
        // Configurar canvas 3D
        this.setup3D();
        
        // Cargar récord personal
        try {
            const result = await getUserHighScore(this.userId);
            if (result && result.success) {
                this.highScore = result.highScore;
                document.getElementById('high-score').textContent = this.highScore;
            }
        } catch (e) {
            console.error("Error al cargar récord:", e);
        }
        
        // Configurar eventos
        this.setupEvents();
    }
    
    setup3D() {
        this.canvas.style.transform = 'perspective(1000px) rotateX(5deg)';
        this.canvas.style.transition = 'transform 0.3s';
        this.canvas.style.boxShadow = '0 20px 40px rgba(0,0,0,0.5), 0 0 20px rgba(0,255,157,0.3)';
    }
    
    async loadAIModel() {
        try {
            const URL = 'https://teachablemachine.withgoogle.com/models/poBNCNi08/';
            const modelURL = URL + 'model.json';
            const metadataURL = URL + 'metadata.json';
            
            console.log('Cargando modelo IA...');
            this.aiModel = await tmImage.load(modelURL, metadataURL);
            const maxPredictions = this.aiModel.getTotalClasses();
            console.log('Modelo IA cargado. Clases:', maxPredictions);

            // Configurar webcam
            const flip = true;
            this.webcam = new tmImage.Webcam(200, 200, flip);
            await this.webcam.setup();
            await this.webcam.play();
            
            this.isAIEnabled = true;
            this.predictLoop();
            console.log('IA lista y webcam activa');
        } catch (error) {
            console.error('Error cargando modelo IA:', error);
            this.isAIEnabled = false;
        }
    }

    async predictLoop() {
        if (!this.isAIEnabled) return;
        
        this.webcam.update();
        const prediction = await this.aiModel.predict(this.webcam.canvas);
        
        // Encontrar la clase con mayor probabilidad
        let maxProb = 0;
        let bestClass = 'Neutral';
        
        prediction.forEach(p => {
            if (p.probability > maxProb) {
                maxProb = p.probability;
                bestClass = p.className;
            }
        });

        if (maxProb > 0.8 && bestClass !== 'Neutral') {
            this.handleAIPrediction(bestClass);
        }
        
        requestAnimationFrame(() => this.predictLoop());
    }

    handleAIPrediction(prediction) {
        const directions = {
            'Arriba': 'UP',
            'Abajo': 'DOWN',
            'Izquierda': 'LEFT',
            'Derecha': 'RIGHT'
        };

        const newDirection = directions[prediction];
        if (newDirection && !this.isOppositeDirection(newDirection, this.direction)) {
            this.nextDirection = newDirection;
            document.getElementById('ai-direction').textContent = this.getDirectionEmoji(newDirection);
        }
    }
    
    setupEvents() {
        document.addEventListener('keydown', (e) => {
            const key = e.key;
            const directionsMap = {
                'ArrowUp': 'UP',
                'ArrowDown': 'DOWN',
                'ArrowLeft': 'LEFT',
                'ArrowRight': 'RIGHT'
            };
            
            if (directionsMap[key]) {
                e.preventDefault();
                const newDir = directionsMap[key];
                if (!this.isOppositeDirection(newDir, this.direction)) {
                    this.nextDirection = newDir;
                }
            }
        });
    }
    
    isOppositeDirection(dir1, dir2) {
        return (dir1 === 'UP' && dir2 === 'DOWN') ||
               (dir1 === 'DOWN' && dir2 === 'UP') ||
               (dir1 === 'LEFT' && dir2 === 'RIGHT') ||
               (dir1 === 'RIGHT' && dir2 === 'LEFT');
    }
    
    getDirectionEmoji(direction) {
        const emojis = { 'UP': '⬆️', 'DOWN': '⬇️', 'LEFT': '⬅️', 'RIGHT': '➡️' };
        return emojis[direction] || '❓';
    }
    
    start() {
        if (this.isRunning) return;
        this.reset();
        this.isRunning = true;
        this.gameLoop = setInterval(() => this.update(), this.speed);
    }
    
    stop() {
        this.isRunning = false;
        if (this.gameLoop) clearInterval(this.gameLoop);
    }
    
    reset() {
        this.snake = [
            { x: 10, y: 10 },
            { x: 9, y: 10 },
            { x: 8, y: 10 }
        ];
        this.direction = 'RIGHT';
        this.nextDirection = 'RIGHT';
        this.score = 0;
        this.level = 1;
        this.speed = this.defaultSpeed;
        this.updateStats();
        this.generateFood();
    }
    
    update() {
        this.direction = this.nextDirection;
        const head = { ...this.snake[0] };
        
        if (this.direction === 'UP') head.y--;
        if (this.direction === 'DOWN') head.y++;
        if (this.direction === 'LEFT') head.x--;
        if (this.direction === 'RIGHT') head.x++;
        
        // Verificar colisión
        if (this.checkCollision(head.x, head.y)) {
            this.gameOver();
            return;
        }
        
        this.snake.unshift(head);
        
        // Comer comida
        if (head.x === this.food.x && head.y === this.food.y) {
            this.score += 10;
            this.checkLevel();
            this.generateFood();
            this.updateStats();
            
            // Probabilidad de modo especial
            if (Math.random() < 0.1) {
                this.activateSpecialMode();
            }
        } else {
            this.snake.pop();
        }
        
        this.draw();
    }
    
    checkCollision(x, y) {
        if (x < 0 || x >= this.gridSize || y < 0 || y >= this.gridSize) return true;
        return this.snake.some(segment => segment.x === x && segment.y === y);
    }
    
    generateFood() {
        let newFood;
        do {
            newFood = {
                x: Math.floor(Math.random() * this.gridSize),
                y: Math.floor(Math.random() * this.gridSize)
            };
        } while (this.snake.some(segment => segment.x === newFood.x && segment.y === newFood.y));
        this.food = newFood;
    }
    
    updateStats() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('level').textContent = this.level;
    }
    
    checkLevel() {
        if (this.score % 50 === 0) {
            this.level++;
            this.speed = Math.max(50, this.speed - 10);
            clearInterval(this.gameLoop);
            this.gameLoop = setInterval(() => this.update(), this.speed);
        }
    }
    
    activateSpecialMode() {
        if (this.specialMode) return;
        this.specialMode = true;
        const effect = document.getElementById('special-effect');
        effect.classList.remove('hidden');
        
        setTimeout(() => {
            this.specialMode = false;
            effect.classList.add('hidden');
        }, 5000);
    }
    
    async gameOver() {
        this.stop();
        alert(`Juego Terminado! Puntuación: ${this.score}`);
        
        if (this.score > 0) {
            // Guardar en Supabase + Formspree
            await saveScore(this.userId, this.username, this.score, this.email);
        }
        
        // Mostrar ranking
        const rankingBtn = document.createElement('button');
        rankingBtn.className = 'btn-secondary';
        rankingBtn.textContent = 'Ver Ranking';
        rankingBtn.onclick = () => window.authManager.showScreen('ranking-screen');
        
        // Podríamos cargar el ranking aquí
        await loadRanking();
    }
    
    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Dibujar grid (opcional)
        this.ctx.strokeStyle = 'rgba(0, 255, 157, 0.05)';
        for(let i=0; i<this.gridSize; i++) {
            this.ctx.beginPath();
            this.ctx.moveTo(i * this.cellSize, 0);
            this.ctx.lineTo(i * this.cellSize, this.canvas.height);
            this.ctx.stroke();
            this.ctx.beginPath();
            this.ctx.moveTo(0, i * this.cellSize);
            this.ctx.lineTo(this.canvas.width, i * this.cellSize);
            this.ctx.stroke();
        }

        // Dibujar comida
        this.ctx.fillStyle = '#ff6b6b';
        this.ctx.shadowBlur = 15;
        this.ctx.shadowColor = '#ff6b6b';
        this.ctx.beginPath();
        this.ctx.arc(
            (this.food.x + 0.5) * this.cellSize,
            (this.food.y + 0.5) * this.cellSize,
            this.cellSize / 2.5,
            0, Math.PI * 2
        );
        this.ctx.fill();
        this.ctx.shadowBlur = 0;
        
        // Dibujar serpiente
        this.snake.forEach((segment, index) => {
            const isHead = index === 0;
            const alpha = 1 - (index / this.snake.length) * 0.5;
            this.ctx.fillStyle = isHead ? '#00ff9d' : `rgba(0, 204, 122, ${alpha})`;
            
            if (isHead) {
                this.ctx.shadowBlur = 10;
                this.ctx.shadowColor = '#00ff9d';
            }
            
            this.ctx.fillRect(
                segment.x * this.cellSize + 1,
                segment.y * this.cellSize + 1,
                this.cellSize - 2,
                this.cellSize - 2
            );
            this.ctx.shadowBlur = 0;
        });
    }
}

// Función auxiliar para cargar ranking
async function loadRanking() {
    const list = document.getElementById('ranking-list');
    list.innerHTML = '<div class="loading">Cargando ranking...</div>';
    
    const result = await getTopScores();
    if (result.success) {
        list.innerHTML = '';
        result.data.forEach((item, index) => {
            const div = document.createElement('div');
            div.className = 'ranking-item';
            div.innerHTML = `
                <span class="ranking-position">#${index + 1}</span>
                <span class="ranking-name">${item.username}</span>
                <span class="ranking-score">${item.score}</span>
            `;
            list.appendChild(div);
        });
    } else {
        list.innerHTML = '<div class="error">Error al cargar ranking</div>';
    }
}