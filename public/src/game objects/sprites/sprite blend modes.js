class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/nebula.jpg');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 36, 'Sprite Blend Modes', {
            fontFamily: 'Arial',
            fontSize: '26px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const modes = [
            { label: 'NORMAL\nStandard alpha blend', mode: Phaser.BlendModes.NORMAL },
            { label: 'ADD\nGlowing energy & fire', mode: Phaser.BlendModes.ADD },
            { label: 'SCREEN\nSoft bright highlights', mode: Phaser.BlendModes.SCREEN },
            { label: 'MULTIPLY\nDarkening & shadows', mode: Phaser.BlendModes.MULTIPLY }
        ];

        this.clusters = [];

        modes.forEach((entry, i) =>
        {
            const x = 135 + i * 176;
            const y = 300;

            const red = this.add.sprite(x - 24, y - 16, 'flares', 'red').setScale(0.95).setBlendMode(entry.mode);
            const green = this.add.sprite(x + 24, y - 16, 'flares', 'green').setScale(0.95).setBlendMode(entry.mode);
            const blue = this.add.sprite(x, y + 24, 'flares', 'blue').setScale(0.95).setBlendMode(entry.mode);

            this.clusters.push({ cx: x, cy: y, sprites: [ red, green, blue ], phase: i * 0.8 });

            this.add.text(x, 455, entry.label, {
                fontFamily: 'Arial',
                fontSize: '14px',
                color: '#eef6ff',
                align: 'center'
            }).setOrigin(0.5);
        });

        this.add.text(400, 545, 'Three overlapping RGB flare sprites rendered with each WebGL BlendMode', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#b8c8e8'
        }).setOrigin(0.5);
    }

    update (time)
    {
        const angle = time * 0.0015;

        for (const cluster of this.clusters)
        {
            cluster.sprites.forEach((sprite, idx) =>
            {
                const a = angle + cluster.phase + (idx * Math.PI * 2) / 3;
                sprite.setPosition(
                    cluster.cx + Math.cos(a) * 26,
                    cluster.cy + Math.sin(a) * 26
                );
            });
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#090414',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
