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

        this.add.text(400, 36, 'Sprite Hit Flash (Phaser.TintModes.FILL)', {
            fontFamily: 'Arial',
            fontSize: '25px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const monsterFrames = [ 'icegolem', 'magmagolem', 'troll', 'ogre' ];
        this.monsters = [];

        monsterFrames.forEach((frame, index) =>
        {
            const x = 155 + index * 165;
            const y = 320;

            const sprite = this.add.sprite(x, y, 'monsters', frame)
                .setScale(0.75)
                .setInteractive({ useHandCursor: true });

            sprite.setData('baseX', x);
            sprite.setData('baseY', y);

            sprite.on('pointerdown', () =>
            {
                this.triggerHitFlash(sprite);
            });

            this.monsters.push(sprite);
        });

        this.add.text(400, 520, 'Click any monster to flash solid white with setTintMode(Phaser.TintModes.FILL)', {
            fontFamily: 'Arial',
            fontSize: '16px',
            color: '#ffcc99'
        }).setOrigin(0.5);

        //  Automatically trigger a hit flash periodically so the effect is visible immediately
        this.autoIndex = 1;
        this.triggerHitFlash(this.monsters[1], 450);

        this.time.addEvent({
            delay: 850,
            loop: true,
            callback: () =>
            {
                this.autoIndex = (this.autoIndex + 1) % this.monsters.length;
                this.triggerHitFlash(this.monsters[this.autoIndex]);
            }
        });
    }

    triggerHitFlash (sprite, duration = 140)
    {
        //  In Phaser 4, use setTint + setTintMode(Phaser.TintModes.FILL) for solid hit flashes
        sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);

        //  Quick recoil tween
        this.tweens.killTweensOf(sprite);
        sprite.setPosition(sprite.getData('baseX'), sprite.getData('baseY'));

        this.tweens.add({
            targets: sprite,
            y: sprite.getData('baseY') - 14,
            scaleX: 0.84,
            scaleY: 0.68,
            duration: 70,
            yoyo: true,
            ease: 'Quad.easeOut'
        });

        //  Clear tint after flash duration (clearTint also resets TintModes back to MULTIPLY)
        this.time.delayedCall(duration, () =>
        {
            sprite.clearTint();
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
