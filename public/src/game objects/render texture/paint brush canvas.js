class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Persistent RenderTexture acting as an interactive neon paint canvas
        this.canvas = this.add.renderTexture(400, 300, 800, 600);
        this.canvas.fill(0x0a1020, 1);

        //  Draw an initial rainbow ribbon stroke across the canvas so it looks vibrant immediately
        const frames = [ 'red', 'yellow', 'green', 'blue', 'white' ];
        for (let i = 0; i < 60; i++)
        {
            const t = i / 59;
            const px = 110 + t * 580;
            const py = 300 + Math.sin(t * Math.PI * 3) * 110;
            const frame = frames[Math.floor(t * (frames.length - 1))];
            this.canvas.stamp('flares', frame, px, py, { scale: 0.55, alpha: 0.85, blendMode: Phaser.BlendModes.ADD });
        }

        //  In Phaser 4, RenderTexture commits batched draw/stamp commands when render() is called!
        this.canvas.render();

        this.currentFrame = 'blue';

        //  Top toolbar
        this.add.rectangle(400, 30, 800, 60, 0x0b1526, 0.92);
        this.add.text(24, 30, 'RenderTexture Neon Paint:', {
            fontFamily: 'Arial',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0, 0.5);

        const swatches = [
            { frame: 'red', color: 0xff4455 },
            { frame: 'yellow', color: 0xffee44 },
            { frame: 'green', color: 0x44ee77 },
            { frame: 'blue', color: 0x44bbff },
            { frame: 'white', color: 0xffffff }
        ];

        swatches.forEach((sw, i) =>
        {
            const dot = this.add.circle(315 + i * 48, 30, 16, sw.color)
                .setStrokeStyle(3, 0xffffff)
                .setInteractive({ useHandCursor: true });

            dot.on('pointerdown', (p, lx, ly, evt) =>
            {
                evt.stopPropagation();
                this.currentFrame = sw.frame;
            });
        });

        const clearBtn = this.add.text(715, 30, 'Clear Canvas', {
            fontFamily: 'Arial',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: '#7a2538',
            padding: { x: 12, y: 7 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        clearBtn.on('pointerdown', (p, lx, ly, evt) =>
        {
            evt.stopPropagation();
            this.canvas.clear().fill(0x0a1020, 1).render();
        });

        this.input.on('pointermove', (pointer) =>
        {
            if (pointer.isDown && pointer.y > 65)
            {
                this.canvas.stamp('flares', this.currentFrame, pointer.x, pointer.y, {
                    scale: 0.5,
                    alpha: 0.75,
                    blendMode: Phaser.BlendModes.ADD
                }).render();
            }
        });

        this.add.text(400, 568, 'Hold & drag anywhere to paint glowing strokes directly into the RenderTexture', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#99ddff'
        }).setOrigin(0.5);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0a1020',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
