class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky1.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 26, 'Matter.js Collision Pair Merging (Suika / Orb Merge)', {
            fontFamily: 'Arial',
            fontSize: '22px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Create a U-shaped bin using static Matter rectangles
        this.matter.add.rectangle(400, 540, 380, 24, { isStatic: true });
        this.matter.add.rectangle(210, 340, 24, 420, { isStatic: true });
        this.matter.add.rectangle(590, 340, 24, 420, { isStatic: true });

        this.add.rectangle(400, 540, 380, 24, 0x3b6088).setStrokeStyle(2, 0x88ccff);
        this.add.rectangle(210, 340, 24, 420, 0x3b6088).setStrokeStyle(2, 0x88ccff);
        this.add.rectangle(590, 340, 24, 420, 0x3b6088).setStrokeStyle(2, 0x88ccff);

        this.tiers = [
            { r: 18, color: 0xff595e },
            { r: 24, color: 0xffca3a },
            { r: 32, color: 0x8ac926 },
            { r: 42, color: 0x1982c4 },
            { r: 54, color: 0x9b5de5 },
            { r: 68, color: 0xf15bb5 }
        ];

        this.merges = 0;
        this.scoreText = this.add.text(400, 574, 'Merges: 0  —  Click above the bin to drop orbs; matching colors fuse into the next tier!', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffee88'
        }).setOrigin(0.5);

        //  Detect same-tier pair collisions inside Matter's collisionstart event
        this.matter.world.on('collisionstart', (event) =>
        {
            const mergedIds = new Set();

            for (const pair of event.pairs)
            {
                const a = pair.bodyA.gameObject;
                const b = pair.bodyB.gameObject;

                if (!a || !b || !a.active || !b.active)
                {
                    continue;
                }

                if (mergedIds.has(a) || mergedIds.has(b))
                {
                    continue;
                }

                const tierA = a.getData('tier');
                const tierB = b.getData('tier');

                if (tierA !== undefined && tierA === tierB && tierA < this.tiers.length - 1)
                {
                    mergedIds.add(a);
                    mergedIds.add(b);

                    const midX = (a.x + b.x) / 2;
                    const midY = (a.y + b.y) / 2;

                    a.destroy();
                    b.destroy();

                    this.spawnOrb(midX, midY, tierA + 1, true);
                    this.merges++;
                    this.scoreText.setText(`Merges: ${this.merges}  —  Click above the bin to drop orbs!`);
                }
            }
        });

        //  Seed several orbs so merges happen immediately
        for (let i = 0; i < 8; i++)
        {
            this.spawnOrb(280 + (i % 4) * 75, 160 + Math.floor(i / 4) * 65, i % 3, false);
        }

        this.input.on('pointerdown', (pointer) =>
        {
            const dropX = Phaser.Math.Clamp(pointer.x, 250, 550);
            this.spawnOrb(dropX, 110, Phaser.Math.Between(0, 2), false);
        });
    }

    spawnOrb (x, y, tier, pop)
    {
        const spec = this.tiers[tier];
        const circle = this.add.circle(x, y, spec.r, spec.color).setStrokeStyle(3, 0xffffff);
        const body = this.matter.add.gameObject(circle, {
            shape: { type: 'circle', radius: spec.r },
            restitution: 0.35,
            friction: 0.2
        });

        body.setData('tier', tier);

        if (pop)
        {
            this.tweens.add({
                targets: circle,
                scale: { from: 0.65, to: 1 },
                duration: 180,
                ease: 'Back.easeOut'
            });
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e2840',
    physics: {
        default: 'matter',
        matter: {
            gravity: { y: 1 },
            debug: false
        }
    },
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
