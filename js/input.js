// input.js
export class Input {
    constructor(canvas, game) {
        this.canvas = canvas;
        this.game = game;
        this.mouse = { x: 0, y: 0 };
        this.orientation = 'HORIZONTAL'; // 'HORIZONTAL' or 'VERTICAL'

        this.setupListeners();
    }

    setupListeners() {
        // Mouse Move
        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mouse.x = e.clientX - rect.left;
            this.mouse.y = e.clientY - rect.top;
        });

        // Mouse Click (Left)
        this.canvas.addEventListener('mousedown', (e) => {
            if (e.button === 0) { // Left click
                this.game.handleInput('BUILD', {
                    x: this.mouse.x,
                    y: this.mouse.y,
                    orientation: this.orientation
                });
            } else if (e.button === 2) { // Right click
                this.toggleOrientation();
            }
        });

        // Context Menu (Prevent default on right click)
        this.canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
        });

        // Keyboard
        window.addEventListener('keydown', (e) => {
            if (e.code === 'Space') {
                this.toggleOrientation();
            }
        });
    }

    toggleOrientation() {
        this.orientation = this.orientation === 'HORIZONTAL' ? 'VERTICAL' : 'HORIZONTAL';
        console.log(`Orientation: ${this.orientation}`);
        // Visual feedback could be added here (cursor change)
        this.game.updateCursor(this.orientation);
    }
}
