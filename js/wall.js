// wall.js
export class Wall {
    constructor(x, y, orientation) {
        this.x = x;
        this.y = y;
        this.orientation = orientation;

        this.length1 = 0; // Negative direction (Left or Up)
        this.length2 = 0; // Positive direction (Right or Down)

        this.growing1 = true;
        this.growing2 = true;

        this.state = 'BUILDING'; // 'BUILDING', 'SOLID'

        this.thickness = 10;
        this.growthSpeed = 200; // pixels per second

        this.colorBuilding = '#ff0000'; // Red
        this.colorSolid = '#0000ff'; // Blue
    }

    update(deltaTime, boundsWidth, boundsHeight, walls) {
        if (this.state === 'SOLID') return;

        const dt = deltaTime / 1000;
        const growth = this.growthSpeed * dt;

        if (this.growing1) {
            this.length1 += growth;
            // Check boundary (0)
            if (this.orientation === 'HORIZONTAL') {
                if (this.x - this.length1 <= 0) {
                    this.length1 = this.x; // Cap at 0
                    this.growing1 = false;
                }
            } else { // VERTICAL
                if (this.y - this.length1 <= 0) {
                    this.length1 = this.y; // Cap at 0
                    this.growing1 = false;
                }
            }

            // Check against other walls
            if (this.growing1) {
                this.checkCollision(walls, 'negative');
            }
        }

        if (this.growing2) {
            this.length2 += growth;
            // Check boundary (width/height)
            if (this.orientation === 'HORIZONTAL') {
                if (this.x + this.length2 >= boundsWidth) {
                    this.length2 = boundsWidth - this.x;
                    this.growing2 = false;
                }
            } else { // VERTICAL
                if (this.y + this.length2 >= boundsHeight) {
                    this.length2 = boundsHeight - this.y;
                    this.growing2 = false;
                }
            }

            // Check against other walls
            if (this.growing2) {
                this.checkCollision(walls, 'positive');
            }
        }

        // Check if fully grown
        if (!this.growing1 && !this.growing2) {
            this.state = 'SOLID';
            this.justFinished = true;
        }
    }

    checkCollision(walls, direction) {
        // Iterate through all walls
        for (const other of walls) {
            if (other === this) continue;
            // Only collide with SOLID walls or established parts of BUILDING walls?
            // For simplicity, collide with any wall's current bounds.
            const otherBounds = other.getBounds();

            // Calculate our current head tip position
            let tipX, tipY;
            if (this.orientation === 'HORIZONTAL') {
                tipY = this.y; // Center Y
                if (direction === 'negative') {
                    tipX = this.x - this.length1;
                    // Check if tipX is inside otherBounds X range
                    // And tipY is inside otherBounds Y range
                    if (tipX < otherBounds.x + otherBounds.width &&
                        tipX > otherBounds.x &&
                        tipY > otherBounds.y &&
                        tipY < otherBounds.y + otherBounds.height) {

                        // Collision!
                        this.growing1 = false;
                        this.length1 = this.x - (otherBounds.x + otherBounds.width);
                        // Snap to right edge of other wall
                    }
                } else { // positive
                    tipX = this.x + this.length2;
                    if (tipX > otherBounds.x &&
                        tipX < otherBounds.x + otherBounds.width &&
                        tipY > otherBounds.y &&
                        tipY < otherBounds.y + otherBounds.height) {

                        // Collision!
                        this.growing2 = false;
                        this.length2 = otherBounds.x - this.x;
                        // Snap to left edge of other wall
                    }
                }
            } else { // VERTICAL
                tipX = this.x; // Center X
                if (direction === 'negative') {
                    tipY = this.y - this.length1;
                    if (tipY < otherBounds.y + otherBounds.height &&
                        tipY > otherBounds.y &&
                        tipX > otherBounds.x &&
                        tipX < otherBounds.x + otherBounds.width) {

                        // Collision!
                        this.growing1 = false;
                        this.length1 = this.y - (otherBounds.y + otherBounds.height);
                        // Snap to bottom edge of other wall
                    }
                } else { // positive
                    tipY = this.y + this.length2;
                    if (tipY > otherBounds.y &&
                        tipY < otherBounds.y + otherBounds.height &&
                        tipX > otherBounds.x &&
                        tipX < otherBounds.x + otherBounds.width) {

                        // Collision!
                        this.growing2 = false;
                        this.length2 = otherBounds.y - this.y;
                        // Snap to top edge of other wall
                    }
                }
            }
        }
    }

    draw(ctx) {
        ctx.fillStyle = this.state === 'SOLID' ? '#aaaaaa' : this.colorBuilding;

        // Draw the main wall body
        let x, y, w, h;

        if (this.orientation === 'HORIZONTAL') {
            x = this.x - this.length1;
            y = this.y - this.thickness / 2;
            w = this.length1 + this.length2;
            h = this.thickness;
        } else {
            x = this.x - this.thickness / 2;
            y = this.y - this.length1;
            w = this.thickness;
            h = this.length1 + this.length2;
        }

        ctx.fillRect(x, y, w, h);

        // If building, draw the "heads"
        if (this.state === 'BUILDING') {
            ctx.fillStyle = '#ffffff'; // White heads
            const headSize = this.thickness;

            if (this.orientation === 'HORIZONTAL') {
                // Left head
                if (this.growing1) {
                    ctx.fillRect(this.x - this.length1, this.y - headSize/2, headSize, headSize);
                }
                // Right head
                if (this.growing2) {
                    ctx.fillRect(this.x + this.length2 - headSize, this.y - headSize/2, headSize, headSize);
                }
            } else {
                // Top head
                if (this.growing1) {
                    ctx.fillRect(this.x - headSize/2, this.y - this.length1, headSize, headSize);
                }
                // Bottom head
                if (this.growing2) {
                    ctx.fillRect(this.x - headSize/2, this.y + this.length2 - headSize, headSize, headSize);
                }
            }
        }

        // Polish: Add 3D effect or shadow
        if (this.state === 'SOLID') {
             ctx.strokeStyle = '#eeeeee';
             ctx.strokeRect(x, y, w, h);
        }
    }

    getBounds() {
        if (this.orientation === 'HORIZONTAL') {
            return {
                x: this.x - this.length1,
                y: this.y - this.thickness / 2,
                width: this.length1 + this.length2,
                height: this.thickness
            };
        } else {
            return {
                x: this.x - this.thickness / 2,
                y: this.y - this.length1,
                width: this.thickness,
                height: this.length1 + this.length2
            };
        }
    }
}
