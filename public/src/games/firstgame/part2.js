class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'src/games/firstgame/assets/sky.png');
        this.load.image('ground', 'src/games/firstgame/assets/platform.png');
        this.load.image('star', 'src/games/firstgame/assets/star.png');
        this.load.image('bomb', 'src/games/firstgame/assets/bomb.png');
        this.load.spritesheet('dude', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
    }

    create ()
    {
        //  Show the preloaded sky background + preview cards for all 5 loaded assets.
        this.add.image(400, 300, 'sky').setAlpha(0.5);

        const g = this.add.graphics();
        g.fillStyle(0x0f172a, 0.86);
        g.fillRoundedRect(48, 36, 704, 528, 12);
        g.lineStyle(2, 0x38bdf8, 0.85);
        g.strokeRoundedRect(48, 36, 704, 528, 12);

        this.add.text(400, 70, 'First Game — Part 2: Preloaded Assets', {
            fontFamily: 'monospace',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.add.text(400, 102, 'All 5 images and spritesheets loaded in preload() and ready in the Texture Manager', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5);

        //  Row 1: sky thumbnail + ground platform.
        this.add.image(230, 212, 'sky').setDisplaySize(220, 130);
        g.lineStyle(1, 0xffffff, 0.4);
        g.strokeRect(120, 147, 220, 130);
        this.add.text(230, 294, "image: 'sky' (800x600)", {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#ffd166'
        }).setOrigin(0.5);

        this.add.image(560, 212, 'ground').setDisplaySize(260, 24);
        this.add.text(560, 294, "image: 'ground' (400x32)", {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#ffd166'
        }).setOrigin(0.5);

        //  Row 2: star, bomb, and dude spritesheet frames.
        const star = this.add.image(160, 412, 'star').setScale(2.5);
        this.tweens.add({
            targets: star,
            y: 396,
            duration: 900,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
        this.add.text(160, 480, "image: 'star'", {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#86efac'
        }).setOrigin(0.5);

        const bomb = this.add.image(320, 412, 'bomb').setScale(3);
        this.tweens.add({
            targets: bomb,
            angle: 360,
            duration: 2400,
            repeat: -1
        });
        this.add.text(320, 480, "image: 'bomb'", {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#f87171'
        }).setOrigin(0.5);

        for (let frame = 0; frame < 9; frame++)
        {
            this.add.image(426 + frame * 34, 412, 'dude', frame).setScale(1.1);
        }
        this.add.text(562, 480, "spritesheet: 'dude' (9 frames, 32x48)", {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#7dd3fc'
        }).setOrigin(0.5);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
