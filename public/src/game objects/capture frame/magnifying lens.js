class Example extends Phaser.Scene
{
    floaters = [];
    lensImage;
    lensRing;
    lensMaskSource;
    lensX = 400;
    lensY = 300;
    lensRadius = 96;
    zoomFactor = 2.0;
    autoMove = true;
    statusText;

    preload ()
    {
        this.load.image('bg', 'assets/skies/sunset.png');
        this.load.image('contra', 'assets/pics/contra3.png');
        this.load.atlas('jellies', 'assets/atlas/jellies.png', 'assets/atlas/jellies.json');
    }

    create ()
    {
        this.cameras.main.setForceComposite(true);

        this.add.image(400, 300, 'bg');
        this.add.image(400, 315, 'contra').setScale(1.2);

        for (let i = 0; i < 10; i++)
        {
            const jelly = this.add.sprite(
                Phaser.Math.Between(90, 710),
                Phaser.Math.Between(90, 510),
                'jellies',
                `NoShadow/Jelly${(i % 5) + 1}`
            ).setScale(0.32);

            jelly.setData({
                vx: Phaser.Math.FloatBetween(-75, 75) || 55,
                vy: Phaser.Math.FloatBetween(-55, 55) || 45
            });
            this.floaters.push(jelly);
        }

        //  Capture the live animated scene into a reusable 'sceneFeed' texture.
        this.add.captureFrame('sceneFeed');

        //  Display a 2x zoomed copy of 'sceneFeed' clipped to a circular lens mask!
        this.lensMaskSource = this.add.circle(400, 300, this.lensRadius, 0xffffff).setVisible(false);

        this.lensImage = this.add.image(400, 300, 'sceneFeed')
            .setScale(this.zoomFactor)
            .enableFilters();

        this.lensImage.filters.external.addMask(this.lensMaskSource);

        //  Metallic rim & highlight ring around the magnifying lens.
        this.lensRing = this.add.graphics();

        this.add.text(400, 18, 'CaptureFrame: Live 2x Magnifying Glass Lens', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5, 0);

        this.statusText = this.add.text(400, 566, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#ffffff',
            backgroundColor: '#000000aa',
            padding: { x: 10, y: 4 }
        }).setOrigin(0.5);

        this.updateStatus();

        this.input.on('pointermove', (pointer) =>
        {
            this.autoMove = false;
            this.lensX = Phaser.Math.Clamp(pointer.x, 96, 704);
            this.lensY = Phaser.Math.Clamp(pointer.y, 96, 504);
        });

        const toggleZoom = () =>
        {
            this.zoomFactor = this.zoomFactor === 2.0 ? 3.0 : (this.zoomFactor === 3.0 ? 1.5 : 2.0);
            this.lensImage.setScale(this.zoomFactor);
            this.updateStatus();
        };

        this.input.on('pointerdown', toggleZoom);
        this.input.keyboard.on('keydown-SPACE', toggleZoom);
        this.input.keyboard.on('keydown-R', () => { this.autoMove = true; });
    }

    updateStatus ()
    {
        this.statusText.setText(
            `Zoom: ${this.zoomFactor.toFixed(1)}x  |  Move pointer: inspect  |  Click / SPACE: cycle zoom  |  R: auto-orbit`
        );
    }

    update (time, delta)
    {
        const dt = delta * 0.001;

        for (const s of this.floaters)
        {
            s.x += s.getData('vx') * dt;
            s.y += s.getData('vy') * dt;

            if (s.x < 50 || s.x > 750) s.setData('vx', -s.getData('vx'));
            if (s.y < 60 || s.y > 540) s.setData('vy', -s.getData('vy'));
        }

        if (this.autoMove)
        {
            const t = time * 0.0011;
            this.lensX = 400 + Math.cos(t) * 165;
            this.lensY = 310 + Math.sin(t * 1.4) * 95;
        }

        //  Position the zoomed capture so world point (lensX, lensY) aligns under the lens center!
        const z = this.zoomFactor;
        this.lensImage.setPosition(
            this.lensX + (400 - this.lensX) * z,
            this.lensY + (300 - this.lensY) * z
        );
        this.lensMaskSource.setPosition(this.lensX, this.lensY);

        const g = this.lensRing;
        g.clear();
        g.lineStyle(5, 0x1e293b, 0.95);
        g.strokeCircle(this.lensX, this.lensY, this.lensRadius + 2);
        g.lineStyle(2.5, 0x38bdf8, 0.95);
        g.strokeCircle(this.lensX, this.lensY, this.lensRadius);
        g.lineStyle(2, 0xffffff, 0.35);
        g.beginPath();
        g.arc(this.lensX, this.lensY, this.lensRadius - 8, -2.5, -1.6);
        g.strokePath();
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#1a1024',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
