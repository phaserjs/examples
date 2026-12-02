class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spookysky.jpg');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
    }

    create ()
    {
        //  Scenic room backdrop with props
        this.add.image(400, 300, 'bg');
        this.add.image(160, 440, 'crate').setScale(1.4);
        this.add.image(400, 415, 'monsters', 'hero-mage').setScale(1.0);
        this.add.image(650, 210, 'star').setScale(0.8);

        this.add.text(400, 28, 'Invisible Interactive Zone Hotspots (Point & Click)', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const hotspots = [
            { x: 160, y: 440, w: 110, h: 110, name: 'Wooden Supply Crate', desc: 'A sturdy crate stamped with supply markings. Locked tight!' },
            { x: 400, y: 415, w: 120, h: 150, name: 'Archmage Lyra', desc: '"Seek the glowing star above the hills to unlock the portal."' },
            { x: 650, y: 210, w: 100, h: 100, name: 'Astral Star', desc: 'It hums softly with ancient starlight!' }
        ];

        this.debugOutlines = [];

        for (const h of hotspots)
        {
            //  Invisible interactive Zone requiring zero texture memory
            const zone = this.add.zone(h.x, h.y, h.w, h.h).setInteractive({ useHandCursor: true });

            const outline = this.add.rectangle(h.x, h.y, h.w, h.h, 0xffee55, 0.08)
                .setStrokeStyle(2, 0xffee55, 0.85);
            this.debugOutlines.push(outline);

            zone.on('pointerover', () =>
            {
                outline.setFillStyle(0xffee55, 0.24);
                this.caption.setText(`Inspect: ${h.name}  (Click to examine)`);
            });

            zone.on('pointerout', () =>
            {
                outline.setFillStyle(0xffee55, 0.08);
            });

            zone.on('pointerdown', () =>
            {
                this.caption.setText(`${h.name}: ${h.desc}`);
            });
        }

        //  Dialogue footer box
        this.add.rectangle(400, 550, 740, 62, 0x0b1628, 0.9).setStrokeStyle(2, 0x66aaff);
        this.caption = this.add.text(400, 550, 'Hover or click any golden Zone hotspot to inspect the scene!', {
            fontFamily: 'Arial',
            fontSize: '16px',
            color: '#ffee88',
            align: 'center'
        }).setOrigin(0.5);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#101828',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
