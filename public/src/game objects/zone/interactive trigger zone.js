class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('dude', 'assets/sprites/phaser-dude.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 30, 'Zone Game Object as Arcade Physics Trigger Areas', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Zones have no texture and render nothing — ideal for lightweight trigger volumes!
        const zoneSpecs = [
            { x: 190, y: 310, w: 170, h: 240, color: 0x33dd77, label: 'HEAL ZONE', tint: 0x55ff88 },
            { x: 400, y: 310, w: 170, h: 240, color: 0xffaa22, label: 'SPEED ZONE', tint: 0xffcc44 },
            { x: 610, y: 310, w: 170, h: 240, color: 0xff4466, label: 'DANGER ZONE', tint: 0xff5577 }
        ];

        this.zones = [];

        for (const spec of zoneSpecs)
        {
            const zone = this.add.zone(spec.x, spec.y, spec.w, spec.h);
            this.physics.add.existing(zone, true);

            //  Visual outline so we can see where the invisible Zone sits
            const frame = this.add.rectangle(spec.x, spec.y, spec.w, spec.h, spec.color, 0.14)
                .setStrokeStyle(3, spec.color, 0.9);

            this.add.text(spec.x, spec.y - spec.h / 2 - 18, spec.label, {
                fontFamily: 'Arial',
                fontSize: '15px',
                fontStyle: 'bold',
                color: '#ffffff'
            }).setOrigin(0.5);

            this.zones.push({ zone, frame, spec });
        }

        this.player = this.physics.add.sprite(400, 310, 'dude').setScale(2);
        this.player.setCollideWorldBounds(true);

        this.status = this.add.text(400, 545, 'Move pointer or Arrow Keys to walk through the 3 physics Zones', {
            fontFamily: 'Arial',
            fontSize: '16px',
            color: '#ffee88'
        }).setOrigin(0.5);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.targetX = 400;
        this.targetY = 310;
        this.autoWalk = true;

        this.input.on('pointermove', (pointer) =>
        {
            this.autoWalk = false;
            this.targetX = pointer.x;
            this.targetY = pointer.y;
        });
    }

    update (time)
    {
        if (this.cursors.left.isDown || this.cursors.right.isDown || this.cursors.up.isDown || this.cursors.down.isDown)
        {
            this.autoWalk = false;
            const speed = 220;
            this.player.setVelocity(
                (this.cursors.right.isDown ? speed : 0) - (this.cursors.left.isDown ? speed : 0),
                (this.cursors.down.isDown ? speed : 0) - (this.cursors.up.isDown ? speed : 0)
            );
        }
        else if (this.autoWalk)
        {
            this.player.setPosition(400 + Math.sin(time * 0.0018) * 260, 310);
        }
        else
        {
            this.player.x = Phaser.Math.Linear(this.player.x, this.targetX, 0.14);
            this.player.y = Phaser.Math.Linear(this.player.y, this.targetY, 0.14);
        }

        let activeZone = 'NONE (Open Ground)';
        this.player.clearTint();

        for (const entry of this.zones)
        {
            const inside = this.physics.overlap(this.player, entry.zone);
            entry.frame.setFillStyle(entry.spec.color, inside ? 0.36 : 0.12);

            if (inside)
            {
                activeZone = entry.spec.label;
                this.player.setTint(entry.spec.tint);
            }
        }

        this.status.setText(`Current Trigger Zone: ${activeZone}`);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e26',
    physics: {
        default: 'arcade',
        arcade: { debug: false }
    },
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
