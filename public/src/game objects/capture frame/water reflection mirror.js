class Example extends Phaser.Scene
{
    horizonY = 330;
    hero;
    stars = [];
    displaceFilter;
    ripplesEnabled = true;
    statusText;

    preload ()
    {
        this.load.image('bg', 'assets/skies/sunset.png');
        this.load.image('contra', 'assets/pics/contra3.png');
        this.load.image('star', 'assets/sprites/orb-blue.png');
    }

    create ()
    {
        this.cameras.main.setForceComposite(true);

        //  Generate a seamless horizontal sine-wave normal/displacement canvas texture for water ripples.
        const rippleCanvas = this.textures.createCanvas('waterRipple', 256, 256);
        const ctx = rippleCanvas.getContext();
        const img = ctx.createImageData(256, 256);

        for (let y = 0; y < 256; y++)
        {
            const waveX = Math.sin((y / 256) * Math.PI * 14) * 0.5 + 0.5;
            const waveY = Math.cos((y / 256) * Math.PI * 10) * 0.5 + 0.5;
            const r = Math.floor(waveX * 255);
            const g = Math.floor(waveY * 255);

            for (let x = 0; x < 256; x++)
            {
                const idx = (y * 256 + x) * 4;
                img.data[idx] = r;
                img.data[idx + 1] = g;
                img.data[idx + 2] = 128;
                img.data[idx + 3] = 255;
            }
        }

        ctx.putImageData(img, 0, 0);
        rippleCanvas.refresh();

        //  Upper sky & animated sprites rendered above the waterline.
        this.add.image(400, 165, 'bg').setDisplaySize(800, 330);

        for (let i = 0; i < 6; i++)
        {
            const orb = this.add.image(120 + i * 112, 130, 'star').setScale(1.6);
            this.stars.push({ sprite: orb, phase: i * 0.9 });
        }

        this.hero = this.add.image(400, 224, 'contra').setScale(0.9);

        //  Capture everything rendered above the horizon into 'upperScene'.
        this.add.captureFrame('upperScene');

        //  Render the live reflection: invert vertically around the waterline (y = 2 * horizonY - 300)
        //  and mask strictly to the water region below the horizon!
        const waterH = 600 - this.horizonY;
        const waterMask = this.add.rectangle(400, this.horizonY + waterH * 0.5, 800, waterH, 0xffffff).setVisible(false);

        const reflection = this.add.image(400, this.horizonY * 2 - 300, 'upperScene')
            .setScale(1, -1)
            .setTint(0x7cc8e8)
            .setAlpha(0.88);

        reflection.enableFilters();
        this.displaceFilter = reflection.filters.internal.addDisplacement('waterRipple', 0.018, 0.012);
        reflection.filters.internal.addBlur(0, 1, 1, 1);
        reflection.filters.external.addMask(waterMask);

        //  Waterline shimmer bar.
        const line = this.add.graphics();
        line.fillStyle(0x99e6ff, 0.55);
        line.fillRect(0, this.horizonY - 2, 800, 4);

        this.add.text(400, 18, 'CaptureFrame: Real-Time Rippling Water Reflection', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5, 0);

        this.statusText = this.add.text(400, 568, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#e0f2fe',
            backgroundColor: '#00000099',
            padding: { x: 10, y: 4 }
        }).setOrigin(0.5);

        this.updateStatus();

        const toggleRipples = () =>
        {
            this.ripplesEnabled = !this.ripplesEnabled;
            this.displaceFilter.active = this.ripplesEnabled;
            this.updateStatus();
        };

        this.input.on('pointerdown', toggleRipples);
        this.input.keyboard.on('keydown-SPACE', toggleRipples);
    }

    updateStatus ()
    {
        this.statusText.setText(
            `Water Ripples: ${this.ripplesEnabled ? 'ON' : 'OFF (Mirror)'}  |  Click / SPACE: toggle ripples`
        );
    }

    update (time)
    {
        const t = time * 0.002;
        this.hero.y = 224 + Math.sin(t) * 16;
        this.hero.angle = Math.sin(t * 0.7) * 6;

        for (let i = 0; i < this.stars.length; i++)
        {
            const item = this.stars[i];
            item.sprite.y = 128 + Math.sin(t * 1.4 + item.phase) * 26;
        }

        if (this.ripplesEnabled)
        {
            this.displaceFilter.x = 0.015 + Math.sin(t * 2.1) * 0.01;
            this.displaceFilter.y = 0.010 + Math.cos(t * 1.7) * 0.006;
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#091826',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
