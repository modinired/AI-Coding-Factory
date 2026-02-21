// game.js
import { Ball } from './ball.js';
import { Wall } from './wall.js';
import { Input } from './input.js';
import { Sound } from './sound.js';
import { Particle } from './particle.js';

class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.width = this.canvas.width;
        this.height = this.canvas.height;
        this.lastTime = 0;

        // Game State
        this.isRunning = false; // Start paused

        this.balls = [];
        this.walls = [];
        this.clearedRegions = [];
        this.particles = [];

        // Input
        this.input = new Input(this.canvas, this);

        // Sound
        this.sound = new Sound();

        // Initialize
        this.setupUI();

        // Start Loop
        this.loop = this.loop.bind(this);
        requestAnimationFrame(this.loop);
    }

    setupUI() {
        // Bind click events for screens
        document.getElementById('start-screen').addEventListener('click', () => {
            this.sound.init(); // Initialize audio context on user gesture
            this.startGame();
        });

        document.getElementById('game-over-screen').addEventListener('click', () => {
            this.restartGame();
        });

        document.getElementById('level-complete-screen').addEventListener('click', () => {
            this.nextLevel();
        });
    }

    startGame() {
        document.getElementById('start-screen').classList.add('hidden');
        this.level = 1;
        this.lives = 3;
        this.score = 0;
        this.updateUI();
        this.startLevel();
        // Play level start sound?
    }

    restartGame() {
        document.getElementById('game-over-screen').classList.add('hidden');
        this.startGame();
    }

    nextLevel() {
        document.getElementById('level-complete-screen').classList.add('hidden');
        this.level++;
        this.updateUI();
        this.startLevel();
    }

    startLevel() {
        this.balls = [];
        this.walls = [];
        this.particles = [];
        this.activeRegions = [{ x: 0, y: 0, width: this.width, height: this.height }];
        this.clearedRegions = [];
        this.totalArea = this.width * this.height;
        this.clearedArea = 0;
        this.isRunning = true;

        // Timer
        this.levelTime = 100 * 1000; // 100 seconds
        this.timeLeft = this.levelTime;

        // Reset Input
        this.input.orientation = 'HORIZONTAL';
        this.updateCursor('HORIZONTAL');

        // Spawn balls based on level
        const ballCount = 2 + (this.level - 1); // 2, 3, 4...
        const speed = 200 + (this.level - 1) * 20; // 200, 220, 240...
        this.spawnBalls(ballCount, speed);
    }

    updateUI() {
        document.getElementById('score-display').innerText = `Score: ${this.score}`;
        document.getElementById('level-display').innerText = `Level: ${this.level}`;
        document.getElementById('lives-display').innerText = `Lives: ${this.lives}`;

        const percent = Math.floor((this.clearedArea / this.totalArea) * 100);
        document.getElementById('area-display').innerText = `Area: ${percent}%`;

        const seconds = Math.ceil(this.timeLeft / 1000);
        document.getElementById('time-display').innerText = `Time: ${seconds}`;

        // Change color if low time
        if (seconds < 10) {
            document.getElementById('time-display').style.color = '#ff0000';
        } else {
            document.getElementById('time-display').style.color = 'white';
        }
    }

    init() {
        // DEPRECATED - used setupUI and startGame instead
    }

    handleInput(action, data) {
        if (!this.isRunning) return;

        if (action === 'BUILD') {
            // Check if we can build here (not inside another wall)
            this.spawnWall(data.x, data.y, data.orientation);
        }
    }

    spawnWall(x, y, orientation) {
        // Check if point (x, y) is inside any existing wall
        const isInsideWall = this.walls.some(wall => {
            const bounds = wall.getBounds();
            return x >= bounds.x && x <= bounds.x + bounds.width &&
                   y >= bounds.y && y <= bounds.y + bounds.height;
        });

        // Check if point is inside any cleared region
        const isInsideCleared = this.clearedRegions.some(r =>
            x >= r.x && x <= r.x + r.width &&
            y >= r.y && y <= r.y + r.height
        );

        if (!isInsideWall && !isInsideCleared) {
             // Also check if inside a ball? Classic JezzBall allows clicking on a ball -> lose life immediately?
             // Or maybe you can't click?
             // Usually, if you click and a ball hits the head immediately, you lose a life.
             // So we spawn it, and collision detection handles the rest.

             this.walls.push(new Wall(x, y, orientation));
             // Play sound?
        }
    }

    updateCursor(orientation) {
        if (orientation === 'HORIZONTAL') {
            this.canvas.style.cursor = 'ew-resize'; // East-West resize
        } else {
            this.canvas.style.cursor = 'ns-resize'; // North-South resize
        }
    }

    spawnBalls(count, speed = 200) {
        for (let i = 0; i < count; i++) {
            // Random position within bounds (keeping away from edges)
            const radius = 10;
            const x = Math.random() * (this.width - 2 * radius) + radius;
            const y = Math.random() * (this.height - 2 * radius) + radius;

            // Random velocity
            const angle = Math.random() * Math.PI * 2;
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed;

            this.balls.push(new Ball(x, y, vx, vy, radius));
        }
    }

    update(deltaTime) {
        // Update Timer
        this.timeLeft -= deltaTime;
        if (this.timeLeft <= 0) {
            this.handleTimeout();
        }

        // Update UI every frame? Or less frequently?
        this.updateUI();

        // Update Particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            this.particles[i].update(deltaTime);
            if (this.particles[i].life <= 0) {
                this.particles.splice(i, 1);
            }
        }

        // Update walls
        this.walls.forEach(wall => {
            wall.update(deltaTime, this.width, this.height, this.walls);

            if (wall.justFinished) {
                this.handleWallCompletion(wall);
                wall.justFinished = false;
            }
        });

        // Update balls
        this.balls.forEach(ball => {
            ball.update(deltaTime, this.width, this.height);
        });

        this.checkCollisions();
        this.checkGameStatus();
    }

    handleTimeout() {
        this.lives--;
        console.log("Time Out! Lives:", this.lives);
        if (this.lives > 0) {
            // Restart Level
            this.startLevel();
        } else {
            // Game Over handled in checkGameStatus
            this.timeLeft = 0;
        }
    }

    handleWallCompletion(wall) {
        this.sound.play('complete');
        // Find the active region this wall splits
        // Since wall is now SOLID, its bounds are fixed.
        const wBounds = wall.getBounds();

        // Find region that contains the wall center
        const regionIndex = this.activeRegions.findIndex(r =>
            wall.x > r.x && wall.x < r.x + r.width &&
            wall.y > r.y && wall.y < r.y + r.height
        );

        if (regionIndex === -1) return; // Should not happen

        const region = this.activeRegions[regionIndex];

        // Split region
        let r1, r2;

        if (wall.orientation === 'HORIZONTAL') {
            // Split Top/Bottom
            // Top region: from region.y to wall.y - thickness/2
            r1 = {
                x: region.x,
                y: region.y,
                width: region.width,
                height: (wall.y - wall.thickness/2) - region.y
            };
            // Bottom region: from wall.y + thickness/2 to region.y + region.height
            r2 = {
                x: region.x,
                y: wall.y + wall.thickness/2,
                width: region.width,
                height: (region.y + region.height) - (wall.y + wall.thickness/2)
            };
        } else {
            // Split Left/Right
            // Left region
            r1 = {
                x: region.x,
                y: region.y,
                width: (wall.x - wall.thickness/2) - region.x,
                height: region.height
            };
            // Right region
            r2 = {
                x: wall.x + wall.thickness/2,
                y: region.y,
                width: (region.x + region.width) - (wall.x + wall.thickness/2),
                height: region.height
            };
        }

        // Validate regions (avoid negative size)
        if (r1.width <= 0 || r1.height <= 0 || r2.width <= 0 || r2.height <= 0) {
            // Something weird happened, maybe wall on edge?
            return;
        }

        // Remove old region
        this.activeRegions.splice(regionIndex, 1);

        // Check for balls in new regions
        this.processNewRegion(r1);
        this.processNewRegion(r2);

        // Update UI Area
        const percent = Math.floor((this.clearedArea / this.totalArea) * 100);
        document.getElementById('area-display').innerText = `Area: ${percent}%`;

        if (percent >= 75) {
             // Level Complete Logic (trigger next level)
             console.log("Level Cleared!");
             this.sound.play('levelUp');
             document.getElementById('level-complete-screen').classList.remove('hidden');
             this.isRunning = false;
        }
    }

    processNewRegion(region) {
        // Check if any ball is inside region
        const hasBall = this.balls.some(ball =>
            ball.x >= region.x && ball.x <= region.x + region.width &&
            ball.y >= region.y && ball.y <= region.y + region.height
        );

        if (!hasBall) {
            this.clearedRegions.push(region);
            this.clearedArea += region.width * region.height;
            this.score += Math.floor(region.width * region.height / 100); // Simple score
            document.getElementById('score-display').innerText = `Score: ${this.score}`;

            // Visual Effect
            this.createExplosion(region.x + region.width/2, region.y + region.height/2, '#00ff00', 50);
        } else {
            this.activeRegions.push(region);
        }
    }

    checkCollisions() {
        // Ball vs Wall
        for (let i = this.balls.length - 1; i >= 0; i--) {
            const ball = this.balls[i];

            for (let j = this.walls.length - 1; j >= 0; j--) {
                const wall = this.walls[j];
                const bounds = wall.getBounds();

                // Simple AABB check first (optimization)
                // Expand bounds by ball radius for AABB check
                if (ball.x + ball.radius > bounds.x &&
                    ball.x - ball.radius < bounds.x + bounds.width &&
                    ball.y + ball.radius > bounds.y &&
                    ball.y - ball.radius < bounds.y + bounds.height) {

                    // Detailed collision check (Circle vs Rect)
                    // Find closest point on rect to circle center
                    const closestX = Math.max(bounds.x, Math.min(ball.x, bounds.x + bounds.width));
                    const closestY = Math.max(bounds.y, Math.min(ball.y, bounds.y + bounds.height));

                    const dx = ball.x - closestX;
                    const dy = ball.y - closestY;
                    const distanceSquared = dx * dx + dy * dy;

                    if (distanceSquared < ball.radius * ball.radius) {
                        // Collision detected

                        if (wall.state === 'BUILDING') {
                            // Crash!
                            this.handleCrash(wall);
                            break; // Stop checking this ball against other walls (it might have destroyed the wall)
                        } else {
                            // Bounce
                            this.handleBounce(ball, closestX, closestY, bounds);
                        }
                    }
                }
            }
        }
    }

    createExplosion(x, y, color, count) {
        for (let i = 0; i < count; i++) {
            const speed = 50 + Math.random() * 100;
            const life = 0.5 + Math.random() * 0.5;
            const size = 2 + Math.random() * 3;
            this.particles.push(new Particle(x, y, color, speed, life, size));
        }
    }

    handleCrash(wall) {
        // Create particles
        if (wall.orientation === 'HORIZONTAL') {
            if (wall.growing1) this.createExplosion(wall.x - wall.length1, wall.y, '#ff0000', 20);
            if (wall.growing2) this.createExplosion(wall.x + wall.length2, wall.y, '#ff0000', 20);
        } else {
            if (wall.growing1) this.createExplosion(wall.x, wall.y - wall.length1, '#ff0000', 20);
            if (wall.growing2) this.createExplosion(wall.x, wall.y + wall.length2, '#ff0000', 20);
        }

        // Remove wall
        const index = this.walls.indexOf(wall);
        if (index > -1) {
            this.walls.splice(index, 1);
        }

        // Lose life
        this.lives--;
        console.log(`Crashed! Lives: ${this.lives}`);
        this.sound.play('crash');

        // Update UI
        // ...
    }

    handleBounce(ball, closestX, closestY, bounds) {
        this.sound.play('bounce');
        // Determine bounce direction
        // If we hit the vertical sides, flip VX
        // If we hit the horizontal sides, flip VY

        // Calculate penetration depth
        const overlapX = ball.radius - Math.abs(ball.x - closestX);
        const overlapY = ball.radius - Math.abs(ball.y - closestY);

        // We need to know which side was hit.
        // If closest point is on a corner, it's tricky.
        // A simple heuristic: push out along the axis of least penetration?

        // But ball velocity matters.

        // Let's use the normal at collision point.
        // Since it's an AABB, normals are (1,0), (-1,0), (0,1), (0,-1).

        // Check relative position
        let normalX = 0;
        let normalY = 0;

        if (Math.abs(ball.x - closestX) > Math.abs(ball.y - closestY)) {
             // Side hit (Left or Right)
             if (ball.x < closestX) normalX = -1; else normalX = 1;
        } else {
             // Top or Bottom hit
             if (ball.y < closestY) normalY = -1; else normalY = 1;
        }

        // If hit corner exactly?
        // Let's refine:
        // If closestX is strictly inside x-range, it's a top/bottom hit.
        // If closestY is strictly inside y-range, it's a side hit.

        const isInsideX = closestX > bounds.x && closestX < bounds.x + bounds.width;
        const isInsideY = closestY > bounds.y && closestY < bounds.y + bounds.height;

        if (isInsideX) {
            // Hit Top or Bottom
            ball.vy = -ball.vy;
            // Push out
            if (ball.y < bounds.y) ball.y = bounds.y - ball.radius;
            else ball.y = bounds.y + bounds.height + ball.radius;
        } else if (isInsideY) {
            // Hit Side
            ball.vx = -ball.vx;
            // Push out
            if (ball.x < bounds.x) ball.x = bounds.x - ball.radius;
            else ball.x = bounds.x + bounds.width + ball.radius;
        } else {
            // Corner hit
            // Reflect velocity vector across the corner normal
            // Normal is normalized (dx, dy)
            const dist = Math.sqrt(dx*dx + dy*dy);
            if (dist > 0) {
                const nx = dx / dist;
                const ny = dy / dist;

                // V_new = V_old - 2 * (V_old . N) * N
                const dot = ball.vx * nx + ball.vy * ny;
                ball.vx = ball.vx - 2 * dot * nx;
                ball.vy = ball.vy - 2 * dot * ny;

                // Push out
                ball.x = closestX + nx * ball.radius;
                ball.y = closestY + ny * ball.radius;
            }
        }
    }

    checkGameStatus() {
        if (this.lives <= 0) {
            this.isRunning = false;
            console.log("Game Over");
            // Show Game Over screen
            document.getElementById('game-over-screen').classList.remove('hidden');
        }
    }

    draw() {
        // Clear screen
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0, 0, this.width, this.height);

        // Draw Cleared Regions
        this.ctx.fillStyle = '#333'; // Dark grey for filled areas
        this.clearedRegions.forEach(r => {
            this.ctx.fillRect(r.x, r.y, r.width, r.height);
            // Optional: Draw pattern or texture
        });

        // Draw grid or background (only on active areas?)
        // Actually grid is background. Cleared regions cover it.
        this.drawGrid();

        // Draw game objects
        this.walls.forEach(wall => {
            wall.draw(this.ctx);
        });

        this.balls.forEach(ball => {
            ball.draw(this.ctx);
        });

        // Draw Particles
        this.particles.forEach(p => p.draw(this.ctx));
    }

    drawGrid() {
        this.ctx.strokeStyle = '#333';
        this.ctx.lineWidth = 1;
        const gridSize = 40;

        for (let x = 0; x <= this.width; x += gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.height);
            this.ctx.stroke();
        }

        for (let y = 0; y <= this.height; y += gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.width, y);
            this.ctx.stroke();
        }
    }

    loop(timestamp) {
        const deltaTime = timestamp - this.lastTime;
        this.lastTime = timestamp;

        if (this.isRunning) {
            this.update(deltaTime);
            this.draw();
        }

        requestAnimationFrame(this.loop);
    }
}

// Start the game when the window loads
window.onload = () => {
    const game = new Game();
};
