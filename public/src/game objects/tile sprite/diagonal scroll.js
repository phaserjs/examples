class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky1.png');
        this.load.image('diamond', 'assets/sprites/diamond.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Create a repeating 64x64 procedural pattern tile using a CanvasTexture
        const tex = this.textures.createCanvas('checker-pattern', 64, 64);
        const ctx = tex.getContext();
        ctx.fillStyle = '#1b3554';
        ctx.fillRect(0, 0, 64, 64);
        ctx.fillStyle = '#254a73';
        ctx.fillRect(0, 0, 32, 32);
        ctx.fillRect(32, 32, 32, 32);
        ctx.strokeStyle = 'rgba(130, 210, 255, 0.25)';
        ctx.strokeRect(0.5, 0.5, 63, 63);
        tex.refresh();

        //  Full-screen diagonally scrolling menu wallpaper
        this.wallpaper = this.add.tileSprite(400, 300, 800, 600, 'checker-pattern');

        //  Overlay a second semi-transparent TileSprite moving in the opposite diagonal
        this.diamonds = this.add.tileSprite(400, 300, 800, 600, 'diamond')
            .setTileScale(1.6)
            .setAlpha(0.18);

        //  Clean foreground title card
        this.add.rectangle(400, 300, 520, 170, 0x0d1b2a, 0.86).setStrokeStyle(3, 0x66ccff);

        this.add.text(400, 275, 'DIAGONAL TILESPRITE MENU', {
            fontFamily: 'Arial',
            fontSize: '30px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.add.text(400, 330, 'Two layered TileSprites scrolling diagonally in opposite directions', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#99ddff'
        }).setOrigin(0.5);
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        this.wallpaper.tilePositionX += 38 * dt;
        this.wallpaper.tilePositionY += 26 * dt;

        this.diamonds.tilePositionX -= 22 * dt;
        this.diamonds.tilePositionY += 18 * dt;
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1b3554',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
