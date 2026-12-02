class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 30, 'Phaser 4 ColorMatrix RPG Status Effect Presets', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const statuses = [
            { label: 'Healthy\n(Normal)', apply: null },
            { label: 'Petrified\ngrayscale(1)', apply: (cm) => cm.grayscale(1) },
            { label: 'Poisoned\nhue(95)', apply: (cm) => { cm.hue(95); cm.saturate(0.6, true); } },
            { label: 'Frozen\npolaroid + cool', apply: (cm) => { cm.hue(190); cm.brightness(1.15, true); } },
            { label: 'Enraged\ncontrast + red', apply: (cm) => { cm.hue(-30); cm.contrast(0.6, true); } },
            { label: 'Cursed\nnegative()', apply: (cm) => cm.negative() }
        ];

        statuses.forEach((st, i) =>
        {
            const col = i % 3;
            const row = Math.floor(i / 3);
            const x = 180 + col * 220;
            const y = 185 + row * 225;

            const sprite = this.add.sprite(x, y, 'monsters', 'hero-warrior').setScale(0.95);

            if (st.apply)
            {
                sprite.enableFilters();
                const filter = sprite.filters.internal.addColorMatrix();
                st.apply(filter.colorMatrix);
            }

            this.add.text(x, y + 86, st.label, {
                fontFamily: 'Arial',
                fontSize: '15px',
                color: '#ddeeff',
                align: 'center'
            }).setOrigin(0.5);
        });

        this.add.text(400, 560, 'Single sprite texture transformed into 6 distinct RPG status looks using ColorMatrix', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#ffee88'
        }).setOrigin(0.5);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e26',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
