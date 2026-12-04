class Example extends Phaser.Scene
{
    keyFilter;
    keyEnabled = true;
    keyedSprite;
    statusText;

    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('contra', 'assets/pics/contra3.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Build a synthetic studio greenscreen texture: contra3 rendered onto solid #00ff00!
        const dt = this.textures.addDynamicTexture('greenscreenShot', 300, 270);
        dt.fill(0x00ff00, 1);
        dt.draw('contra', 150, 135);
        dt.render();

        this.add.text(400, 18, 'Key Filter: Real-Time Chroma Greenscreen Removal', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 44, 'filters.internal.addKey({ color: 0x00ff00 }) removes the green backdrop so contra3 composites cleanly', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        //  Card frames.
        const frames = this.add.graphics();
        frames.lineStyle(2, 0x4ade80, 0.8);
        frames.strokeRect(60, 175, 300, 270);
        frames.lineStyle(2, 0x38bdf8, 0.8);
        frames.strokeRect(440, 175, 300, 270);

        //  Left: raw unkeyed greenscreen footage.
        this.add.image(210, 310, 'greenscreenShot');
        this.add.text(210, 152, 'RAW GREENSCREEN INPUT', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#4ade80',
            backgroundColor: '#000000bb',
            padding: { x: 8, y: 3 }
        }).setOrigin(0.5);

        //  Right: keyed output composited over deep space.
        this.keyedSprite = this.add.image(590, 310, 'greenscreenShot');
        this.keyedSprite.enableFilters();
        this.keyFilter = this.keyedSprite.filters.internal.addKey({
            color: 0x00ff00,
            threshold: 0.28,
            feather: 0.08
        });

        this.add.text(590, 152, 'KEYED OVER SPACE BG', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#38bdf8',
            backgroundColor: '#000000bb',
            padding: { x: 8, y: 3 }
        }).setOrigin(0.5);

        this.statusText = this.add.text(400, 554, '', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#ffd166'
        }).setOrigin(0.5);

        this.updateStatus();

        const toggle = () =>
        {
            this.keyEnabled = !this.keyEnabled;
            this.keyFilter.active = this.keyEnabled;
            this.updateStatus();
        };

        this.input.on('pointerdown', toggle);
        this.input.keyboard.on('keydown-SPACE', toggle);
    }

    updateStatus ()
    {
        this.statusText.setText(
            `Chroma Key Filter: ${this.keyEnabled ? 'ACTIVE (0x00ff00 keyed out)' : 'DISABLED'}  |  Click / SPACE: toggle`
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
