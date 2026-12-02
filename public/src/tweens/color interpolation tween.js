class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('mountains', 'assets/skies/mountains-tile.png');
        this.load.image('star', 'assets/sprites/star.png');
    }

    create ()
    {
        //  Full-screen tinted sky rectangle smoothly interpolated via ColorWithColor
        this.sky = this.add.rectangle(400, 300, 800, 600, 0x3ba6ff);

        //  Twinkling stars that fade in during dusk/night
        this.stars = this.add.group();
        for (let i = 0; i < 36; i++)
        {
            const s = this.add.circle(
                Phaser.Math.Between(20, 780),
                Phaser.Math.Between(30, 330),
                Phaser.Math.FloatBetween(1.5, 3),
                0xffffff
            ).setAlpha(0);
            this.stars.add(s);
        }

        //  Sun / Moon orb arcing across the sky
        this.orb = this.add.circle(400, 170, 48, 0xffee66);

        //  Mountain silhouette tinted to match time of day
        this.mountains = this.add.image(400, 450, 'mountains');

        this.add.text(400, 32, 'Tweening Colors: Day / Sunset / Night Cycle', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.phaseText = this.add.text(400, 560, 'Sunset Transition', {
            fontFamily: 'monospace',
            fontSize: '18px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.phases = [
            { name: 'Morning Sky', sky: Phaser.Display.Color.ValueToColor(0x47b5ff), mtn: Phaser.Display.Color.ValueToColor(0xd0f0ff), orb: Phaser.Display.Color.ValueToColor(0xfff275), starAlpha: 0 },
            { name: 'Golden Sunset', sky: Phaser.Display.Color.ValueToColor(0xd94f3d), mtn: Phaser.Display.Color.ValueToColor(0x8a3b48), orb: Phaser.Display.Color.ValueToColor(0xff9933), starAlpha: 0.25 },
            { name: 'Midnight Starlight', sky: Phaser.Display.Color.ValueToColor(0x0b122b), mtn: Phaser.Display.Color.ValueToColor(0x283658), orb: Phaser.Display.Color.ValueToColor(0xdde8ff), starAlpha: 0.95 }
        ];

        this.phaseIdx = 0;
        this.transitionTo(1);
    }

    transitionTo (nextIdx)
    {
        const from = this.phases[this.phaseIdx];
        const to = this.phases[nextIdx];
        this.phaseIdx = nextIdx;

        this.phaseText.setText(`Interpolating: ${from.name} -> ${to.name}`);

        this.tweens.addCounter({
            from: 0,
            to: 100,
            duration: 2800,
            ease: 'Sine.easeInOut',
            onUpdate: (tween) =>
            {
                const step = tween.getValue();

                const skyCol = Phaser.Display.Color.Interpolate.ColorWithColor(from.sky, to.sky, 100, step);
                const mtnCol = Phaser.Display.Color.Interpolate.ColorWithColor(from.mtn, to.mtn, 100, step);
                const orbCol = Phaser.Display.Color.Interpolate.ColorWithColor(from.orb, to.orb, 100, step);

                this.sky.fillColor = Phaser.Display.Color.GetColor(skyCol.r, skyCol.g, skyCol.b);
                this.mountains.setTint(Phaser.Display.Color.GetColor(mtnCol.r, mtnCol.g, mtnCol.b));
                this.orb.fillColor = Phaser.Display.Color.GetColor(orbCol.r, orbCol.g, orbCol.b);

                const sa = Phaser.Math.Linear(from.starAlpha, to.starAlpha, step / 100);
                this.stars.children.forEach((s) => s.setAlpha(sa));
            },
            onComplete: () =>
            {
                this.transitionTo((this.phaseIdx + 1) % this.phases.length);
            }
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a2840',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
