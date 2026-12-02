export default class Preloader extends Phaser.Scene
{
    constructor ()
    {
        super('Preloader');
    }

    preload ()
    {
        this.add.text(256, 320, 'Loading ...', {
            fontFamily: 'monospace',
            fontSize: '22px',
            color: '#ffdd66'
        }).setOrigin(0.5);

        this.load.setPath('assets/games/lazer/');
        this.load.image('desert', 'desert-backgorund.png');
        this.load.image('clouds', 'clouds-transparent.png');
        this.load.spritesheet('ship', 'ship.png', { frameWidth: 16, frameHeight: 24 });
        this.load.spritesheet('enemySmall', 'enemy-small.png', { frameWidth: 16, frameHeight: 16 });
        this.load.spritesheet('enemyMedium', 'enemy-medium.png', { frameWidth: 32, frameHeight: 16 });
        this.load.spritesheet('enemyBig', 'enemy-big.png', { frameWidth: 32, frameHeight: 32 });
        this.load.spritesheet('laserBolts', 'laser-bolts.png', { frameWidth: 16, frameHeight: 16 });
        this.load.spritesheet('powerUp', 'power-up.png', { frameWidth: 16, frameHeight: 16 });
        this.load.spritesheet('explosion', 'explosion.png', { frameWidth: 16, frameHeight: 16 });

        this.load.setPath('assets/');
        this.load.bitmapFont('arcade', 'fonts/bitmap/arcade.png', 'fonts/bitmap/arcade.xml');

        this.load.audio('laser', 'audio/SoundEffects/lazer.wav');
        this.load.audio('explode', 'audio/SoundEffects/explosion.mp3');
        this.load.audio('armorHit', 'audio/SoundEffects/boss_hit.wav');
        this.load.audio('pickup', 'audio/SoundEffects/pickup.wav');
        this.load.audio('playerHit', 'audio/SoundEffects/player_death.wav');
    }

    create ()
    {
        //  Player ship banking frames (5 columns x 2 thruster rows)
        this.anims.create({
            key: 'shipHardLeft',
            frames: this.anims.generateFrameNumbers('ship', { frames: [ 0, 5 ] }),
            frameRate: 14,
            repeat: -1
        });

        this.anims.create({
            key: 'shipLeft',
            frames: this.anims.generateFrameNumbers('ship', { frames: [ 1, 6 ] }),
            frameRate: 14,
            repeat: -1
        });

        this.anims.create({
            key: 'shipCenter',
            frames: this.anims.generateFrameNumbers('ship', { frames: [ 2, 7 ] }),
            frameRate: 14,
            repeat: -1
        });

        this.anims.create({
            key: 'shipRight',
            frames: this.anims.generateFrameNumbers('ship', { frames: [ 3, 8 ] }),
            frameRate: 14,
            repeat: -1
        });

        this.anims.create({
            key: 'shipHardRight',
            frames: this.anims.generateFrameNumbers('ship', { frames: [ 4, 9 ] }),
            frameRate: 14,
            repeat: -1
        });

        //  Enemy thruster loops
        this.anims.create({
            key: 'enemySmallFly',
            frames: this.anims.generateFrameNumbers('enemySmall', { start: 0, end: 1 }),
            frameRate: 10,
            repeat: -1
        });

        this.anims.create({
            key: 'enemyMediumFly',
            frames: this.anims.generateFrameNumbers('enemyMedium', { start: 0, end: 1 }),
            frameRate: 10,
            repeat: -1
        });

        this.anims.create({
            key: 'enemyBigFly',
            frames: this.anims.generateFrameNumbers('enemyBig', { start: 0, end: 1 }),
            frameRate: 8,
            repeat: -1
        });

        //  Projectiles, power-ups, and explosions
        this.anims.create({
            key: 'enemyOrb',
            frames: this.anims.generateFrameNumbers('laserBolts', { frames: [ 0, 1 ] }),
            frameRate: 12,
            repeat: -1
        });

        this.anims.create({
            key: 'playerBolt',
            frames: this.anims.generateFrameNumbers('laserBolts', { frames: [ 2, 3 ] }),
            frameRate: 14,
            repeat: -1
        });

        this.anims.create({
            key: 'powerWeapon',
            frames: this.anims.generateFrameNumbers('powerUp', { frames: [ 0, 1 ] }),
            frameRate: 8,
            repeat: -1
        });

        this.anims.create({
            key: 'powerShield',
            frames: this.anims.generateFrameNumbers('powerUp', { frames: [ 2, 3 ] }),
            frameRate: 8,
            repeat: -1
        });

        this.anims.create({
            key: 'boom',
            frames: this.anims.generateFrameNumbers('explosion', { start: 0, end: 4 }),
            frameRate: 16
        });

        this.scene.start('MainMenu');
    }
}
