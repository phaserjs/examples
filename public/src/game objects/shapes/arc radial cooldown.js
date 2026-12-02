class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 34, 'Arc Shape Radial Cooldowns & Gauges', {
            fontFamily: 'Arial',
            fontSize: '25px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const spells = [
            { x: 185, y: 295, color: 0xff5544, label: 'Fireball\n2.5s CD', duration: 2500 },
            { x: 400, y: 295, color: 0x33ccff, label: 'Frost Nova\n4.0s CD', duration: 4000 },
            { x: 615, y: 295, color: 0x55ee77, label: 'Heal Pulse\n3.2s CD', duration: 3200 }
        ];

        this.gauges = [];

        for (const s of spells)
        {
            //  Background ring + dark disc
            this.add.circle(s.x, s.y, 72, 0x161b2c).setStrokeStyle(3, 0x445577);

            //  Radial pie slice using Arc shape (startAngle = -90 deg = 12 o'clock)
            const pie = this.add.arc(s.x, s.y, 64, -90, -90, false, s.color, 0.85);

            //  Inner donut cutout
            this.add.circle(s.x, s.y, 38, 0x161b2c);

            const pctText = this.add.text(s.x, s.y, '0%', {
                fontFamily: 'monospace',
                fontSize: '20px',
                fontStyle: 'bold',
                color: '#ffffff'
            }).setOrigin(0.5);

            this.add.text(s.x, s.y + 108, s.label, {
                fontFamily: 'Arial',
                fontSize: '16px',
                color: '#dceeff',
                align: 'center'
            }).setOrigin(0.5);

            const gauge = { pie, pctText, progress: 0.65, duration: s.duration };
            this.gauges.push(gauge);

            //  Click any gauge to reset its cooldown
            const hit = this.add.circle(s.x, s.y, 72, 0x000000, 0).setInteractive({ useHandCursor: true });
            hit.on('pointerdown', () =>
            {
                gauge.progress = 0;
            });
        }

        this.add.text(400, 540, 'Click any ability icon to reset its cooldown — Arc.endAngle sweeps from -90° to 270°', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#aaccff'
        }).setOrigin(0.5);
    }

    update (time, delta)
    {
        for (const g of this.gauges)
        {
            g.progress += delta / g.duration;
            if (g.progress >= 1)
            {
                g.progress = 0;
            }

            g.pie.endAngle = -90 + g.progress * 360;
            g.pctText.setText(`${Math.round(g.progress * 100)}%`);
        }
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
