class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.image('barBg', 'assets/ui/dark-ui.png');
        this.load.atlas('hud', 'assets/ui/dark-ui.png', 'assets/ui/dark-ui.json');
        this.load.image('heart', 'assets/sprites/heart.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 36, 'Image setCrop() as Gauges & Progress Bars', {
            fontFamily: 'Arial',
            fontSize: '25px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Horizontal HUD bars using Image.setCrop()
        const barSpecs = [
            { y: 170, frame: 'track-red', label: 'Health', speed: 0.0014, phase: 0 },
            { y: 245, frame: 'track-aqua', label: 'Mana', speed: 0.0019, phase: 1.4 },
            { y: 320, frame: 'track-rainbow', label: 'Charge', speed: 0.0024, phase: 2.8 }
        ];

        this.bars = [];

        for (const spec of barSpecs)
        {
            this.add.text(110, spec.y, spec.label, {
                fontFamily: 'Arial',
                fontSize: '18px',
                color: '#ddeeff'
            }).setOrigin(0, 0.5);

            this.add.image(420, spec.y, 'hud', 'track-empty').setDisplaySize(420, 26);
            const fill = this.add.image(420, spec.y, 'hud', spec.frame).setDisplaySize(420, 26);
            const pct = this.add.text(685, spec.y, '100%', {
                fontFamily: 'monospace',
                fontSize: '18px',
                color: '#ffee88'
            }).setOrigin(0.5);

            this.bars.push({ fill, pct, speed: spec.speed, phase: spec.phase });
        }

        //  Vertical crop fill inside a heart icon
        this.add.image(400, 460, 'heart').setAlpha(0.2);
        this.heartFill = this.add.image(400, 460, 'heart');

        this.add.text(400, 550, 'setCrop(x, y, width, height) clips an Image cleanly without stretching pixels', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#aaccff'
        }).setOrigin(0.5);
    }

    update (time)
    {
        for (const bar of this.bars)
        {
            const ratio = (Math.sin(time * bar.speed + bar.phase) + 1) / 2;
            bar.fill.setCrop(0, 0, bar.fill.width * ratio, bar.fill.height);
            bar.pct.setText(`${Math.round(ratio * 100)}%`);
        }

        const heartRatio = (Math.sin(time * 0.0022) + 1) / 2;
        const h = this.heartFill.height * heartRatio;
        this.heartFill.setCrop(0, this.heartFill.height - h, this.heartFill.width, h);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#120a24',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
