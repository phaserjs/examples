class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/grass.jpg');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.image('star', 'assets/sprites/star.png');
    }

    create ()
    {
        //  Hidden world underneath the DynamicTexture fog-of-war sheet
        this.add.image(400, 300, 'bg').setDisplaySize(800, 600);

        const secrets = [
            [ 170, 210, 'hero-warrior' ],
            [ 400, 290, 'icegolem' ],
            [ 630, 220, 'hero-mage' ],
            [ 260, 420, 'troll' ],
            [ 545, 430, 'magmagolem' ]
        ];

        for (const [ x, y, frame ] of secrets)
        {
            this.add.image(x, y, 'monsters', frame).setScale(0.68);
        }

        //  Create a soft circular brush sprite (hidden) used to erase Fog of War smoothly
        const brushCanvas = this.textures.createCanvas('fog-brush', 140, 140);
        const ctx = brushCanvas.getContext();
        const grad = ctx.createRadialGradient(70, 70, 24, 70, 70, 68);
        grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 140, 140);
        brushCanvas.refresh();

        this.brush = this.make.image({ key: 'fog-brush', add: false });

        //  DynamicTexture filled with dark fog that we erase in real time
        this.fog = this.textures.addDynamicTexture('fog-of-war', 800, 600);
        this.fog.fill(0x070d18, 0.94).render();

        this.add.image(400, 300, 'fog-of-war');

        //  Carve a starting exploration trail so hidden characters peek through immediately
        const trail = [ [ 170, 210 ], [ 280, 250 ], [ 400, 290 ], [ 520, 255 ], [ 630, 220 ] ];
        for (const [ tx, ty ] of trail)
        {
            this.fog.erase(this.brush, tx, ty);
        }
        this.fog.render();

        this.add.text(400, 28, 'DynamicTexture Fog-of-War & Scratch-Off Eraser', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.add.text(400, 562, 'Move pointer to reveal hidden characters (DynamicTexture.erase) — click to reset fog', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffee88'
        }).setOrigin(0.5);

        this.input.on('pointermove', (pointer) =>
        {
            this.fog.erase(this.brush, pointer.x, pointer.y).render();
        });

        this.input.on('pointerdown', () =>
        {
            this.fog.fill(0x070d18, 0.94).render();
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#070d18',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
