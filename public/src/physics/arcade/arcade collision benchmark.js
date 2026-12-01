//  Measures how long the Arcade Physics World takes to update each frame, for three common setups:
//  'self':   a Group of bodies colliding with itself, via collider(group)
//  'static': a Group of bodies colliding with a Static Group
//  'pool':   a pool of bodies, most of them disabled, colliding with a Static Group
//  Press 1, 2 or 3 to switch setup, and up or down to change the number of bodies.

class Bench extends Phaser.Scene
{
    constructor ()
    {
        super('Bench');
    }

    init (data)
    {
        this.mode = data.mode || 'self';
        this.count = data.count || 1000;
        this.samples = [];
    }

    create ()
    {
        const world = this.physics.world;

        //  Replace the World update listener with one that times it
        this.events.off('update', world.update, world);

        const timedUpdate = (time, delta) =>
        {
            const start = performance.now();

            world.update(time, delta);

            this.samples.push(performance.now() - start);
        };

        this.events.on('update', timedUpdate);

        this.events.once('shutdown', () => this.events.off('update', timedUpdate));

        const group = this.physics.add.group({
            bounceX: 1,
            bounceY: 1,
            collideWorldBounds: true
        });

        for (let i = 0; i < this.count; i++)
        {
            const box = this.add.rectangle(Phaser.Math.Between(10, 790), Phaser.Math.Between(10, 590), 6, 6, 0x66ccff);

            group.add(box);

            box.body.setVelocity(Phaser.Math.Between(-100, 100), Phaser.Math.Between(-100, 100));

            if (this.mode === 'pool' && i % 10 !== 0)
            {
                box.body.enable = false;
                box.setVisible(false);
            }
        }

        if (this.mode === 'self')
        {
            this.physics.add.collider(group);
        }
        else
        {
            const platforms = this.physics.add.staticGroup();

            for (let i = 0; i < 40; i++)
            {
                platforms.add(this.add.rectangle(20 + (i % 8) * 100, 80 + Math.floor(i / 8) * 110, 60, 10, 0xff6600));
            }

            this.physics.add.collider(group, platforms);
        }

        this.text = this.add.text(10, 10, '', { backgroundColor: '#000000' });

        this.input.keyboard.on('keydown-ONE', () => this.scene.restart({ mode: 'self', count: this.count }));
        this.input.keyboard.on('keydown-TWO', () => this.scene.restart({ mode: 'static', count: this.count }));
        this.input.keyboard.on('keydown-THREE', () => this.scene.restart({ mode: 'pool', count: this.count }));
        this.input.keyboard.on('keydown-UP', () => this.scene.restart({ mode: this.mode, count: this.count * 2 }));
        this.input.keyboard.on('keydown-DOWN', () => this.scene.restart({ mode: this.mode, count: Math.max(250, this.count / 2) }));
    }

    //  The mean time per frame, which is more accurate than the median when the browser timer is coarse
    getMean ()
    {
        //  Ignore the first 30 frames, while things settle
        const samples = this.samples.slice(30);

        return (samples.length) ? samples.reduce((a, b) => a + b, 0) / samples.length : 0;
    }

    update ()
    {
        if (this.samples.length % 30 === 0)
        {
            this.text.setText(`${this.mode}: ${this.count} bodies, World update ${this.getMean().toFixed(3)} ms per frame (press 1, 2, 3, up, down)`);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    physics: {
        default: 'arcade'
    },
    scene: Bench
};

const game = new Phaser.Game(config);
