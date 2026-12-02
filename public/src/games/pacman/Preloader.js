export default class Preloader extends Phaser.Scene
{
    constructor ()
    {
        super('Preloader');
    }

    preload ()
    {
        this.add.text(224, 288, 'Loading ...', {
            fontFamily: 'monospace',
            fontSize: '20px',
            color: '#ffee00'
        }).setOrigin(0.5);

        this.load.setPath('assets/games/pacman/');
        this.load.image('maze', 'map.png');
        this.load.image('ready', 'ready.png');
        this.load.tilemapTiledJSON('map', 'map.json');
        this.load.spritesheet('dots', 'dots.png', { frameWidth: 16, frameHeight: 16 });
        this.load.spritesheet('sprites', 'sprites32.png', { frameWidth: 32, frameHeight: 32 });

        this.load.setPath('assets/');
        this.load.bitmapFont('arcade', 'fonts/bitmap/arcade.png', 'fonts/bitmap/arcade.xml');

        this.load.audio('chomp', 'audio/SoundEffects/numkey.wav');
        this.load.audio('pellet', 'audio/SoundEffects/pickup.wav');
        this.load.audio('eatGhost', 'audio/SoundEffects/p-ping.mp3');
        this.load.audio('eatFruit', 'audio/SoundEffects/key.wav');
        this.load.audio('death', 'audio/SoundEffects/player_death.wav');
    }

    create ()
    {
        //  Pac-Man directional chomp animations
        this.anims.create({
            key: 'pac-right',
            frames: this.anims.generateFrameNumbers('sprites', { frames: [ 0, 1, 2, 1 ] }),
            frameRate: 14,
            repeat: -1
        });

        this.anims.create({
            key: 'pac-left',
            frames: this.anims.generateFrameNumbers('sprites', { frames: [ 4, 3, 2, 3 ] }),
            frameRate: 14,
            repeat: -1
        });

        this.anims.create({
            key: 'pac-up',
            frames: this.anims.generateFrameNumbers('sprites', { frames: [ 5, 6, 2, 6 ] }),
            frameRate: 14,
            repeat: -1
        });

        this.anims.create({
            key: 'pac-down',
            frames: this.anims.generateFrameNumbers('sprites', { frames: [ 7, 8, 2, 8 ] }),
            frameRate: 14,
            repeat: -1
        });

        this.anims.create({
            key: 'pac-death',
            frames: this.anims.generateFrameNumbers('sprites', { start: 11, end: 21 }),
            frameRate: 10
        });

        //  Ghost directional animations (rows 2-5 in sprites32.png, 11 frames per row)
        const ghosts = [
            { name: 'blinky', row: 2 },
            { name: 'pinky', row: 3 },
            { name: 'inky', row: 4 },
            { name: 'clyde', row: 5 }
        ];

        for (const g of ghosts)
        {
            const base = g.row * 11;

            this.anims.create({
                key: g.name + '-right',
                frames: this.anims.generateFrameNumbers('sprites', { frames: [ base, base + 1 ] }),
                frameRate: 8,
                repeat: -1
            });

            this.anims.create({
                key: g.name + '-down',
                frames: this.anims.generateFrameNumbers('sprites', { frames: [ base + 2, base + 3 ] }),
                frameRate: 8,
                repeat: -1
            });

            this.anims.create({
                key: g.name + '-left',
                frames: this.anims.generateFrameNumbers('sprites', { frames: [ base + 4, base + 5 ] }),
                frameRate: 8,
                repeat: -1
            });

            this.anims.create({
                key: g.name + '-up',
                frames: this.anims.generateFrameNumbers('sprites', { frames: [ base + 6, base + 7 ] }),
                frameRate: 8,
                repeat: -1
            });
        }

        //  Frightened ghost animations (row 7: frames 77-80)
        this.anims.create({
            key: 'ghost-fright',
            frames: this.anims.generateFrameNumbers('sprites', { frames: [ 77, 78 ] }),
            frameRate: 8,
            repeat: -1
        });

        this.anims.create({
            key: 'ghost-flash',
            frames: this.anims.generateFrameNumbers('sprites', { frames: [ 77, 78, 79, 80 ] }),
            frameRate: 10,
            repeat: -1
        });

        this.scene.start('MainMenu');
    }
}
