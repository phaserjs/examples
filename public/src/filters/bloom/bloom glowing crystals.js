class Example extends Phaser.Scene
{
    items = [];

    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('blockIce', 'assets/sprites/block-ice.png');
        this.load.image('blockSlime', 'assets/sprites/block-slime.png');
        this.load.image('ballPink', 'assets/sprites/ball-pink.png');
        this.load.image('bombColor', 'assets/sprites/bombcolor.png');
        this.load.image('bombFan', 'assets/sprites/bombfan.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x465264);

        this.add.text(400, 20, 'Selective Per-Object Bloom vs. Unbloomed Sprites', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 46, 'Top row uses Phaser.Actions.AddEffectBloom() — bottom row shows the same high-res sprites unbloomed', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        const specs = [
            { key: 'blockIce', label: 'Ice Block' },
            { key: 'blockSlime', label: 'Slime Block' },
            { key: 'ballPink', label: 'Pink Ball' },
            { key: 'bombColor', label: 'Color Bomb' },
            { key: 'bombFan', label: 'Fan Bomb' }
        ];

        this.add.text(46, 200, 'BLOOM\nON', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#4ade80',
            align: 'center'
        }).setOrigin(0.5);

        this.add.text(46, 405, 'BLOOM\nOFF', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#94a3b8',
            align: 'center'
        }).setOrigin(0.5);

        for (let i = 0; i < specs.length; i++)
        {
            const s = specs[i];
            const x = 148 + i * 144;

            const lit = this.add.image(x, 200, s.key).setDisplaySize(106, 106);
            const [ fx ] = Phaser.Actions.AddEffectBloom(lit, {
                threshold: 0.45,
                blendAmount: 1.5,
                blurRadius: 2.2
            });

            const plain = this.add.image(x, 405, s.key).setDisplaySize(106, 106);

            this.add.text(x, 492, s.label, {
                fontFamily: 'monospace',
                fontSize: '12px',
                color: '#cbd5e1'
            }).setOrigin(0.5);

            this.items.push({ lit, plain, fx, phase: i * 1.1 });
        }

        this.add.text(400, 558, 'Click anywhere or press SPACE to pulse bloom intensity', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#ffd166'
        }).setOrigin(0.5);

        const pulse = () =>
        {
            for (const item of this.items)
            {
                this.tweens.add({
                    targets: item.fx.parallelFilters.blend,
                    amount: 3.0,
                    duration: 260,
                    yoyo: true,
                    ease: 'Quad.easeOut'
                });
            }
        };

        this.input.on('pointerdown', pulse);
        this.input.keyboard.on('keydown-SPACE', pulse);
    }

    update (time)
    {
        const t = time * 0.0024;
        for (const item of this.items)
        {
            const dy = Math.sin(t + item.phase) * 10;
            item.lit.y = 200 + dy;
            item.plain.y = 405 + dy;
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#0e131e',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
