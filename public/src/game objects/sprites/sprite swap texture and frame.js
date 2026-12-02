class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spookysky.jpg');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.image('apple', 'assets/sprites/apple.png');
        this.load.image('diamond', 'assets/sprites/diamond.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.image('heart', 'assets/sprites/heart.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 36, 'Swap Sprite Texture & Atlas Frame at Runtime', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Left: swap frames within the same texture atlas via setFrame()
        this.monsterFrames = [ 'hero-warrior', 'hero-mage', 'slime', 'icegolem', 'magmagolem', 'ghost', 'troll' ];
        this.frameIdx = 0;

        this.atlasSprite = this.add.sprite(240, 290, 'monsters', this.monsterFrames[0])
            .setScale(1.6)
            .setInteractive({ useHandCursor: true });

        this.atlasLabel = this.add.text(240, 425, `setFrame('${this.monsterFrames[0]}')`, {
            fontFamily: 'monospace',
            fontSize: '16px',
            color: '#aaffcc'
        }).setOrigin(0.5);

        this.atlasSprite.on('pointerdown', () => this.nextFrame());

        //  Right: swap completely different textures via setTexture()
        this.textureKeys = [ 'star', 'heart', 'apple', 'diamond' ];
        this.texIdx = 0;

        this.texSprite = this.add.sprite(560, 290, this.textureKeys[0])
            .setScale(1.3)
            .setInteractive({ useHandCursor: true });

        this.texLabel = this.add.text(560, 425, `setTexture('${this.textureKeys[0]}')`, {
            fontFamily: 'monospace',
            fontSize: '16px',
            color: '#ffdd88'
        }).setOrigin(0.5);

        this.texSprite.on('pointerdown', () => this.nextTexture());

        this.add.text(400, 530, 'Click either sprite to swap its frame or texture (also auto-cycles every 1.5s)', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#ddeeff'
        }).setOrigin(0.5);

        this.time.addEvent({
            delay: 1500,
            loop: true,
            callback: () =>
            {
                this.nextFrame();
                this.nextTexture();
            }
        });
    }

    nextFrame ()
    {
        this.frameIdx = (this.frameIdx + 1) % this.monsterFrames.length;
        const frame = this.monsterFrames[this.frameIdx];
        this.atlasSprite.setFrame(frame);
        this.atlasLabel.setText(`setFrame('${frame}')`);

        this.tweens.add({
            targets: this.atlasSprite,
            scale: { from: 1.85, to: 1.6 },
            duration: 180,
            ease: 'Back.easeOut'
        });
    }

    nextTexture ()
    {
        this.texIdx = (this.texIdx + 1) % this.textureKeys.length;
        const key = this.textureKeys[this.texIdx];
        this.texSprite.setTexture(key);
        this.texLabel.setText(`setTexture('${key}')`);

        this.tweens.add({
            targets: this.texSprite,
            scale: { from: 1.55, to: 1.3 },
            duration: 180,
            ease: 'Back.easeOut'
        });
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
