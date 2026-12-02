class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky1.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 32, 'Layer-Wide Alpha, Visibility & Phaser 4 Filters', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Group all heroes into a single Layer so filters/alpha apply to the whole layer at once
        this.heroLayer = this.add.layer();
        const frames = [ 'hero-warrior', 'hero-mage', 'icegolem', 'magmagolem' ];

        frames.forEach((frame, i) =>
        {
            const sprite = this.add.sprite(155 + i * 165, 300, 'monsters', frame).setScale(0.7);
            this.heroLayer.add(sprite);
        });

        //  Enable Phaser 4 filters on the entire Layer (rendered as a single pass!)
        this.heroLayer.enableFilters();
        this.glow = this.heroLayer.filters.external.addGlow(0x44eeff, 3, 0, 1, false, 10);
        this.blur = this.heroLayer.filters.external.addBlur(1, 0, 0, 0);
        this.cm = this.heroLayer.filters.internal.addColorMatrix();
        this.isPausedEffect = false;

        const buttons = [
            { x: 165, label: 'Toggle Visibility', fn: () =>
            {
                this.heroLayer.setVisible(!this.heroLayer.visible);
            } },
            { x: 400, label: 'Toggle 50% Alpha', fn: () =>
            {
                this.heroLayer.setAlpha(this.heroLayer.alpha < 1 ? 1 : 0.45);
            } },
            { x: 635, label: 'Toggle Pause Blur+Gray', fn: () =>
            {
                this.isPausedEffect = !this.isPausedEffect;
                this.blur.strength = this.isPausedEffect ? 1.5 : 0;
                this.blur.x = this.isPausedEffect ? 2 : 0;
                this.blur.y = this.isPausedEffect ? 2 : 0;
                if (this.isPausedEffect)
                {
                    this.cm.colorMatrix.grayscale(1);
                }
                else
                {
                    this.cm.colorMatrix.reset();
                }
            } }
        ];

        for (const b of buttons)
        {
            const btn = this.add.text(b.x, 530, b.label, {
                fontFamily: 'Arial',
                fontSize: '15px',
                color: '#ffffff',
                backgroundColor: '#1b3b5a',
                padding: { x: 14, y: 9 }
            }).setOrigin(0.5).setInteractive({ useHandCursor: true });

            btn.on('pointerover', () => btn.setBackgroundColor('#2e6292'));
            btn.on('pointerout', () => btn.setBackgroundColor('#1b3b5a'));
            btn.on('pointerdown', b.fn);
        }
    }

    update (time)
    {
        this.glow.outerStrength = 2.5 + Math.sin(time * 0.004) * 1.5;
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e2840',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
