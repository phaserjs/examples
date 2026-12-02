class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.bitmapFont('atari', 'assets/fonts/bitmap/atari-classic.png', 'assets/fonts/bitmap/atari-classic.xml');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.bitmapText(400, 56, 'atari', 'PHASER 4 BITMAP TEXT', 28)
            .setOrigin(0.5)
            .setTint(0x66eeff, 0x66eeff, 0x4477ff, 0x4477ff)
            .setDropShadow(3, 4, 0x000000, 0.8);

        //  DynamicBitmapText lets us animate every single character individually via setDisplayCallback!
        this.waveText = this.add.dynamicBitmapText(400, 290, 'atari', 'RAINBOW WAVE!', 36)
            .setOrigin(0.5)
            .setDropShadow(4, 4, 0x000000, 0.75);

        this.colors = [ 0xff595e, 0xff924c, 0xffca3a, 0x8ac926, 0x1982c4, 0x9b5de5, 0xf15bb5 ];

        this.waveText.setDisplayCallback((data) =>
        {
            const t = this.time.now * 0.005;
            data.y += Math.sin(t + data.index * 0.55) * 26;
            data.rotation = Math.cos(t + data.index * 0.55) * 0.14;
            data.tint.topLeft = this.colors[data.index % this.colors.length];
            data.tint.topRight = this.colors[(data.index + 1) % this.colors.length];
            data.tint.bottomLeft = 0xffffff;
            data.tint.bottomRight = 0xffffff;
            return data;
        });

        this.add.bitmapText(400, 510, 'atari', 'SETDISPLAYCALLBACK PER CHARACTER', 16)
            .setOrigin(0.5)
            .setTint(0xffee88);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#120820',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
