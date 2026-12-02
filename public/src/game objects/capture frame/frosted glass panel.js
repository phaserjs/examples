class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sunset.png');
        this.load.atlas('jellies', 'assets/atlas/jellies.png', 'assets/atlas/jellies.json');
    }

    create ()
    {
        //  CaptureFrame requires forceComposite on the camera
        this.cameras.main.setForceComposite(true);

        this.add.image(400, 300, 'bg');

        //  Animated vibrant sprites moving behind the frosted-glass card
        this.floaters = [];
        for (let i = 0; i < 14; i++)
        {
            const s = this.add.sprite(
                Phaser.Math.Between(60, 740),
                Phaser.Math.Between(80, 520),
                'jellies',
                `NoShadow/Jelly${(i % 5) + 1}`
            ).setScale(0.38);

            s.setData({
                vx: Phaser.Math.FloatBetween(-90, 90) || 60,
                vy: Phaser.Math.FloatBetween(-70, 70) || 50
            });
            this.floaters.push(s);
        }

        //  Capture everything rendered so far into the 'backdrop' texture
        this.add.captureFrame('backdrop');

        //  Display a cropped region of that live capture with a Blur filter = frosted glass!
        const cardX = 400;
        const cardY = 300;
        const cardW = 460;
        const cardH = 220;

        const glass = this.add.image(400, 300, 'backdrop');
        glass.setCrop(cardX - cardW / 2, cardY - cardH / 2, cardW, cardH);
        glass.enableFilters();
        glass.filters.internal.addBlur(1, 3, 3, 2);

        //  Translucent glass border and crisp UI text over the blurred capture
        this.add.rectangle(cardX, cardY, cardW, cardH, 0xffffff, 0.14).setStrokeStyle(2, 0xffffff, 0.65);

        this.add.text(cardX, cardY - 46, 'FROSTED GLASS UI PANEL', {
            fontFamily: 'Arial',
            fontSize: '26px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.add.text(cardX, cardY + 18,
            'Powered by Phaser 4 CaptureFrame + Blur Filter!\nSprites moving behind this card blur in real time.',
            {
                fontFamily: 'Arial',
                fontSize: '17px',
                color: '#eef6ff',
                align: 'center',
                lineSpacing: 6
            }
        ).setOrigin(0.5);
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        for (const s of this.floaters)
        {
            s.x += s.getData('vx') * dt;
            s.y += s.getData('vy') * dt;

            if (s.x < 40 || s.x > 760) s.setData('vx', -s.getData('vx'));
            if (s.y < 40 || s.y > 560) s.setData('vy', -s.getData('vy'));
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#22101a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
