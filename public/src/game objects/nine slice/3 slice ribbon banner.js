class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky1.png');
        this.load.atlas('ui', 'assets/ui/nine-slice.png', 'assets/ui/nine-slice.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 34, '3-Slice Horizontal Banners & Ribbons', {
            fontFamily: 'Arial',
            fontSize: '25px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  A 3-slice object sets topHeight and bottomHeight to 0 so only width stretches
        const widths = [ 200, 340, 500, 640 ];
        const titles = [ 'STAGE 1', 'BOSS APPROACHING!', 'NEW HIGH SCORE UNLOCKED', 'THREE-SLICE HORIZONTAL EXPANSION' ];

        widths.forEach((w, i) =>
        {
            const y = 135 + i * 95;
            const frame = i % 2 === 0 ? 'blue_button00' : 'YellowButtonSml';
            const height = i % 2 === 0 ? 54 : 64;

            this.add.nineslice(400, y, 'ui', frame, w, height, 24, 24, 0, 0);

            this.add.text(400, y - 2, titles[i], {
                fontFamily: 'Arial',
                fontSize: '20px',
                fontStyle: 'bold',
                color: i % 2 === 0 ? '#ffffff' : '#3a2200'
            }).setOrigin(0.5);
        });

        //  Animated expanding 3-slice bar at the bottom
        this.animBanner = this.add.nineslice(400, 520, 'ui', 'blue_button00', 240, 54, 24, 24, 0, 0);
        this.animLabel = this.add.text(400, 518, 'ANIMATED WIDTH', {
            fontFamily: 'Arial',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.tweens.add({
            targets: this.animBanner,
            width: 620,
            duration: 1800,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e2840',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
