//  this.physics.add.group(children, config) and this.physics.add.staticGroup(children, config) should use the config,
//  as they do when it is given alone, so the two balls bounce around the screen and off the walls. Before the fix,
//  the config was thrown away when children were given too, so the balls had no velocity and no bounce, and the
//  groups had no name. A Static Group made from Game Objects should also create Arcade Sprites. Before the fix,
//  walls.create() made a plain Sprite, so calling refreshBody() on it threw an error.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('ball', 'assets/sprites/shinyball.png');
        this.load.image('block', 'assets/sprites/block.png');
    }

    create ()
    {
        const a = this.add.image(200, 200, 'ball');
        const b = this.add.image(500, 150, 'ball');

        const balls = this.physics.add.group([ a, b ], {
            name: 'balls',
            bounceX: 1,
            bounceY: 1,
            collideWorldBounds: true,
            velocityX: 200,
            velocityY: 150
        });

        const wall = this.add.image(200, 450, 'block');

        const walls = this.physics.add.staticGroup([ wall ], { name: 'walls' });

        let made = null;
        let threw = '';

        try
        {
            made = walls.create(550, 450, 'block').setScale(2).refreshBody();
        }
        catch (error)
        {
            threw = error.message;
        }

        this.physics.add.collider(balls, walls);

        const checks = [
            { label: 'the Physics Group kept the name of its config', pass: balls.name === 'balls' },
            { label: 'the balls got the bounce of the config', pass: a.body.bounce.x === 1 && b.body.bounce.y === 1 },
            { label: 'the balls got the velocity of the config', pass: a.body.velocity.x === 200 && b.body.velocity.y === 150 },
            { label: 'the balls collide with the world bounds', pass: a.body.collideWorldBounds && b.body.collideWorldBounds },
            { label: 'the Static Group kept the name of its config', pass: walls.name === 'walls' },
            { label: 'the Static Group creates Arcade Sprites', pass: made instanceof Phaser.Physics.Arcade.Sprite },
            { label: 'refreshBody() on the created wall did not throw', pass: threw === '' }
        ];

        const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`);

        if (threw)
        {
            results.push(`refreshBody threw: ${threw}`);
        }

        results.forEach((line, i) =>
        {
            const pass = line.startsWith('PASS');

            this.add.text(20, 20 + i * 24, line, { fontFamily: 'Courier', fontSize: '16px', color: pass ? '#80ff80' : '#ff8080' });
        });

        window.auditResults = results;
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 }
        }
    },
    scene: Example
};

const game = new Phaser.Game(config);
