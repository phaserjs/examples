class Example extends Phaser.Scene
{
    blendFilter;
    hero;
    modes = [];
    modeIndex = 0;
    statusText;

    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('contra', 'assets/pics/contra3.png');
        this.load.image('gold', 'assets/textures/gold.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.modes = [
            { name: 'ADD (Energy Charge)', mode: Phaser.BlendModes.ADD, color: [ 0.3, 0.85, 1.0, 1.0 ] },
            { name: 'SCREEN (Golden Aura)', mode: Phaser.BlendModes.SCREEN, color: [ 1.0, 0.8, 0.3, 1.0 ] },
            { name: 'MULTIPLY (Shadow Armor)', mode: Phaser.BlendModes.MULTIPLY, color: [ 0.9, 0.3, 0.9, 1.0 ] },
            { name: 'OVERLAY (Metallic Coat)', mode: Phaser.BlendModes.OVERLAY, color: [ 1.0, 1.0, 1.0, 1.0 ] }
        ];

        //  Unfiltered original on left for instant comparison.
        this.add.image(220, 315, 'contra').setScale(1.25);
        this.add.text(220, 476, 'ORIGINAL', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#94a3b8'
        }).setOrigin(0.5);

        //  Filtered hero on right using addBlend('gold', ...).
        this.hero = this.add.image(565, 315, 'contra').setScale(1.25);
        this.hero.enableFilters();
        this.blendFilter = this.hero.filters.internal.addBlend('gold', Phaser.BlendModes.ADD, 0.85, [ 0.3, 0.85, 1.0, 1.0 ]);

        this.add.text(565, 476, 'WITH BLEND FILTER', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#38bdf8'
        }).setOrigin(0.5);

        this.add.text(400, 22, 'Blend Filter: Texture Overlay with Color Multiplier', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.statusText = this.add.text(400, 554, '', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#ffd166'
        }).setOrigin(0.5);

        this.applyMode(0);

        const nextMode = () =>
        {
            this.applyMode((this.modeIndex + 1) % this.modes.length);
        };

        this.input.on('pointerdown', nextMode);
        this.input.keyboard.on('keydown-SPACE', nextMode);
    }

    applyMode (idx)
    {
        this.modeIndex = idx;
        const m = this.modes[idx];
        this.blendFilter.blendMode = m.mode;
        this.blendFilter.color = m.color;
        this.statusText.setText(`Mode: ${m.name}  |  Click or press SPACE to cycle blend preset`);
    }

    update (time)
    {
        const t = time * 0.0025;
        this.blendFilter.amount = 0.65 + Math.sin(t) * 0.35;
        this.hero.y = 315 + Math.sin(t * 0.8) * 10;
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#0c1220',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
