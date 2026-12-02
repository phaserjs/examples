class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.image('orb', 'assets/sprites/orb-green.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 30, 'Phaser.Math.Clamp() vs Wrap() vs Percent()', {
            fontFamily: 'Arial',
            fontSize: '25px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.minX = 140;
        this.maxX = 660;

        //  Draw range boundary rails
        const g = this.add.graphics();
        g.lineStyle(2, 0xff6677, 0.7);
        g.lineBetween(this.minX, 130, this.minX, 465);
        g.lineBetween(this.maxX, 130, this.maxX, 465);
        g.lineStyle(2, 0x446688, 0.5);
        g.lineBetween(this.minX, 195, this.maxX, 195);
        g.lineBetween(this.minX, 325, this.maxX, 325);
        g.lineBetween(this.minX, 445, this.maxX, 445);

        this.add.text(this.minX, 112, 'min = 140', { fontFamily: 'monospace', fontSize: '14px', color: '#ff8899' }).setOrigin(0.5);
        this.add.text(this.maxX, 112, 'max = 660', { fontFamily: 'monospace', fontSize: '14px', color: '#ff8899' }).setOrigin(0.5);

        //  Row 1: Clamp (stops hard at boundaries)
        this.add.text(140, 155, 'Clamp(rawX, 140, 660) — Pins at boundaries', { fontFamily: 'Arial', fontSize: '15px', color: '#88ffaa' });
        this.clampOrb = this.add.sprite(400, 195, 'orb').setScale(1.8).setTint(0x55ff88);

        //  Row 2: Wrap (loops seamlessly back around to opposite edge)
        this.add.text(140, 285, 'Wrap(rawX, 140, 660) — Loops seamlessly', { fontFamily: 'Arial', fontSize: '15px', color: '#66ccff' });
        this.wrapOrb = this.add.sprite(400, 325, 'orb').setScale(1.8).setTint(0x55ccff);

        //  Row 3: Percent bar (maps [min..max] into [0..1])
        this.add.text(140, 405, 'Percent(clampedX, 140, 660) — Normalizes to 0.00..1.00', { fontFamily: 'Arial', fontSize: '15px', color: '#ffee66' });
        this.add.rectangle(400, 445, 520, 20, 0x0b1526).setStrokeStyle(2, 0xffee66);
        this.pctBar = this.add.rectangle(142, 445, 250, 14, 0xffcc33).setOrigin(0, 0.5);

        this.readout = this.add.text(400, 535, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.rawX = 400;
    }

    update (time, delta)
    {
        //  Advance raw value far past [140..660] so Clamp vs Wrap behavior is dramatic
        this.rawX += 190 * (delta / 1000);
        if (this.rawX > 920)
        {
            this.rawX = -100;
        }

        const clamped = Phaser.Math.Clamp(this.rawX, this.minX, this.maxX);
        const wrapped = Phaser.Math.Wrap(this.rawX, this.minX, this.maxX);
        const pct = Phaser.Math.Percent(clamped, this.minX, this.maxX);

        this.clampOrb.x = clamped;
        this.wrapOrb.x = wrapped;
        this.pctBar.width = 516 * pct;

        this.readout.setText(
            `rawX: ${Math.round(this.rawX)}  |  Clamp: ${Math.round(clamped)}  |  Wrap: ${Math.round(wrapped)}  |  Percent: ${(pct * 100).toFixed(0)}%`
        );
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#120820',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
