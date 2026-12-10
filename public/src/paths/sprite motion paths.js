//  How many steps the path is plotted in, and how many of them the lead rider moves each millisecond
const STEPS = 800;
const SPEED = 0.1;

//  How many steps apart the riders are
const GAP = 50;

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('arrow', 'assets/sprites/arrow.png');
        this.load.image('baddie', 'assets/sprites/shmup-baddie.png');
    }

    create ()
    {
        this.add.grid(400, 300, 800, 600, 40, 40, 0x0a1630, 1, 0x1c3560, 0.7);

        this.modes = [ 'Linear', 'Bezier', 'Catmull-Rom', 'Spline and PathFollower' ];
        this.mode = 2;

        this.interpolations = [
            Phaser.Math.Interpolation.Linear,
            Phaser.Math.Interpolation.Bezier,
            Phaser.Math.Interpolation.CatmullRom
        ];

        //  Six points, spread across the screen. randomise sets their heights.
        this.points = {
            x: [ 60, 196, 332, 468, 604, 740 ],
            y: [ 300, 300, 300, 300, 300, 300 ]
        };

        this.randomise();

        //  The plotted path: one { x, y, angle } node per step
        this.path = [];
        this.head = 0;

        //  The built-in way: a Spline through the same six points, in a Path for the followers to ride
        this.spline = new Phaser.Curves.Spline(this.points.x.map((x, i) => [ x, this.points.y[i] ]));
        this.curvePath = this.add.path();
        this.curvePath.add(this.spline);

        this.graphics = this.add.graphics();

        //  An arrow in front, five baddies behind. The baddie art faces left, so flip it.
        this.riders = [];
        this.followers = [];

        for (let i = 0; i < 6; i++)
        {
            const key = (i === 0) ? 'arrow' : 'baddie';

            const rider = this.add.image(0, 0, key).setFlipX(i > 0);
            const follower = this.add.follower(this.curvePath, 0, 0, key).setFlipX(i > 0);

            follower.startFollow({
                duration: STEPS / SPEED,
                repeat: -1,
                positionOnPath: true,
                rotateToPath: true,
                startAt: (5 - i) * GAP / STEPS
            });

            this.riders.push(rider);
            this.followers.push(follower);
        }

        this.riders[0].setScale(0.6);
        this.followers[0].setScale(0.6);

        //  Drag the points to change the path
        this.handles = this.points.x.map((x, i) =>
        {
            const handle = this.add.circle(x, this.points.y[i], 10, 0xff3060).setStrokeStyle(2, 0xffffff);

            handle.setInteractive({ draggable: true, useHandCursor: true });

            handle.on('drag', (pointer, dragX, dragY) =>
            {
                this.movePoint(i, Phaser.Math.Clamp(dragX, 20, 780), Phaser.Math.Clamp(dragY, 70, 520));
            });

            return handle;
        });

        const style = { fontFamily: 'Arial', fontSize: '16px', color: '#ffffff', stroke: '#000000', strokeThickness: 3 };

        this.add.text(400, 28, 'Sprite Motion Paths', { ...style, fontSize: '24px', fontStyle: 'bold', strokeThickness: 4 }).setOrigin(0.5);
        this.modeText = this.add.text(16, 538, '', { ...style, fontSize: '18px', fontStyle: 'bold', color: '#7fe8ff' });
        this.add.text(400, 572, 'Drag the red points     Click or SPACE: next mode     R: new path', { ...style, fontSize: '15px', color: '#cccccc' }).setOrigin(0.5);

        this.input.keyboard.on('keydown-SPACE', () => this.nextMode());
        this.input.keyboard.on('keydown-R', () =>
        {
            this.randomise();
            this.points.x.forEach((x, i) => this.movePoint(i, x, this.points.y[i]));
        });

        //  A click on the background changes mode. A click on a point starts a drag instead.
        this.input.on('pointerdown', (pointer, over) =>
        {
            if (over.length === 0)
            {
                this.nextMode();
            }
        });

        //  Step through the modes by itself until the player presses a key or clicks
        this.demo = this.time.addEvent({ delay: 3000, loop: true, callback: () => this.nextMode() });

        this.input.keyboard.once('keydown', () => this.demo.remove());
        this.input.once('pointerdown', () => this.demo.remove());

        this.showMode();
    }

    randomise ()
    {
        //  Alternately below and above the middle, so the path always has some swing to it
        for (let i = 0; i < this.points.y.length; i++)
        {
            const side = (i % 2 === 0) ? 1 : -1;

            this.points.y[i] = 300 + side * Phaser.Math.Between(40, 200);
        }
    }

    movePoint (i, x, y)
    {
        this.points.x[i] = x;
        this.points.y[i] = y;

        this.handles[i].setPosition(x, y);

        //  The Spline keeps its own copy of the points, and both it and the Path cache their lengths
        this.spline.points[i].set(x, y);
        this.spline.updateArcLengths();
        this.curvePath.updateArcLengths();

        this.plot();
    }

    nextMode ()
    {
        this.mode = (this.mode + 1) % this.modes.length;

        this.showMode();
    }

    showMode ()
    {
        const builtIn = (this.mode === 3);

        this.riders.forEach((rider) => rider.setVisible(!builtIn));
        this.followers.forEach((follower) => follower.setVisible(builtIn));

        this.modeText.setText(`Mode ${this.mode + 1} / 4:  ${this.modes[this.mode]}`);

        this.plot();
    }

    plot ()
    {
        if (this.mode < 3)
        {
            const interpolate = this.interpolations[this.mode];

            this.path = [];

            for (let i = 0; i <= STEPS; i++)
            {
                const t = i / STEPS;

                const node = {
                    x: interpolate(this.points.x, t),
                    y: interpolate(this.points.y, t),
                    angle: 0
                };

                if (i > 0)
                {
                    node.angle = Phaser.Math.Angle.BetweenPoints(this.path[i - 1], node);
                }

                this.path.push(node);
            }

            //  The first node has nothing before it, so it faces the same way as the second
            this.path[0].angle = this.path[1].angle;
        }

        this.draw();
    }

    draw ()
    {
        const graphics = this.graphics;
        const builtIn = (this.mode === 3);

        graphics.clear();

        //  Straight lines between the six points
        graphics.lineStyle(1, 0xffffff, 0.3);
        graphics.strokePoints(this.handles);

        //  The path itself
        graphics.lineStyle(3, 0x00d8ff, 1);

        if (builtIn)
        {
            this.curvePath.draw(graphics, 128);
        }
        else
        {
            graphics.strokePoints(this.path);
        }

        //  A dot every GAP steps along the plotted path, or at 16 equal distances along the Path
        const dots = (builtIn) ? this.curvePath.getSpacedPoints(STEPS / GAP) : this.path.filter((node, i) => i % GAP === 0);

        graphics.fillStyle(0xffffff, 1);

        dots.forEach((dot) => graphics.fillCircle(dot.x, dot.y, 3));
    }

    update (time, delta)
    {
        //  Move the lead rider along the plotted path, and the others GAP steps behind each other
        this.head = (this.head + SPEED * delta) % this.path.length;

        this.riders.forEach((rider, i) =>
        {
            const node = this.path[Phaser.Math.Wrap(Math.floor(this.head) - i * GAP, 0, this.path.length)];

            rider.setPosition(node.x, node.y);
            rider.setRotation(node.angle);
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0a1630',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
