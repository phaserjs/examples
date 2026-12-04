class Example extends Phaser.Scene
{
    bokeh;
    radius = 0.7;
    contrast = 0.25;
    autoWave = true;
    floaters = [];
    hero;
    statusText;

    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('einstein', 'assets/pics/ra-einstein.png');
        this.load.image('contra', 'assets/pics/contra3.png');
        this.load.image('ballPink', 'assets/sprites/ball-pink.png');
        this.load.image('blockIce', 'assets/sprites/block-ice.png');
        this.load.image('blockSlime', 'assets/sprites/block-slime.png');
    }

    create ()
    {
        //  Background layer receives the Bokeh filter (external filter uses full viewport bounds).
        const bgLayer = this.add.layer();
        bgLayer.add(this.add.image(400, 300, 'bg'));
        bgLayer.add(this.add.image(400, 300, 'einstein').setScale(1.05).setAlpha(0.75));

        const keys = [ 'ballPink', 'blockIce', 'blockSlime' ];
        const coords = [
            [ 115, 165 ], [ 250, 125 ], [ 565, 135 ], [ 690, 185 ],
            [ 105, 435 ], [ 240, 470 ], [ 575, 465 ], [ 695, 410 ],
            [ 160, 300 ], [ 640, 300 ]
        ];

        for (let i = 0; i < coords.length; i++)
        {
            const s = this.add.image(coords[i][0], coords[i][1], keys[i % keys.length])
                .setDisplaySize(72, 72);
            bgLayer.add(s);
            this.floaters.push({ sprite: s, baseY: coords[i][1], phase: i * 0.85 });
        }

        bgLayer.enableFilters();
        this.bokeh = bgLayer.filters.external.addBokeh(this.radius, 6, this.contrast);

        //  Sharp in-focus foreground subject so the out-of-focus bokeh background pops!
        this.hero = this.add.image(400, 315, 'contra').setScale(1.15);

        this.add.text(400, 18, 'Bokeh Filter: Out-of-Focus Background Highlights', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5, 0);

        this.statusText = this.add.text(400, 564, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#ffd166',
            backgroundColor: '#000000bb',
            padding: { x: 10, y: 4 }
        }).setOrigin(0.5);

        const toggle = () => { this.autoWave = !this.autoWave; };
        this.input.on('pointerdown', toggle);
        this.input.keyboard.on('keydown-SPACE', toggle);
        this.input.keyboard.on('keydown-UP', () =>
        {
            this.autoWave = false;
            this.radius = Phaser.Math.Clamp(this.radius + 0.15, 0, 1.5);
        });
        this.input.keyboard.on('keydown-DOWN', () =>
        {
            this.autoWave = false;
            this.radius = Phaser.Math.Clamp(this.radius - 0.15, 0, 1.5);
        });
    }

    update (time)
    {
        const t = time * 0.0018;

        this.hero.y = 315 + Math.sin(t) * 10;

        for (const f of this.floaters)
        {
            f.sprite.y = f.baseY + Math.sin(t * 1.2 + f.phase) * 18;
            f.sprite.rotation += 0.008;
        }

        if (this.autoWave)
        {
            this.radius = 0.6 + Math.sin(t * 0.85) * 0.45;
        }

        this.bokeh.radius = this.radius;

        this.statusText.setText(
            `Bokeh Radius: ${this.radius.toFixed(2)}  |  Click / SPACE: ${this.autoWave ? 'pause' : 'resume'}  |  UP/DOWN: radius`
        );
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
