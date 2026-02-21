// ball.js
export class Ball {
    constructor(x, y, vx, vy, radius = 10, color = '#ff0000') {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.radius = radius;
        this.color = color;
    }

    update(deltaTime, boundsWidth, boundsHeight) {
        // Simple Euler integration
        // deltaTime is in milliseconds, so we might want to scale velocity or dt
        // Let's assume velocity is pixels per second
        const dt = deltaTime / 1000;

        this.x += this.vx * dt;
        this.y += this.vy * dt;

        // Boundary collision (bounce)
        if (this.x - this.radius < 0) {
            this.x = this.radius;
            this.vx = -this.vx;
        } else if (this.x + this.radius > boundsWidth) {
            this.x = boundsWidth - this.radius;
            this.vx = -this.vx;
        }

        if (this.y - this.radius < 0) {
            this.y = this.radius;
            this.vy = -this.vy;
        } else if (this.y + this.radius > boundsHeight) {
            this.y = boundsHeight - this.radius;
            this.vy = -this.vy;
        }
    }

    draw(ctx) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();

        // Add a shine/highlight for "PhD quality" polish
        ctx.beginPath();
        ctx.arc(this.x - this.radius * 0.3, this.y - this.radius * 0.3, this.radius * 0.3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.fill();

        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.stroke();
    }
}
