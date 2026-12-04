class Example extends Phaser.Scene
{
    portals = [];
    orbs = [];
    score = 0;
    statusText;

    preload ()
    {
        this.load.image('orbBlue', 'assets/sprites/orb-blue.png');
        this.load.image('orbGreen', 'assets/sprites/orb-green.png');
        this.load.image('orbRed', 'assets/sprites/orb-red.png');
    }

    create ()
    {
        this.add.text(400, 22, 'Zone: Circular Drop Portals (setCircleDropZone)', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 48, 'Match each colored orb to its circular Zone portal — radial hit testing via setCircleDropZone(r)', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        const portalSpecs = [
            { x: 180, y: 230, radius: 74, type: 'blue', label: 'BLUE PORTAL', color: 0x38bdf8, hex: '#38bdf8' },
            { x: 400, y: 230, radius: 74, type: 'green', label: 'GREEN PORTAL', color: 0x4ade80, hex: '#4ade80' },
            { x: 620, y: 230, radius: 74, type: 'red', label: 'PINK PORTAL', color: 0xf472b6, hex: '#f472b6' }
        ];

        for (let i = 0; i < portalSpecs.length; i++)
        {
            const p = portalSpecs[i];
            const zone = this.add.zone(p.x, p.y, p.radius * 2, p.radius * 2).setCircleDropZone(p.radius);
            zone.setData({ type: p.type, index: i });

            const ring = this.add.circle(p.x, p.y, p.radius, p.color, 0.12)
                .setStrokeStyle(3, p.color, 0.85);
            const inner = this.add.circle(p.x, p.y, p.radius * 0.52, p.color, 0.08)
                .setStrokeStyle(1.5, p.color, 0.45);

            this.add.text(p.x, p.y - p.radius - 18, p.label, {
                fontFamily: 'monospace',
                fontSize: '13px',
                fontStyle: 'bold',
                color: p.hex
            }).setOrigin(0.5);

            this.tweens.add({
                targets: inner,
                scale: 1.16,
                duration: 1100 + i * 200,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });

            this.portals.push({ zone, ring, spec: p });
        }

        const orbSpecs = [
            { key: 'orbRed', type: 'red', x: 150, y: 448 },
            { key: 'orbBlue', type: 'blue', x: 275, y: 448 },
            { key: 'orbGreen', type: 'green', x: 400, y: 448 },
            { key: 'orbRed', type: 'red', x: 525, y: 448 },
            { key: 'orbBlue', type: 'blue', x: 650, y: 448 }
        ];

        for (const o of orbSpecs)
        {
            const orb = this.add.image(o.x, o.y, o.key)
                .setScale(2.8)
                .setInteractive({ draggable: true, useHandCursor: true })
                .setDepth(10);

            orb.setData({ type: o.type, homeX: o.x, homeY: o.y, locked: false });
            this.orbs.push(orb);
        }

        this.statusText = this.add.text(400, 548, 'Drag orbs into matching circular portals  |  Matched: 0 / 5  |  R: reset', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#ffd166'
        }).setOrigin(0.5);

        this.input.on('drag', (pointer, obj, dragX, dragY) =>
        {
            if (!obj.getData('locked'))
            {
                obj.setPosition(dragX, dragY);
            }
        });

        this.input.on('dragenter', (pointer, obj, dropZone) =>
        {
            const portal = this.portals[dropZone.getData('index')];
            const match = obj.getData('type') === dropZone.getData('type');
            portal.ring.setFillStyle(match ? portal.spec.color : 0xff3344, 0.36);
        });

        this.input.on('dragleave', (pointer, obj, dropZone) =>
        {
            const portal = this.portals[dropZone.getData('index')];
            portal.ring.setFillStyle(portal.spec.color, 0.12);
        });

        this.input.on('drop', (pointer, obj, dropZone) =>
        {
            const portal = this.portals[dropZone.getData('index')];
            portal.ring.setFillStyle(portal.spec.color, 0.12);

            if (obj.getData('type') === dropZone.getData('type'))
            {
                obj.setData('locked', true);
                obj.disableInteractive();
                this.score++;

                this.tweens.add({
                    targets: obj,
                    x: dropZone.x + Phaser.Math.Between(-22, 22),
                    y: dropZone.y + Phaser.Math.Between(-22, 22),
                    scale: 2.1,
                    duration: 220,
                    ease: 'Back.easeOut'
                });

                this.statusText.setText(
                    this.score === this.orbs.length
                        ? 'ALL 5 ORBS MATCHED! Press R to reset'
                        : `Portal match!  Matched: ${this.score} / ${this.orbs.length}  |  R: reset`
                );
            }
            else
            {
                this.returnOrb(obj);
                this.statusText.setText('Wrong portal color — orb bounced back!');
            }
        });

        this.input.on('dragend', (pointer, obj, dropped) =>
        {
            if (!dropped && !obj.getData('locked'))
            {
                this.returnOrb(obj);
            }
        });

        this.input.keyboard.on('keydown-R', () =>
        {
            this.scene.restart();
        });
    }

    returnOrb (orb)
    {
        this.tweens.add({
            targets: orb,
            x: orb.getData('homeX'),
            y: orb.getData('homeY'),
            duration: 220,
            ease: 'Back.easeOut'
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0c1220',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
