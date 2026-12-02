export default class Preloader extends Phaser.Scene
{
    constructor ()
    {
        super('Preloader');
    }

    preload ()
    {
        this.add.text(400, 300, 'Loading ...', {
            fontFamily: 'monospace',
            fontSize: '24px',
            color: '#55ff77'
        }).setOrigin(0.5);

        this.load.setPath('assets/games/multi/');
        this.load.spritesheet('invader1', 'invader1.png', { frameWidth: 16, frameHeight: 16 });
        this.load.spritesheet('invader2', 'invader2.png', { frameWidth: 22, frameHeight: 16 });
        this.load.spritesheet('invader3', 'invader3.png', { frameWidth: 24, frameHeight: 16 });
        this.load.image('mothership', 'mothership.png');
        this.load.image('ship', 'ship.png');
        this.load.image('playerBullet', 'bullet2.png');
        this.load.image('enemyBullet', 'bullet.png');
        this.load.image('boom', 'boom.png');
        this.load.image('explode', 'explode.png');

        this.load.setPath('assets/');
        this.load.bitmapFont('arcade', 'fonts/bitmap/arcade.png', 'fonts/bitmap/arcade.xml');

        this.load.audio('shoot', 'audio/SoundEffects/blaster.mp3');
        this.load.audio('invaderHit', 'audio/SoundEffects/explosion.mp3');
        this.load.audio('playerHit', 'audio/SoundEffects/player_death.wav');
        this.load.audio('ufoHit', 'audio/SoundEffects/p-ping.mp3');
        this.load.audio('step', 'audio/SoundEffects/wall.wav');
    }

    create ()
    {
        //  Small procedural textures for destructible bunker cells and sparks
        if (!this.textures.exists('shieldBlock'))
        {
            const gfx = this.make.graphics({ add: false });
            gfx.fillStyle(0x33ff55, 1);
            gfx.fillRect(0, 0, 8, 8);
            gfx.generateTexture('shieldBlock', 8, 8);
            gfx.destroy();
        }

        if (!this.textures.exists('pixelSpark'))
        {
            const gfx = this.make.graphics({ add: false });
            gfx.fillStyle(0xffffff, 1);
            gfx.fillRect(0, 0, 4, 4);
            gfx.generateTexture('pixelSpark', 4, 4);
            gfx.destroy();
        }

        //  Menu preview animations for the three invader tiers
        this.anims.create({
            key: 'invader1Idle',
            frames: this.anims.generateFrameNumbers('invader1', { start: 0, end: 1 }),
            frameRate: 3,
            repeat: -1
        });

        this.anims.create({
            key: 'invader2Idle',
            frames: this.anims.generateFrameNumbers('invader2', { start: 0, end: 1 }),
            frameRate: 3,
            repeat: -1
        });

        this.anims.create({
            key: 'invader3Idle',
            frames: this.anims.generateFrameNumbers('invader3', { start: 0, end: 1 }),
            frameRate: 3,
            repeat: -1
        });

        this.scene.start('MainMenu');
    }
}
