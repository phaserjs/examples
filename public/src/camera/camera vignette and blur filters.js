class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spookysky.jpg');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        const frames = [ 'hero-warrior', 'hero-mage', 'icegolem', 'magmagolem' ];
        frames.forEach((f, i) =>
        {
            this.add.sprite(155 + i * 165, 315, 'monsters', f).setScale(0.75);
        });

        //  Attach Phaser 4 filters directly to cameras.main.filters.internal
        const camFilters = this.cameras.main.filters.internal;
        this.vignette = camFilters.addVignette(0.5, 0.5, 0.52, 0.55);
        this.barrel = camFilters.addBarrel(1.0);
        this.blur = camFilters.addBlur(1, 0, 0, 0);

        this.vignetteOn = true;
        this.barrelOn = false;
        this.blurOn = false;

        //  Fixed crisp UI overlay on a separate camera so buttons aren't blurred or distorted
        const uiLayer = this.add.layer();
        uiLayer.add(this.add.text(400, 30, 'Phaser 4 Camera Filters: Vignette, Barrel & Blur', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5));

        const makeToggle = (x, label, fn) =>
        {
            const btn = this.add.text(x, 540, label, {
                fontFamily: 'Arial',
                fontSize: '16px',
                fontStyle: 'bold',
                color: '#ffffff',
                backgroundColor: '#244872',
                padding: { x: 16, y: 10 }
            }).setOrigin(0.5).setInteractive({ useHandCursor: true });

            btn.on('pointerdown', fn);
            uiLayer.add(btn);
        };

        makeToggle(190, 'Toggle Vignette', () =>
        {
            this.vignetteOn = !this.vignetteOn;
            this.vignette.active = this.vignetteOn;
        });

        makeToggle(400, 'Toggle Barrel Lens', () =>
        {
            this.barrelOn = !this.barrelOn;
            this.barrel.amount = this.barrelOn ? 1.25 : 1.0;
        });

        makeToggle(610, 'Toggle Pause Blur', () =>
        {
            this.blurOn = !this.blurOn;
            this.blur.strength = this.blurOn ? 1.6 : 0;
            this.blur.x = this.blurOn ? 2 : 0;
            this.blur.y = this.blurOn ? 2 : 0;
        });

        this.cameras.main.ignore(uiLayer);
        const uiCam = this.cameras.add(0, 0, 800, 600);
        uiCam.ignore(this.children.list.filter((c) => c !== uiLayer));
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#101828',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
