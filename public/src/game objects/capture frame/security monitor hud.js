class Example extends Phaser.Scene
{
    sprites = [];
    monitor;
    cmFilter;
    blockyFilter;
    modeIndex = 0;
    recDot;
    modeText;

    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.atlas('jellies', 'assets/atlas/jellies.png', 'assets/atlas/jellies.json');
    }

    create ()
    {
        this.cameras.main.setForceComposite(true);

        this.add.image(400, 300, 'bg');

        for (let i = 0; i < 14; i++)
        {
            const s = this.add.sprite(
                Phaser.Math.Between(60, 740),
                Phaser.Math.Between(80, 520),
                'jellies',
                `NoShadow/Jelly${(i % 5) + 1}`
            ).setScale(0.36);

            s.setData({
                vx: Phaser.Math.FloatBetween(-110, 110) || 70,
                vy: Phaser.Math.FloatBetween(-85, 85) || 55,
                spin: Phaser.Math.FloatBetween(-1.5, 1.5)
            });
            this.sprites.push(s);
        }

        //  Capture live world into 'cctvFeed' before drawing the corner security monitor!
        this.add.captureFrame('cctvFeed');

        //  Draw miniature filtered live feed in the bottom-right corner.
        const monW = 240;
        const monH = 180;
        const monX = 656;
        const monY = 468;

        this.add.rectangle(monX, monY, monW + 12, monH + 34, 0x0f172a, 0.95)
            .setStrokeStyle(2, 0x38bdf8, 0.9);

        this.monitor = this.add.image(monX, monY + 8, 'cctvFeed')
            .setDisplaySize(monW, monH)
            .enableFilters();

        this.cmFilter = this.monitor.filters.internal.addColorMatrix();
        this.blockyFilter = this.monitor.filters.internal.addBlocky({ size: { x: 3, y: 3 } });

        this.recDot = this.add.circle(monX - 104, monY - 94, 5, 0xef4444);
        this.modeText = this.add.text(monX - 92, monY - 94, '', {
            fontFamily: 'monospace',
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#4ade80'
        }).setOrigin(0, 0.5);

        this.add.text(400, 20, 'CaptureFrame: Live Filtered Picture-in-Picture Monitor', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 574, 'Click or press SPACE to cycle live monitor filter (Night Vision / Monochrome / Retro Pixel)', {
            fontFamily: 'monospace',
            fontSize: '11.5px',
            color: '#9bb3cc'
        }).setOrigin(0.5);

        this.applyMode(0);

        const nextMode = () =>
        {
            this.applyMode((this.modeIndex + 1) % 3);
        };

        this.input.on('pointerdown', nextMode);
        this.input.keyboard.on('keydown-SPACE', nextMode);
    }

    applyMode (idx)
    {
        this.modeIndex = idx;
        this.cmFilter.colorMatrix.reset();

        if (idx === 0)
        {
            this.cmFilter.colorMatrix.lsd(false);
            this.cmFilter.colorMatrix.reset();
            this.cmFilter.colorMatrix.night(0.6);
            this.blockyFilter.active = false;
            this.modeText.setText('CAM-01  NIGHT VISION').setColor('#4ade80');
        }
        else if (idx === 1)
        {
            this.cmFilter.colorMatrix.grayscale(1);
            this.cmFilter.colorMatrix.contrast(0.35, true);
            this.blockyFilter.active = false;
            this.modeText.setText('CAM-01  MONOCHROME').setColor('#cbd5e1');
        }
        else
        {
            this.cmFilter.colorMatrix.sepia();
            this.blockyFilter.active = true;
            this.modeText.setText('CAM-01  LO-FI PIXEL').setColor('#fbbf24');
        }
    }

    update (time, delta)
    {
        const dt = delta * 0.001;

        for (const s of this.sprites)
        {
            s.x += s.getData('vx') * dt;
            s.y += s.getData('vy') * dt;
            s.rotation += s.getData('spin') * dt;

            if (s.x < 40 || s.x > 760) s.setData('vx', -s.getData('vx'));
            if (s.y < 60 || s.y > 540) s.setData('vy', -s.getData('vy'));
        }

        this.recDot.alpha = Math.sin(time * 0.008) > 0 ? 1 : 0.2;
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
