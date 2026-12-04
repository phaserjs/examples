class Example extends Phaser.Scene
{
    maskCircle;
    maskFilter;
    autoSweep = true;
    spotX = 400;
    spotY = 300;
    ringGfx;
    statusText;

    preload ()
    {
        this.load.image('bg', 'assets/skies/sunset.png');
        this.load.image('contra', 'assets/pics/contra3.png');
        this.load.atlas('jellies', 'assets/atlas/jellies.png', 'assets/atlas/jellies.json');
    }

    create ()
    {
        //  Dim silhouette backdrop visible outside the flashlight beam.
        this.add.image(400, 300, 'bg').setTint(0x161b2a);

        //  Full-color hidden world layer masked by a moving circular spotlight!
        const litLayer = this.add.layer();
        litLayer.add(this.add.image(400, 300, 'bg'));
        litLayer.add(this.add.image(400, 315, 'contra').setScale(1.2));

        const jellyCoords = [ [ 170, 210 ], [ 630, 220 ], [ 195, 435 ], [ 610, 420 ], [ 400, 150 ] ];
        for (let i = 0; i < jellyCoords.length; i++)
        {
            litLayer.add(
                this.add.sprite(jellyCoords[i][0], jellyCoords[i][1], 'jellies', `NoShadow/Jelly${i + 1}`).setScale(0.45)
            );
        }

        //  Create a soft glowing circle texture for the mask source.
        const maskCanvas = this.textures.createCanvas('softSpot', 260, 260);
        const ctx = maskCanvas.getContext();
        const grad = ctx.createRadialGradient(130, 130, 20, 130, 130, 130);
        grad.addColorStop(0, 'rgba(255,255,255,1)');
        grad.addColorStop(0.7, 'rgba(255,255,255,0.95)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 260, 260);
        maskCanvas.refresh();

        this.maskCircle = this.add.image(400, 300, 'softSpot').setVisible(false);

        litLayer.enableFilters();
        this.maskFilter = litLayer.filters.external.addMask(this.maskCircle, false);

        this.ringGfx = this.add.graphics();

        this.add.text(400, 18, 'Mask Filter: Interactive Soft Flashlight Spotlight', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.statusText = this.add.text(400, 564, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#ffd166'
        }).setOrigin(0.5);

        this.updateStatus();

        this.input.on('pointermove', (pointer) =>
        {
            this.autoSweep = false;
            this.spotX = pointer.x;
            this.spotY = pointer.y;
        });

        const toggleInvert = () =>
        {
            this.maskFilter.invert = !this.maskFilter.invert;
            this.updateStatus();
        };

        this.input.on('pointerdown', toggleInvert);
        this.input.keyboard.on('keydown-SPACE', toggleInvert);
        this.input.keyboard.on('keydown-R', () => { this.autoSweep = true; });
    }

    updateStatus ()
    {
        this.statusText.setText(
            `Mode: ${this.maskFilter.invert ? 'INVERTED (SHADOW HOLE)' : 'SPOTLIGHT'}  |  Move pointer: aim  |  Click / SPACE: invert  |  R: auto`
        );
    }

    update (time)
    {
        if (this.autoSweep)
        {
            const t = time * 0.0014;
            this.spotX = 400 + Math.cos(t) * 195;
            this.spotY = 305 + Math.sin(t * 1.5) * 115;
        }

        this.maskCircle.setPosition(this.spotX, this.spotY);

        const g = this.ringGfx;
        g.clear();
        g.lineStyle(2, 0x38bdf8, 0.45);
        g.strokeCircle(this.spotX, this.spotY, 124);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#090d16',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
