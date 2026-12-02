class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/cavern1.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 34, 'Floating Damage & Critical Hit Text Popups', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.boss = this.add.sprite(400, 340, 'monsters', 'ogre')
            .setScale(1.05)
            .setInteractive({ useHandCursor: true });

        this.boss.on('pointerdown', (pointer) =>
        {
            this.spawnDamage(pointer.x, pointer.y - 20);
        });

        //  Trigger periodic hits automatically so floating combat text is immediately visible
        this.time.addEvent({
            delay: 420,
            loop: true,
            callback: () =>
            {
                const rx = this.boss.x + Phaser.Math.Between(-55, 55);
                const ry = this.boss.y + Phaser.Math.Between(-65, 10);
                this.spawnDamage(rx, ry);
            }
        });

        this.add.text(400, 545, 'Click the Ogre to deal damage — spawns styled floating combat numbers with tweens', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#ffcc99'
        }).setOrigin(0.5);
    }

    spawnDamage (x, y)
    {
        const isCrit = Math.random() < 0.28;
        const amount = isCrit ? Phaser.Math.Between(80, 150) : Phaser.Math.Between(12, 45);
        const label = isCrit ? `${amount}! CRIT` : `-${amount}`;

        const txt = this.add.text(x, y, label, {
            fontFamily: 'Arial',
            fontSize: isCrit ? '32px' : '22px',
            fontStyle: 'bold',
            color: isCrit ? '#ffee33' : '#ffffff',
            stroke: isCrit ? '#aa2200' : '#000000',
            strokeThickness: isCrit ? 6 : 4
        }).setOrigin(0.5);

        this.tweens.add({
            targets: txt,
            x: x + Phaser.Math.Between(-35, 35),
            y: y - (isCrit ? 115 : 80),
            alpha: 0,
            scale: isCrit ? { from: 1.4, to: 0.9 } : { from: 1.15, to: 0.85 },
            duration: 850,
            ease: 'Cubic.easeOut',
            onComplete: () => txt.destroy()
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a0c08',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
